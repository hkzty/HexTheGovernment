// The program this build runs, the same file you would put on a real Pico.
export const MAIN = "# A robot arm that copies you. Turn three dials by hand and the big arm follows.\n\
# It can record what you did and do it again, over and over.\n\
# The same file runs on a real Pico with MicroPython, saved as main.py.\n\
# Button A: start or stop recording. Button B: play it back, or stop.\n\
from machine import Pin, PWM, ADC, I2C\n\
import framebuf, time\n\
\n\
# Which Pico pin each wire goes to.\n\
TURN, LIFT, CLAW = 10, 11, 12                   # the arm's three servos\n\
TURN_DIAL, LIFT_DIAL, CLAW_DIAL = 26, 27, 28    # the three dials you move\n\
SDA, SCL = 4, 5\n\
A, B = 14, 15\n\
\n\
# How far each servo may go, in degrees. Keep it inside what your arm can reach without hitting anything.\n\
LIMITS = [(0, 180), (33, 150), (90, 150)]\n\
SPEED = 200        # the fastest a joint may move, in degrees a second. Lower is gentler\n\
STEADY = 0.3       # how quickly it follows your hand. Lower is smoother and later\n\
KEEP = 60          # the longest recording, in seconds\n\
FILE = 'moves.bin'\n\
\n\
# ---------- the arm\n\
servos = [PWM(Pin(p), freq=50) for p in (TURN, LIFT, CLAW)]\n\
dials = [ADC(Pin(p)) for p in (TURN_DIAL, LIFT_DIAL, CLAW_DIAL)]\n\
hand = [d.read_u16() / 65535 for d in dials]    # your three dials, 0 to 1, smoothed\n\
where = [90.0, 90.0, 120.0]                     # where each servo has been told to go\n\
\n\
def read_hand():\n\
    for i in range(3):\n\
        hand[i] += (dials[i].read_u16() / 65535 - hand[i]) * STEADY\n\
\n\
def follow(goal, dt):\n\
    \"\"\"Move towards goal (0 to 1 for each joint), but never faster than SPEED.\"\"\"\n\
    for i in range(3):\n\
        low, high = LIMITS[i]\n\
        d = low + goal[i] * (high - low) - where[i]\n\
        step = SPEED * dt\n\
        where[i] += max(-step, min(step, d))\n\
        servos[i].duty_ns(int(500000 + where[i] * 2000000 / 180))\n\
\n\
# ---------- the recording: three bytes for each twentieth of a second\n\
moves = bytearray()\n\
try:\n\
    with open(FILE, 'rb') as f: moves = bytearray(f.read())\n\
except OSError: pass\n\
\n\
def at(t):\n\
    \"\"\"Where your hand was, t seconds into the recording.\"\"\"\n\
    x = t * 20\n\
    i = int(x)\n\
    a = moves[i * 3:i * 3 + 3]\n\
    b = moves[i * 3 + 3:i * 3 + 6] or a\n\
    return [(a[k] + (b[k] - a[k]) * (x - i)) / 255 for k in range(3)]\n\
\n\
# ---------- the little screen\n\
i2c = I2C(0, sda=Pin(SDA), scl=Pin(SCL), freq=400000)\n\
pic = bytearray(1025)\n\
pic[0] = 0x40\n\
fb = framebuf.FrameBuffer(memoryview(pic)[1:], 128, 64, framebuf.MONO_VLSB)\n\
seen = True\n\
try:\n\
    for c in (0xAE, 0xD5, 0x80, 0xA8, 63, 0xD3, 0, 0x40, 0x8D, 0x14, 0x20, 0, 0xA1, 0xC8, 0xDA, 0x12, 0x81, 0xCF, 0xD9, 0xF1, 0xDB, 0x40, 0xA4, 0xA6, 0xAF):\n\
        i2c.writeto(0x3C, bytes((0, c)))\n\
except OSError:\n\
    seen = False\n\
    print('The screen does not answer. The arm works without it.')\n\
\n\
def screen(top, line, goal):\n\
    if not seen: return\n\
    fb.fill(0)\n\
    fb.fill_rect(0, 0, 128, 13, 1)\n\
    fb.text(top, 4, 3, 0)\n\
    fb.text(line, 4, 18, 1)\n\
    for i, n in enumerate(('TURN', 'LIFT', 'CLAW')):\n\
        y = 32 + i * 11\n\
        fb.text(n, 4, y, 1)\n\
        fb.rect(42, y, 82, 7, 1)\n\
        fb.fill_rect(42, y, int(goal[i] * 82), 7, 1)\n\
    for c in (0x21, 0, 127, 0x22, 0, 7): i2c.writeto(0x3C, bytes((0, c)))\n\
    i2c.writeto(0x3C, pic)\n\
\n\
# ---------- main loop\n\
led = Pin(25, Pin.OUT)\n\
keys = [Pin(A, Pin.IN, Pin.PULL_UP), Pin(B, Pin.IN, Pin.PULL_UP)]\n\
was = [1, 1]\n\
mode, began, drawn, rounds = 'COPY', 0, 0, 0\n\
last = time.ticks_ms()\n\
print('Ready. The arm follows your dials.', len(moves) // 60, 'seconds saved from last time.')\n\
while True:\n\
    t = time.ticks_ms()\n\
    dt = min(0.1, time.ticks_diff(t, last) / 1000)\n\
    last = t\n\
    read_hand()\n\
    down = [k.value() for k in keys]\n\
    a, b = was[0] and not down[0], was[1] and not down[1]\n\
    was = down\n\
\n\
    if a and mode != 'RECORD':\n\
        mode, began, moves = 'RECORD', t, bytearray()\n\
        print('Recording')\n\
    elif mode == 'RECORD' and (a or b or len(moves) >= KEEP * 60):\n\
        mode = 'COPY'\n\
        with open(FILE, 'wb') as f: f.write(moves)\n\
        print('Saved', len(moves) / 60, 'seconds')\n\
    elif b and mode == 'PLAY':\n\
        mode = 'COPY'\n\
        print('Stopped')\n\
    elif b and len(moves) >= 6:\n\
        mode, began, rounds = 'PLAY', t, 1\n\
        print('Playing, time 1')\n\
\n\
    s = time.ticks_diff(t, began) / 1000\n\
    if mode == 'RECORD':\n\
        while len(moves) < int(s * 20 + 1) * 3: moves += bytes(int(h * 255) for h in hand)\n\
    if mode == 'PLAY':\n\
        if s * 20 >= len(moves) // 3 - 1:           # the end: go again from the start\n\
            began, s, rounds = t, 0, rounds + 1\n\
            print('Playing, time', rounds)\n\
        goal = at(s)\n\
    else: goal = hand\n\
    follow(goal, dt)\n\
\n\
    led.value(mode == 'RECORD' and t % 500 < 250)\n\
    if time.ticks_diff(t, drawn) > 200:\n\
        drawn = t\n\
        line = {'COPY': 'B plays %ds' % (len(moves) // 60) if moves else 'A records', 'RECORD': '%.1f s, A stops' % s, 'PLAY': 'time %d, B stops' % rounds}[mode]\n\
        screen(mode, line, goal)\n\
    time.sleep_ms(10)\n\
";
