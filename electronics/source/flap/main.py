# A split-flap display, like an old railway station board. Four letters, each a drum of 40 flaps.
# It shows the time, and any words you send it from your phone.
# The same file runs on a real Pico W with MicroPython, saved as main.py.
# Button A: clock or words. Button B: the next phrase.
from machine import Pin
import network, ntptime, socket, time

# Change these to match your Wi-Fi.
WIFI, PASSWORD = 'your wi-fi', 'its password'
PHRASES = ['FREE', 'BUSY', 'BACK IN 5 MIN', 'HI!']

# Which Pico pin each wire goes to. Each motor board takes four pins in a row, starting here.
M1, M2, M3, M4 = 0, 4, 8, 12
H1, H2, H3, H4 = 16, 17, 18, 19      # the magnet sensors
A, B = 20, 21

FLAPS = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.!?'    # the order they sit on the drum
TURN = 2037.89                       # motor steps in one turn. Sellers say 2048, but one builder measured this
ONE = TURN / len(FLAPS)              # steps from one flap to the next
OFFSET = [36, 54, 27, 66]            # steps from the magnet to the blank flap. Every drum you build is different
HOLD = 2500                          # how long each part of a long message stays, in thousandths of a second
COILS = ((1, 1, 0, 0), (0, 1, 1, 0), (0, 0, 1, 1), (1, 0, 0, 1))    # two coils on at a time, for the most push

class Letter:
    """One drum, its motor and its magnet sensor."""
    def __init__(self, i, first, sensor):
        self.name = 'Letter %d' % (i + 1)
        self.pins = [Pin(first + k, Pin.OUT, value=0) for k in range(4)]
        self.sensor = Pin(sensor, Pin.IN, Pin.PULL_UP)     # reads 0 when the magnet is near
        self.offset, self.want, self.coil = OFFSET[i], 0, 0
        self.tries = 0
        self.find()

    def find(self):
        """Lose count on purpose, and look for the magnet again."""
        self.state, self.n, self.at, self.left, self.saw = 'LEAVE', 0, 0, 0, True

    def show(self, flap):
        self.want = flap
        if self.state == 'STILL': self.aim()

    def aim(self):
        """How many steps to the middle of the flap we want. Drums only turn one way."""
        gap = ((self.want + 0.5) * ONE + self.offset - self.at) % TURN
        self.left = 0 if gap > TURN - ONE * 0.6 else int(gap)     # already there, give or take
        self.state = 'GO' if self.left else 'STILL'

    def step(self):
        self.coil = (self.coil + 1) & 3
        for p, v in zip(self.pins, COILS[self.coil]): p.value(v)
        self.n += 1

    def rest(self):
        """No current, so nothing gets hot. The gears hold the drum still."""
        for p in self.pins: p.value(0)

    def tick(self, t):
        """Called 480 times a second: one small move."""
        s = self.state
        if s == 'STILL' or s == 'STUCK': return
        near = not self.sensor.value()
        if s == 'GO':
            self.step()
            self.at += 1
            self.left -= 1
            if self.at >= TURN: self.at, self.saw = self.at - TURN, False
            # The magnet must turn up where we expect it, every time round. If not, we've lost count.
            if near and 180 < self.at < TURN - 40: return self.lost()
            if near and self.at <= 180: self.saw = True
            if self.at >= 180 and not self.saw: return self.lost()
            if self.left <= 0: self.state, self.n = 'SETTLE', 0
        elif s == 'SETTLE':                          # let the last step finish before the current goes off
            self.n += 1
            if self.n > 12:
                self.aim()                           # the words may have changed on the way
                if self.state == 'STILL': self.rest()
        elif s == 'LEAVE':                           # if we start on the magnet, get well clear of it
            self.step()
            if near: self.n = 0
            if self.n > 80: self.state, self.n = 'SEEK', 0
        elif s == 'SEEK':                            # quick look for the magnet
            self.step()
            if near: self.state, self.n = 'ROUND', 0
            elif self.n > TURN * 2: self.stuck()
        elif s == 'ROUND':                           # go almost all the way round again
            self.step()
            if self.n > TURN - 190: self.state, self.n = 'CREEP', 0
        elif s == 'CREEP' and t % 6 == 0:            # then slowly: this sensor only looks about ten times a second
            self.step()
            if near:
                self.at, self.saw, self.tries = 0, True, 0
                self.aim()
            elif self.n > 420: self.stuck()

    def lost(self):
        self.tries += 1
        print(self.name, 'slipped. Finding its place again')
        if self.tries > 3: self.stuck()
        else: self.find()

    def stuck(self):
        self.state = 'STUCK'
        self.rest()
        print(self.name, 'never finds its magnet. Is the drum turning? Is the sensor close to it?')

letters = [Letter(i, m, h) for i, (m, h) in enumerate(((M1, H1), (M2, H2), (M3, H3), (M4, H4)))]

# ---------- words
def parts(text):
    """Cut a message into fours, at the spaces where it can."""
    out, line = [], ''
    for w in ''.join(c if c in FLAPS else ' ' for c in text.upper()).split() or ['']:
        while True:
            if len(line) + len(w) + (1 if line else 0) <= 4:
                line += (' ' if line else '') + w
                break
            if line: out, line = out + [line], ''
            else: out, w = out + [w[:4]], w[4:]
    return out + [line] if line or not out else out

def show(four):
    print('Showing', repr(four))
    for x, c in zip(letters, (four + '    ')[:4]): x.show(FLAPS.index(c))

# ---------- the time in New South Wales
def local(t):
    """Ten hours ahead of UTC, and eleven from the first Sunday in October to the first in April."""
    y, mo, d, h, mi, s, wd, _ = time.gmtime(t + 36000)
    sunday = d - (wd + 1) % 7                        # the last Sunday, today included
    past = sunday > 0 and not (wd == 6 and d < 8 and h < 2)
    summer = mo > 10 or mo < 4 or (mo == 10 and past) or (mo == 4 and not past)
    return time.gmtime(t + (39600 if summer else 36000))

# ---------- Wi-Fi and the phone page
PAGE = b"""HTTP/1.0 200 OK\r\nContent-Type: text/html\r\nConnection: close\r\n\r\n<!doctype html><meta name=viewport content="width=device-width"><title>Flaps</title>
<style>body{background:#0f2b33;color:#fff;text-align:center;font:20px sans-serif}input,button{width:90%;height:64px;margin:8px;border:0;border-radius:12px;font:inherit;text-align:center}button{background:#6fd0e6}</style>
<h1>Split-flap</h1><form onsubmit="go('w/'+encodeURIComponent(t.value));return false"><input id=t maxlength=40 placeholder="Your words"><button>Show it</button></form><button onclick="go('clock')">Clock</button>
<script>const t=document.getElementById('t'),go=p=>fetch('/'+p).catch(()=>0)</script>"""
wifi = network.WLAN(network.STA_IF)
wifi.active(True)
wifi.connect(WIFI, PASSWORD)
for i in range(150):
    if wifi.isconnected(): break
    time.sleep_ms(100)
door, clock = None, False
if wifi.isconnected():
    for i in range(3):
        try:
            ntptime.settime()
            clock = True
            break
        except OSError: time.sleep_ms(500)
    door = socket.socket()
    door.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    door.bind(('0.0.0.0', 80))
    door.listen(2)
    door.setblocking(False)
    print('Ready. On your phone, open http://' + wifi.ifconfig()[0])
else: print('No Wi-Fi. The buttons and phrases still work.')

def visitor():
    """What a phone just asked for, or None."""
    try: phone, _ = door.accept()
    except OSError: return None
    try:
        phone.settimeout(0.2)
        want = phone.recv(300).split(b' ')[1].decode()[1:]
        phone.sendall(PAGE if want == '' else b'HTTP/1.0 204 No Content\r\nConnection: close\r\n\r\n')
    except (OSError, IndexError): want = None
    phone.close()
    return want

def plain(s):
    """Undo the %20s a web address puts in."""
    bits = s.split('%')
    for i in range(1, len(bits)):
        try: bits[i] = chr(int(bits[i][:2], 16)) + bits[i][2:]
        except ValueError: pass
    return ''.join(bits)

# ---------- main loop
keys, was, phrase = [Pin(A, Pin.IN, Pin.PULL_UP), Pin(B, Pin.IN, Pin.PULL_UP)], [1, 1], 0
mode, queue, turn, shown, since, minute = 'CLOCK' if clock else 'WORDS', parts(PHRASES[0]), 0, None, 0, -1
tick, due = 0, time.ticks_us()
while True:
    tick += 1
    for x in letters: x.tick(tick)

    if tick % 25 == 0:                               # twenty times a second, look at everything else
        ask = visitor() if door else None
        if ask == 'clock' and clock: mode, minute = 'CLOCK', -1
        elif ask and ask[:2] == 'w/': mode, queue, turn, shown = 'WORDS', parts(plain(ask[2:])), 0, None
        now = [k.value() for k in keys]
        if was[0] and not now[0]:
            mode = 'CLOCK' if mode == 'WORDS' and clock else 'WORDS'
            minute, turn, shown = -1, 0, None
        if was[1] and not now[1]:
            phrase = (phrase + 1) % len(PHRASES)
            mode, queue, turn, shown = 'WORDS', parts(PHRASES[phrase]), 0, None
        was = now

        if mode == 'CLOCK':
            h, m = local(time.time())[3:5]
            if m != minute:
                minute = m
                show('%02d%02d' % (h, m))
        else:
            if any(x.state not in ('STILL', 'STUCK') for x in letters): since = time.ticks_ms()
            elif shown is not None and len(queue) > 1 and time.ticks_diff(time.ticks_ms(), since) > HOLD:
                turn, shown = (turn + 1) % len(queue), None
            if shown is None:
                shown, since = queue[turn], time.ticks_ms()
                show(shown)

    due = time.ticks_add(due, 2080)                  # about 480 steps a second. Much quicker, and the motors slip
    wait = time.ticks_diff(due, time.ticks_us())
    if wait < 0: due = time.ticks_us()               # late? Never hurry to catch up, or a motor slips
    time.sleep_us(max(50, wait))
