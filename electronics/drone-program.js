// The program this build runs, the same file you would put on a real Pico.
export const MAIN = "# A tiny drone. This Pico W keeps it level, holds its height, and takes orders from your phone.\n\
# The same file runs on a real Pico W with MicroPython, saved as main.py.\n\
# Copy PiicoDev_VL53L1X.py and PiicoDev_Unified.py to the Pico too. They read the height sensor.\n\
# TAKE THE PROPELLERS OFF until every check on the page has passed.\n\
from machine import Pin, PWM, I2C, ADC\n\
from math import atan2, sqrt, cos\n\
from PiicoDev_VL53L1X import PiicoDev_VL53L1X\n\
import binascii, hashlib, machine, network, socket, struct, time\n\
\n\
machine.freq(200000000)              # run the Pico faster than usual: it has 250 decisions a second to make\n\
\n\
NAME, PASSWORD = 'my-drone', 'change-me-now'     # its own Wi-Fi. Join it, then open http://192.168.4.1\n\
\n\
# Which Pico pin each wire goes to. Looking down on it, nose up: 1 front left, 2 front right, 3 back right, 4 back left.\n\
M1, M2, M3, M4 = 6, 7, 8, 9\n\
SDA, SCL = 4, 5                      # the motion sensor and the height sensor share these\n\
VOLTS = 26                           # the battery, through the two resistors\n\
\n\
# ---------- numbers to tune, with the drone tied down and glasses on\n\
HOVER = 0.56                         # the share of full lift that just holds it up\n\
TILT = 12                            # the most it leans, in degrees\n\
LEAN = 5.0                           # how hard it turns towards the lean you asked for\n\
RATE_P, RATE_I, RATE_D = 0.0011, 0.0016, 0.000022\n\
SPIN_P, SPIN_I = 0.004, 0.003\n\
UP_P, UP_V, UP_I = 0.44, 0.21, 0.35  # height: how far off, how fast it moves, and what's left over\n\
CEILING = 1.6                        # metres. It won't go higher than this\n\
LOW = 3.3                            # volts. Below this it lands itself, to save the battery\n\
LOOP = 4000                          # one turn of the main loop, in millionths of a second: 250 a second\n\
\n\
i2c = I2C(0, sda=Pin(SDA), scl=Pin(SCL), freq=400000)\n\
motors = [PWM(Pin(p), freq=8000, duty_u16=0) for p in (M1, M2, M3, M4)]\n\
def stop():\n\
    for m in motors: m.duty_u16(0)\n\
def give_up(why):\n\
    stop()\n\
    print(why)\n\
    raise SystemExit\n\
\n\
# ---------- sensors\n\
def imu(): return struct.unpack('>7h', i2c.readfrom_mem(0x68, 0x3B, 14))\n\
def volts(): return battery.read_u16() * 3.3 / 65535 * 5.7\n\
battery = ADC(Pin(VOLTS))\n\
try:\n\
    for reg, v in ((0x6B, 1), (0x1A, 2), (0x1B, 0x10), (0x1C, 0x10)): i2c.writeto_mem(0x68, reg, bytes((v,)))\n\
except OSError: give_up('The motion sensor does not answer. Check its four wires.')\n\
try: PiicoDev_VL53L1X(bus=0, sda=Pin(SDA), scl=Pin(SCL))\n\
except (OSError, RuntimeError): give_up('The height sensor does not answer. Check its four wires.')\n\
G, D = 4096, 32.8                    # what the motion sensor says for one g, and for one degree a second\n\
\n\
def settle():\n\
    \"\"\"Sit still on the floor for a second: learn what the sensor says when nothing moves.\"\"\"\n\
    while True:\n\
        total, lo, hi = [0] * 7, 32767, -32768\n\
        for i in range(200):\n\
            r = imu()\n\
            for k in range(7): total[k] += r[k]\n\
            lo, hi = min(lo, r[4]), max(hi, r[4])\n\
            time.sleep_ms(4)\n\
        if hi - lo < 5 * D: return [t / 200 for t in total]\n\
        print('Hold it still')\n\
\n\
def eye():\n\
    \"\"\"A new height in metres, or None if there is nothing new.\"\"\"\n\
    global count\n\
    d = i2c.readfrom_mem(0x29, 0x0089, 17, addrsize=16)\n\
    if d[2] == count: return None\n\
    count = d[2]\n\
    return (d[13] << 8 | d[14]) / 1000 if d[0] == 9 else None\n\
\n\
# ---------- the phone page. One line stays open, so an order takes a moment, not a whole page load\n\
PAGE = b\"\"\"HTTP/1.0 200 OK\\r\\n\
Content-Type: text/html\\r\\n\
Connection: close\\r\\n\
\\r\\n\
<!doctype html><meta name=viewport content=\"width=device-width,user-scalable=no\"><title>Drone</title>\n\
<style>body{background:#0f2b33;color:#fff;font:18px sans-serif;text-align:center;margin:8px;touch-action:none;user-select:none;-webkit-user-select:none}.p{display:inline-block;width:46%;height:44vw;border-radius:16px;background:#24404b;margin:1%;line-height:44vw}button{width:30%;height:64px;margin:1%;border:0;border-radius:12px;background:#6fd0e6;font:inherit}#x{background:#ff6a5a;width:94%}</style>\n\
<p id=s>Joining</p><button onclick=\"w.send('T')\">Take off</button><button onclick=\"w.send('L')\">Land</button><p><div class=p id=a>Up, turn</div><div class=p id=b>Lean</div><button id=x onpointerdown=\"w.send('X')\">STOP</button>\n\
<script>const $=i=>document.getElementById(i),v={a:[0,0],b:[0,0]};let w;const j=()=>{w=new WebSocket('ws://'+location.host+'/w');w.onmessage=e=>$('s').textContent=e.data;w.onclose=()=>{$('s').textContent='Lost it';setTimeout(j,500)}};j();\n\
for(const k of'ab'){const e=$(k),f=t=>{const r=e.getBoundingClientRect(),c=x=>Math.max(-100,Math.min(100,Math.round(x*200)));v[k]=[c((t.clientX-r.left)/r.width-.5),-c((t.clientY-r.top)/r.height-.5)]};e.onpointerdown=t=>{e.setPointerCapture(t.pointerId);f(t)};e.onpointermove=t=>t.buttons&&f(t);e.onpointerup=e.onpointercancel=()=>v[k]=[0,0]}\n\
setInterval(()=>w.readyState==1&&w.send([...v.b,...v.a].join()),50)</script>\"\"\"\n\
wifi = network.WLAN(network.AP_IF)\n\
wifi.config(essid=NAME, password=PASSWORD)\n\
wifi.active(True)\n\
door = socket.socket()\n\
door.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)\n\
door.bind(('0.0.0.0', 80))\n\
door.listen(2)\n\
door.setblocking(False)\n\
phone, waiting = None, b''\n\
\n\
def visitor():\n\
    \"\"\"Someone at the door: hand over the page, or open the line.\"\"\"\n\
    global phone, waiting\n\
    try: c, _ = door.accept()\n\
    except OSError: return\n\
    try:\n\
        c.settimeout(0.3)\n\
        ask = c.recv(1000)\n\
        k = ask.lower().find(b'sec-websocket-key:')\n\
        if k < 0:\n\
            c.sendall(PAGE)\n\
            c.close()\n\
            return\n\
        key = ask[k + 18:].split(b'\\r\\n\
')[0].strip()\n\
        good = binascii.b2a_base64(hashlib.sha1(key + b'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest()).strip()\n\
        c.sendall(b'HTTP/1.1 101 Switching Protocols\\r\\n\
Upgrade: websocket\\r\\n\
Connection: Upgrade\\r\\n\
Sec-WebSocket-Accept: ' + good + b'\\r\\n\
\\r\\n\
')\n\
        c.setblocking(False)\n\
        phone, waiting = c, b''\n\
    except OSError: c.close()\n\
\n\
def orders():\n\
    \"\"\"Every message that has come down the line since last time.\"\"\"\n\
    global phone, waiting\n\
    out = []\n\
    try: more = phone.recv(256)\n\
    except OSError: more = None\n\
    if more == b'': phone = None                 # it hung up\n\
    elif more: waiting += more\n\
    while len(waiting) >= 6:\n\
        n = waiting[1] & 127\n\
        if n > 100 or waiting[0] & 15 == 8:      # not one of ours, or goodbye\n\
            phone, waiting = None, b''\n\
            break\n\
        if len(waiting) < 6 + n: break\n\
        out.append(bytes(waiting[6 + i] ^ waiting[2 + (i & 3)] for i in range(n)))\n\
        waiting = waiting[6 + n:]\n\
    return out\n\
\n\
def tell(s):\n\
    global phone\n\
    if phone:\n\
        try: phone.send(bytes((0x81, len(s))) + s.encode())\n\
        except OSError: phone = None\n\
\n\
# ---------- get ready\n\
print('Keep it still and flat')\n\
still = settle()\n\
flat = (atan2(still[1], still[2]) * 57.3, atan2(-still[0], still[2]) * 57.3)\n\
if abs(flat[0]) > 10 or abs(flat[1]) > 10: give_up('Put it on a flat floor, the right way up, and start again.')\n\
one_g = sqrt(still[0] ** 2 + still[1] ** 2 + still[2] ** 2)\n\
count = -1\n\
print('Ready. Join its Wi-Fi, then open http://' + wifi.ifconfig()[0])\n\
\n\
roll = pitch = 0.0                   # how far it leans: right, and nose down, in degrees\n\
high = climb = 0.0                   # how high it is, and how fast that changes\n\
goal, base = 0.0, 0.0                # the height we want, and the floor's own reading\n\
state = 'DOWN'                       # DOWN, FLY, LAND\n\
sticks = [0, 0, 0, 0]                # right, ahead, turn right, up: -100 to 100\n\
heard, ir, ip, iy, iz = 0, 0.0, 0.0, 0.0, 0.0\n\
wr = wp = 0.0\n\
turn, slow, power = 0, 0, 4.2\n\
\n\
def cut(why):\n\
    global state\n\
    stop()\n\
    if state != 'DOWN': print(why)\n\
    state = 'DOWN'\n\
    tell(why)\n\
\n\
# ---------- main loop\n\
due = time.ticks_us()\n\
while True:\n\
    turn += 1\n\
    now, began = time.ticks_ms(), time.ticks_us()\n\
    dt = LOOP / 1000000\n\
\n\
    # which way up are we? The gyro is quick and drifts, gravity is slow and true. Mix them.\n\
    ax, ay, az, _, gx, gy, gz = imu()\n\
    gx, gy, gz = (gx - still[4]) / D, (gy - still[5]) / D, (gz - still[6]) / D\n\
    roll += gx * dt\n\
    pitch += gy * dt\n\
    if az > 1000:\n\
        k = 0.02 if state == 'DOWN' else 0.001     # on the floor, trust gravity more\n\
        roll += (atan2(ay, az) * 57.3 - flat[0] - roll) * k\n\
        pitch += (atan2(-ax, az) * 57.3 - flat[1] - pitch) * k\n\
\n\
    # how high are we? The same trick: the motion sensor fills in between looks at the floor\n\
    lift = cos(roll / 57.3) * cos(pitch / 57.3)\n\
    climb += (az / one_g * lift - 1) * 9.8 * dt\n\
    high += climb * dt\n\
    if turn % 5 == 0:\n\
        h = eye()\n\
        if h is not None:\n\
            if state == 'DOWN': base, high, climb = h, 0.0, 0.0\n\
            else:\n\
                off = (h - base) * lift - high\n\
                high += off * 0.35\n\
                climb += off * 1.6\n\
\n\
    # orders from the phone\n\
    if phone:\n\
        for m in orders():\n\
            heard = now\n\
            if m == b'X': cut('Stopped')\n\
            elif m == b'T' and state == 'DOWN':\n\
                if power < LOW + 0.2: tell('Charge it first')\n\
                elif slow > 25: tell('The program is too slow to fly')\n\
                elif abs(roll) > 8 or abs(pitch) > 8: tell('Put it on a flat floor')\n\
                else:\n\
                    state, goal, ir, ip, iy, iz = 'FLY', 0.6, 0.0, 0.0, 0.0, 0.0\n\
                    print('Taking off')\n\
            elif m == b'L' and state == 'FLY':\n\
                state = 'LAND'\n\
                print('Landing')\n\
            elif b',' in m:\n\
                try: sticks = [max(-100, min(100, int(v))) for v in m.split(b',')][:4]\n\
                except ValueError: pass\n\
    elif state == 'DOWN' and turn % 25 == 0: visitor()\n\
    if turn % 125 == 0:                          # twice a second\n\
        power += (volts() - power) * 0.4\n\
        tell('%s %.1f m, %.2f V' % (state, abs(high), power))\n\
        if state == 'FLY' and power < LOW:\n\
            state = 'LAND'\n\
            print('Battery low. Landing')\n\
    if state == 'FLY' and time.ticks_diff(now, heard) > 500:\n\
        state, sticks = 'LAND', [0, 0, 0, 0]     # no word from the phone: come down by itself\n\
        print('Lost the phone. Landing')\n\
\n\
    if state != 'DOWN':\n\
        if abs(roll) > 55 or abs(pitch) > 55: cut('It tipped over')\n\
        elif abs(gz) > 450: cut('It is spinning. Check which way each propeller turns')\n\
        if state == 'LAND':\n\
            rise = -0.35\n\
            goal += rise * dt\n\
            if high < 0.05 or goal < -0.5: cut('Landed')\n\
        else:\n\
            rise = sticks[3] * 0.006\n\
            if goal + rise * dt > CEILING or goal + rise * dt < 0.25: rise = 0\n\
            goal += rise * dt\n\
\n\
    if state != 'DOWN':\n\
        # height: more lift when we lean, because some of it points sideways\n\
        e = max(-0.4, min(0.4, goal - high))\n\
        iz = max(-0.2, min(0.2, iz + e * UP_I * dt))\n\
        push = (HOVER + UP_P * e + UP_V * (rise - climb) + iz) / max(0.7, lift)\n\
        push = max(0.15, min(0.85, push))\n\
\n\
        # lean: how fast should it turn to get there, then make it turn that fast\n\
        er = (sticks[0] * TILT / 100 - roll) * LEAN - gx\n\
        ep = (sticks[1] * TILT / 100 - pitch) * LEAN - gy\n\
        ey = -sticks[2] * 1.2 - gz\n\
        ir = max(-60, min(60, ir + er * dt))\n\
        ip = max(-60, min(60, ip + ep * dt))\n\
        iy = max(-60, min(60, iy + ey * dt))\n\
        r = er * RATE_P + ir * RATE_I - (gx - wr) / dt * RATE_D\n\
        p = ep * RATE_P + ip * RATE_I - (gy - wp) / dt * RATE_D\n\
        y = max(-0.12, min(0.12, ey * SPIN_P + iy * SPIN_I))\n\
        wr, wp = gx, gy\n\
\n\
        # share it between the motors. 1 and 3 turn clockwise, so more of them turns the drone left\n\
        full = 3.7 / max(3.2, power) * 65535\n\
        for m, u in zip(motors, (push + r - p + y, push - r - p - y, push - r + p + y, push + r + p - y)):\n\
            m.duty_u16(int(min(1, sqrt(max(0.02, min(1, u))) * full / 65535) * 65535))\n\
\n\
    # keep to 250 turns a second\n\
    slow = slow * 0.98 + (2 if time.ticks_diff(time.ticks_us(), began) > LOOP else 0)    # how often it runs late, in percent\n\
    due = time.ticks_add(due, LOOP)\n\
    spare = time.ticks_diff(due, time.ticks_us())\n\
    if spare < -LOOP: due = time.ticks_us()\n\
    time.sleep_us(max(20, spare))\n\
";
