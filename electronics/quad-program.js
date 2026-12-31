// The program this build runs, the same file you would put on a real Pico.
export const MAIN = "# A four-legged robot: eight small servos, two to a leg, and a face.\n\
# It makes its own Wi-Fi. Join it with your phone, open 192.168.4.1, and drive.\n\
# The same file runs on a real Pico W with MicroPython, saved as main.py.\n\
# Button A: next trick. Button B: stand still.\n\
from machine import Pin, PWM, I2C\n\
from math import sin, pi\n\
import framebuf, network, socket, time\n\
\n\
NAME, PASSWORD = 'QUAD', 'pick your own'    # its Wi-Fi. The password needs 8 letters or more\n\
\n\
# Which Pico pin each wire goes to. F and B are front and back, L and R are left and right.\n\
FL_HIP, FL_FOOT = 6, 7\n\
FR_HIP, FR_FOOT = 8, 9\n\
BL_HIP, BL_FOOT = 10, 11\n\
BR_HIP, BR_FOOT = 12, 13\n\
SDA, SCL = 4, 5\n\
A, B = 14, 15\n\
\n\
# Degrees to add if a leg sits crooked, in the same order as the pins above.\n\
TRIM = [0, 0, 0, 0, 0, 0, 0, 0]\n\
STAND = 50      # how far the feet point down, in degrees. More is taller\n\
SWING = 24      # how far a leg swings each way\n\
LIFT = 34       # how high a foot lifts\n\
PACE = 0.5      # seconds for one full step\n\
\n\
# ---------- the legs, always in the order front left, front right, back left, back right\n\
servos = [PWM(Pin(p), freq=50) for p in (FL_HIP, FL_FOOT, FR_HIP, FR_FOOT, BL_HIP, BL_FOOT, BR_HIP, BR_FOOT)]\n\
FLIP = (1, -1, -1, 1)              # the foot servos on two corners face the other way\n\
now = [0.0, 80.0] * 4              # where each leg is: hip, then foot. 0 is straight out, 90 is straight down\n\
\n\
def put():\n\
    \"\"\"Send all eight servos where 'now' says.\"\"\"\n\
    for i in range(8):\n\
        turn = now[i] * FLIP[i // 2] if i % 2 else now[i]\n\
        angle = max(0, min(180, 90 + turn + TRIM[i]))\n\
        servos[i].duty_ns(int(500000 + angle * 2000000 / 180))    # 0.5 to 2.5 thousandths of a second\n\
\n\
def towards(goal, step):\n\
    \"\"\"Move every leg towards a pose, no more than step degrees. True once it's there.\"\"\"\n\
    there = True\n\
    for i in range(8):\n\
        d = goal[i] - now[i]\n\
        if abs(d) > step:\n\
            d = step if d > 0 else -step\n\
            there = False\n\
        now[i] += d\n\
    put()\n\
    return there\n\
\n\
def walk(clock, ahead, turn):\n\
    \"\"\"Two opposite legs push while the other two step. That's a trot.\"\"\"\n\
    for leg in range(4):\n\
        left, q = leg % 2 == 0, (clock / PACE + (0 if leg in (0, 3) else 0.5)) % 1\n\
        way = turn - ahead if left else turn + ahead\n\
        if q < 0.5:                                   # foot down, pushing\n\
            swing, up = 1 - 4 * q, 0\n\
        else:                                         # foot up, going back for the next push\n\
            swing, up = 4 * q - 3, sin((q - 0.5) * 2 * pi)\n\
        now[leg * 2] = max(-1, min(1, way)) * SWING * swing\n\
        now[leg * 2 + 1] = STAND - LIFT * up\n\
    put()\n\
\n\
# ---------- tricks: each line is how long to take, then hip and foot for each leg.\n\
# To lift one foot, the other three must hold its weight, so 'wave' leans back first.\n\
S = STAND\n\
UP = [0, S, 0, S, 0, S, 0, S]\n\
TRICKS = {\n\
    'wave': [(350, [0, S, 25, S, -25, S, 0, S - 10]), (250, [20, -45, 25, S, -25, S, 0, S - 10])]\n\
        + [(160, [45, -45, 25, S, -25, S, 0, S - 10]), (160, [0, -45, 25, S, -25, S, 0, S - 10])] * 3 + [(300, UP)],\n\
    'sit': [(500, [0, 70, 0, 70, 0, 5, 0, 5]), (1800, [0, 70, 0, 70, 0, 5, 0, 5]), (500, UP)],\n\
    'pushups': [(300, [0, 15] * 4), (300, [0, 75] * 4)] * 4 + [(300, UP)],\n\
    'dance': [(200, [25, 70, 25, 30, 25, 70, 25, 30]), (200, [-25, 30, -25, 70, -25, 30, -25, 70])] * 5 + [(300, UP)],\n\
}\n\
ORDER = ['wave', 'sit', 'pushups', 'dance']\n\
\n\
# ---------- the face\n\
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
    print('No face: the screen does not answer. It walks anyway.')\n\
\n\
shown = None\n\
def face(look, open_=True):\n\
    \"\"\"Two eyes that look where it's going. Drawing takes a moment, so only when it changes.\"\"\"\n\
    global shown\n\
    if not seen or shown == (look, open_): return\n\
    shown = (look, open_)\n\
    dx = {'left': -10, 'right': 10}.get(look, 0)\n\
    fb.fill(0)\n\
    for x in (36, 92):\n\
        if look == 'happy':\n\
            fb.ellipse(x, 36, 15, 16, 1, True)\n\
            fb.ellipse(x, 44, 19, 16, 0, True)\n\
        elif open_: fb.ellipse(x + dx, 30, 13, 19 if look != 'ahead' else 23, 1, True)\n\
        else: fb.fill_rect(x - 14, 30, 28, 4, 1)\n\
    for c in (0x21, 0, 127, 0x22, 0, 7): i2c.writeto(0x3C, bytes((0, c)))\n\
    i2c.writeto(0x3C, pic)\n\
\n\
# ---------- the phone page\n\
PAGE = b\"\"\"HTTP/1.0 200 OK\\r\\n\
Content-Type: text/html\\r\\n\
Connection: close\\r\\n\
\\r\\n\
<!doctype html><meta name=viewport content=\"width=device-width,user-scalable=no\"><title>Quad</title>\n\
<style>body{background:#0f2b33;text-align:center;font:18px sans-serif}button{width:30%;height:86px;margin:1%;border:0;border-radius:14px;background:#6fd0e6;font:inherit;touch-action:none}</style>\n\
<button data-g=w>Ahead</button><br><button data-g=a>Left</button><button data-g=s>Back</button><button data-g=d>Right</button><p>\n\
<button data-t=wave>Wave</button><button data-t=sit>Sit</button><button data-t=pushups>Push-ups</button><button data-t=dance>Dance</button>\n\
<script>let k;const go=p=>fetch('/'+p).catch(()=>0);document.querySelectorAll('button').forEach(b=>{b.onpointerdown=()=>{clearInterval(k);const p=b.dataset.g||b.dataset.t;go(p);if(b.dataset.g)k=setInterval(()=>go(p),300)};b.onpointerup=b.onpointercancel=()=>{clearInterval(k);if(b.dataset.g)go('x')}})</script>\"\"\"\n\
wifi = network.WLAN(network.AP_IF)\n\
wifi.config(essid=NAME, password=PASSWORD)\n\
wifi.active(True)\n\
door = socket.socket()\n\
door.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)\n\
door.bind(('0.0.0.0', 80))\n\
door.listen(3)\n\
door.setblocking(False)\n\
\n\
def visitor():\n\
    \"\"\"What a phone just asked for, or None.\"\"\"\n\
    try: phone, _ = door.accept()\n\
    except OSError: return None\n\
    try:\n\
        phone.settimeout(0.2)\n\
        want = phone.recv(300).split(b' ')[1].decode()[1:]\n\
        phone.sendall(PAGE if want == '' else b'HTTP/1.0 204 No Content\\r\\n\
Connection: close\\r\\n\
\\r\\n\
')\n\
    except (OSError, IndexError): want = None\n\
    phone.close()\n\
    return want\n\
\n\
# ---------- main loop\n\
MOVES = {'w': (1, 0, 'ahead'), 's': (-1, 0, 'ahead'), 'a': (0, 1, 'left'), 'd': (0, -1, 'right')}\n\
keys = [Pin(A, Pin.IN, Pin.PULL_UP), Pin(B, Pin.IN, Pin.PULL_UP)]\n\
was, pick, moving, heard, start, trick, line, on = [1, 1], 0, None, 0, 0, None, 0, -1\n\
last = time.ticks_ms()\n\
print('Ready. Join the Wi-Fi called', NAME, 'and open http://192.168.4.1')\n\
while True:\n\
    t = time.ticks_ms()\n\
    dt = min(50, time.ticks_diff(t, last))\n\
    last = t\n\
    want = visitor()\n\
    down = [k.value() for k in keys]\n\
    if was[0] and not down[0]:\n\
        want = ORDER[pick]\n\
        pick = (pick + 1) % len(ORDER)\n\
    if was[1] and not down[1]: want = 'x'\n\
    was = down\n\
    if want in MOVES:\n\
        if moving is None: start = t\n\
        if want != moving: print(want)\n\
        moving, heard, trick = want, t, None\n\
    elif want in TRICKS:\n\
        print(want)\n\
        moving, trick, line = None, TRICKS[want], 0\n\
        on = -1\n\
    elif want == 'x': moving = trick = None\n\
    if moving and time.ticks_diff(t, heard) > 900: moving = None    # the phone went quiet, so stop\n\
\n\
    if moving:\n\
        ahead, turn, look = MOVES[moving]\n\
        walk(time.ticks_diff(t, start) / 1000, ahead, turn)\n\
        face(look)\n\
    elif trick:\n\
        ms, pose = trick[line]\n\
        if on != line: on, began, came = line, t, now[:]\n\
        f = min(1, time.ticks_diff(t, began) / ms)\n\
        f = f * f * (3 - 2 * f)                       # start and stop gently\n\
        for i in range(8): now[i] = came[i] + (pose[i] - came[i]) * f\n\
        put()\n\
        face('happy')\n\
        if f >= 1:\n\
            line += 1\n\
            if line == len(trick): trick = None\n\
    else:\n\
        towards(UP, dt * 0.25)\n\
        face('rest', t % 4000 > 150)\n\
    time.sleep_ms(15)\n\
";
