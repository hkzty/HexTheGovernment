# A robot arm that copies you. Turn three dials by hand and the big arm follows.
# It can record what you did and do it again, over and over.
# The same file runs on a real Pico with MicroPython, saved as main.py.
# Button A: start or stop recording. Button B: play it back, or stop.
from machine import Pin, PWM, ADC, I2C
import framebuf, time

# Which Pico pin each wire goes to.
TURN, LIFT, CLAW = 10, 11, 12                   # the arm's three servos
TURN_DIAL, LIFT_DIAL, CLAW_DIAL = 26, 27, 28    # the three dials you move
SDA, SCL = 4, 5
A, B = 14, 15

# How far each servo may go, in degrees. Keep it inside what your arm can reach without hitting anything.
LIMITS = [(0, 180), (33, 150), (90, 150)]
SPEED = 200        # the fastest a joint may move, in degrees a second. Lower is gentler
STEADY = 0.3       # how quickly it follows your hand. Lower is smoother and later
KEEP = 60          # the longest recording, in seconds
FILE = 'moves.bin'

# ---------- the arm
servos = [PWM(Pin(p), freq=50) for p in (TURN, LIFT, CLAW)]
dials = [ADC(Pin(p)) for p in (TURN_DIAL, LIFT_DIAL, CLAW_DIAL)]
hand = [d.read_u16() / 65535 for d in dials]    # your three dials, 0 to 1, smoothed
where = [90.0, 90.0, 120.0]                     # where each servo has been told to go

def read_hand():
    for i in range(3):
        hand[i] += (dials[i].read_u16() / 65535 - hand[i]) * STEADY

def follow(goal, dt):
    """Move towards goal (0 to 1 for each joint), but never faster than SPEED."""
    for i in range(3):
        low, high = LIMITS[i]
        d = low + goal[i] * (high - low) - where[i]
        step = SPEED * dt
        where[i] += max(-step, min(step, d))
        servos[i].duty_ns(int(500000 + where[i] * 2000000 / 180))

# ---------- the recording: three bytes for each twentieth of a second
moves = bytearray()
try:
    with open(FILE, 'rb') as f: moves = bytearray(f.read())
except OSError: pass

def at(t):
    """Where your hand was, t seconds into the recording."""
    x = t * 20
    i = int(x)
    a = moves[i * 3:i * 3 + 3]
    b = moves[i * 3 + 3:i * 3 + 6] or a
    return [(a[k] + (b[k] - a[k]) * (x - i)) / 255 for k in range(3)]

# ---------- the little screen
i2c = I2C(0, sda=Pin(SDA), scl=Pin(SCL), freq=400000)
pic = bytearray(1025)
pic[0] = 0x40
fb = framebuf.FrameBuffer(memoryview(pic)[1:], 128, 64, framebuf.MONO_VLSB)
seen = True
try:
    for c in (0xAE, 0xD5, 0x80, 0xA8, 63, 0xD3, 0, 0x40, 0x8D, 0x14, 0x20, 0, 0xA1, 0xC8, 0xDA, 0x12, 0x81, 0xCF, 0xD9, 0xF1, 0xDB, 0x40, 0xA4, 0xA6, 0xAF):
        i2c.writeto(0x3C, bytes((0, c)))
except OSError:
    seen = False
    print('The screen does not answer. The arm works without it.')

def screen(top, line, goal):
    if not seen: return
    fb.fill(0)
    fb.fill_rect(0, 0, 128, 13, 1)
    fb.text(top, 4, 3, 0)
    fb.text(line, 4, 18, 1)
    for i, n in enumerate(('TURN', 'LIFT', 'CLAW')):
        y = 32 + i * 11
        fb.text(n, 4, y, 1)
        fb.rect(42, y, 82, 7, 1)
        fb.fill_rect(42, y, int(goal[i] * 82), 7, 1)
    for c in (0x21, 0, 127, 0x22, 0, 7): i2c.writeto(0x3C, bytes((0, c)))
    i2c.writeto(0x3C, pic)

# ---------- main loop
led = Pin(25, Pin.OUT)
keys = [Pin(A, Pin.IN, Pin.PULL_UP), Pin(B, Pin.IN, Pin.PULL_UP)]
was = [1, 1]
mode, began, drawn, rounds = 'COPY', 0, 0, 0
last = time.ticks_ms()
print('Ready. The arm follows your dials.', len(moves) // 60, 'seconds saved from last time.')
while True:
    t = time.ticks_ms()
    dt = min(0.1, time.ticks_diff(t, last) / 1000)
    last = t
    read_hand()
    down = [k.value() for k in keys]
    a, b = was[0] and not down[0], was[1] and not down[1]
    was = down

    if a and mode != 'RECORD':
        mode, began, moves = 'RECORD', t, bytearray()
        print('Recording')
    elif mode == 'RECORD' and (a or b or len(moves) >= KEEP * 60):
        mode = 'COPY'
        with open(FILE, 'wb') as f: f.write(moves)
        print('Saved', len(moves) / 60, 'seconds')
    elif b and mode == 'PLAY':
        mode = 'COPY'
        print('Stopped')
    elif b and len(moves) >= 6:
        mode, began, rounds = 'PLAY', t, 1
        print('Playing, time 1')

    s = time.ticks_diff(t, began) / 1000
    if mode == 'RECORD':
        while len(moves) < int(s * 20 + 1) * 3: moves += bytes(int(h * 255) for h in hand)
    if mode == 'PLAY':
        if s * 20 >= len(moves) // 3 - 1:           # the end: go again from the start
            began, s, rounds = t, 0, rounds + 1
            print('Playing, time', rounds)
        goal = at(s)
    else: goal = hand
    follow(goal, dt)

    led.value(mode == 'RECORD' and t % 500 < 250)
    if time.ticks_diff(t, drawn) > 200:
        drawn = t
        line = {'COPY': 'B plays %ds' % (len(moves) // 60) if moves else 'A records', 'RECORD': '%.1f s, A stops' % s, 'PLAY': 'time %d, B stops' % rounds}[mode]
        screen(mode, line, goal)
    time.sleep_ms(10)
