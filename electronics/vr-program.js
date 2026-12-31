// The program the VR headset runs, the same file you would put on a real Pico.
export const MAIN = "# A VR headset: two small screens, two lenses, a motion sensor and two buttons on a Raspberry Pi Pico.\n\
# The same file runs on a real Pico with MicroPython, saved as main.py.\n\
# Tap B to face forward again. Hold B for the menu.\n\
from machine import Pin, SPI, I2C\n\
from math import sin, cos, atan2, sqrt, pi\n\
import framebuf, random, time\n\
\n\
# Which Pico pin each wire goes to. The screens share all of theirs except CS.\n\
CLK, DIN, DC = 18, 19, 20\n\
RST, BL = 21, 22\n\
CS_LEFT, CS_RIGHT = 17, 16\n\
SDA, SCL = 4, 5\n\
A, B = 14, 15\n\
\n\
SPEED = 24000000   # the screen chip's data sheet says 15 MHz. If the picture breaks up, use 12000000\n\
ROW0 = 20          # the glass starts 20 rows into the chip's memory\n\
INVERT = True      # change this if the colours look like a photo negative\n\
EYES = 0.063       # metres between your eyes\n\
ZOOM = 188         # how many dots one unit of tangent takes: screen width / 2 / tan(half the view)\n\
TURN = 0           # quarter turns to the left, if the motion sensor's Y arrow doesn't point forward\n\
WARP = 0.0         # raise a little if straight lines bow at the edges\n\
\n\
# ---------- the two screens\n\
W, H, BAND = 240, 280, 40\n\
work = bytearray(W * BAND * 2)     # one band of the picture is put together here, then sent\n\
view = memoryview(work)\n\
spi = SPI(0, baudrate=SPEED, sck=Pin(CLK), mosi=Pin(DIN))\n\
sides = [Pin(CS_LEFT, Pin.OUT, value=1), Pin(CS_RIGHT, Pin.OUT, value=1)]\n\
dc, rst, light = Pin(DC, Pin.OUT, value=0), Pin(RST, Pin.OUT, value=1), Pin(BL, Pin.OUT, value=0)\n\
\n\
def send(cs, cmd, data=b''):\n\
    cs(0); dc(0); spi.write(bytes((cmd,)))\n\
    if data:\n\
        dc(1); spi.write(data)\n\
    cs(1)\n\
\n\
def push(cs, x, y, w, h):\n\
    r = y + ROW0\n\
    send(cs, 0x2A, bytes((0, x, 0, x + w - 1)))\n\
    send(cs, 0x2B, bytes((r >> 8, r & 255, (r + h - 1) >> 8, (r + h - 1) & 255)))\n\
    send(cs, 0x2C, view[:w * h * 2])\n\
\n\
def rgb(r, g, b):\n\
    v = (r & 0xF8) << 8 | (g & 0xFC) << 3 | b >> 3\n\
    return (v & 255) << 8 | v >> 8     # the screen wants the high byte first\n\
\n\
rst(0); time.sleep_ms(20); rst(1); time.sleep_ms(150)\n\
for cs in sides: send(cs, 0x11)        # wake up\n\
time.sleep_ms(120)\n\
for cs in sides:\n\
    send(cs, 0x3A, b'\\x55'); send(cs, 0x36, b'\\x00')\n\
    send(cs, 0x21 if INVERT else 0x20)\n\
    for i in range(H // BAND): push(cs, 0, i * BAND, W, BAND)\n\
    send(cs, 0x29)\n\
light(1)\n\
\n\
SKY = 0\n\
INK, DIM, SAND = rgb(240, 236, 220), rgb(90, 110, 130), rgb(214, 180, 130)\n\
RED, GREEN, GOLD = rgb(236, 90, 60), rgb(100, 200, 110), rgb(246, 190, 60)\n\
BLUE, TIN, BROWN = rgb(80, 170, 240), rgb(170, 190, 200), rgb(180, 120, 70)\n\
\n\
# ---------- which way your head points\n\
class Head:\n\
    \"\"\"Turns are added up from the gyro. Gravity stops up and down from slipping. Nothing stops\n\
    left and right from slipping, so the view slowly turns by itself: B puts it straight.\"\"\"\n\
    def __init__(self):\n\
        self.q, self.last, self.off, self.ok = (1.0, 0.0, 0.0, 0.0), time.ticks_us(), (0, 0, 0), False\n\
        try:\n\
            self.i2c = I2C(0, sda=Pin(SDA), scl=Pin(SCL), freq=400000)\n\
            self.i2c.writeto_mem(0x68, 0x6B, b'\\x01')     # wake up\n\
            self.i2c.writeto_mem(0x68, 0x1A, b'\\x02')     # smooth out shaking above 94 Hz\n\
            self.i2c.writeto_mem(0x68, 0x1B, b'\\x10')     # up to 1000 degrees a second\n\
            self.i2c.writeto_mem(0x68, 0x1C, b'\\x00')     # up to 2 g\n\
            self.ok = self.i2c.readfrom_mem(0x68, 0x75, 1)[0] in (0x68, 0x70, 0x72)\n\
        except OSError:\n\
            pass\n\
        self.buf = bytearray(14)\n\
    def raw(self):\n\
        b = self.buf\n\
        self.i2c.readfrom_mem_into(0x68, 0x3B, b)\n\
        v = [b[i] << 8 | b[i + 1] for i in (0, 2, 4, 8, 10, 12)]\n\
        v = [n - 65536 if n > 32767 else n for n in v]\n\
        for i in range(TURN): v = [-v[1], v[0], v[2], -v[4], v[3], v[5]]\n\
        return v\n\
    def settle(self, n=100):\n\
        \"\"\"Sitting still, the gyro should read nothing. Whatever it does read is taken off from then on.\"\"\"\n\
        t = [0] * 6\n\
        for i in range(n):\n\
            t = [a + b for a, b in zip(t, self.raw())]\n\
            time.sleep_ms(4)\n\
        self.off = (t[3] / n, t[4] / n, t[5] / n)\n\
        x, y, z = t[0], t[1], t[2]                        # which way is down tells us how you're sitting\n\
        p, r = atan2(y, sqrt(x * x + z * z)) / 2, -atan2(x, z) / 2\n\
        self.q = (cos(p) * cos(r), sin(p) * cos(r), cos(p) * sin(r), sin(p) * sin(r))\n\
        self.last = time.ticks_us()\n\
    def feel(self):\n\
        ax, ay, az, gx, gy, gz = self.raw()\n\
        t = time.ticks_us()\n\
        dt = time.ticks_diff(t, self.last) / 1e6\n\
        self.last = t\n\
        k = 0.000532632                                   # one step of the gyro, in radians a second\n\
        o = self.off\n\
        gx, gy, gz = (gx - o[0]) * k, (gy - o[1]) * k, (gz - o[2]) * k\n\
        w, x, y, z = self.q\n\
        n = sqrt(ax * ax + ay * ay + az * az)\n\
        if 13000 < n < 20000:                             # only trust gravity when you aren't shaking\n\
            ax /= n; ay /= n; az /= n\n\
            ux, uy, uz = 2 * (x * z - w * y), 2 * (y * z + w * x), w * w - x * x - y * y + z * z\n\
            gx += (ay * uz - az * uy) * 0.6\n\
            gy += (az * ux - ax * uz) * 0.6\n\
            gz += (ax * uy - ay * ux) * 0.6\n\
        h = dt / 2\n\
        gx *= h; gy *= h; gz *= h\n\
        w, x, y, z = (w - x * gx - y * gy - z * gz, x + w * gx + y * gz - z * gy,\n\
                      y + w * gy - x * gz + z * gx, z + w * gz + x * gy - y * gx)\n\
        n = sqrt(w * w + x * x + y * y + z * z)\n\
        self.q = (w / n, x / n, y / n, z / n)\n\
    def axes(self):\n\
        \"\"\"Your own right, forward and up, seen from the world.\"\"\"\n\
        w, x, y, z = self.q\n\
        return (1 - 2 * (y * y + z * z), 2 * (x * y + w * z), 2 * (x * z - w * y),\n\
                2 * (x * y - w * z), 1 - 2 * (x * x + z * z), 2 * (y * z + w * x),\n\
                2 * (x * z + w * y), 2 * (y * z - w * x), 1 - 2 * (x * x + y * y))\n\
    def straighten(self):\n\
        m = self.axes()\n\
        a = atan2(m[3], m[4]) / 2\n\
        c, s = cos(a), sin(a)\n\
        w, x, y, z = self.q\n\
        self.q = (c * w - s * z, c * x - s * y, c * y + s * x, c * z + s * w)\n\
\n\
# ---------- drawing: lines in space become lines on both screens\n\
NEAR = 0.3\n\
segs, words = [], []\n\
\n\
def lines(points, edges, px=0.0, py=0.0, pz=0.0):\n\
    \"\"\"points are metres (right, forward, up). edges are (point, point, colour).\"\"\"\n\
    a, b, c, d, e, f, g, h, i = m\n\
    half, out = EYES / 2 * ZOOM, []\n\
    for x, y, z in points:\n\
        x -= px; y -= py; z -= pz\n\
        out.append((a * x + b * y + c * z, d * x + e * y + f * z, g * x + h * y + i * z))\n\
    for p, q, col in edges:\n\
        x0, y0, z0 = out[p]\n\
        x1, y1, z1 = out[q]\n\
        if y0 < NEAR:\n\
            if y1 < NEAR: continue\n\
            t = (NEAR - y0) / (y1 - y0)\n\
            x0 += (x1 - x0) * t; z0 += (z1 - z0) * t; y0 = NEAR\n\
        elif y1 < NEAR:\n\
            t = (NEAR - y1) / (y0 - y1)\n\
            x1 += (x0 - x1) * t; z1 += (z0 - z1) * t; y1 = NEAR\n\
        s0, s1 = half / y0, half / y1\n\
        x0 = x0 / y0; z0 = z0 / y0; x1 = x1 / y1; z1 = z1 / y1\n\
        if WARP:\n\
            k0, k1 = 1 - WARP * (x0 * x0 + z0 * z0), 1 - WARP * (x1 * x1 + z1 * z1)\n\
            x0 *= k0; z0 *= k0; x1 *= k1; z1 *= k1\n\
        x0 = 120 + x0 * ZOOM; x1 = 120 + x1 * ZOOM\n\
        if x0 < -20 and x1 < -20 or x0 > 260 and x1 > 260: continue\n\
        v0, v1 = int(140 - z0 * ZOOM), int(140 - z1 * ZOOM)\n\
        if v0 < 0 and v1 < 0 or v0 >= H and v1 >= H: continue\n\
        segs.append((v0, v1, int(x0 + s0), int(x1 + s1), int(x0 - s0), int(x1 - s1), col))\n\
\n\
def say(s, y, col=INK, x=None):\n\
    \"\"\"Words that stay in front of you. Both eyes get them in the same place, so they look far off.\"\"\"\n\
    words.append((s, 120 - len(s) * 4 if x is None else x, y, col))\n\
\n\
was = [[None] * (H // BAND) for i in range(2)]\n\
\n\
def show():\n\
    n = H // BAND\n\
    bands = [[] for i in range(n)]\n\
    for s in segs:\n\
        lo, hi = (s[0], s[1]) if s[0] < s[1] else (s[1], s[0])\n\
        for i in range(max(0, lo // BAND), min(n - 1, hi // BAND) + 1):\n\
            bands[i].append(s)\n\
    for eye in range(2):\n\
        cs, old, p = sides[eye], was[eye], 2 + eye * 2\n\
        for i in range(n):\n\
            lo, hi, top = W, -1, i * BAND\n\
            for s in bands[i]:\n\
                a, b = s[p], s[p + 1]\n\
                if a > b: a, b = b, a\n\
                if a < lo: lo = a\n\
                if b > hi: hi = b\n\
            for s, x, y, col in words:\n\
                if y < top + BAND and y + 8 > top:\n\
                    lo, hi = min(lo, x), max(hi, x + len(s) * 8)\n\
            lo, hi = max(0, lo), min(W - 1, hi)\n\
            new = (lo, hi) if hi >= lo else None\n\
            if old[i]:                                    # wipe what was there last time as well\n\
                lo, hi = min(lo, old[i][0]), max(hi, old[i][1])\n\
            old[i] = new\n\
            if hi < lo: continue\n\
            w = hi - lo + 1\n\
            fb = framebuf.FrameBuffer(work, w, BAND, framebuf.RGB565)\n\
            fb.fill(SKY)\n\
            for s in bands[i]:\n\
                fb.line(s[p] - lo, s[0] - top, s[p + 1] - lo, s[1] - top, s[6])\n\
            for s, x, y, col in words:\n\
                if y < top + BAND and y + 8 > top:\n\
                    fb.text(s, x - lo, y - top, col)\n\
            push(cs, lo, top, w, BAND)\n\
            if head.ok and i & 1: head.feel()             # keep feeling for turns while drawing\n\
    segs.clear()\n\
    words.clear()\n\
\n\
# ---------- shapes\n\
def ring(n, r, z, turn=0.0, x=0.0, y=0.0):\n\
    return [(x + r * cos(turn + i * 2 * pi / n), y + r * sin(turn + i * 2 * pi / n), z) for i in range(n)]\n\
\n\
def loop(n, c, base=0):\n\
    return [(base + i, base + (i + 1) % n, c) for i in range(n)]\n\
\n\
class Paddock:\n\
    \"\"\"A shed, a windmill, a tank, a ute, a gum tree and a roo. Hold A to walk where you look.\"\"\"\n\
    name = 'PADDOCK'\n\
    def __init__(self):\n\
        random.seed(4)\n\
        hills = [(x, y, random.choice((4, 8, 14, 9))) for x, y, z in ring(20, 160, 0)]\n\
        self.far = hills, loop(20, DIM)\n\
        P, E = [], []\n\
        def add(pts, edges):\n\
            n = len(P)\n\
            P.extend(pts)\n\
            E.extend((a + n, b + n, c) for a, b, c in edges)\n\
        add([(-12, 13, 0), (-6, 13, 0), (-6, 20, 0), (-12, 20, 0), (-12, 13, 3), (-6, 13, 3), (-6, 20, 3),\n\
             (-12, 20, 3), (-9, 13, 4.4), (-9, 20, 4.4)],\n\
            loop(4, RED) + [(i, i + 4, RED) for i in range(4)] +\n\
            [(4, 8, TIN), (5, 8, TIN), (7, 9, TIN), (6, 9, TIN), (8, 9, TIN), (4, 7, TIN), (5, 6, TIN)])\n\
        add(ring(6, 2, 0, 0, 12, 19) + ring(6, 2, 2.4, 0, 12, 19), loop(6, TIN) + loop(6, TIN, 6) + [(i, i + 6, TIN) for i in range(6)])\n\
        add([(5, 11, 0), (7, 11, 0), (7, 13, 0), (5, 13, 0), (6, 12, 7.6), (5.5, 11.5, 3.8), (6.5, 11.5, 3.8), (6.5, 12.5, 3.8), (5.5, 12.5, 3.8)],\n\
            [(i, 4, SAND) for i in range(4)] + loop(4, SAND, 5))\n\
        add([(-4, 7, 0.4), (-2.2, 7, 0.4), (-2.2, 11.8, 0.4), (-4, 11.8, 0.4), (-4, 7, 1.1), (-2.2, 7, 1.1), (-2.2, 11.8, 1.1),\n\
             (-4, 11.8, 1.1), (-3.9, 8.4, 1.9), (-2.3, 8.4, 1.9), (-2.3, 9.8, 1.9), (-3.9, 9.8, 1.9)],\n\
            loop(4, INK) + loop(4, INK, 4) + loop(4, BLUE, 8) + [(i, i + 4, INK) for i in range(4)] +\n\
            [(4, 8, BLUE), (5, 9, BLUE), (6, 10, BLUE), (7, 11, BLUE)])\n\
        add([(1, 22, 0), (1.2, 22, 3), (-0.6, 22, 5.5), (2.8, 22, 5.8), (1.4, 22, 6.6), (-1.6, 22, 6), (4, 22, 6.6)],\n\
            [(0, 1, BROWN), (1, 2, BROWN), (1, 3, BROWN), (1, 4, BROWN), (2, 5, GREEN), (2, 4, GREEN), (3, 6, GREEN), (3, 4, GREEN), (5, 4, GREEN), (6, 4, GREEN)])\n\
        add([(-1, 3, 0), (-1, 60, 0), (1, 3, 0), (1, 60, 0)], [(0, 1, BROWN), (2, 3, BROWN)])\n\
        self.still = P, E\n\
        self.rim = loop(6, GOLD) + [(6, i, GOLD) for i in range(6)] + [(6, 7, GOLD)]\n\
        self.roo = [(0, 0, 1.5), (0, 0.15, 1.2), (0, -0.2, 0.6), (0, -0.9, 0.1), (0, 0.1, 0), (0, 0.35, 1.3), (0, 0.3, 0.8)]\n\
        self.hops = [(0, 1, SAND), (1, 2, SAND), (2, 3, SAND), (2, 4, SAND), (0, 5, SAND), (1, 5, SAND), (1, 6, SAND)]\n\
    def start(self):\n\
        self.x, self.y = 0.0, 0.0\n\
    def step(self, dt, go, hit):\n\
        if go:\n\
            n = sqrt(m[3] * m[3] + m[4] * m[4]) or 1\n\
            self.x += m[3] / n * dt * 2.5\n\
            self.y += m[4] / n * dt * 2.5\n\
        t = time.ticks_ms() / 1000\n\
        lines(self.far[0], self.far[1])\n\
        lines(self.still[0], self.still[1], self.x, self.y, 1.6)\n\
        a = t * 1.3\n\
        lines([(6 + 1.6 * cos(a + i * pi / 3), 11, 7.6 + 1.6 * sin(a + i * pi / 3)) for i in range(6)] + [(6, 11, 7.6), (6, 13.8, 7.6)], self.rim, self.x, self.y, 1.6)\n\
        h = t * 1.6\n\
        lines(self.roo, self.hops, self.x - 3, self.y - (6 + h * 2.2 % 26), 1.6 - abs(sin(h * pi / 2)))\n\
\n\
class Stars:\n\
    \"\"\"The bright stars over New South Wales at about 10 on a January night. South is ahead of you.\"\"\"\n\
    name = 'STARS'\n\
    list = (('Acrux', 12.44, -63.1), ('Mimosa', 12.80, -59.7), ('Gacrux', 12.52, -57.1), ('Imai', 12.25, -58.7),\n\
            ('Alpha Centauri', 14.66, -60.8), ('Hadar', 14.06, -60.4), ('Canopus', 6.40, -52.7), ('Achernar', 1.63, -57.2),\n\
            ('Sirius', 6.75, -16.7), ('Mirzam', 6.38, -18.0), ('Wezen', 7.14, -26.4), ('Adhara', 6.98, -29.0), ('Aludra', 7.40, -29.3),\n\
            ('Betelgeuse', 5.92, 7.4), ('Bellatrix', 5.42, 6.3), ('Mintaka', 5.53, -0.3), ('Alnilam', 5.60, -1.2), ('Alnitak', 5.68, -1.9),\n\
            ('Rigel', 5.24, -8.2), ('Saiph', 5.80, -9.7), ('Aldebaran', 4.60, 16.5), ('Procyon', 7.66, 5.2))\n\
    join = ((0, 2), (1, 3), (4, 5), (8, 9), (8, 10), (10, 11), (10, 12), (13, 14), (14, 15), (15, 16), (16, 17), (17, 13), (15, 18), (17, 19), (18, 19))\n\
    def __init__(self):\n\
        lat, now = -33.9 * pi / 180, 5.0\n\
        self.at = []\n\
        for name, ra, dec in self.list:\n\
            h, d = (now - ra) * pi / 12, dec * pi / 180\n\
            north = cos(lat) * sin(d) - sin(lat) * cos(d) * cos(h)\n\
            self.at.append((cos(d) * sin(h) * 50, -north * 50, (sin(lat) * sin(d) + cos(lat) * cos(d) * cos(h)) * 50))\n\
        self.lines = [(a, b, DIM) for a, b in self.join]\n\
        P, E = [], []\n\
        for x, y, z in self.at:\n\
            n = len(P)\n\
            P.extend(((x - .5, y, z), (x + .5, y, z), (x, y, z - .5), (x, y, z + .5), (x, y - .5, z), (x, y + .5, z)))\n\
            E.extend(((n, n + 1, INK), (n + 2, n + 3, INK), (n + 4, n + 5, INK)))\n\
        self.marks = P, E\n\
        self.ground = ring(16, 60, -2), loop(16, BROWN)\n\
    def start(self):\n\
        pass\n\
    def step(self, dt, go, hit):\n\
        lines(self.at, self.lines)\n\
        lines(self.marks[0], self.marks[1])\n\
        lines(self.ground[0], self.ground[1])\n\
        best, name = 48.8, ''\n\
        for i, (x, y, z) in enumerate(self.at):\n\
            c = m[3] * x + m[4] * y + m[5] * z\n\
            if c > best: best, name = c, self.list[i][0]\n\
        if name: say(name, 176, GOLD)\n\
\n\
class Clays:\n\
    \"\"\"Ten clay targets. Put the cross on one and press A.\"\"\"\n\
    name = 'CLAYS'\n\
    shape = [(0, 0, .3), (.45, 0, 0), (0, 0, -.12), (-.45, 0, 0), (0, .45, 0), (0, -.45, 0)]\n\
    faces = [(0, 1, GOLD), (1, 2, RED), (2, 3, RED), (3, 0, GOLD), (1, 4, RED), (4, 3, RED), (3, 5, RED), (5, 1, RED)]\n\
    def __init__(self):\n\
        self.floor = ring(16, 60, -1.6), loop(16, GREEN)\n\
        self.best = 0\n\
    def start(self):\n\
        random.seed(time.ticks_us())\n\
        self.left, self.score, self.t, self.wait, self.bits = 10, 0, None, 1.0, []\n\
    def step(self, dt, go, hit):\n\
        lines(self.floor[0], self.floor[1])\n\
        segs.append((140, 140, 112, 128, 112, 128, INK))\n\
        segs.append((132, 148, 120, 120, 120, 120, INK))\n\
        if self.t is None:\n\
            self.wait -= dt\n\
            if self.wait < 0:\n\
                if not self.left:\n\
                    self.best = max(self.best, self.score)\n\
                    say('%d of 10' % self.score, 90, GOLD)\n\
                    say('Best %d. A: again' % self.best, 176)\n\
                    if hit: self.start()\n\
                    return\n\
                s = random.choice((-1, 1))\n\
                self.left -= 1\n\
                self.t = 0.0\n\
                self.p = [-12.0 * s, 14.0, -1.0]\n\
                self.v = [random.uniform(7, 10) * s, random.uniform(2, 5), random.uniform(10, 13)]\n\
        else:\n\
            self.t += dt\n\
            self.v[2] -= 7 * dt\n\
            for i in range(3): self.p[i] += self.v[i] * dt\n\
            x, y, z = self.p\n\
            lines(self.shape, self.faces, -x, -y, -z)\n\
            if hit:\n\
                c = (m[3] * x + m[4] * y + m[5] * z) / sqrt(x * x + y * y + z * z)\n\
                if c > 0.9945:                            # within 6 degrees\n\
                    self.score += 1\n\
                    self.bits = [[x, y, z, random.uniform(-4, 4), random.uniform(-4, 4), random.uniform(-2, 4)] for i in range(6)]\n\
                    self.t = None\n\
            if self.t is not None and z < -1.6: self.t = None\n\
            if self.t is None: self.wait = 0.9\n\
        for b in self.bits[:]:\n\
            for i in range(3): b[i] += b[i + 3] * dt\n\
            b[5] -= 7 * dt\n\
            if b[2] < -1.6: self.bits.remove(b)\n\
        if self.bits:\n\
            lines([(b[0], b[1], b[2]) for b in self.bits] + [(b[0] + .3, b[1], b[2] + .2) for b in self.bits], [(i, i + len(self.bits), GOLD) for i in range(len(self.bits))])\n\
        say('%d hit  %d left' % (self.score, self.left), 220, DIM)\n\
\n\
# ---------- the menu floats in front of you: look at a sign and press A\n\
class Menu:\n\
    def __init__(self):\n\
        P, E = [], []\n\
        self.spots = [(sin(a) * 6, cos(a) * 6) for a in (-0.62, 0, 0.62)]\n\
        for i, (x, y) in enumerate(self.spots):\n\
            r, f, n = y / 6, x / 6, len(P)\n\
            P.extend((x + r * k, y - f * k, z) for k, z in ((-1.3, -.7), (1.3, -.7), (1.3, .7), (-1.3, .7)))\n\
        self.P = P\n\
        self.floor = ring(16, 40, -1.6), loop(16, DIM)\n\
    def step(self):\n\
        lines(self.floor[0], self.floor[1])\n\
        look, best = None, 0.93\n\
        for i, (x, y) in enumerate(self.spots):\n\
            c = (m[3] * x + m[4] * y) / 6\n\
            if c > best: best, look = c, i\n\
        E = []\n\
        for i in range(3): E += loop(4, GOLD if i == look else DIM, i * 4)\n\
        lines(self.P, E)\n\
        for i, (x, y) in enumerate(self.spots):\n\
            d = m[3] * x + m[4] * y\n\
            if d > 3:\n\
                u, v = int(120 + ZOOM * (m[0] * x + m[1] * y) / d), int(140 - ZOOM * (m[6] * x + m[7] * y) / d)\n\
                s = worlds[i].name\n\
                if len(s) * 4 < u < W - len(s) * 4 and 0 < v < H - 8: say(s, v - 4, GOLD if i == look else INK, u - len(s) * 4)\n\
        return look\n\
\n\
keys = [Pin(n, Pin.IN, Pin.PULL_UP) for n in (A, B)]\n\
head = Head()\n\
m = head.axes()\n\
say('HOLD STILL', 136)\n\
show()\n\
if head.ok:\n\
    head.settle()\n\
else:\n\
    print('No motion sensor at 0x68. Check its four wires.')\n\
worlds = [Stars(), Paddock(), Clays()]\n\
menu, world = Menu(), None\n\
before, held, count, mark = [False, False], 0.0, 0, time.ticks_ms()\n\
last = time.ticks_ms()\n\
print('Ready')\n\
\n\
while True:\n\
    t = time.ticks_ms()\n\
    dt = min(0.25, time.ticks_diff(t, last) / 1000)\n\
    last = t\n\
    a, b = [not k.value() for k in keys]\n\
    hit = a and not before[0]\n\
    if b:\n\
        held += dt\n\
        if held > 0.7 and world:\n\
            world = None\n\
    elif before[1]:\n\
        if held < 0.7: head.straighten()\n\
        held = 0.0\n\
    before = [a, b]\n\
    if head.ok: head.feel()\n\
    m = head.axes()\n\
    if not head.ok: say('NO SENSOR', 40, RED)\n\
    if world:\n\
        world.step(dt, a, hit)\n\
    else:\n\
        pick = menu.step()\n\
        if hit and pick is not None:\n\
            world = worlds[pick]\n\
            world.start()\n\
    show()\n\
    count += 1\n\
    if time.ticks_diff(time.ticks_ms(), mark) > 5000:\n\
        print('%.1f pictures a second' % (count * 1000 / time.ticks_diff(time.ticks_ms(), mark)))\n\
        count, mark = 0, time.ticks_ms()\n\
    time.sleep_ms(1)\n\
";
