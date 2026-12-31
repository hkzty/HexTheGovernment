# A glove for virtual reality. Five strings read your fingers, and five small servos
# stop the strings, so you feel the edge of what you hold.
# It talks to a computer down its USB cable, one short line at a time:
#   out: A2048B0C0D0E0    how far each finger is closed, 0 to 4095, thumb first
#   in:  A1500B4095...    how far each finger may close before it's stopped
# The same file runs on a real Pico with MicroPython, saved as main.py.
# Button A: learn your hand again. Button B: switch the stops off or on.
from machine import Pin, PWM, ADC
from sys import stdin
import select, time

# Which Pico pin each wire goes to.
THUMB, INDEX, MIDDLE, RING, LITTLE = 6, 7, 8, 9, 10    # the five servos
S0, S1, S2, S3 = 18, 19, 20, 21                        # which dial the switch board listens to
SIG = 26                                               # what it hears
A, B = 14, 15

FREE, SHUT = 10, 170    # servo angles: string runs free, and string can't move at all
SMOOTH = 0.5            # 1 is instant and jittery, lower is smoother and later

# ---------- the fingers: a switch board lets one measuring pin read five dials in turn
pick = [Pin(p, Pin.OUT) for p in (S0, S1, S2, S3)]
sig = ADC(Pin(SIG))

def dial(n):
    for i in range(4): pick[i].value(n >> i & 1)
    time.sleep_us(20)                # let it settle
    return sig.read_u16()

# It learns how far your own fingers go, and remembers it
low, high = [65535] * 5, [0] * 5
try:
    with open('hand.txt') as f:
        n = [int(x) for x in f.read().split()]
        low, high = n[:5], n[5:]
except (OSError, ValueError): pass
READY = 12000                        # a finger that has moved this far is learned
curl = [0.0] * 5

def read_fingers():
    new = False
    for i in range(5):
        v = dial(i)
        if v < low[i]: low[i], new = v, True
        if v > high[i]: high[i], new = v, True
        span = high[i] - low[i]
        now = (v - low[i]) / span if span > READY else 0
        curl[i] += (now - curl[i]) * SMOOTH
    return new

# ---------- the stops
servos = [PWM(Pin(p), freq=50) for p in (THUMB, INDEX, MIDDLE, RING, LITTLE)]
may = [4095] * 5                     # how far each finger may close
force = True

def set_stops():
    for i in range(5):
        a = SHUT + (FREE - SHUT) * may[i] / 4095 if force else FREE
        servos[i].duty_ns(int(500000 + a * 2000000 / 180))

# ---------- the USB cable
ears = select.poll()
ears.register(stdin, select.POLLIN)
line = ''

def listen():
    global line
    while ears.poll(0):
        c = stdin.read(1)
        if c not in '\r\n':
            line = (line + c)[-60:]
            continue
        try:
            for i in range(5):
                a = line.index('ABCDE'[i]) + 1
                b = line.index('ABCDE'[i + 1]) if i < 4 else len(line)
                may[i] = max(0, min(4095, int(line[a:b])))
        except ValueError: pass      # half a line: wait for the next one
        line = ''

# ---------- main loop
keys = [Pin(A, Pin.IN, Pin.PULL_UP), Pin(B, Pin.IN, Pin.PULL_UP)]
was, learned, changed = [1, 1], False, 0
print('Ready. Make a fist, then open your hand, so it learns your fingers.')
while True:
    t = time.ticks_ms()
    if read_fingers(): changed = t
    if not learned and min(high[i] - low[i] for i in range(5)) > READY:
        learned = True
        print('It knows your hand.')
    if changed and time.ticks_diff(t, changed) > 2000:     # settled: keep it for next time
        changed = 0
        with open('hand.txt', 'w') as f: f.write(' '.join(str(x) for x in low + high))
    listen()
    set_stops()
    down = [k.value() for k in keys]
    if was[0] and not down[0]:
        low[:], high[:], learned = [65535] * 5, [0] * 5, False
        print('Learning again. Make a fist, then open your hand.')
    if was[1] and not down[1]:
        force = not force
        print('Stops on' if force else 'Stops off')
    was = down
    print('A%dB%dC%dD%dE%d' % tuple(int(c * 4095) for c in curl))
    time.sleep_ms(15)
