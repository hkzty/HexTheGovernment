# A four-legged robot: eight small servos, two to a leg, and a face.
# It makes its own Wi-Fi. Join it with your phone, open 192.168.4.1, and drive.
# The same file runs on a real Pico W with MicroPython, saved as main.py.
# Button A: next trick. Button B: stand still.
from machine import Pin, PWM, I2C
from math import sin, pi
import framebuf, network, socket, time

NAME, PASSWORD = 'QUAD', 'pick your own'    # its Wi-Fi. The password needs 8 letters or more

# Which Pico pin each wire goes to. F and B are front and back, L and R are left and right.
FL_HIP, FL_FOOT = 6, 7
FR_HIP, FR_FOOT = 8, 9
BL_HIP, BL_FOOT = 10, 11
BR_HIP, BR_FOOT = 12, 13
SDA, SCL = 4, 5
A, B = 14, 15

# Degrees to add if a leg sits crooked, in the same order as the pins above.
TRIM = [0, 0, 0, 0, 0, 0, 0, 0]
STAND = 50      # how far the feet point down, in degrees. More is taller
SWING = 24      # how far a leg swings each way
LIFT = 34       # how high a foot lifts
PACE = 0.5      # seconds for one full step

# ---------- the legs, always in the order front left, front right, back left, back right
servos = [PWM(Pin(p), freq=50) for p in (FL_HIP, FL_FOOT, FR_HIP, FR_FOOT, BL_HIP, BL_FOOT, BR_HIP, BR_FOOT)]
FLIP = (1, -1, -1, 1)              # the foot servos on two corners face the other way
now = [0.0, 80.0] * 4              # where each leg is: hip, then foot. 0 is straight out, 90 is straight down

def put():
    """Send all eight servos where 'now' says."""
    for i in range(8):
        turn = now[i] * FLIP[i // 2] if i % 2 else now[i]
        angle = max(0, min(180, 90 + turn + TRIM[i]))
        servos[i].duty_ns(int(500000 + angle * 2000000 / 180))    # 0.5 to 2.5 thousandths of a second

def towards(goal, step):
    """Move every leg towards a pose, no more than step degrees. True once it's there."""
    there = True
    for i in range(8):
        d = goal[i] - now[i]
        if abs(d) > step:
            d = step if d > 0 else -step
            there = False
        now[i] += d
    put()
    return there

def walk(clock, ahead, turn):
    """Two opposite legs push while the other two step. That's a trot."""
    for leg in range(4):
        left, q = leg % 2 == 0, (clock / PACE + (0 if leg in (0, 3) else 0.5)) % 1
        way = turn - ahead if left else turn + ahead
        if q < 0.5:                                   # foot down, pushing
            swing, up = 1 - 4 * q, 0
        else:                                         # foot up, going back for the next push
            swing, up = 4 * q - 3, sin((q - 0.5) * 2 * pi)
        now[leg * 2] = max(-1, min(1, way)) * SWING * swing
        now[leg * 2 + 1] = STAND - LIFT * up
    put()

# ---------- tricks: each line is how long to take, then hip and foot for each leg.
# To lift one foot, the other three must hold its weight, so 'wave' leans back first.
S = STAND
UP = [0, S, 0, S, 0, S, 0, S]
TRICKS = {
    'wave': [(350, [0, S, 25, S, -25, S, 0, S - 10]), (250, [20, -45, 25, S, -25, S, 0, S - 10])]
        + [(160, [45, -45, 25, S, -25, S, 0, S - 10]), (160, [0, -45, 25, S, -25, S, 0, S - 10])] * 3 + [(300, UP)],
    'sit': [(500, [0, 70, 0, 70, 0, 5, 0, 5]), (1800, [0, 70, 0, 70, 0, 5, 0, 5]), (500, UP)],
    'pushups': [(300, [0, 15] * 4), (300, [0, 75] * 4)] * 4 + [(300, UP)],
    'dance': [(200, [25, 70, 25, 30, 25, 70, 25, 30]), (200, [-25, 30, -25, 70, -25, 30, -25, 70])] * 5 + [(300, UP)],
}
ORDER = ['wave', 'sit', 'pushups', 'dance']

# ---------- the face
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
    print('No face: the screen does not answer. It walks anyway.')

shown = None
def face(look, open_=True):
    """Two eyes that look where it's going. Drawing takes a moment, so only when it changes."""
    global shown
    if not seen or shown == (look, open_): return
    shown = (look, open_)
    dx = {'left': -10, 'right': 10}.get(look, 0)
    fb.fill(0)
    for x in (36, 92):
        if look == 'happy':
            fb.ellipse(x, 36, 15, 16, 1, True)
            fb.ellipse(x, 44, 19, 16, 0, True)
        elif open_: fb.ellipse(x + dx, 30, 13, 19 if look != 'ahead' else 23, 1, True)
        else: fb.fill_rect(x - 14, 30, 28, 4, 1)
    for c in (0x21, 0, 127, 0x22, 0, 7): i2c.writeto(0x3C, bytes((0, c)))
    i2c.writeto(0x3C, pic)

# ---------- the phone page
PAGE = b"""HTTP/1.0 200 OK\r\nContent-Type: text/html\r\nConnection: close\r\n\r\n<!doctype html><meta name=viewport content="width=device-width,user-scalable=no"><title>Quad</title>
<style>body{background:#0f2b33;text-align:center;font:18px sans-serif}button{width:30%;height:86px;margin:1%;border:0;border-radius:14px;background:#6fd0e6;font:inherit;touch-action:none}</style>
<button data-g=w>Ahead</button><br><button data-g=a>Left</button><button data-g=s>Back</button><button data-g=d>Right</button><p>
<button data-t=wave>Wave</button><button data-t=sit>Sit</button><button data-t=pushups>Push-ups</button><button data-t=dance>Dance</button>
<script>let k;const go=p=>fetch('/'+p).catch(()=>0);document.querySelectorAll('button').forEach(b=>{b.onpointerdown=()=>{clearInterval(k);const p=b.dataset.g||b.dataset.t;go(p);if(b.dataset.g)k=setInterval(()=>go(p),300)};b.onpointerup=b.onpointercancel=()=>{clearInterval(k);if(b.dataset.g)go('x')}})</script>"""
wifi = network.WLAN(network.AP_IF)
wifi.config(essid=NAME, password=PASSWORD)
wifi.active(True)
door = socket.socket()
door.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
door.bind(('0.0.0.0', 80))
door.listen(3)
door.setblocking(False)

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

# ---------- main loop
MOVES = {'w': (1, 0, 'ahead'), 's': (-1, 0, 'ahead'), 'a': (0, 1, 'left'), 'd': (0, -1, 'right')}
keys = [Pin(A, Pin.IN, Pin.PULL_UP), Pin(B, Pin.IN, Pin.PULL_UP)]
was, pick, moving, heard, start, trick, line, on = [1, 1], 0, None, 0, 0, None, 0, -1
last = time.ticks_ms()
print('Ready. Join the Wi-Fi called', NAME, 'and open http://192.168.4.1')
while True:
    t = time.ticks_ms()
    dt = min(50, time.ticks_diff(t, last))
    last = t
    want = visitor()
    down = [k.value() for k in keys]
    if was[0] and not down[0]:
        want = ORDER[pick]
        pick = (pick + 1) % len(ORDER)
    if was[1] and not down[1]: want = 'x'
    was = down
    if want in MOVES:
        if moving is None: start = t
        if want != moving: print(want)
        moving, heard, trick = want, t, None
    elif want in TRICKS:
        print(want)
        moving, trick, line = None, TRICKS[want], 0
        on = -1
    elif want == 'x': moving = trick = None
    if moving and time.ticks_diff(t, heard) > 900: moving = None    # the phone went quiet, so stop

    if moving:
        ahead, turn, look = MOVES[moving]
        walk(time.ticks_diff(t, start) / 1000, ahead, turn)
        face(look)
    elif trick:
        ms, pose = trick[line]
        if on != line: on, began, came = line, t, now[:]
        f = min(1, time.ticks_diff(t, began) / ms)
        f = f * f * (3 - 2 * f)                       # start and stop gently
        for i in range(8): now[i] = came[i] + (pose[i] - came[i]) * f
        put()
        face('happy')
        if f >= 1:
            line += 1
            if line == len(trick): trick = None
    else:
        towards(UP, dt * 0.25)
        face('rest', t % 4000 > 150)
    time.sleep_ms(15)
