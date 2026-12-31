// The program the pocket tool runs, the same file you would put on a real Pico.
export const MAIN = "# Pocket tool: reads your own TV remotes and NFC tags, and tests pins.\n\
# NEXT changes the page. OK holds a reading still. It only listens: nothing here copies or writes a card.\n\
from machine import Pin, I2C, ADC\n\
from array import array\n\
import time, framebuf\n\
\n\
SDA, SCL = 4, 5                 # screen and tag reader share these two\n\
IR = 16                         # OUT leg of the infrared receiver\n\
NEXT, OK = 14, 15               # buttons, other side to GND\n\
PROBE = 26                      # where the 47k and the 10k meet\n\
SCALE = 5.7                     # (47k + 10k) / 10k\n\
SCREEN, READER = 0x3C, 0x2C\n\
\n\
i2c = I2C(0, sda=Pin(SDA), scl=Pin(SCL), freq=400000)\n\
adc = ADC(Pin(PROBE))\n\
\n\
# ---------- screen\n\
buf = bytearray(1025)\n\
buf[0] = 0x40\n\
fb = framebuf.FrameBuffer(memoryview(buf)[1:], 128, 64, framebuf.MONO_VLSB)\n\
one = bytearray(8)\n\
glyph = framebuf.FrameBuffer(one, 8, 8, framebuf.MONO_VLSB)\n\
\n\
def cmd(*c):\n\
    i2c.writeto(SCREEN, bytes((0,) + c))\n\
\n\
def show():\n\
    cmd(0x21, 0, 127, 0x22, 0, 7)\n\
    i2c.writeto(SCREEN, buf)\n\
\n\
def big(s, x, y, k):\n\
    for ch in s:\n\
        glyph.fill(0)\n\
        glyph.text(ch, 0, 0)\n\
        for a in range(8):\n\
            for b in range(8):\n\
                if glyph.pixel(a, b):\n\
                    fb.fill_rect(x + a * k, y + b * k, k, k, 1)\n\
        x += 8 * k - (k if ch != '.' else 3 * k)\n\
\n\
# ---------- buttons and remote, caught the moment they happen\n\
gaps = array('i', [0] * 220)\n\
count = 0\n\
last = 0\n\
pressed = [0, 0]\n\
when = [0, 0]\n\
\n\
def on_ir(pin):\n\
    global count, last\n\
    now = time.ticks_us()\n\
    if count < 220:\n\
        gaps[count] = time.ticks_diff(now, last)\n\
        count += 1\n\
    last = now\n\
\n\
def on_next(pin):\n\
    now = time.ticks_ms()\n\
    if time.ticks_diff(now, when[0]) > 200:\n\
        pressed[0] = 1\n\
        when[0] = now\n\
\n\
def on_ok(pin):\n\
    now = time.ticks_ms()\n\
    if time.ticks_diff(now, when[1]) > 200:\n\
        pressed[1] = 1\n\
        when[1] = now\n\
\n\
Pin(IR, Pin.IN, Pin.PULL_UP).irq(on_ir, Pin.IRQ_FALLING | Pin.IRQ_RISING, hard=True)\n\
Pin(NEXT, Pin.IN, Pin.PULL_UP).irq(on_next, Pin.IRQ_FALLING, hard=True)\n\
Pin(OK, Pin.IN, Pin.PULL_UP).irq(on_ok, Pin.IRQ_FALLING, hard=True)\n\
\n\
# ---------- remotes\n\
NAMES = {\n\
    ('NEC', 4): {8: 'Power', 2: 'Volume up', 3: 'Volume down', 9: 'Mute', 0: 'Channel up'},\n\
    ('Samsung', 7): {2: 'Power', 7: 'Volume up', 11: 'Volume down', 15: 'Mute', 18: 'Channel up'},\n\
    ('Sony', 1): {21: 'Power', 18: 'Volume up', 19: 'Volume down', 20: 'Mute', 16: 'Channel up'},\n\
}\n\
\n\
def near(a, b):\n\
    return abs(a - b) < b * 0.35\n\
\n\
def decode(p):\n\
    # p is flash, gap, flash, gap ... in microseconds\n\
    n = len(p)\n\
    if n == 3 and near(p[0], 9000) and near(p[1], 2250):\n\
        return ('again', 0, 0)\n\
    if n >= 67 and near(p[1], 4500) and (near(p[0], 9000) or near(p[0], 4500)):\n\
        v = 0\n\
        for i in range(32):\n\
            if p[3 + i * 2] > 1100:\n\
                v |= 1 << i\n\
        a, b, c, d = v & 255, v >> 8 & 255, v >> 16 & 255, v >> 24 & 255\n\
        if c ^ d != 255:\n\
            return ('garbled', 0, n)\n\
        if p[0] < 6500:\n\
            return ('Samsung', a, c)\n\
        return ('NEC', a if a ^ b == 255 else a | b << 8, c)\n\
    if n == 25 and near(p[0], 2400) and near(p[1], 600):\n\
        v = 0\n\
        for i in range(12):\n\
            if p[2 + i * 2] > 900:\n\
                v |= 1 << i\n\
        return ('Sony', v >> 7, v & 127)\n\
    if n < 6:\n\
        return None\n\
    return ('unknown', 0, n)\n\
\n\
def heard():\n\
    # splits what came in into frames wherever there is a long gap\n\
    global count\n\
    if not count or time.ticks_diff(time.ticks_us(), last) < 12000:\n\
        return []\n\
    all_ = list(gaps[:count])\n\
    count = 0\n\
    out, f = [], []\n\
    for g in all_[1:]:\n\
        if g > 12000:\n\
            out.append(f)\n\
            f = []\n\
        else:\n\
            f.append(g)\n\
    out.append(f)\n\
    return [d for d in map(decode, out) if d]\n\
\n\
# ---------- tags, through the MFRC522 reader chip\n\
def rd(reg):\n\
    return i2c.readfrom_mem(READER, reg, 1)[0]\n\
\n\
def wr(reg, v):\n\
    i2c.writeto_mem(READER, reg, bytes((v,)))\n\
\n\
def crc(d):\n\
    c = 0x6363\n\
    for b in d:\n\
        b ^= c & 255\n\
        b ^= b << 4 & 255\n\
        c = (c >> 8) ^ (b << 8) ^ (b << 3) ^ (b >> 4)\n\
        c &= 0xFFFF\n\
    return bytes(d) + bytes((c & 255, c >> 8))\n\
\n\
def reader_start():\n\
    wr(0x01, 0x0F)\n\
    time.sleep_ms(50)\n\
    for reg, v in ((0x2A, 0x80), (0x2B, 0xA9), (0x2C, 0), (0x2D, 200), (0x15, 0x40), (0x11, 0x3D)):\n\
        wr(reg, v)\n\
\n\
def talk(d, bits=0):\n\
    wr(0x01, 0)\n\
    wr(0x04, 0x7F)\n\
    wr(0x0A, 0x80)\n\
    i2c.writeto_mem(READER, 0x09, bytes(d))\n\
    wr(0x01, 0x0C)\n\
    wr(0x0D, 0x80 | bits)\n\
    t = time.ticks_ms()\n\
    while True:\n\
        q = rd(0x04)\n\
        if q & 0x31 or time.ticks_diff(time.ticks_ms(), t) > 30:\n\
            break\n\
    wr(0x0D, bits)\n\
    if not q & 0x30 or rd(0x06) & 0x1B:\n\
        return None\n\
    n = rd(0x0A)\n\
    return i2c.readfrom_mem(READER, 0x09, n) if n else None\n\
\n\
WEB = ('', 'http://www.', 'https://www.', 'http://', 'https://')\n\
\n\
def ndef(m):\n\
    # finds the first link or note on the sticker\n\
    i = 0\n\
    while i < len(m) - 1 and m[i] != 3:\n\
        if m[i] == 0xFE:\n\
            return None\n\
        i += 1 if m[i] == 0 else 2 + m[i + 1]\n\
    if i + 4 > len(m):\n\
        return None\n\
    n = m[i + 1]\n\
    r = m[i + 2:i + 2 + n] if n < 255 else m[i + 4:i + 4 + (m[i + 2] << 8 | m[i + 3])]\n\
    if len(r) < 4 or not r[0] & 0x10:\n\
        return None\n\
    k, p = r[3:3 + r[1]], r[3 + r[1]:3 + r[1] + r[2]]\n\
    if k == b'U':\n\
        return 'Link', (WEB[p[0]] if p[0] < 5 else '') + p[1:].decode()\n\
    if k == b'T':\n\
        return 'Note', p[1 + (p[0] & 63):].decode()\n\
    return 'Data', k.decode()\n\
\n\
def tag():\n\
    # returns (what it is, first line, text), or None with no tag there\n\
    wr(0x14, rd(0x14) | 3)\n\
    try:\n\
        time.sleep_ms(6)\n\
        if not talk((0x26,), 7):\n\
            return None\n\
        uid, sak = b'', 0\n\
        for step in (0x93, 0x95, 0x97):\n\
            a = talk((step, 0x20))\n\
            if not a or len(a) != 5 or a[0] ^ a[1] ^ a[2] ^ a[3] ^ a[4]:\n\
                return None\n\
            s = talk(crc(bytes((step, 0x70)) + a))\n\
            if not s:\n\
                return None\n\
            sak = s[0]\n\
            uid += a[1:4] if a[0] == 0x88 else a[:4]\n\
            if not sak & 4:\n\
                break\n\
        if sak & 0x20:\n\
            return 'Bank or ID card', 'Left alone', ''\n\
        if sak & 0x18:\n\
            return 'Access card', 'Left alone', ''\n\
        m = b''\n\
        size = 48\n\
        page = 3\n\
        while len(m) < size:\n\
            r = talk(crc((0x30, page)))\n\
            if not r or len(r) < 16:\n\
                return None\n\
            if page == 3:\n\
                size = 4 + r[2] * 8\n\
            m += r[:16]\n\
            page += 4\n\
            if 0xFE in r[:16]:\n\
                break\n\
        got = ndef(m[4:])\n\
        kind = 'Sticker, %d bytes' % (size - 4)\n\
        return (kind,) + (got or ('Empty', 'ID ' + ''.join('%02X' % b for b in uid)))\n\
    finally:\n\
        wr(0x14, rd(0x14) & 0xFC)\n\
\n\
# ---------- pin test\n\
FULL = 3.3 * SCALE\n\
\n\
def sample():\n\
    # 100 quick looks at the pin\n\
    lo, hi, flips, was = 65535, 0, 0, 0\n\
    up, down, tot = int(2.0 / FULL * 65535), int(0.8 / FULL * 65535), 0\n\
    for _ in range(100):\n\
        v = adc.read_u16()\n\
        tot += v\n\
        if v > hi: hi = v\n\
        if v < lo: lo = v\n\
        s = 1 if v > up else -1 if v < down else 0\n\
        if s and was and s != was:\n\
            flips += 1\n\
        if s:\n\
            was = s\n\
        time.sleep_us(90)\n\
    k = FULL / 65535\n\
    return tot / 100 * k, hi * k, flips, was\n\
\n\
# ---------- pages\n\
PAGES = ('REMOTE', 'TAG', 'PIN')\n\
page = 0\n\
held = False\n\
drawn = None\n\
\n\
def title():\n\
    fb.fill_rect(0, 0, 128, 11, 1)\n\
    fb.text(PAGES[page], 2, 2, 0)\n\
    fb.text('HELD' if held else '%d/3' % (page + 1), 94, 2, 0)\n\
\n\
def draw(key, body):\n\
    # only sends the picture when something changed\n\
    global drawn\n\
    if (page, key) == drawn:\n\
        return\n\
    drawn = (page, key)\n\
    fb.fill(0)\n\
    title()\n\
    body()\n\
    show()\n\
\n\
def lines(*t):\n\
    def f():\n\
        for i, s in enumerate(t):\n\
            fb.text(s, 0, 16 + i * 12, 1)\n\
    draw(t, f)\n\
\n\
def wrap(s):\n\
    return [s[i:i + 16] for i in range(0, 32, 16)]\n\
\n\
found = i2c.scan()\n\
print('On the bus:', ' '.join(hex(a) for a in found) or 'nothing')\n\
if SCREEN not in found:\n\
    print('No screen at 0x3c. Check its four wires.')\n\
    raise SystemExit\n\
cmd(0xAE, 0x20, 0, 0x40, 0xA1, 0xC8, 0xA8, 63, 0xD3, 0, 0xDA, 0x12, 0xD5, 0x80,\n\
    0xD9, 0xF1, 0xDB, 0x40, 0x81, 0x7F, 0xA4, 0xA6, 0x8D, 0x14, 0xAF)\n\
reader = READER in found\n\
if reader:\n\
    reader_start()\n\
else:\n\
    print('No tag reader at 0x2c. Check its four wires.')\n\
\n\
key = None\n\
times = 0\n\
card = None\n\
state = 0\n\
turns = []\n\
while True:\n\
    if pressed[0]:\n\
        pressed[0] = 0\n\
        page = (page + 1) % 3\n\
        held = False\n\
        key = card = None\n\
        state = 0\n\
        turns = []\n\
    if pressed[1]:\n\
        pressed[1] = 0\n\
        held = not held\n\
        title()\n\
        show()\n\
    now = time.ticks_ms()\n\
    new = heard()\n\
\n\
    if page == 0:\n\
        for d in new:\n\
            if held:\n\
                continue\n\
            if d[0] == 'again' or d == key:\n\
                times += 1\n\
            else:\n\
                key, times = d, 1\n\
                print('Remote:', *d)\n\
        if not key:\n\
            lines('Point a remote', 'at it and press', 'a key.')\n\
        elif key[0] in ('unknown', 'garbled'):\n\
            lines('Not one I know', '%d flashes' % (key[2] // 2 + 1), key[0])\n\
        else:\n\
            name = NAMES.get(key[:2], {}).get(key[2], 'Key %d' % key[2])\n\
            lines(name, key[0] + ' code', 'TV %d  key %d' % key[1:], 'Seen %d' % times)\n\
\n\
    elif page == 1:\n\
        if not reader:\n\
            lines('No reader found', 'Check its wires')\n\
        elif not held:\n\
            c = tag()\n\
            if c and c != card:\n\
                print('Tag:', *c)\n\
                card = c\n\
            if card:\n\
                lines(card[0], card[1], *wrap(card[2]))\n\
            else:\n\
                lines('Hold a tag on', 'the reader.')\n\
            time.sleep_ms(120)\n\
\n\
    elif not held:\n\
        mean, top, flips, s = sample()\n\
        if s and state and s != state:\n\
            turns.append(now)\n\
        if s:\n\
            state = s\n\
        while turns and time.ticks_diff(now, turns[0]) > 2000:\n\
            turns.pop(0)\n\
        if flips > 3:\n\
            word, v = 'CHANGING FAST', top\n\
        elif len(turns) > 1:\n\
            word, v = 'BLINKING %d/s' % round(len(turns) / 4), top\n\
        else:\n\
            v = mean\n\
            word = 'HIGH' if v > 2 else 'LOW' if v < 0.8 else 'IN BETWEEN'\n\
        v = 0 if v < 0.04 else round(v, 1 if v >= 10 else 2)\n\
        text = ('%.1f' if v >= 10 else '%.2f') % v\n\
        def body():\n\
            big(text, 2, 17, 3)\n\
            fb.text('V', 116, 33, 1)\n\
            fb.text(word, 2, 46, 1)\n\
            fb.rect(0, 57, 128, 7, 1)\n\
            fb.fill_rect(0, 57, min(128, int(v / FULL * 128)), 7, 1)\n\
        draw((text, word), body)\n\
        time.sleep_ms(40)\n\
    time.sleep_ms(20)\n\
";
