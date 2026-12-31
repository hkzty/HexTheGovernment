# A tiny drone. This Pico W keeps it level, holds its height, and takes orders from your phone.
# The same file runs on a real Pico W with MicroPython, saved as main.py.
# Copy PiicoDev_VL53L1X.py and PiicoDev_Unified.py to the Pico too. They read the height sensor.
# TAKE THE PROPELLERS OFF until every check on the page has passed.
from machine import Pin, PWM, I2C, ADC
from math import atan2, sqrt, cos
from PiicoDev_VL53L1X import PiicoDev_VL53L1X
import binascii, hashlib, machine, network, socket, struct, time

machine.freq(200000000)              # run the Pico faster than usual: it has 250 decisions a second to make

NAME, PASSWORD = 'my-drone', 'change-me-now'     # its own Wi-Fi. Join it, then open http://192.168.4.1

# Which Pico pin each wire goes to. Looking down on it, nose up: 1 front left, 2 front right, 3 back right, 4 back left.
M1, M2, M3, M4 = 6, 7, 8, 9
SDA, SCL = 4, 5                      # the motion sensor and the height sensor share these
VOLTS = 26                           # the battery, through the two resistors

# ---------- numbers to tune, with the drone tied down and glasses on
HOVER = 0.56                         # the share of full lift that just holds it up
TILT = 12                            # the most it leans, in degrees
LEAN = 5.0                           # how hard it turns towards the lean you asked for
RATE_P, RATE_I, RATE_D = 0.0011, 0.0016, 0.000022
SPIN_P, SPIN_I = 0.004, 0.003
UP_P, UP_V, UP_I = 0.44, 0.21, 0.35  # height: how far off, how fast it moves, and what's left over
CEILING = 1.6                        # metres. It won't go higher than this
LOW = 3.3                            # volts. Below this it lands itself, to save the battery
LOOP = 4000                          # one turn of the main loop, in millionths of a second: 250 a second

i2c = I2C(0, sda=Pin(SDA), scl=Pin(SCL), freq=400000)
motors = [PWM(Pin(p), freq=8000, duty_u16=0) for p in (M1, M2, M3, M4)]
def stop():
    for m in motors: m.duty_u16(0)
def give_up(why):
    stop()
    print(why)
    raise SystemExit

# ---------- sensors
def imu(): return struct.unpack('>7h', i2c.readfrom_mem(0x68, 0x3B, 14))
def volts(): return battery.read_u16() * 3.3 / 65535 * 5.7
battery = ADC(Pin(VOLTS))
try:
    for reg, v in ((0x6B, 1), (0x1A, 2), (0x1B, 0x10), (0x1C, 0x10)): i2c.writeto_mem(0x68, reg, bytes((v,)))
except OSError: give_up('The motion sensor does not answer. Check its four wires.')
try: PiicoDev_VL53L1X(bus=0, sda=Pin(SDA), scl=Pin(SCL))
except (OSError, RuntimeError): give_up('The height sensor does not answer. Check its four wires.')
G, D = 4096, 32.8                    # what the motion sensor says for one g, and for one degree a second

def settle():
    """Sit still on the floor for a second: learn what the sensor says when nothing moves."""
    while True:
        total, lo, hi = [0] * 7, 32767, -32768
        for i in range(200):
            r = imu()
            for k in range(7): total[k] += r[k]
            lo, hi = min(lo, r[4]), max(hi, r[4])
            time.sleep_ms(4)
        if hi - lo < 5 * D: return [t / 200 for t in total]
        print('Hold it still')

def eye():
    """A new height in metres, or None if there is nothing new."""
    global count
    d = i2c.readfrom_mem(0x29, 0x0089, 17, addrsize=16)
    if d[2] == count: return None
    count = d[2]
    return (d[13] << 8 | d[14]) / 1000 if d[0] == 9 else None

# ---------- the phone page. One line stays open, so an order takes a moment, not a whole page load
PAGE = b"""HTTP/1.0 200 OK\r\nContent-Type: text/html\r\nConnection: close\r\n\r\n<!doctype html><meta name=viewport content="width=device-width,user-scalable=no"><title>Drone</title>
<style>body{background:#0f2b33;color:#fff;font:18px sans-serif;text-align:center;margin:8px;touch-action:none;user-select:none;-webkit-user-select:none}.p{display:inline-block;width:46%;height:44vw;border-radius:16px;background:#24404b;margin:1%;line-height:44vw}button{width:30%;height:64px;margin:1%;border:0;border-radius:12px;background:#6fd0e6;font:inherit}#x{background:#ff6a5a;width:94%}</style>
<p id=s>Joining</p><button onclick="w.send('T')">Take off</button><button onclick="w.send('L')">Land</button><p><div class=p id=a>Up, turn</div><div class=p id=b>Lean</div><button id=x onpointerdown="w.send('X')">STOP</button>
<script>const $=i=>document.getElementById(i),v={a:[0,0],b:[0,0]};let w;const j=()=>{w=new WebSocket('ws://'+location.host+'/w');w.onmessage=e=>$('s').textContent=e.data;w.onclose=()=>{$('s').textContent='Lost it';setTimeout(j,500)}};j();
for(const k of'ab'){const e=$(k),f=t=>{const r=e.getBoundingClientRect(),c=x=>Math.max(-100,Math.min(100,Math.round(x*200)));v[k]=[c((t.clientX-r.left)/r.width-.5),-c((t.clientY-r.top)/r.height-.5)]};e.onpointerdown=t=>{e.setPointerCapture(t.pointerId);f(t)};e.onpointermove=t=>t.buttons&&f(t);e.onpointerup=e.onpointercancel=()=>v[k]=[0,0]}
setInterval(()=>w.readyState==1&&w.send([...v.b,...v.a].join()),50)</script>"""
wifi = network.WLAN(network.AP_IF)
wifi.config(essid=NAME, password=PASSWORD)
wifi.active(True)
door = socket.socket()
door.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
door.bind(('0.0.0.0', 80))
door.listen(2)
door.setblocking(False)
phone, waiting = None, b''

def visitor():
    """Someone at the door: hand over the page, or open the line."""
    global phone, waiting
    try: c, _ = door.accept()
    except OSError: return
    try:
        c.settimeout(0.3)
        ask = c.recv(1000)
        k = ask.lower().find(b'sec-websocket-key:')
        if k < 0:
            c.sendall(PAGE)
            c.close()
            return
        key = ask[k + 18:].split(b'\r\n')[0].strip()
        good = binascii.b2a_base64(hashlib.sha1(key + b'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest()).strip()
        c.sendall(b'HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + good + b'\r\n\r\n')
        c.setblocking(False)
        phone, waiting = c, b''
    except OSError: c.close()

def orders():
    """Every message that has come down the line since last time."""
    global phone, waiting
    out = []
    try: more = phone.recv(256)
    except OSError: more = None
    if more == b'': phone = None                 # it hung up
    elif more: waiting += more
    while len(waiting) >= 6:
        n = waiting[1] & 127
        if n > 100 or waiting[0] & 15 == 8:      # not one of ours, or goodbye
            phone, waiting = None, b''
            break
        if len(waiting) < 6 + n: break
        out.append(bytes(waiting[6 + i] ^ waiting[2 + (i & 3)] for i in range(n)))
        waiting = waiting[6 + n:]
    return out

def tell(s):
    global phone
    if phone:
        try: phone.send(bytes((0x81, len(s))) + s.encode())
        except OSError: phone = None

# ---------- get ready
print('Keep it still and flat')
still = settle()
flat = (atan2(still[1], still[2]) * 57.3, atan2(-still[0], still[2]) * 57.3)
if abs(flat[0]) > 10 or abs(flat[1]) > 10: give_up('Put it on a flat floor, the right way up, and start again.')
one_g = sqrt(still[0] ** 2 + still[1] ** 2 + still[2] ** 2)
count = -1
print('Ready. Join its Wi-Fi, then open http://' + wifi.ifconfig()[0])

roll = pitch = 0.0                   # how far it leans: right, and nose down, in degrees
high = climb = 0.0                   # how high it is, and how fast that changes
goal, base = 0.0, 0.0                # the height we want, and the floor's own reading
state = 'DOWN'                       # DOWN, FLY, LAND
sticks = [0, 0, 0, 0]                # right, ahead, turn right, up: -100 to 100
heard, ir, ip, iy, iz = 0, 0.0, 0.0, 0.0, 0.0
wr = wp = 0.0
turn, slow, power = 0, 0, 4.2

def cut(why):
    global state
    stop()
    if state != 'DOWN': print(why)
    state = 'DOWN'
    tell(why)

# ---------- main loop
due = time.ticks_us()
while True:
    turn += 1
    now, began = time.ticks_ms(), time.ticks_us()
    dt = LOOP / 1000000

    # which way up are we? The gyro is quick and drifts, gravity is slow and true. Mix them.
    ax, ay, az, _, gx, gy, gz = imu()
    gx, gy, gz = (gx - still[4]) / D, (gy - still[5]) / D, (gz - still[6]) / D
    roll += gx * dt
    pitch += gy * dt
    if az > 1000:
        k = 0.02 if state == 'DOWN' else 0.001     # on the floor, trust gravity more
        roll += (atan2(ay, az) * 57.3 - flat[0] - roll) * k
        pitch += (atan2(-ax, az) * 57.3 - flat[1] - pitch) * k

    # how high are we? The same trick: the motion sensor fills in between looks at the floor
    lift = cos(roll / 57.3) * cos(pitch / 57.3)
    climb += (az / one_g * lift - 1) * 9.8 * dt
    high += climb * dt
    if turn % 5 == 0:
        h = eye()
        if h is not None:
            if state == 'DOWN': base, high, climb = h, 0.0, 0.0
            else:
                off = (h - base) * lift - high
                high += off * 0.35
                climb += off * 1.6

    # orders from the phone
    if phone:
        for m in orders():
            heard = now
            if m == b'X': cut('Stopped')
            elif m == b'T' and state == 'DOWN':
                if power < LOW + 0.2: tell('Charge it first')
                elif slow > 25: tell('The program is too slow to fly')
                elif abs(roll) > 8 or abs(pitch) > 8: tell('Put it on a flat floor')
                else:
                    state, goal, ir, ip, iy, iz = 'FLY', 0.6, 0.0, 0.0, 0.0, 0.0
                    print('Taking off')
            elif m == b'L' and state == 'FLY':
                state = 'LAND'
                print('Landing')
            elif b',' in m:
                try: sticks = [max(-100, min(100, int(v))) for v in m.split(b',')][:4]
                except ValueError: pass
    elif state == 'DOWN' and turn % 25 == 0: visitor()
    if turn % 125 == 0:                          # twice a second
        power += (volts() - power) * 0.4
        tell('%s %.1f m, %.2f V' % (state, abs(high), power))
        if state == 'FLY' and power < LOW:
            state = 'LAND'
            print('Battery low. Landing')
    if state == 'FLY' and time.ticks_diff(now, heard) > 500:
        state, sticks = 'LAND', [0, 0, 0, 0]     # no word from the phone: come down by itself
        print('Lost the phone. Landing')

    if state != 'DOWN':
        if abs(roll) > 55 or abs(pitch) > 55: cut('It tipped over')
        elif abs(gz) > 450: cut('It is spinning. Check which way each propeller turns')
        if state == 'LAND':
            rise = -0.35
            goal += rise * dt
            if high < 0.05 or goal < -0.5: cut('Landed')
        else:
            rise = sticks[3] * 0.006
            if goal + rise * dt > CEILING or goal + rise * dt < 0.25: rise = 0
            goal += rise * dt

    if state != 'DOWN':
        # height: more lift when we lean, because some of it points sideways
        e = max(-0.4, min(0.4, goal - high))
        iz = max(-0.2, min(0.2, iz + e * UP_I * dt))
        push = (HOVER + UP_P * e + UP_V * (rise - climb) + iz) / max(0.7, lift)
        push = max(0.15, min(0.85, push))

        # lean: how fast should it turn to get there, then make it turn that fast
        er = (sticks[0] * TILT / 100 - roll) * LEAN - gx
        ep = (sticks[1] * TILT / 100 - pitch) * LEAN - gy
        ey = -sticks[2] * 1.2 - gz
        ir = max(-60, min(60, ir + er * dt))
        ip = max(-60, min(60, ip + ep * dt))
        iy = max(-60, min(60, iy + ey * dt))
        r = er * RATE_P + ir * RATE_I - (gx - wr) / dt * RATE_D
        p = ep * RATE_P + ip * RATE_I - (gy - wp) / dt * RATE_D
        y = max(-0.12, min(0.12, ey * SPIN_P + iy * SPIN_I))
        wr, wp = gx, gy

        # share it between the motors. 1 and 3 turn clockwise, so more of them turns the drone left
        full = 3.7 / max(3.2, power) * 65535
        for m, u in zip(motors, (push + r - p + y, push - r - p - y, push - r + p + y, push + r + p - y)):
            m.duty_u16(int(min(1, sqrt(max(0.02, min(1, u))) * full / 65535) * 65535))

    # keep to 250 turns a second
    slow = slow * 0.98 + (2 if time.ticks_diff(time.ticks_us(), began) > LOOP else 0)    # how often it runs late, in percent
    due = time.ticks_add(due, LOOP)
    spare = time.ticks_diff(due, time.ticks_us())
    if spare < -LOOP: due = time.ticks_us()
    time.sleep_us(max(20, spare))
