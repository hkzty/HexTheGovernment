// The program the glasses run, and the one your own computer runs for them. The same files you would really use.
export const MAIN = "# AI glasses: a small screen, a lens and a scrap of mirror float words in front of one eye.\n\
# The AI runs on your own computer. This Pico W asks it for words over your Wi-Fi and shows them.\n\
# The same file runs on a real Pico W with MicroPython, saved as main.py.\n\
# Tap A or nod: next page. Hold A: ask the quick question. Tap B: words, clock, off.\n\
from machine import Pin, I2C\n\
from math import sqrt\n\
import framebuf, json, time\n\
import network, requests\n\
\n\
# Change these four to match your Wi-Fi and the computer that runs ai-server.py.\n\
WIFI, PASSWORD = 'your wi-fi', 'its password'\n\
SERVER = 'http://192.168.1.20:8080'\n\
KEY = 'pick your own key'\n\
QUICK = 'What should I do first?'\n\
\n\
# Which Pico pin each wire goes to. The screen and the motion sensor share two.\n\
SDA, SCL = 4, 5\n\
A, B = 14, 15\n\
\n\
FLIP = True        # the mirror turns words back to front, so the screen draws them back to front first\n\
NOD = 0            # the sensor's axis that turns when you nod: 0 is X, 1 is Y, 2 is Z\n\
NOD_SPEED = 70     # degrees a second that count as a nod. Raise it if walking turns pages\n\
READ = 0.9         # speech: lines a second\n\
\n\
# ---------- the screen\n\
i2c = I2C(0, sda=Pin(SDA), scl=Pin(SCL), freq=400000)\n\
pic = bytearray(1025)\n\
pic[0] = 0x40\n\
fb = framebuf.FrameBuffer(memoryview(pic)[1:], 128, 64, framebuf.MONO_VLSB)\n\
for c in (0xAE, 0xD5, 0x80, 0xA8, 63, 0xD3, 0, 0x40, 0x8D, 0x14, 0x20, 0, 0xA0 if FLIP else 0xA1, 0xC8,\n\
          0xDA, 0x12, 0x81, 0xFF, 0xD9, 0xF1, 0xDB, 0x40, 0xA4, 0xA6, 0xAF):\n\
    i2c.writeto(0x3C, bytes((0, c)))\n\
\n\
def show():\n\
    for c in (0x21, 0, 127, 0x22, 0, 7): i2c.writeto(0x3C, bytes((0, c)))\n\
    i2c.writeto(0x3C, pic)\n\
\n\
small = bytearray(8)\n\
glyph = framebuf.FrameBuffer(small, 8, 8, framebuf.MONO_VLSB)\n\
def large(s, x, y, k):\n\
    \"\"\"Letters k times their normal size.\"\"\"\n\
    for ch in s:\n\
        glyph.fill(0)\n\
        glyph.text(ch, 0, 0)\n\
        for i in range(8):\n\
            for j in range(8):\n\
                if small[i] >> j & 1: fb.fill_rect(x + i * k, y + j * k, k, k, 1)\n\
        x += 8 * k\n\
\n\
# ---------- nodding: a quick dip, then back up\n\
class Nod:\n\
    def __init__(self):\n\
        self.ok, self.down, self.off = False, None, 0\n\
        try:\n\
            i2c.writeto_mem(0x68, 0x6B, b'\\x01')      # wake up\n\
            i2c.writeto_mem(0x68, 0x1A, b'\\x03')      # smooth out shaking\n\
            i2c.writeto_mem(0x68, 0x1B, b'\\x08')      # up to 500 degrees a second\n\
            self.ok = True\n\
        except OSError:\n\
            print('No motion sensor at 0x68, so nodding does nothing.')\n\
    def felt(self, now):\n\
        if not self.ok: return False\n\
        b = i2c.readfrom_mem(0x68, 0x43 + NOD * 2, 2)\n\
        v = b[0] << 8 | b[1]\n\
        v = (v - 65536 if v > 32767 else v) / 65.5     # degrees a second\n\
        self.off += (v - self.off) * 0.01 if abs(v - self.off) < 10 else 0\n\
        v -= self.off\n\
        if v < -NOD_SPEED:\n\
            self.down = now\n\
        elif v > NOD_SPEED and self.down is not None:\n\
            quick = time.ticks_diff(now, self.down) < 500\n\
            self.down = None\n\
            return quick\n\
        return False\n\
\n\
# ---------- words\n\
def wrap(s, n=16):\n\
    \"\"\"Break words into lines of n letters.\"\"\"\n\
    out = []\n\
    for part in s.split('\\n\
'):\n\
        line = ''\n\
        for w in part.split():\n\
            while len(w) > n:\n\
                if line: out.append(line)\n\
                line = ''\n\
                out.append(w[:n])\n\
                w = w[n:]\n\
            if len(line) + len(w) + (1 if line else 0) > n:\n\
                out.append(line)\n\
                line = w\n\
            else:\n\
                line = line + ' ' + w if line else w\n\
        out.append(line)\n\
    return out\n\
\n\
class Words:\n\
    id, kind, lines, page, at, clock = -1, 'answer', wrap('Looking for your Wi-Fi...'), 0, 0.0, ''\n\
    paused = False\n\
    def new(self, kind, text):\n\
        self.kind, self.lines, self.page, self.at, self.paused = kind, wrap(text), 0, -3.0, False\n\
    def pages(self):\n\
        return max(1, (len(self.lines) + 4) // 5)\n\
    def turn(self):\n\
        if self.kind == 'speech': self.paused = not self.paused\n\
        else: self.page = (self.page + 1) % self.pages()\n\
\n\
w = Words()\n\
\n\
def draw(mode, link):\n\
    fb.fill(0)\n\
    if mode == 1:\n\
        large(w.clock or '--:--', 64 - 12 * len(w.clock or '--:--'), 14, 3)\n\
        fb.text('Hold A to ask', 12, 48)\n\
    elif mode == 0 and w.kind == 'speech':\n\
        top = max(0, w.at)\n\
        first = int(top)\n\
        for i in range(first, min(len(w.lines), first + 8)): fb.text(w.lines[i], 0, int((i - top) * 10))\n\
        fb.fill_rect(0, 52, 128, 12, 0)\n\
        fb.hline(0, 53, 128, 1)\n\
        fb.text('Paused' if w.paused else 'Nod to pause', 0, 56)\n\
    elif mode == 0:\n\
        for i, s in enumerate(w.lines[w.page * 5:w.page * 5 + 5]): fb.text(s, 0, i * 10)\n\
        if w.pages() > 1: fb.text('%d/%d nod' % (w.page + 1, w.pages()), 0, 56)\n\
    if mode != 2 and not link: fb.text('!', 120, 56)\n\
    show()\n\
\n\
# ---------- Wi-Fi and the computer\n\
network.country('AU')\n\
wlan = network.WLAN(network.STA_IF)\n\
wlan.active(True)\n\
wlan.connect(WIFI, PASSWORD)\n\
head = {'X-Key': KEY}\n\
\n\
def poll():\n\
    \"\"\"Ask the computer for its newest words. True if it answered.\"\"\"\n\
    try:\n\
        r = requests.get(SERVER + '/words', headers=head, timeout=1)\n\
        try:\n\
            if r.status_code != 200:\n\
                w.new('answer', 'Your computer said no. Is KEY the same on both?' if r.status_code == 401 else 'Your computer said %d.' % r.status_code)\n\
                return False\n\
            d = r.json()\n\
        finally:\n\
            r.close()\n\
    except (OSError, ValueError):\n\
        return False\n\
    w.clock = d['time']\n\
    if d['id'] != w.id:\n\
        w.id = d['id']\n\
        w.new(d['kind'], d['text'])\n\
        return 'new'\n\
    return True\n\
\n\
def ask(q):\n\
    try:\n\
        requests.post(SERVER + '/ask', data=json.dumps({'q': q}), headers=head, timeout=2).close()\n\
    except OSError:\n\
        w.new('answer', 'Your computer didn\\'t answer.')\n\
\n\
keys = [Pin(n, Pin.IN, Pin.PULL_UP) for n in (A, B)]\n\
nod = Nod()\n\
mode, link, joined, seen, missed = 0, False, False, None, 0\n\
before, since, asked = [False, False], [0, 0], False\n\
due = last = time.ticks_ms()\n\
draw(0, False)\n\
print('Ready')\n\
\n\
while True:\n\
    now = time.ticks_ms()\n\
    dt = time.ticks_diff(now, last) / 1000\n\
    last = now\n\
    a, b = [not k.value() for k in keys]\n\
    if a and not before[0]: since[0], asked = now, False\n\
    if a and not asked and time.ticks_diff(now, since[0]) > 600:\n\
        asked, mode, due = True, 0, now\n\
        ask(QUICK)\n\
    if (before[0] and not a and not asked) or nod.felt(now):\n\
        if mode == 0: w.turn()\n\
    if b and not before[1]: mode = (mode + 1) % 3\n\
    before = [a, b]\n\
    if time.ticks_diff(now, due) >= 0:\n\
        up = wlan.isconnected()\n\
        if up and not joined: print('On your Wi-Fi as', wlan.ifconfig()[0])\n\
        if joined and not up: print('Wi-Fi dropped')\n\
        joined = up\n\
        got = poll() if up else False\n\
        if got == 'new' and mode: mode = 0\n\
        if got and not link: print('Your computer answers')\n\
        if up and not got and link is not None and w.id < 0 and w.kind == 'answer' and w.lines[0][:4] == 'Look': w.new('answer', 'On your Wi-Fi. Looking for your computer...')\n\
        link = bool(got)\n\
        missed = missed + 1 if up and not link else 0\n\
        # A missing computer holds everything up for a second each time, so ask it less and less often.\n\
        due = time.ticks_add(time.ticks_ms(), 700 if link else min(6, missed * 2) * 1000 if up else 300)\n\
    if w.kind == 'speech' and mode == 0 and not w.paused and w.at < len(w.lines): w.at += dt * READ\n\
    look = (mode, link, w.id, w.kind, w.page, w.paused, w.lines[0], int(w.at * 10) if w.kind == 'speech' else 0, w.clock if mode == 1 else '')\n\
    if look != seen:\n\
        seen = look\n\
        draw(mode, link)\n\
    time.sleep_ms(15)\n\
";
export const SERVER = "#!/usr/bin/env python3\n\
\"\"\"Runs on your computer and gives your AI glasses their words. Needs only Python 3 and Ollama.\n\
\n\
1. Change KEY here, and make KEY in the glasses' main.py the same.\n\
2. Start Ollama with a model you have, and put its name in MODEL.\n\
3. Run:  python3 ai-server.py\n\
4. Open the address it prints on your phone, on the same Wi-Fi. Type or dictate a question.\n\
\n\
Keep it on your home network. Don't open it to the internet.\"\"\"\n\
import hmac, json, socket, threading, time, unicodedata, urllib.request\n\
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer\n\
\n\
KEY = 'pick your own key'\n\
MODEL = 'llama3.2'\n\
AI = 'http://127.0.0.1:11434/api/chat'      # Ollama on this computer\n\
PORT = 8080\n\
STYLE = 'Your words appear on tiny glasses. Answer in 40 words or fewer, in plain text with no lists or symbols.'\n\
\n\
lock = threading.Lock()\n\
now = {'id': int(time.time()) % 100000 * 1000, 'kind': 'answer', 'text': 'Ready. Ask me something from your phone.'}\n\
\n\
def plain(s):\n\
    \"\"\"The glasses can only draw plain letters.\"\"\"\n\
    for a, b in (('\\u2019', \"'\"), ('\\u2018', \"'\"), ('\\u201c', '\"'), ('\\u201d', '\"'), ('\\u2013', '-'), ('\\u2014', ', '), ('\\u2026', '...'), ('\\u00b0', ' degrees ')):\n\
        s = s.replace(a, b)\n\
    return unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().strip()\n\
\n\
def put(kind, text):\n\
    with lock:\n\
        now.update(id=now['id'] + 1, kind=kind, text=plain(text)[:4000] or '(nothing)')\n\
        return now['id']\n\
\n\
def answer(q):\n\
    mine = put('answer', 'Thinking...')\n\
    body = json.dumps({'model': MODEL, 'stream': False, 'messages': [{'role': 'system', 'content': STYLE}, {'role': 'user', 'content': q}]}).encode()\n\
    try:\n\
        with urllib.request.urlopen(urllib.request.Request(AI, body, {'Content-Type': 'application/json'}), timeout=120) as r:\n\
            text = json.load(r)['message']['content']\n\
    except Exception as e:\n\
        text = 'The AI on your computer did not answer: %s' % e\n\
    with lock:\n\
        late = now['id'] != mine\n\
    if not late: put('answer', text)\n\
\n\
PAGE = '''<!doctype html><meta name=viewport content=\"width=device-width,initial-scale=1\"><title>Glasses</title>\n\
<style>body{font:18px system-ui;max-width:32em;margin:auto;padding:16px}textarea{width:100%;height:7em;font:inherit;box-sizing:border-box}button{font:inherit;padding:12px 18px;margin:8px 8px 0 0}</style>\n\
<h1>Glasses</h1><textarea id=t placeholder=\"Type or dictate\"></textarea><button onclick=\"go('/ask',{q:t.value})\">Ask the AI</button><button onclick=\"go('/say',{kind:'answer',text:t.value})\">Show these words</button><button onclick=\"go('/say',{kind:'speech',text:t.value})\">Scroll as a speech</button><p id=s></p>\n\
<script>const t=document.getElementById('t'),s=document.getElementById('s'),k=decodeURIComponent(location.hash.slice(1));async function go(u,b){try{const r=await fetch(u,{method:'POST',headers:{'X-Key':k},body:JSON.stringify(b)});s.textContent=r.ok?'Sent.':r.status==401?'Wrong key. Use the whole address the server printed.':'Error '+r.status}catch{s.textContent='The server didn\\\\'t answer.'}}</script>'''\n\
\n\
class Handler(BaseHTTPRequestHandler):\n\
    def reply(self, code, body, kind='application/json'):\n\
        b = body.encode()\n\
        self.send_response(code)\n\
        self.send_header('Content-Type', kind + '; charset=utf-8')\n\
        self.send_header('Content-Length', str(len(b)))\n\
        self.end_headers()\n\
        self.wfile.write(b)\n\
    def allowed(self):\n\
        if hmac.compare_digest(self.headers.get('X-Key', '').encode(), KEY.encode()): return True\n\
        self.reply(401, '{}')\n\
    def do_GET(self):\n\
        if self.path == '/': return self.reply(200, PAGE, 'text/html')\n\
        if self.path != '/words': return self.reply(404, '{}')\n\
        if self.allowed():\n\
            with lock: d = dict(now)\n\
            d['time'] = '%d:%02d' % (time.localtime().tm_hour % 12 or 12, time.localtime().tm_min)\n\
            self.reply(200, json.dumps(d))\n\
    def do_POST(self):\n\
        if not self.allowed(): return\n\
        try:\n\
            n = int(self.headers.get('Content-Length', 0))\n\
            if n > 20000: return self.reply(413, '{}')\n\
            d = json.loads(self.rfile.read(n))\n\
            if self.path == '/ask' and str(d['q']).strip(): threading.Thread(target=answer, args=(str(d['q']),), daemon=True).start()\n\
            elif self.path == '/say' and d['kind'] in ('answer', 'speech'): put(d['kind'], str(d['text']))\n\
            else: return self.reply(400, '{}')\n\
        except (ValueError, KeyError, TypeError):\n\
            return self.reply(400, '{}')\n\
        self.reply(200, '{}')\n\
    def log_message(self, *a): pass\n\
\n\
if __name__ == '__main__':\n\
    if KEY == 'pick your own key': raise SystemExit('Change KEY near the top of this file first, and in main.py too.')\n\
    try:\n\
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)\n\
        s.connect(('192.168.1.1', 9))               # sends nothing. It only finds this computer's own address\n\
        ip = s.getsockname()[0]\n\
    except OSError:\n\
        ip = '127.0.0.1'\n\
    print('In main.py:     SERVER = \\'http://%s:%d\\'' % (ip, PORT))\n\
    print('On your phone:  http://%s:%d/#%s' % (ip, PORT, urllib.request.quote(KEY)))\n\
    ThreadingHTTPServer(('', PORT), Handler).serve_forever()\n\
";
