# Pocket tool: reads your own TV remotes and NFC tags, and tests pins.
# NEXT changes the page. OK holds a reading still. It only listens: nothing here copies or writes a card.
from machine import Pin, I2C, ADC
from array import array
import time, framebuf

SDA, SCL = 4, 5                 # screen and tag reader share these two
IR = 16                         # OUT leg of the infrared receiver
NEXT, OK = 14, 15               # buttons, other side to GND
PROBE = 26                      # where the 47k and the 10k meet
SCALE = 5.7                     # (47k + 10k) / 10k
SCREEN, READER = 0x3C, 0x2C

i2c = I2C(0, sda=Pin(SDA), scl=Pin(SCL), freq=400000)
adc = ADC(Pin(PROBE))

# ---------- screen
buf = bytearray(1025)
buf[0] = 0x40
fb = framebuf.FrameBuffer(memoryview(buf)[1:], 128, 64, framebuf.MONO_VLSB)
one = bytearray(8)
glyph = framebuf.FrameBuffer(one, 8, 8, framebuf.MONO_VLSB)

def cmd(*c):
    i2c.writeto(SCREEN, bytes((0,) + c))

def show():
    cmd(0x21, 0, 127, 0x22, 0, 7)
    i2c.writeto(SCREEN, buf)

def big(s, x, y, k):
    for ch in s:
        glyph.fill(0)
        glyph.text(ch, 0, 0)
        for a in range(8):
            for b in range(8):
                if glyph.pixel(a, b):
                    fb.fill_rect(x + a * k, y + b * k, k, k, 1)
        x += 8 * k - (k if ch != '.' else 3 * k)

# ---------- buttons and remote, caught the moment they happen
gaps = array('i', [0] * 220)
count = 0
last = 0
pressed = [0, 0]
when = [0, 0]

def on_ir(pin):
    global count, last
    now = time.ticks_us()
    if count < 220:
        gaps[count] = time.ticks_diff(now, last)
        count += 1
    last = now

def on_next(pin):
    now = time.ticks_ms()
    if time.ticks_diff(now, when[0]) > 200:
        pressed[0] = 1
        when[0] = now

def on_ok(pin):
    now = time.ticks_ms()
    if time.ticks_diff(now, when[1]) > 200:
        pressed[1] = 1
        when[1] = now

Pin(IR, Pin.IN, Pin.PULL_UP).irq(on_ir, Pin.IRQ_FALLING | Pin.IRQ_RISING, hard=True)
Pin(NEXT, Pin.IN, Pin.PULL_UP).irq(on_next, Pin.IRQ_FALLING, hard=True)
Pin(OK, Pin.IN, Pin.PULL_UP).irq(on_ok, Pin.IRQ_FALLING, hard=True)

# ---------- remotes
NAMES = {
    ('NEC', 4): {8: 'Power', 2: 'Volume up', 3: 'Volume down', 9: 'Mute', 0: 'Channel up'},
    ('Samsung', 7): {2: 'Power', 7: 'Volume up', 11: 'Volume down', 15: 'Mute', 18: 'Channel up'},
    ('Sony', 1): {21: 'Power', 18: 'Volume up', 19: 'Volume down', 20: 'Mute', 16: 'Channel up'},
}

def near(a, b):
    return abs(a - b) < b * 0.35

def decode(p):
    # p is flash, gap, flash, gap ... in microseconds
    n = len(p)
    if n == 3 and near(p[0], 9000) and near(p[1], 2250):
        return ('again', 0, 0)
    if n >= 67 and near(p[1], 4500) and (near(p[0], 9000) or near(p[0], 4500)):
        v = 0
        for i in range(32):
            if p[3 + i * 2] > 1100:
                v |= 1 << i
        a, b, c, d = v & 255, v >> 8 & 255, v >> 16 & 255, v >> 24 & 255
        if c ^ d != 255:
            return ('garbled', 0, n)
        if p[0] < 6500:
            return ('Samsung', a, c)
        return ('NEC', a if a ^ b == 255 else a | b << 8, c)
    if n == 25 and near(p[0], 2400) and near(p[1], 600):
        v = 0
        for i in range(12):
            if p[2 + i * 2] > 900:
                v |= 1 << i
        return ('Sony', v >> 7, v & 127)
    if n < 6:
        return None
    return ('unknown', 0, n)

def heard():
    # splits what came in into frames wherever there is a long gap
    global count
    if not count or time.ticks_diff(time.ticks_us(), last) < 12000:
        return []
    all_ = list(gaps[:count])
    count = 0
    out, f = [], []
    for g in all_[1:]:
        if g > 12000:
            out.append(f)
            f = []
        else:
            f.append(g)
    out.append(f)
    return [d for d in map(decode, out) if d]

# ---------- tags, through the MFRC522 reader chip
def rd(reg):
    return i2c.readfrom_mem(READER, reg, 1)[0]

def wr(reg, v):
    i2c.writeto_mem(READER, reg, bytes((v,)))

def crc(d):
    c = 0x6363
    for b in d:
        b ^= c & 255
        b ^= b << 4 & 255
        c = (c >> 8) ^ (b << 8) ^ (b << 3) ^ (b >> 4)
        c &= 0xFFFF
    return bytes(d) + bytes((c & 255, c >> 8))

def reader_start():
    wr(0x01, 0x0F)
    time.sleep_ms(50)
    for reg, v in ((0x2A, 0x80), (0x2B, 0xA9), (0x2C, 0), (0x2D, 200), (0x15, 0x40), (0x11, 0x3D)):
        wr(reg, v)

def talk(d, bits=0):
    wr(0x01, 0)
    wr(0x04, 0x7F)
    wr(0x0A, 0x80)
    i2c.writeto_mem(READER, 0x09, bytes(d))
    wr(0x01, 0x0C)
    wr(0x0D, 0x80 | bits)
    t = time.ticks_ms()
    while True:
        q = rd(0x04)
        if q & 0x31 or time.ticks_diff(time.ticks_ms(), t) > 30:
            break
    wr(0x0D, bits)
    if not q & 0x30 or rd(0x06) & 0x1B:
        return None
    n = rd(0x0A)
    return i2c.readfrom_mem(READER, 0x09, n) if n else None

WEB = ('', 'http://www.', 'https://www.', 'http://', 'https://')

def ndef(m):
    # finds the first link or note on the sticker
    i = 0
    while i < len(m) - 1 and m[i] != 3:
        if m[i] == 0xFE:
            return None
        i += 1 if m[i] == 0 else 2 + m[i + 1]
    if i + 4 > len(m):
        return None
    n = m[i + 1]
    r = m[i + 2:i + 2 + n] if n < 255 else m[i + 4:i + 4 + (m[i + 2] << 8 | m[i + 3])]
    if len(r) < 4 or not r[0] & 0x10:
        return None
    k, p = r[3:3 + r[1]], r[3 + r[1]:3 + r[1] + r[2]]
    if k == b'U':
        return 'Link', (WEB[p[0]] if p[0] < 5 else '') + p[1:].decode()
    if k == b'T':
        return 'Note', p[1 + (p[0] & 63):].decode()
    return 'Data', k.decode()

def tag():
    # returns (what it is, first line, text), or None with no tag there
    wr(0x14, rd(0x14) | 3)
    try:
        time.sleep_ms(6)
        if not talk((0x26,), 7):
            return None
        uid, sak = b'', 0
        for step in (0x93, 0x95, 0x97):
            a = talk((step, 0x20))
            if not a or len(a) != 5 or a[0] ^ a[1] ^ a[2] ^ a[3] ^ a[4]:
                return None
            s = talk(crc(bytes((step, 0x70)) + a))
            if not s:
                return None
            sak = s[0]
            uid += a[1:4] if a[0] == 0x88 else a[:4]
            if not sak & 4:
                break
        if sak & 0x20:
            return 'Bank or ID card', 'Left alone', ''
        if sak & 0x18:
            return 'Access card', 'Left alone', ''
        m = b''
        size = 48
        page = 3
        while len(m) < size:
            r = talk(crc((0x30, page)))
            if not r or len(r) < 16:
                return None
            if page == 3:
                size = 4 + r[2] * 8
            m += r[:16]
            page += 4
            if 0xFE in r[:16]:
                break
        got = ndef(m[4:])
        kind = 'Sticker, %d bytes' % (size - 4)
        return (kind,) + (got or ('Empty', 'ID ' + ''.join('%02X' % b for b in uid)))
    finally:
        wr(0x14, rd(0x14) & 0xFC)

# ---------- pin test
FULL = 3.3 * SCALE

def sample():
    # 100 quick looks at the pin
    lo, hi, flips, was = 65535, 0, 0, 0
    up, down, tot = int(2.0 / FULL * 65535), int(0.8 / FULL * 65535), 0
    for _ in range(100):
        v = adc.read_u16()
        tot += v
        if v > hi: hi = v
        if v < lo: lo = v
        s = 1 if v > up else -1 if v < down else 0
        if s and was and s != was:
            flips += 1
        if s:
            was = s
        time.sleep_us(90)
    k = FULL / 65535
    return tot / 100 * k, hi * k, flips, was

# ---------- pages
PAGES = ('REMOTE', 'TAG', 'PIN')
page = 0
held = False
drawn = None

def title():
    fb.fill_rect(0, 0, 128, 11, 1)
    fb.text(PAGES[page], 2, 2, 0)
    fb.text('HELD' if held else '%d/3' % (page + 1), 94, 2, 0)

def draw(key, body):
    # only sends the picture when something changed
    global drawn
    if (page, key) == drawn:
        return
    drawn = (page, key)
    fb.fill(0)
    title()
    body()
    show()

def lines(*t):
    def f():
        for i, s in enumerate(t):
            fb.text(s, 0, 16 + i * 12, 1)
    draw(t, f)

def wrap(s):
    return [s[i:i + 16] for i in range(0, 32, 16)]

found = i2c.scan()
print('On the bus:', ' '.join(hex(a) for a in found) or 'nothing')
if SCREEN not in found:
    print('No screen at 0x3c. Check its four wires.')
    raise SystemExit
cmd(0xAE, 0x20, 0, 0x40, 0xA1, 0xC8, 0xA8, 63, 0xD3, 0, 0xDA, 0x12, 0xD5, 0x80,
    0xD9, 0xF1, 0xDB, 0x40, 0x81, 0x7F, 0xA4, 0xA6, 0x8D, 0x14, 0xAF)
reader = READER in found
if reader:
    reader_start()
else:
    print('No tag reader at 0x2c. Check its four wires.')

key = None
times = 0
card = None
state = 0
turns = []
while True:
    if pressed[0]:
        pressed[0] = 0
        page = (page + 1) % 3
        held = False
        key = card = None
        state = 0
        turns = []
    if pressed[1]:
        pressed[1] = 0
        held = not held
        title()
        show()
    now = time.ticks_ms()
    new = heard()

    if page == 0:
        for d in new:
            if held:
                continue
            if d[0] == 'again' or d == key:
                times += 1
            else:
                key, times = d, 1
                print('Remote:', *d)
        if not key:
            lines('Point a remote', 'at it and press', 'a key.')
        elif key[0] in ('unknown', 'garbled'):
            lines('Not one I know', '%d flashes' % (key[2] // 2 + 1), key[0])
        else:
            name = NAMES.get(key[:2], {}).get(key[2], 'Key %d' % key[2])
            lines(name, key[0] + ' code', 'TV %d  key %d' % key[1:], 'Seen %d' % times)

    elif page == 1:
        if not reader:
            lines('No reader found', 'Check its wires')
        elif not held:
            c = tag()
            if c and c != card:
                print('Tag:', *c)
                card = c
            if card:
                lines(card[0], card[1], *wrap(card[2]))
            else:
                lines('Hold a tag on', 'the reader.')
            time.sleep_ms(120)

    elif not held:
        mean, top, flips, s = sample()
        if s and state and s != state:
            turns.append(now)
        if s:
            state = s
        while turns and time.ticks_diff(now, turns[0]) > 2000:
            turns.pop(0)
        if flips > 3:
            word, v = 'CHANGING FAST', top
        elif len(turns) > 1:
            word, v = 'BLINKING %d/s' % round(len(turns) / 4), top
        else:
            v = mean
            word = 'HIGH' if v > 2 else 'LOW' if v < 0.8 else 'IN BETWEEN'
        v = 0 if v < 0.04 else round(v, 1 if v >= 10 else 2)
        text = ('%.1f' if v >= 10 else '%.2f') % v
        def body():
            big(text, 2, 17, 3)
            fb.text('V', 116, 33, 1)
            fb.text(word, 2, 46, 1)
            fb.rect(0, 57, 128, 7, 1)
            fb.fill_rect(0, 57, min(128, int(v / FULL * 128)), 7, 1)
        draw((text, word), body)
        time.sleep_ms(40)
    time.sleep_ms(20)
