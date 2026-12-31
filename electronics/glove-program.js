// The program this build runs, the same file you would put on a real Pico.
export const MAIN = "# A glove for virtual reality. Five strings read your fingers, and five small servos\n\
# stop the strings, so you feel the edge of what you hold.\n\
# It talks to a computer down its USB cable, one short line at a time:\n\
#   out: A2048B0C0D0E0    how far each finger is closed, 0 to 4095, thumb first\n\
#   in:  A1500B4095...    how far each finger may close before it's stopped\n\
# The same file runs on a real Pico with MicroPython, saved as main.py.\n\
# Button A: learn your hand again. Button B: switch the stops off or on.\n\
from machine import Pin, PWM, ADC\n\
from sys import stdin\n\
import select, time\n\
\n\
# Which Pico pin each wire goes to.\n\
THUMB, INDEX, MIDDLE, RING, LITTLE = 6, 7, 8, 9, 10    # the five servos\n\
S0, S1, S2, S3 = 18, 19, 20, 21                        # which dial the switch board listens to\n\
SIG = 26                                               # what it hears\n\
A, B = 14, 15\n\
\n\
FREE, SHUT = 10, 170    # servo angles: string runs free, and string can't move at all\n\
SMOOTH = 0.5            # 1 is instant and jittery, lower is smoother and later\n\
\n\
# ---------- the fingers: a switch board lets one measuring pin read five dials in turn\n\
pick = [Pin(p, Pin.OUT) for p in (S0, S1, S2, S3)]\n\
sig = ADC(Pin(SIG))\n\
\n\
def dial(n):\n\
    for i in range(4): pick[i].value(n >> i & 1)\n\
    time.sleep_us(20)                # let it settle\n\
    return sig.read_u16()\n\
\n\
# It learns how far your own fingers go, and remembers it\n\
low, high = [65535] * 5, [0] * 5\n\
try:\n\
    with open('hand.txt') as f:\n\
        n = [int(x) for x in f.read().split()]\n\
        low, high = n[:5], n[5:]\n\
except (OSError, ValueError): pass\n\
READY = 12000                        # a finger that has moved this far is learned\n\
curl = [0.0] * 5\n\
\n\
def read_fingers():\n\
    new = False\n\
    for i in range(5):\n\
        v = dial(i)\n\
        if v < low[i]: low[i], new = v, True\n\
        if v > high[i]: high[i], new = v, True\n\
        span = high[i] - low[i]\n\
        now = (v - low[i]) / span if span > READY else 0\n\
        curl[i] += (now - curl[i]) * SMOOTH\n\
    return new\n\
\n\
# ---------- the stops\n\
servos = [PWM(Pin(p), freq=50) for p in (THUMB, INDEX, MIDDLE, RING, LITTLE)]\n\
may = [4095] * 5                     # how far each finger may close\n\
force = True\n\
\n\
def set_stops():\n\
    for i in range(5):\n\
        a = SHUT + (FREE - SHUT) * may[i] / 4095 if force else FREE\n\
        servos[i].duty_ns(int(500000 + a * 2000000 / 180))\n\
\n\
# ---------- the USB cable\n\
ears = select.poll()\n\
ears.register(stdin, select.POLLIN)\n\
line = ''\n\
\n\
def listen():\n\
    global line\n\
    while ears.poll(0):\n\
        c = stdin.read(1)\n\
        if c not in '\\r\\n\
':\n\
            line = (line + c)[-60:]\n\
            continue\n\
        try:\n\
            for i in range(5):\n\
                a = line.index('ABCDE'[i]) + 1\n\
                b = line.index('ABCDE'[i + 1]) if i < 4 else len(line)\n\
                may[i] = max(0, min(4095, int(line[a:b])))\n\
        except ValueError: pass      # half a line: wait for the next one\n\
        line = ''\n\
\n\
# ---------- main loop\n\
keys = [Pin(A, Pin.IN, Pin.PULL_UP), Pin(B, Pin.IN, Pin.PULL_UP)]\n\
was, learned, changed = [1, 1], False, 0\n\
print('Ready. Make a fist, then open your hand, so it learns your fingers.')\n\
while True:\n\
    t = time.ticks_ms()\n\
    if read_fingers(): changed = t\n\
    if not learned and min(high[i] - low[i] for i in range(5)) > READY:\n\
        learned = True\n\
        print('It knows your hand.')\n\
    if changed and time.ticks_diff(t, changed) > 2000:     # settled: keep it for next time\n\
        changed = 0\n\
        with open('hand.txt', 'w') as f: f.write(' '.join(str(x) for x in low + high))\n\
    listen()\n\
    set_stops()\n\
    down = [k.value() for k in keys]\n\
    if was[0] and not down[0]:\n\
        low[:], high[:], learned = [65535] * 5, [0] * 5, False\n\
        print('Learning again. Make a fist, then open your hand.')\n\
    if was[1] and not down[1]:\n\
        force = not force\n\
        print('Stops on' if force else 'Stops off')\n\
    was = down\n\
    print('A%dB%dC%dD%dE%d' % tuple(int(c * 4095) for c in curl))\n\
    time.sleep_ms(15)\n\
";
