// The program this build runs, the same file you would put on a real Pico.
export const MAIN = "# A talking speaker. Hold the button, ask, let go. An AI on your own computer answers out loud.\n\
# This Pico W only listens and speaks. voice-server.py on your computer does the thinking.\n\
# The same file runs on a real Pico W with MicroPython, saved as main.py.\n\
# Hold A: talk. Tap B: stop talking, or change the volume.\n\
from machine import Pin, I2S, I2C\n\
import framebuf, network, socket, time\n\
\n\
# Change these four to match your Wi-Fi and the computer that runs voice-server.py.\n\
WIFI, PASSWORD = 'your wi-fi', 'its password'\n\
SERVER, PORT = '192.168.1.20', 8090\n\
KEY = 'pick your own key'\n\
\n\
# Which Pico pin each wire goes to. WS must be the pin after SCK, and LRC the pin after BCLK.\n\
SCK, WS, SD = 10, 11, 12           # the microphone\n\
BCLK, LRC, DIN = 18, 19, 20        # the amplifier\n\
SDA, SCL = 4, 5                    # the little screen\n\
A, B = 14, 15\n\
\n\
RATE = 16000                       # sound samples a second, both ways\n\
QUIET = [-3, -2, -1, 0]            # volume steps: each one halves the sound\n\
\n\
# ---------- sound\n\
mic = I2S(0, sck=Pin(SCK), ws=Pin(WS), sd=Pin(SD), mode=I2S.RX, bits=32, format=I2S.MONO, rate=RATE, ibuf=16000)\n\
amp = I2S(1, sck=Pin(BCLK), ws=Pin(LRC), sd=Pin(DIN), mode=I2S.TX, bits=16, format=I2S.MONO, rate=RATE, ibuf=16000)\n\
heard = bytearray(4096)            # 64 thousandths of a second from the microphone\n\
speech = bytearray(2048)           # the same from the computer\n\
hush = bytes(2048)\n\
view = memoryview(speech)\n\
\n\
def loud(b, step):\n\
    \"\"\"Roughly how loud, 0 to 60, from a few samples. step is the size of one sample.\"\"\"\n\
    top = 0\n\
    for i in range(0, len(b) - step, step * 16):\n\
        v = b[i + step - 1] << 8 | b[i + step - 2]\n\
        top = max(top, 65536 - v if v > 32767 else v)\n\
    return min(60, top // (120 if step == 4 else 400))\n\
\n\
# ---------- the little screen\n\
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
    print('The screen does not answer. It talks without it.')\n\
\n\
def screen(top, words=''):\n\
    \"\"\"A heading, then up to five lines of words.\"\"\"\n\
    if not seen: return\n\
    fb.fill(0)\n\
    fb.fill_rect(0, 0, 128, 13, 1)\n\
    fb.text(top, 4, 3, 0)\n\
    y, line = 15, ''\n\
    for w in words.split() + ['']:\n\
        if len(line) + len(w) > 15 or not w:\n\
            fb.text(line, 2, y, 1)\n\
            y, line = y + 10, ''\n\
            if y > 55: break\n\
        line += w + ' '\n\
    for c in (0x21, 0, 127, 0x22, 0, 7): i2c.writeto(0x3C, bytes((0, c)))\n\
    i2c.writeto(0x3C, pic)\n\
\n\
# ---------- Wi-Fi\n\
wifi = network.WLAN(network.STA_IF)\n\
wifi.active(True)\n\
wifi.connect(WIFI, PASSWORD)\n\
screen('JOINING WI-FI', WIFI)\n\
for i in range(150):\n\
    if wifi.isconnected(): break\n\
    time.sleep_ms(100)\n\
if not wifi.isconnected():\n\
    screen('NO WI-FI', 'Check the name and password')\n\
    print('Could not join the Wi-Fi. Check its name and password, and that it is 2.4 GHz.')\n\
    raise SystemExit\n\
\n\
# ---------- main loop\n\
talk, other = Pin(A, Pin.IN, Pin.PULL_UP), Pin(B, Pin.IN, Pin.PULL_UP)\n\
state, line, got, began, was, volume = 'REST', None, b'', 0, 1, 3\n\
screen('HOLD A AND ASK')\n\
print('Ready. Hold A and ask.')\n\
\n\
def rest(top='HOLD A AND ASK', words=''):\n\
    global line, state\n\
    if line: line.close()\n\
    line, state = None, 'REST'\n\
    screen(top, words)\n\
\n\
while True:\n\
    now = time.ticks_ms()\n\
    b = other.value()\n\
    tapped, was = was and not b, b\n\
\n\
    if state == 'REST':\n\
        if not talk.value():\n\
            try:\n\
                line = socket.socket()\n\
                line.settimeout(3)\n\
                line.connect((SERVER, PORT))\n\
                line.sendall(KEY.encode() + b'\\n\
')\n\
                state, began = 'LISTEN', now\n\
                screen('LISTENING')\n\
                print('Listening')\n\
            except OSError:\n\
                print('The computer does not answer at', SERVER)\n\
                rest('NO COMPUTER', 'Is voice-server.py running?')\n\
        elif tapped:\n\
            volume = (volume + 1) % 4\n\
            screen('VOLUME', '#' * (volume + 1) * 3)\n\
            print('Volume', volume + 1)\n\
\n\
    elif state == 'LISTEN':\n\
        n = mic.readinto(heard)                       # waits for the next slice of sound\n\
        try:\n\
            line.sendall(n.to_bytes(2, 'little'))     # how much is coming, then the sound itself\n\
            line.sendall(heard)\n\
            if talk.value() or time.ticks_diff(now, began) > 20000:\n\
                line.sendall(b'\\0\\0')                 # nothing more: that was the question\n\
                line.setblocking(False)\n\
                print('Asked for', time.ticks_diff(now, began) / 1000, 'seconds')\n\
                state, began, got = 'THINK', now, b''\n\
                screen('THINKING')\n\
        except OSError:\n\
            print('The computer hung up')\n\
            rest('LOST IT', 'Try again')\n\
\n\
    elif state == 'THINK':                            # two lines come back first: what it heard, what it says\n\
        try: more = line.recv(256)\n\
        except OSError: more = None                   # nothing yet\n\
        if more: got += more\n\
        if got.count(b'\\n\
') >= 2:\n\
            q, a, got = got.split(b'\\n\
', 2)\n\
            print('You:', q.decode())\n\
            print('It:', a.decode())\n\
            screen('SPEAKING', a.decode())\n\
            state = 'SPEAK'\n\
            line.setblocking(True)\n\
        elif more == b'' or time.ticks_diff(now, began) > 60000 or tapped:\n\
            print('No answer')\n\
            rest('NO ANSWER', 'Try again')\n\
\n\
    elif state == 'SPEAK':                            # then the voice itself, until the computer hangs up\n\
        while len(got) < 2048:\n\
            more = line.recv(2048 - len(got))\n\
            if not more: break\n\
            got += more\n\
        if not got or tapped:\n\
            for i in range(4): amp.write(hush)        # push the last of it out, then silence\n\
            print('Stopped' if tapped else 'Done')\n\
            rest()\n\
        else:\n\
            view[:len(got)] = got\n\
            view[len(got):] = hush[len(got):]\n\
            got = b''\n\
            I2S.shift(buf=speech, bits=16, shift=QUIET[volume])\n\
            amp.write(speech)                         # waits until there's room\n\
    time.sleep_ms(2 if state != 'REST' else 15)\n\
";
/** The part that runs on your own computer. */
export const SERVER = "#!/usr/bin/env python3\n\
\"\"\"Runs on your computer and is the brain of your talking speaker.\n\
\n\
It needs Python 3, Ollama, and one package that turns speech into words:\n\
    pip install faster-whisper\n\
1. Change KEY here, and make KEY in the speaker's main.py the same.\n\
2. Start Ollama with a model you have, and put its name in MODEL.\n\
3. Run:  python3 voice-server.py\n\
4. Put the address it prints in SERVER in the speaker's main.py.\n\
\n\
The first run downloads the small speech model. After that, nothing you say leaves your home.\n\
Keep it on your home network. Don't open it to the internet.\"\"\"\n\
import array, hmac, json, os, platform, socket, socketserver, subprocess, sys, tempfile, unicodedata, urllib.request, wave\n\
\n\
KEY = 'pick your own key'\n\
MODEL = 'llama3.2'\n\
HEARING = 'base.en'                          # the speech model. tiny.en is faster, small.en hears better\n\
AI = 'http://127.0.0.1:11434/api/chat'       # Ollama on this computer\n\
PORT = 8090\n\
RATE = 16000\n\
STYLE = 'You are a voice in a small speaker. Answer in one or two short spoken sentences, with no lists, symbols or emoji.'\n\
LOUDER = 8                                   # the little microphone is quiet, so turn it up\n\
\n\
def plain(s):\n\
    \"\"\"One line of plain letters, for the speaker's small screen.\"\"\"\n\
    for a, b in (('\\u2019', \"'\"), ('\\u2018', \"'\"), ('\\u201c', '\"'), ('\\u201d', '\"'), ('\\u2013', '-'), ('\\u2014', ', '), ('\\u2026', '...'), ('\\u00b0', ' degrees ')):\n\
        s = s.replace(a, b)\n\
    return ' '.join(unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().split())\n\
\n\
def samples(raw):\n\
    \"\"\"The microphone sends 32 bits a sample, with the sound at the top. Keep 16, turned up.\"\"\"\n\
    a = array.array('i', raw[:len(raw) // 4 * 4])\n\
    if sys.byteorder == 'big': a.byteswap()\n\
    return array.array('h', (max(-32768, min(32767, (x >> 16) * LOUDER)) for x in a))\n\
\n\
def save(path, a):\n\
    with wave.open(path, 'wb') as w:\n\
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(RATE); w.writeframes(a.tobytes())\n\
\n\
ears = None\n\
def hear(a):\n\
    \"\"\"Speech to words.\"\"\"\n\
    global ears\n\
    if ears is None:\n\
        from faster_whisper import WhisperModel\n\
        ears = WhisperModel(HEARING, device='cpu', compute_type='int8')\n\
    with tempfile.TemporaryDirectory() as d:\n\
        save(os.path.join(d, 'q.wav'), a)\n\
        parts, _ = ears.transcribe(os.path.join(d, 'q.wav'), beam_size=5)\n\
        return plain(' '.join(p.text for p in parts))\n\
\n\
def think(q):\n\
    body = json.dumps({'model': MODEL, 'stream': False, 'messages': [{'role': 'system', 'content': STYLE}, {'role': 'user', 'content': q}]}).encode()\n\
    with urllib.request.urlopen(urllib.request.Request(AI, body, {'Content-Type': 'application/json'}), timeout=120) as r:\n\
        return plain(json.load(r)['message']['content'])[:600]\n\
\n\
def speak(text):\n\
    \"\"\"Words to sound, with the voice your computer already has.\"\"\"\n\
    with tempfile.TemporaryDirectory() as d:\n\
        f, t = os.path.join(d, 'a.wav'), os.path.join(d, 't.txt')\n\
        with open(t, 'w') as o: o.write(text)\n\
        os_name = platform.system()\n\
        if os_name == 'Darwin': cmd = ['say', '-f', t, '-o', f, '--data-format=LEI16@16000']\n\
        elif os_name == 'Windows':\n\
            cmd = ['powershell', '-NoProfile', '-Command', \"Add-Type -AssemblyName System.Speech; $s = New-Object System.Speech.Synthesis.SpeechSynthesizer; $s.SetOutputToWaveFile('%s'); $s.Speak([IO.File]::ReadAllText('%s')); $s.Dispose()\" % (f, t)]\n\
        else: cmd = ['espeak-ng', '-f', t, '-w', f]      # on Linux:  sudo apt install espeak-ng\n\
        subprocess.run(cmd, check=True, timeout=60)\n\
        with wave.open(f) as w:\n\
            rate, width, ch = w.getframerate(), w.getsampwidth(), w.getnchannels()\n\
            a = array.array('h', w.readframes(w.getnframes())) if width == 2 else array.array('h')\n\
    a = a[::ch]\n\
    if rate == RATE or not a: return a\n\
    n = int(len(a) * RATE / rate)                       # stretch it to the speaker's own speed\n\
    return array.array('h', (int(a[int(i * rate / RATE)] * (1 - i * rate / RATE % 1) + a[min(len(a) - 1, int(i * rate / RATE) + 1)] * (i * rate / RATE % 1)) for i in range(n)))\n\
\n\
class Speaker(socketserver.StreamRequestHandler):\n\
    timeout = 90\n\
    def handle(self):\n\
        if not hmac.compare_digest(self.rfile.readline(200).strip(), KEY.encode()): return print('Wrong key from', self.client_address[0])\n\
        raw = bytearray()\n\
        while len(raw) < RATE * 4 * 25:\n\
            n = int.from_bytes(self.rfile.read(2), 'little')\n\
            if not n: break\n\
            raw += self.rfile.read(n)\n\
        a = samples(bytes(raw))\n\
        try:\n\
            q = hear(a) if len(a) > RATE // 4 else ''\n\
            text = think(q) if q else \"Sorry, I didn't catch that.\"\n\
        except Exception as e:\n\
            q, text = '', 'Something went wrong on your computer.'\n\
            print('Error:', e)\n\
        print('You:', q, '\\n\
It: ', text)\n\
        self.wfile.write(('%s\\n\
%s\\n\
' % (q or '(nothing)', text)).encode())\n\
        v = speak(text)\n\
        if sys.byteorder == 'big': v.byteswap()\n\
        self.wfile.write(v.tobytes())\n\
\n\
class Server(socketserver.ThreadingTCPServer):\n\
    allow_reuse_address = daemon_threads = True\n\
\n\
if __name__ == '__main__':\n\
    if KEY == 'pick your own key': sys.exit('Change KEY first, here and in main.py.')\n\
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)\n\
    try: s.connect(('192.0.2.1', 9)); ip = s.getsockname()[0]\n\
    except OSError: ip = 'this computer'\n\
    print('SERVER is', ip, 'and PORT is', PORT)\n\
    Server(('0.0.0.0', PORT), Speaker).serve_forever()\n\
";
