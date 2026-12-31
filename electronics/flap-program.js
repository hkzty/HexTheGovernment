// The program this build runs, the same file you would put on a real Pico.
export const MAIN = "# A split-flap display, like an old railway station board. Four letters, each a drum of 40 flaps.\n\
# It shows the time, and any words you send it from your phone.\n\
# The same file runs on a real Pico W with MicroPython, saved as main.py.\n\
# Button A: clock or words. Button B: the next phrase.\n\
from machine import Pin\n\
import network, ntptime, socket, time\n\
\n\
# Change these to match your Wi-Fi.\n\
WIFI, PASSWORD = 'your wi-fi', 'its password'\n\
PHRASES = ['FREE', 'BUSY', 'BACK IN 5 MIN', 'HI!']\n\
\n\
# Which Pico pin each wire goes to. Each motor board takes four pins in a row, starting here.\n\
M1, M2, M3, M4 = 0, 4, 8, 12\n\
H1, H2, H3, H4 = 16, 17, 18, 19      # the magnet sensors\n\
A, B = 20, 21\n\
\n\
FLAPS = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.!?'    # the order they sit on the drum\n\
TURN = 2037.89                       # motor steps in one turn. Sellers say 2048, but one builder measured this\n\
ONE = TURN / len(FLAPS)              # steps from one flap to the next\n\
OFFSET = [36, 54, 27, 66]            # steps from the magnet to the blank flap. Every drum you build is different\n\
HOLD = 2500                          # how long each part of a long message stays, in thousandths of a second\n\
COILS = ((1, 1, 0, 0), (0, 1, 1, 0), (0, 0, 1, 1), (1, 0, 0, 1))    # two coils on at a time, for the most push\n\
\n\
class Letter:\n\
    \"\"\"One drum, its motor and its magnet sensor.\"\"\"\n\
    def __init__(self, i, first, sensor):\n\
        self.name = 'Letter %d' % (i + 1)\n\
        self.pins = [Pin(first + k, Pin.OUT, value=0) for k in range(4)]\n\
        self.sensor = Pin(sensor, Pin.IN, Pin.PULL_UP)     # reads 0 when the magnet is near\n\
        self.offset, self.want, self.coil = OFFSET[i], 0, 0\n\
        self.tries = 0\n\
        self.find()\n\
\n\
    def find(self):\n\
        \"\"\"Lose count on purpose, and look for the magnet again.\"\"\"\n\
        self.state, self.n, self.at, self.left, self.saw = 'LEAVE', 0, 0, 0, True\n\
\n\
    def show(self, flap):\n\
        self.want = flap\n\
        if self.state == 'STILL': self.aim()\n\
\n\
    def aim(self):\n\
        \"\"\"How many steps to the middle of the flap we want. Drums only turn one way.\"\"\"\n\
        gap = ((self.want + 0.5) * ONE + self.offset - self.at) % TURN\n\
        self.left = 0 if gap > TURN - ONE * 0.6 else int(gap)     # already there, give or take\n\
        self.state = 'GO' if self.left else 'STILL'\n\
\n\
    def step(self):\n\
        self.coil = (self.coil + 1) & 3\n\
        for p, v in zip(self.pins, COILS[self.coil]): p.value(v)\n\
        self.n += 1\n\
\n\
    def rest(self):\n\
        \"\"\"No current, so nothing gets hot. The gears hold the drum still.\"\"\"\n\
        for p in self.pins: p.value(0)\n\
\n\
    def tick(self, t):\n\
        \"\"\"Called 480 times a second: one small move.\"\"\"\n\
        s = self.state\n\
        if s == 'STILL' or s == 'STUCK': return\n\
        near = not self.sensor.value()\n\
        if s == 'GO':\n\
            self.step()\n\
            self.at += 1\n\
            self.left -= 1\n\
            if self.at >= TURN: self.at, self.saw = self.at - TURN, False\n\
            # The magnet must turn up where we expect it, every time round. If not, we've lost count.\n\
            if near and 180 < self.at < TURN - 40: return self.lost()\n\
            if near and self.at <= 180: self.saw = True\n\
            if self.at >= 180 and not self.saw: return self.lost()\n\
            if self.left <= 0: self.state, self.n = 'SETTLE', 0\n\
        elif s == 'SETTLE':                          # let the last step finish before the current goes off\n\
            self.n += 1\n\
            if self.n > 12:\n\
                self.aim()                           # the words may have changed on the way\n\
                if self.state == 'STILL': self.rest()\n\
        elif s == 'LEAVE':                           # if we start on the magnet, get well clear of it\n\
            self.step()\n\
            if near: self.n = 0\n\
            if self.n > 80: self.state, self.n = 'SEEK', 0\n\
        elif s == 'SEEK':                            # quick look for the magnet\n\
            self.step()\n\
            if near: self.state, self.n = 'ROUND', 0\n\
            elif self.n > TURN * 2: self.stuck()\n\
        elif s == 'ROUND':                           # go almost all the way round again\n\
            self.step()\n\
            if self.n > TURN - 190: self.state, self.n = 'CREEP', 0\n\
        elif s == 'CREEP' and t % 6 == 0:            # then slowly: this sensor only looks about ten times a second\n\
            self.step()\n\
            if near:\n\
                self.at, self.saw, self.tries = 0, True, 0\n\
                self.aim()\n\
            elif self.n > 420: self.stuck()\n\
\n\
    def lost(self):\n\
        self.tries += 1\n\
        print(self.name, 'slipped. Finding its place again')\n\
        if self.tries > 3: self.stuck()\n\
        else: self.find()\n\
\n\
    def stuck(self):\n\
        self.state = 'STUCK'\n\
        self.rest()\n\
        print(self.name, 'never finds its magnet. Is the drum turning? Is the sensor close to it?')\n\
\n\
letters = [Letter(i, m, h) for i, (m, h) in enumerate(((M1, H1), (M2, H2), (M3, H3), (M4, H4)))]\n\
\n\
# ---------- words\n\
def parts(text):\n\
    \"\"\"Cut a message into fours, at the spaces where it can.\"\"\"\n\
    out, line = [], ''\n\
    for w in ''.join(c if c in FLAPS else ' ' for c in text.upper()).split() or ['']:\n\
        while True:\n\
            if len(line) + len(w) + (1 if line else 0) <= 4:\n\
                line += (' ' if line else '') + w\n\
                break\n\
            if line: out, line = out + [line], ''\n\
            else: out, w = out + [w[:4]], w[4:]\n\
    return out + [line] if line or not out else out\n\
\n\
def show(four):\n\
    print('Showing', repr(four))\n\
    for x, c in zip(letters, (four + '    ')[:4]): x.show(FLAPS.index(c))\n\
\n\
# ---------- the time in New South Wales\n\
def local(t):\n\
    \"\"\"Ten hours ahead of UTC, and eleven from the first Sunday in October to the first in April.\"\"\"\n\
    y, mo, d, h, mi, s, wd, _ = time.gmtime(t + 36000)\n\
    sunday = d - (wd + 1) % 7                        # the last Sunday, today included\n\
    past = sunday > 0 and not (wd == 6 and d < 8 and h < 2)\n\
    summer = mo > 10 or mo < 4 or (mo == 10 and past) or (mo == 4 and not past)\n\
    return time.gmtime(t + (39600 if summer else 36000))\n\
\n\
# ---------- Wi-Fi and the phone page\n\
PAGE = b\"\"\"HTTP/1.0 200 OK\\r\\n\
Content-Type: text/html\\r\\n\
Connection: close\\r\\n\
\\r\\n\
<!doctype html><meta name=viewport content=\"width=device-width\"><title>Flaps</title>\n\
<style>body{background:#0f2b33;color:#fff;text-align:center;font:20px sans-serif}input,button{width:90%;height:64px;margin:8px;border:0;border-radius:12px;font:inherit;text-align:center}button{background:#6fd0e6}</style>\n\
<h1>Split-flap</h1><form onsubmit=\"go('w/'+encodeURIComponent(t.value));return false\"><input id=t maxlength=40 placeholder=\"Your words\"><button>Show it</button></form><button onclick=\"go('clock')\">Clock</button>\n\
<script>const t=document.getElementById('t'),go=p=>fetch('/'+p).catch(()=>0)</script>\"\"\"\n\
wifi = network.WLAN(network.STA_IF)\n\
wifi.active(True)\n\
wifi.connect(WIFI, PASSWORD)\n\
for i in range(150):\n\
    if wifi.isconnected(): break\n\
    time.sleep_ms(100)\n\
door, clock = None, False\n\
if wifi.isconnected():\n\
    for i in range(3):\n\
        try:\n\
            ntptime.settime()\n\
            clock = True\n\
            break\n\
        except OSError: time.sleep_ms(500)\n\
    door = socket.socket()\n\
    door.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)\n\
    door.bind(('0.0.0.0', 80))\n\
    door.listen(2)\n\
    door.setblocking(False)\n\
    print('Ready. On your phone, open http://' + wifi.ifconfig()[0])\n\
else: print('No Wi-Fi. The buttons and phrases still work.')\n\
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
def plain(s):\n\
    \"\"\"Undo the %20s a web address puts in.\"\"\"\n\
    bits = s.split('%')\n\
    for i in range(1, len(bits)):\n\
        try: bits[i] = chr(int(bits[i][:2], 16)) + bits[i][2:]\n\
        except ValueError: pass\n\
    return ''.join(bits)\n\
\n\
# ---------- main loop\n\
keys, was, phrase = [Pin(A, Pin.IN, Pin.PULL_UP), Pin(B, Pin.IN, Pin.PULL_UP)], [1, 1], 0\n\
mode, queue, turn, shown, since, minute = 'CLOCK' if clock else 'WORDS', parts(PHRASES[0]), 0, None, 0, -1\n\
tick, due = 0, time.ticks_us()\n\
while True:\n\
    tick += 1\n\
    for x in letters: x.tick(tick)\n\
\n\
    if tick % 25 == 0:                               # twenty times a second, look at everything else\n\
        ask = visitor() if door else None\n\
        if ask == 'clock' and clock: mode, minute = 'CLOCK', -1\n\
        elif ask and ask[:2] == 'w/': mode, queue, turn, shown = 'WORDS', parts(plain(ask[2:])), 0, None\n\
        now = [k.value() for k in keys]\n\
        if was[0] and not now[0]:\n\
            mode = 'CLOCK' if mode == 'WORDS' and clock else 'WORDS'\n\
            minute, turn, shown = -1, 0, None\n\
        if was[1] and not now[1]:\n\
            phrase = (phrase + 1) % len(PHRASES)\n\
            mode, queue, turn, shown = 'WORDS', parts(PHRASES[phrase]), 0, None\n\
        was = now\n\
\n\
        if mode == 'CLOCK':\n\
            h, m = local(time.time())[3:5]\n\
            if m != minute:\n\
                minute = m\n\
                show('%02d%02d' % (h, m))\n\
        else:\n\
            if any(x.state not in ('STILL', 'STUCK') for x in letters): since = time.ticks_ms()\n\
            elif shown is not None and len(queue) > 1 and time.ticks_diff(time.ticks_ms(), since) > HOLD:\n\
                turn, shown = (turn + 1) % len(queue), None\n\
            if shown is None:\n\
                shown, since = queue[turn], time.ticks_ms()\n\
                show(shown)\n\
\n\
    due = time.ticks_add(due, 2080)                  # about 480 steps a second. Much quicker, and the motors slip\n\
    wait = time.ticks_diff(due, time.ticks_us())\n\
    if wait < 0: due = time.ticks_us()               # late? Never hurry to catch up, or a motor slips\n\
    time.sleep_us(max(50, wait))\n\
";
