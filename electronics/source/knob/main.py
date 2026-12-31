# A dial with a motor inside, for a Raspberry Pi Pico. The motor makes the clicks, the springs and the end stops.
# The same file runs on a real Pico with MicroPython, saved as main.py.
from machine import Pin, SPI, I2C, PWM
import framebuf, math, random, time

# Which Pico pin each wire goes to
IN1, IN2, IN3, EN = 10, 11, 12, 13
SDA, SCL = 4, 5
CLK, DIN, CS = 18, 19, 17
DC, RST, BL = 20, 21, 22
A, B = 6, 7

SUPPLY = 12.0      # volts from the plug
MAX = 5.0          # the most the motor is ever given
POLES = 7          # pairs of magnets in this motor, from its page

# Each feel: name, clicks in a full turn, how hard a click is in volts, lowest and highest number
FEELS = (
    ('CLICKS', 24, 3.0, None, None),
    ('VOLUME', 60, 1.6, 0, 100),
    ('SWITCH', 6, 4.5, 0, 1),
    ('SPRING', 0, 0, None, None),
    ('SMOOTH', 0, 0, None, None),
    ('SAFE', 36, 1.8, None, None),
)

# ---------- the round screen
spi = SPI(0, baudrate=24000000, sck=Pin(CLK), mosi=Pin(DIN))
cs, dc = Pin(CS, Pin.OUT, value=1), Pin(DC, Pin.OUT, value=0)
rst, light = Pin(RST, Pin.OUT, value=1), Pin(BL, Pin.OUT, value=0)
work = bytearray(240 * 20 * 2)
view = memoryview(work)

def send(cmd, data=b''):
    cs(0); dc(0); spi.write(bytes((cmd,)))
    if data:
        dc(1); spi.write(data)
    cs(1)

def push(x, y, w, h):
    send(0x2A, bytes((0, x, 0, x + w - 1)))
    send(0x2B, bytes((0, y, 0, y + h - 1)))
    send(0x2C, view[:w * h * 2])

def rgb(r, g, b):
    v = (r & 0xF8) << 8 | (g & 0xFC) << 3 | b >> 3
    return (v & 255) << 8 | v >> 8     # the screen wants the high byte first

def sheet(w, h, c):
    fb = framebuf.FrameBuffer(work, w, h, framebuf.RGB565)
    fb.fill(c)
    return fb

INK, PAPER, DIM = rgb(238, 232, 213), rgb(14, 17, 22), rgb(74, 80, 88)
GOLD, GREEN, RED = rgb(240, 180, 41), rgb(92, 200, 112), rgb(226, 74, 51)

# Start-up settings for this screen's GC9A01 chip: each word is a command, then its values
SETUP = '''EF EB14 FE EF EB14 8440 85FF 86FF 87FF 880A 8921 8A00 8B80 8C01 8D01 8EFF 8FFF B60000 3648 3A05
9008080808 BD06 BC00 FF600104 C313 C413 C922 BE11 E1100E DF210C02 F045090808262A F143707236376F
F245090808262A F343707236376F ED1B0B AE77 CD63 700707040E0F09070803 E834 62180D71ED7070180F71EF7070
63181171F17070181371F37070 642829F101F10007 663C00CD67454510000000 67003C0000000154103298
7410858000004E00 983E07 35 21'''

rst(0); time.sleep_ms(20); rst(1); time.sleep_ms(120)
for word in SETUP.split():
    word = bytes(int(word[i:i + 2], 16) for i in range(0, len(word), 2))
    send(word[0], word[1:])
send(0x11); time.sleep_ms(120)          # wake up

def block(x, y, w, h, c):
    rows = min(h, len(work) // (w * 2))
    sheet(w, rows, c)
    while h > 0:
        n = min(rows, h)
        push(x, y, w, n)
        y += n
        h -= n

def words(s, y, c, big=1):
    """One line of small letters in the middle of the screen."""
    n = len(s)
    dots = bytearray(n * 8)
    framebuf.FrameBuffer(dots, n * 8, 8, framebuf.MONO_HLSB).text(s, 0, 0, 1)
    fb = sheet(n * 8 * big, 8 * big, PAPER)
    for row in range(8):
        for i in range(n):
            bits = dots[row * n + i]
            for b in range(8):
                if bits & (128 >> b):
                    fb.fill_rect((i * 8 + b) * big, row * big, big, big, c)
    push(120 - n * 4 * big, y, n * 8 * big, 8 * big)

# Big characters made of seven bars: top, top right, low right, bottom, low left, top left, middle
BARS = {'0': 63, '1': 6, '2': 91, '3': 79, '4': 102, '5': 109, '6': 125, '7': 7, '8': 127, '9': 111,
        '-': 64, 'O': 63, 'F': 113, 'N': 55, 'P': 115, 'E': 121, ' ': 0}
PLACE = ((5, 0, 26, 7), (29, 5, 7, 25), (29, 34, 7, 25), (5, 57, 26, 7), (0, 34, 7, 25), (0, 5, 7, 25), (5, 28, 26, 7))

def big(ch, x, c):
    fb = sheet(44, 64, PAPER)
    bits = BARS.get(ch, 0)
    for i in range(7):
        if bits >> i & 1:
            fb.fill_rect(4 + PLACE[i][0], PLACE[i][1], PLACE[i][2], PLACE[i][3], c)
    push(x, 84, 44, 64)

def message(a, b, c):
    block(0, 70, 240, 110, PAPER)
    words(a, 96, c, 2)
    words(b, 126, INK)

# ---------- the motor
i2c = I2C(0, sda=Pin(SDA), scl=Pin(SCL), freq=400000)
enable = Pin(EN, Pin.OUT, value=0)
coils = [PWM(Pin(n)) for n in (IN1, IN2, IN3)]
for c in coils:
    c.freq(25000)          # too high to hear
one, two, three = coils
WAVE = [int(1024 * math.sin(i * math.pi / 128)) for i in range(256)]
UNIT = int(65535 / SUPPLY)

def aim(volts, a):
    """Point the motor's magnetism at angle a, 256 to a turn of the magnets."""
    k = int(volts * UNIT)
    one.duty_u16(32768 + (k * WAVE[a & 255] >> 10))
    two.duty_u16(32768 + (k * WAVE[a + 171 & 255] >> 10))
    three.duty_u16(32768 + (k * WAVE[a + 85 & 255] >> 10))

two_bytes = bytearray(2)
def angle():
    """Where the dial points, 4096 to a full turn."""
    i2c.readfrom_mem_into(0x36, 0x0C, two_bytes)
    return (two_bytes[0] & 15) << 8 | two_bytes[1]

def apart(a, b):
    return (a - b + 2048 & 4095) - 2048

block(0, 0, 240, 240, PAPER)
send(0x29); light(1)
message('HANDS OFF', 'finding the motor', GOLD)

try:
    zero = angle()
except OSError:
    message('NO SENSOR', 'check SDA and SCL', RED)
    print('No answer from the angle sensor. Check its four wires.')
    raise SystemExit

# Swing the magnetism round once. The dial should follow by a seventh of a turn, and which way it
# goes says how the three motor wires are plugged in, so any order works.
# A hand on the dial spoils it, so it tries three times.
enable(1)
for go in range(3):
    for i in range(30):
        aim(i / 10, 0); time.sleep_ms(8)
    time.sleep_ms(250)
    zero = angle()
    for i in range(0, 257, 4):
        aim(3, i); time.sleep_ms(6)
    time.sleep_ms(120)
    moved = apart(angle(), zero)
    if 480 < abs(moved) < 690:
        break
    message('LET GO', 'trying again', GOLD)
aim(0, 0)
if abs(moved) < 300:
    enable(0)
    message('NO TURN', 'check the 12 volts', RED)
    print('The dial did not turn. Check the 12 V plug, EN and the three motor wires.')
    raise SystemExit
if not 480 < abs(moved) < 690:
    enable(0)
    message('BAD TURN', 'check POLES', RED)
    print('The dial turned', moved, 'steps. It should be', 4096 // POLES)
    raise SystemExit
WAY = 1 if moved > 0 else -1
QUARTER = 64 * WAY
last = count = angle()

# ---------- what the dial feels like
feel = 0
kept = [0] * len(FEELS)     # where each feel was left
home = count
secret, found, since = [], 0, 0
going = False
goal = 0

def new_secret():
    global secret, found
    found = 0
    secret = [random.randrange(4, 33) for _ in range(3)]

def ring():
    """Marks round the edge, one for each click."""
    name, clicks, hard, low, high = FEELS[feel]
    block(0, 0, 240, 30, PAPER); block(0, 210, 240, 30, PAPER)
    block(0, 30, 30, 180, PAPER); block(210, 30, 30, 180, PAPER)
    n = clicks if low is None else 11 if high > 9 else 2
    for i in range(n or 4):
        x, y = spot(i / (n or 4) * 360 if low is None else -135 + 270 * i / (n - 1), 113)
        sheet(5, 5, DIM); push(x - 2, y - 2, 5, 5)

def spot(deg, r):
    a = deg * math.pi / 180
    return 120 + int(r * math.sin(a)), 120 - int(r * math.cos(a))

def lamps():
    for i in range(3):
        sheet(14, 14, GREEN if i < found else DIM); push(89 + i * 24, 186, 14, 14)

def start(n):
    global feel, home, shown, dot, going, since
    aim(0, 0)
    feel = n
    home = count - kept[n]
    going = False
    block(30, 30, 180, 180, PAPER)
    words(FEELS[n][0], 50, GOLD, 2)
    ring()
    if FEELS[n][0] == 'SAFE':
        new_secret(); lamps()
    else:
        words(('B: back to 0', 'B: turn down', 'B: switch off', 'B: middle', 'B: back to 0')[n], 188, DIM)
    shown = dot = None
    since = time.ticks_ms()

shown = dot = None
def draw(number, text, turn):
    """At most one small piece each time round, so the motor never waits long."""
    global shown, dot
    if text != shown:
        if shown is None or len(shown) != len(text):
            shown = ' ' * len(text)
            block(30, 84, 180, 64, PAPER)
            return
        x = 120 - len(text) * 22
        for i in range(len(text)):
            if text[i] != shown[i]:
                big(text[i], x + i * 44, GREEN if text in ('ON', 'OPEN') else INK)
                shown = shown[:i] + text[i] + shown[i + 1:]
                return
    to = spot(turn, 99)
    if to != dot:
        if dot:
            sheet(12, 12, PAPER); push(dot[0] - 6, dot[1] - 6, 12, 12)
        sheet(12, 12, GOLD); push(to[0] - 6, to[1] - 6, 12, 12)
        dot = to

a_pin, b_pin = Pin(A, Pin.IN, Pin.PULL_UP), Pin(B, Pin.IN, Pin.PULL_UP)
a_was = b_was = 1
quiet = told = tired = loops = 0
said = None
speed = 0.0
started = before = time.ticks_us()
start(0)
print('Ready.', 'Forwards' if WAY > 0 else 'Backwards', 'motor wires, which is fine')

while True:
    # where is the dial, and how fast is it going
    now = time.ticks_us()
    gap = max(100, time.ticks_diff(now, before)); before = now
    at = angle()
    step = apart(at, last); last = at
    count += step
    speed += (step * 1000 / gap - speed) * 0.2
    pos = count - home
    ms = time.ticks_ms()

    # how hard to push, in volts
    name, clicks, hard, low, high = FEELS[feel]
    drag = 0.12                # a little drag stops it ringing like a bell
    if clicks:
        number = (pos * clicks + 2048) >> 12
        if name == 'SAFE' and found < 3 and number % 36 == secret[found]:
            hard = 3.6         # the one that feels heavier
        if low is not None and pos * clicks < low * 4096:
            number = low
            volts = (low * 4096 / clicks - pos) * 0.09
            drag = 0.9
        elif low is not None and pos * clicks > high * 4096:
            number = high
            volts = (high * 4096 / clicks - pos) * 0.09
            drag = 0.9
        else:
            volts = -hard * WAVE[(pos * clicks >> 4) & 255] / 1024
    elif name == 'SPRING':
        number = max(-100, min(100, round(pos * 100 / 1024)))
        volts = -pos * 0.0045
        drag = 0.25
    else:
        number = pos * 360 // 4096 % 360
        volts = 0
    if going:                  # B was pressed: the motor turns the dial back by itself
        goal -= max(-8 * gap / 1000, min(8 * gap / 1000, goal))
        volts = max(-3, min(3, (goal - pos) * 0.03))
        if (goal == 0 and abs(pos) < 20) or time.ticks_diff(ms, quiet) > 4000:
            going = False
    volts -= speed * drag
    # a motor held hard gets hot, so ease off after three seconds
    if abs(volts) < 3.5:
        tired = ms
    top = MAX if time.ticks_diff(ms, tired) < 3000 else 2.5
    volts = max(-top, min(top, volts))
    aim(volts, (WAY * POLES * (count - zero) >> 4) + QUARTER)

    # the safe opens after a second on each secret number
    if name == 'SAFE' and found < 3:
        if number % 36 != secret[found] or abs(speed) > 0.3:
            since = ms
        elif time.ticks_diff(ms, since) > 1000:
            found += 1
            since = ms
            print('Found number', found)
            for i in range(24):
                aim(2.5, (WAY * POLES * (count - zero) >> 4) + (QUARTER if i & 1 else -QUARTER)); time.sleep_ms(6)
            lamps()

    # the buttons
    a, b = a_pin(), b_pin()
    if time.ticks_diff(ms, quiet) > 150:
        if a_was and not a:
            quiet = ms
            kept[feel] = 0 if not clicks else number * 4096 // clicks
            start((feel + 1) % len(FEELS))
            before = time.ticks_us()
            continue
        if b_was and not b:
            quiet = ms
            if name == 'SAFE':
                new_secret(); lamps()
            else:
                going, goal = True, pos
    a_was, b_was = a, b

    # the picture, and a line for a computer to read
    if name == 'SWITCH':
        text = 'ON' if number else 'OFF'
    elif name == 'SAFE':
        text = 'OPEN' if found == 3 else str(number % 36)
    else:
        text = str(number)
    draw(number, text, pos * 360 / 4096 if low is None else -135 + 270 * (number - low) / (high - low))
    if (name, text) != said and time.ticks_diff(ms, told) > 60:
        said, told = (name, text), ms
        print(name, text)
    loops += 1
    if loops == 2000:
        rate = int(2000000000 / time.ticks_diff(now, started))
        print('The motor is steered', rate, 'times a second.', '' if rate > 500 else 'That is slow, so clicks will feel soft.')
    time.sleep_us(20)
