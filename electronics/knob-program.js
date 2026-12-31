// The program the smart knob runs, the same file you would put on a real Pico.
export const MAIN = "# A dial with a motor inside, for a Raspberry Pi Pico. The motor makes the clicks, the springs and the end stops.\n\
# The same file runs on a real Pico with MicroPython, saved as main.py.\n\
from machine import Pin, SPI, I2C, PWM\n\
import framebuf, math, random, time\n\
\n\
# Which Pico pin each wire goes to\n\
IN1, IN2, IN3, EN = 10, 11, 12, 13\n\
SDA, SCL = 4, 5\n\
CLK, DIN, CS = 18, 19, 17\n\
DC, RST, BL = 20, 21, 22\n\
A, B = 6, 7\n\
\n\
SUPPLY = 12.0      # volts from the plug\n\
MAX = 5.0          # the most the motor is ever given\n\
POLES = 7          # pairs of magnets in this motor, from its page\n\
\n\
# Each feel: name, clicks in a full turn, how hard a click is in volts, lowest and highest number\n\
FEELS = (\n\
    ('CLICKS', 24, 3.0, None, None),\n\
    ('VOLUME', 60, 1.6, 0, 100),\n\
    ('SWITCH', 6, 4.5, 0, 1),\n\
    ('SPRING', 0, 0, None, None),\n\
    ('SMOOTH', 0, 0, None, None),\n\
    ('SAFE', 36, 1.8, None, None),\n\
)\n\
\n\
# ---------- the round screen\n\
spi = SPI(0, baudrate=24000000, sck=Pin(CLK), mosi=Pin(DIN))\n\
cs, dc = Pin(CS, Pin.OUT, value=1), Pin(DC, Pin.OUT, value=0)\n\
rst, light = Pin(RST, Pin.OUT, value=1), Pin(BL, Pin.OUT, value=0)\n\
work = bytearray(240 * 20 * 2)\n\
view = memoryview(work)\n\
\n\
def send(cmd, data=b''):\n\
    cs(0); dc(0); spi.write(bytes((cmd,)))\n\
    if data:\n\
        dc(1); spi.write(data)\n\
    cs(1)\n\
\n\
def push(x, y, w, h):\n\
    send(0x2A, bytes((0, x, 0, x + w - 1)))\n\
    send(0x2B, bytes((0, y, 0, y + h - 1)))\n\
    send(0x2C, view[:w * h * 2])\n\
\n\
def rgb(r, g, b):\n\
    v = (r & 0xF8) << 8 | (g & 0xFC) << 3 | b >> 3\n\
    return (v & 255) << 8 | v >> 8     # the screen wants the high byte first\n\
\n\
def sheet(w, h, c):\n\
    fb = framebuf.FrameBuffer(work, w, h, framebuf.RGB565)\n\
    fb.fill(c)\n\
    return fb\n\
\n\
INK, PAPER, DIM = rgb(238, 232, 213), rgb(14, 17, 22), rgb(74, 80, 88)\n\
GOLD, GREEN, RED = rgb(240, 180, 41), rgb(92, 200, 112), rgb(226, 74, 51)\n\
\n\
# Start-up settings for this screen's GC9A01 chip: each word is a command, then its values\n\
SETUP = '''EF EB14 FE EF EB14 8440 85FF 86FF 87FF 880A 8921 8A00 8B80 8C01 8D01 8EFF 8FFF B60000 3648 3A05\n\
9008080808 BD06 BC00 FF600104 C313 C413 C922 BE11 E1100E DF210C02 F045090808262A F143707236376F\n\
F245090808262A F343707236376F ED1B0B AE77 CD63 700707040E0F09070803 E834 62180D71ED7070180F71EF7070\n\
63181171F17070181371F37070 642829F101F10007 663C00CD67454510000000 67003C0000000154103298\n\
7410858000004E00 983E07 35 21'''\n\
\n\
rst(0); time.sleep_ms(20); rst(1); time.sleep_ms(120)\n\
for word in SETUP.split():\n\
    word = bytes(int(word[i:i + 2], 16) for i in range(0, len(word), 2))\n\
    send(word[0], word[1:])\n\
send(0x11); time.sleep_ms(120)          # wake up\n\
\n\
def block(x, y, w, h, c):\n\
    rows = min(h, len(work) // (w * 2))\n\
    sheet(w, rows, c)\n\
    while h > 0:\n\
        n = min(rows, h)\n\
        push(x, y, w, n)\n\
        y += n\n\
        h -= n\n\
\n\
def words(s, y, c, big=1):\n\
    \"\"\"One line of small letters in the middle of the screen.\"\"\"\n\
    n = len(s)\n\
    dots = bytearray(n * 8)\n\
    framebuf.FrameBuffer(dots, n * 8, 8, framebuf.MONO_HLSB).text(s, 0, 0, 1)\n\
    fb = sheet(n * 8 * big, 8 * big, PAPER)\n\
    for row in range(8):\n\
        for i in range(n):\n\
            bits = dots[row * n + i]\n\
            for b in range(8):\n\
                if bits & (128 >> b):\n\
                    fb.fill_rect((i * 8 + b) * big, row * big, big, big, c)\n\
    push(120 - n * 4 * big, y, n * 8 * big, 8 * big)\n\
\n\
# Big characters made of seven bars: top, top right, low right, bottom, low left, top left, middle\n\
BARS = {'0': 63, '1': 6, '2': 91, '3': 79, '4': 102, '5': 109, '6': 125, '7': 7, '8': 127, '9': 111,\n\
        '-': 64, 'O': 63, 'F': 113, 'N': 55, 'P': 115, 'E': 121, ' ': 0}\n\
PLACE = ((5, 0, 26, 7), (29, 5, 7, 25), (29, 34, 7, 25), (5, 57, 26, 7), (0, 34, 7, 25), (0, 5, 7, 25), (5, 28, 26, 7))\n\
\n\
def big(ch, x, c):\n\
    fb = sheet(44, 64, PAPER)\n\
    bits = BARS.get(ch, 0)\n\
    for i in range(7):\n\
        if bits >> i & 1:\n\
            fb.fill_rect(4 + PLACE[i][0], PLACE[i][1], PLACE[i][2], PLACE[i][3], c)\n\
    push(x, 84, 44, 64)\n\
\n\
def message(a, b, c):\n\
    block(0, 70, 240, 110, PAPER)\n\
    words(a, 96, c, 2)\n\
    words(b, 126, INK)\n\
\n\
# ---------- the motor\n\
i2c = I2C(0, sda=Pin(SDA), scl=Pin(SCL), freq=400000)\n\
enable = Pin(EN, Pin.OUT, value=0)\n\
coils = [PWM(Pin(n)) for n in (IN1, IN2, IN3)]\n\
for c in coils:\n\
    c.freq(25000)          # too high to hear\n\
one, two, three = coils\n\
WAVE = [int(1024 * math.sin(i * math.pi / 128)) for i in range(256)]\n\
UNIT = int(65535 / SUPPLY)\n\
\n\
def aim(volts, a):\n\
    \"\"\"Point the motor's magnetism at angle a, 256 to a turn of the magnets.\"\"\"\n\
    k = int(volts * UNIT)\n\
    one.duty_u16(32768 + (k * WAVE[a & 255] >> 10))\n\
    two.duty_u16(32768 + (k * WAVE[a + 171 & 255] >> 10))\n\
    three.duty_u16(32768 + (k * WAVE[a + 85 & 255] >> 10))\n\
\n\
two_bytes = bytearray(2)\n\
def angle():\n\
    \"\"\"Where the dial points, 4096 to a full turn.\"\"\"\n\
    i2c.readfrom_mem_into(0x36, 0x0C, two_bytes)\n\
    return (two_bytes[0] & 15) << 8 | two_bytes[1]\n\
\n\
def apart(a, b):\n\
    return (a - b + 2048 & 4095) - 2048\n\
\n\
block(0, 0, 240, 240, PAPER)\n\
send(0x29); light(1)\n\
message('HANDS OFF', 'finding the motor', GOLD)\n\
\n\
try:\n\
    zero = angle()\n\
except OSError:\n\
    message('NO SENSOR', 'check SDA and SCL', RED)\n\
    print('No answer from the angle sensor. Check its four wires.')\n\
    raise SystemExit\n\
\n\
# Swing the magnetism round once. The dial should follow by a seventh of a turn, and which way it\n\
# goes says how the three motor wires are plugged in, so any order works.\n\
# A hand on the dial spoils it, so it tries three times.\n\
enable(1)\n\
for go in range(3):\n\
    for i in range(30):\n\
        aim(i / 10, 0); time.sleep_ms(8)\n\
    time.sleep_ms(250)\n\
    zero = angle()\n\
    for i in range(0, 257, 4):\n\
        aim(3, i); time.sleep_ms(6)\n\
    time.sleep_ms(120)\n\
    moved = apart(angle(), zero)\n\
    if 480 < abs(moved) < 690:\n\
        break\n\
    message('LET GO', 'trying again', GOLD)\n\
aim(0, 0)\n\
if abs(moved) < 300:\n\
    enable(0)\n\
    message('NO TURN', 'check the 12 volts', RED)\n\
    print('The dial did not turn. Check the 12 V plug, EN and the three motor wires.')\n\
    raise SystemExit\n\
if not 480 < abs(moved) < 690:\n\
    enable(0)\n\
    message('BAD TURN', 'check POLES', RED)\n\
    print('The dial turned', moved, 'steps. It should be', 4096 // POLES)\n\
    raise SystemExit\n\
WAY = 1 if moved > 0 else -1\n\
QUARTER = 64 * WAY\n\
last = count = angle()\n\
\n\
# ---------- what the dial feels like\n\
feel = 0\n\
kept = [0] * len(FEELS)     # where each feel was left\n\
home = count\n\
secret, found, since = [], 0, 0\n\
going = False\n\
goal = 0\n\
\n\
def new_secret():\n\
    global secret, found\n\
    found = 0\n\
    secret = [random.randrange(4, 33) for _ in range(3)]\n\
\n\
def ring():\n\
    \"\"\"Marks round the edge, one for each click.\"\"\"\n\
    name, clicks, hard, low, high = FEELS[feel]\n\
    block(0, 0, 240, 30, PAPER); block(0, 210, 240, 30, PAPER)\n\
    block(0, 30, 30, 180, PAPER); block(210, 30, 30, 180, PAPER)\n\
    n = clicks if low is None else 11 if high > 9 else 2\n\
    for i in range(n or 4):\n\
        x, y = spot(i / (n or 4) * 360 if low is None else -135 + 270 * i / (n - 1), 113)\n\
        sheet(5, 5, DIM); push(x - 2, y - 2, 5, 5)\n\
\n\
def spot(deg, r):\n\
    a = deg * math.pi / 180\n\
    return 120 + int(r * math.sin(a)), 120 - int(r * math.cos(a))\n\
\n\
def lamps():\n\
    for i in range(3):\n\
        sheet(14, 14, GREEN if i < found else DIM); push(89 + i * 24, 186, 14, 14)\n\
\n\
def start(n):\n\
    global feel, home, shown, dot, going, since\n\
    aim(0, 0)\n\
    feel = n\n\
    home = count - kept[n]\n\
    going = False\n\
    block(30, 30, 180, 180, PAPER)\n\
    words(FEELS[n][0], 50, GOLD, 2)\n\
    ring()\n\
    if FEELS[n][0] == 'SAFE':\n\
        new_secret(); lamps()\n\
    else:\n\
        words(('B: back to 0', 'B: turn down', 'B: switch off', 'B: middle', 'B: back to 0')[n], 188, DIM)\n\
    shown = dot = None\n\
    since = time.ticks_ms()\n\
\n\
shown = dot = None\n\
def draw(number, text, turn):\n\
    \"\"\"At most one small piece each time round, so the motor never waits long.\"\"\"\n\
    global shown, dot\n\
    if text != shown:\n\
        if shown is None or len(shown) != len(text):\n\
            shown = ' ' * len(text)\n\
            block(30, 84, 180, 64, PAPER)\n\
            return\n\
        x = 120 - len(text) * 22\n\
        for i in range(len(text)):\n\
            if text[i] != shown[i]:\n\
                big(text[i], x + i * 44, GREEN if text in ('ON', 'OPEN') else INK)\n\
                shown = shown[:i] + text[i] + shown[i + 1:]\n\
                return\n\
    to = spot(turn, 99)\n\
    if to != dot:\n\
        if dot:\n\
            sheet(12, 12, PAPER); push(dot[0] - 6, dot[1] - 6, 12, 12)\n\
        sheet(12, 12, GOLD); push(to[0] - 6, to[1] - 6, 12, 12)\n\
        dot = to\n\
\n\
a_pin, b_pin = Pin(A, Pin.IN, Pin.PULL_UP), Pin(B, Pin.IN, Pin.PULL_UP)\n\
a_was = b_was = 1\n\
quiet = told = tired = loops = 0\n\
said = None\n\
speed = 0.0\n\
started = before = time.ticks_us()\n\
start(0)\n\
print('Ready.', 'Forwards' if WAY > 0 else 'Backwards', 'motor wires, which is fine')\n\
\n\
while True:\n\
    # where is the dial, and how fast is it going\n\
    now = time.ticks_us()\n\
    gap = max(100, time.ticks_diff(now, before)); before = now\n\
    at = angle()\n\
    step = apart(at, last); last = at\n\
    count += step\n\
    speed += (step * 1000 / gap - speed) * 0.2\n\
    pos = count - home\n\
    ms = time.ticks_ms()\n\
\n\
    # how hard to push, in volts\n\
    name, clicks, hard, low, high = FEELS[feel]\n\
    drag = 0.12                # a little drag stops it ringing like a bell\n\
    if clicks:\n\
        number = (pos * clicks + 2048) >> 12\n\
        if name == 'SAFE' and found < 3 and number % 36 == secret[found]:\n\
            hard = 3.6         # the one that feels heavier\n\
        if low is not None and pos * clicks < low * 4096:\n\
            number = low\n\
            volts = (low * 4096 / clicks - pos) * 0.09\n\
            drag = 0.9\n\
        elif low is not None and pos * clicks > high * 4096:\n\
            number = high\n\
            volts = (high * 4096 / clicks - pos) * 0.09\n\
            drag = 0.9\n\
        else:\n\
            volts = -hard * WAVE[(pos * clicks >> 4) & 255] / 1024\n\
    elif name == 'SPRING':\n\
        number = max(-100, min(100, round(pos * 100 / 1024)))\n\
        volts = -pos * 0.0045\n\
        drag = 0.25\n\
    else:\n\
        number = pos * 360 // 4096 % 360\n\
        volts = 0\n\
    if going:                  # B was pressed: the motor turns the dial back by itself\n\
        goal -= max(-8 * gap / 1000, min(8 * gap / 1000, goal))\n\
        volts = max(-3, min(3, (goal - pos) * 0.03))\n\
        if (goal == 0 and abs(pos) < 20) or time.ticks_diff(ms, quiet) > 4000:\n\
            going = False\n\
    volts -= speed * drag\n\
    # a motor held hard gets hot, so ease off after three seconds\n\
    if abs(volts) < 3.5:\n\
        tired = ms\n\
    top = MAX if time.ticks_diff(ms, tired) < 3000 else 2.5\n\
    volts = max(-top, min(top, volts))\n\
    aim(volts, (WAY * POLES * (count - zero) >> 4) + QUARTER)\n\
\n\
    # the safe opens after a second on each secret number\n\
    if name == 'SAFE' and found < 3:\n\
        if number % 36 != secret[found] or abs(speed) > 0.3:\n\
            since = ms\n\
        elif time.ticks_diff(ms, since) > 1000:\n\
            found += 1\n\
            since = ms\n\
            print('Found number', found)\n\
            for i in range(24):\n\
                aim(2.5, (WAY * POLES * (count - zero) >> 4) + (QUARTER if i & 1 else -QUARTER)); time.sleep_ms(6)\n\
            lamps()\n\
\n\
    # the buttons\n\
    a, b = a_pin(), b_pin()\n\
    if time.ticks_diff(ms, quiet) > 150:\n\
        if a_was and not a:\n\
            quiet = ms\n\
            kept[feel] = 0 if not clicks else number * 4096 // clicks\n\
            start((feel + 1) % len(FEELS))\n\
            before = time.ticks_us()\n\
            continue\n\
        if b_was and not b:\n\
            quiet = ms\n\
            if name == 'SAFE':\n\
                new_secret(); lamps()\n\
            else:\n\
                going, goal = True, pos\n\
    a_was, b_was = a, b\n\
\n\
    # the picture, and a line for a computer to read\n\
    if name == 'SWITCH':\n\
        text = 'ON' if number else 'OFF'\n\
    elif name == 'SAFE':\n\
        text = 'OPEN' if found == 3 else str(number % 36)\n\
    else:\n\
        text = str(number)\n\
    draw(number, text, pos * 360 / 4096 if low is None else -135 + 270 * (number - low) / (high - low))\n\
    if (name, text) != said and time.ticks_diff(ms, told) > 60:\n\
        said, told = (name, text), ms\n\
        print(name, text)\n\
    loops += 1\n\
    if loops == 2000:\n\
        rate = int(2000000000 / time.ticks_diff(now, started))\n\
        print('The motor is steered', rate, 'times a second.', '' if rate > 500 else 'That is slow, so clicks will feel soft.')\n\
    time.sleep_us(20)\n\
";
