# AI glasses: a small screen, a lens and a scrap of mirror float words in front of one eye.
# The AI runs on your own computer. This Pico W asks it for words over your Wi-Fi and shows them.
# The same file runs on a real Pico W with MicroPython, saved as main.py.
# Tap A or nod: next page. Hold A: ask the quick question. Tap B: words, clock, off.
from machine import Pin, I2C
from math import sqrt
import framebuf, json, time
import network, requests

# Change these four to match your Wi-Fi and the computer that runs ai-server.py.
WIFI, PASSWORD = 'your wi-fi', 'its password'
SERVER = 'http://192.168.1.20:8080'
KEY = 'pick your own key'
QUICK = 'What should I do first?'

# Which Pico pin each wire goes to. The screen and the motion sensor share two.
SDA, SCL = 4, 5
A, B = 14, 15

FLIP = True        # the mirror turns words back to front, so the screen draws them back to front first
NOD = 0            # the sensor's axis that turns when you nod: 0 is X, 1 is Y, 2 is Z
NOD_SPEED = 70     # degrees a second that count as a nod. Raise it if walking turns pages
READ = 0.9         # speech: lines a second

# ---------- the screen
i2c = I2C(0, sda=Pin(SDA), scl=Pin(SCL), freq=400000)
pic = bytearray(1025)
pic[0] = 0x40
fb = framebuf.FrameBuffer(memoryview(pic)[1:], 128, 64, framebuf.MONO_VLSB)
for c in (0xAE, 0xD5, 0x80, 0xA8, 63, 0xD3, 0, 0x40, 0x8D, 0x14, 0x20, 0, 0xA0 if FLIP else 0xA1, 0xC8,
          0xDA, 0x12, 0x81, 0xFF, 0xD9, 0xF1, 0xDB, 0x40, 0xA4, 0xA6, 0xAF):
    i2c.writeto(0x3C, bytes((0, c)))

def show():
    for c in (0x21, 0, 127, 0x22, 0, 7): i2c.writeto(0x3C, bytes((0, c)))
    i2c.writeto(0x3C, pic)

small = bytearray(8)
glyph = framebuf.FrameBuffer(small, 8, 8, framebuf.MONO_VLSB)
def large(s, x, y, k):
    """Letters k times their normal size."""
    for ch in s:
        glyph.fill(0)
        glyph.text(ch, 0, 0)
        for i in range(8):
            for j in range(8):
                if small[i] >> j & 1: fb.fill_rect(x + i * k, y + j * k, k, k, 1)
        x += 8 * k

# ---------- nodding: a quick dip, then back up
class Nod:
    def __init__(self):
        self.ok, self.down, self.off = False, None, 0
        try:
            i2c.writeto_mem(0x68, 0x6B, b'\x01')      # wake up
            i2c.writeto_mem(0x68, 0x1A, b'\x03')      # smooth out shaking
            i2c.writeto_mem(0x68, 0x1B, b'\x08')      # up to 500 degrees a second
            self.ok = True
        except OSError:
            print('No motion sensor at 0x68, so nodding does nothing.')
    def felt(self, now):
        if not self.ok: return False
        b = i2c.readfrom_mem(0x68, 0x43 + NOD * 2, 2)
        v = b[0] << 8 | b[1]
        v = (v - 65536 if v > 32767 else v) / 65.5     # degrees a second
        self.off += (v - self.off) * 0.01 if abs(v - self.off) < 10 else 0
        v -= self.off
        if v < -NOD_SPEED:
            self.down = now
        elif v > NOD_SPEED and self.down is not None:
            quick = time.ticks_diff(now, self.down) < 500
            self.down = None
            return quick
        return False

# ---------- words
def wrap(s, n=16):
    """Break words into lines of n letters."""
    out = []
    for part in s.split('\n'):
        line = ''
        for w in part.split():
            while len(w) > n:
                if line: out.append(line)
                line = ''
                out.append(w[:n])
                w = w[n:]
            if len(line) + len(w) + (1 if line else 0) > n:
                out.append(line)
                line = w
            else:
                line = line + ' ' + w if line else w
        out.append(line)
    return out

class Words:
    id, kind, lines, page, at, clock = -1, 'answer', wrap('Looking for your Wi-Fi...'), 0, 0.0, ''
    paused = False
    def new(self, kind, text):
        self.kind, self.lines, self.page, self.at, self.paused = kind, wrap(text), 0, -3.0, False
    def pages(self):
        return max(1, (len(self.lines) + 4) // 5)
    def turn(self):
        if self.kind == 'speech': self.paused = not self.paused
        else: self.page = (self.page + 1) % self.pages()

w = Words()

def draw(mode, link):
    fb.fill(0)
    if mode == 1:
        large(w.clock or '--:--', 64 - 12 * len(w.clock or '--:--'), 14, 3)
        fb.text('Hold A to ask', 12, 48)
    elif mode == 0 and w.kind == 'speech':
        top = max(0, w.at)
        first = int(top)
        for i in range(first, min(len(w.lines), first + 8)): fb.text(w.lines[i], 0, int((i - top) * 10))
        fb.fill_rect(0, 52, 128, 12, 0)
        fb.hline(0, 53, 128, 1)
        fb.text('Paused' if w.paused else 'Nod to pause', 0, 56)
    elif mode == 0:
        for i, s in enumerate(w.lines[w.page * 5:w.page * 5 + 5]): fb.text(s, 0, i * 10)
        if w.pages() > 1: fb.text('%d/%d nod' % (w.page + 1, w.pages()), 0, 56)
    if mode != 2 and not link: fb.text('!', 120, 56)
    show()

# ---------- Wi-Fi and the computer
network.country('AU')
wlan = network.WLAN(network.STA_IF)
wlan.active(True)
wlan.connect(WIFI, PASSWORD)
head = {'X-Key': KEY}

def poll():
    """Ask the computer for its newest words. True if it answered."""
    try:
        r = requests.get(SERVER + '/words', headers=head, timeout=1)
        try:
            if r.status_code != 200:
                w.new('answer', 'Your computer said no. Is KEY the same on both?' if r.status_code == 401 else 'Your computer said %d.' % r.status_code)
                return False
            d = r.json()
        finally:
            r.close()
    except (OSError, ValueError):
        return False
    w.clock = d['time']
    if d['id'] != w.id:
        w.id = d['id']
        w.new(d['kind'], d['text'])
        return 'new'
    return True

def ask(q):
    try:
        requests.post(SERVER + '/ask', data=json.dumps({'q': q}), headers=head, timeout=2).close()
    except OSError:
        w.new('answer', 'Your computer didn\'t answer.')

keys = [Pin(n, Pin.IN, Pin.PULL_UP) for n in (A, B)]
nod = Nod()
mode, link, joined, seen, missed = 0, False, False, None, 0
before, since, asked = [False, False], [0, 0], False
due = last = time.ticks_ms()
draw(0, False)
print('Ready')

while True:
    now = time.ticks_ms()
    dt = time.ticks_diff(now, last) / 1000
    last = now
    a, b = [not k.value() for k in keys]
    if a and not before[0]: since[0], asked = now, False
    if a and not asked and time.ticks_diff(now, since[0]) > 600:
        asked, mode, due = True, 0, now
        ask(QUICK)
    if (before[0] and not a and not asked) or nod.felt(now):
        if mode == 0: w.turn()
    if b and not before[1]: mode = (mode + 1) % 3
    before = [a, b]
    if time.ticks_diff(now, due) >= 0:
        up = wlan.isconnected()
        if up and not joined: print('On your Wi-Fi as', wlan.ifconfig()[0])
        if joined and not up: print('Wi-Fi dropped')
        joined = up
        got = poll() if up else False
        if got == 'new' and mode: mode = 0
        if got and not link: print('Your computer answers')
        if up and not got and link is not None and w.id < 0 and w.kind == 'answer' and w.lines[0][:4] == 'Look': w.new('answer', 'On your Wi-Fi. Looking for your computer...')
        link = bool(got)
        missed = missed + 1 if up and not link else 0
        # A missing computer holds everything up for a second each time, so ask it less and less often.
        due = time.ticks_add(time.ticks_ms(), 700 if link else min(6, missed * 2) * 1000 if up else 300)
    if w.kind == 'speech' and mode == 0 and not w.paused and w.at < len(w.lines): w.at += dt * READ
    look = (mode, link, w.id, w.kind, w.page, w.paused, w.lines[0], int(w.at * 10) if w.kind == 'speech' else 0, w.clock if mode == 1 else '')
    if look != seen:
        seen = look
        draw(mode, link)
    time.sleep_ms(15)
