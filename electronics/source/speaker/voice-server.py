#!/usr/bin/env python3
"""Runs on your computer and is the brain of your talking speaker.

It needs Python 3, Ollama, and one package that turns speech into words:
    pip install faster-whisper
1. Change KEY here, and make KEY in the speaker's main.py the same.
2. Start Ollama with a model you have, and put its name in MODEL.
3. Run:  python3 voice-server.py
4. Put the address it prints in SERVER in the speaker's main.py.

The first run downloads the small speech model. After that, nothing you say leaves your home.
Keep it on your home network. Don't open it to the internet."""
import array, hmac, json, os, platform, socket, socketserver, subprocess, sys, tempfile, unicodedata, urllib.request, wave

KEY = 'pick your own key'
MODEL = 'llama3.2'
HEARING = 'base.en'                          # the speech model. tiny.en is faster, small.en hears better
AI = 'http://127.0.0.1:11434/api/chat'       # Ollama on this computer
PORT = 8090
RATE = 16000
STYLE = 'You are a voice in a small speaker. Answer in one or two short spoken sentences, with no lists, symbols or emoji.'
LOUDER = 8                                   # the little microphone is quiet, so turn it up

def plain(s):
    """One line of plain letters, for the speaker's small screen."""
    for a, b in (('\u2019', "'"), ('\u2018', "'"), ('\u201c', '"'), ('\u201d', '"'), ('\u2013', '-'), ('\u2014', ', '), ('\u2026', '...'), ('\u00b0', ' degrees ')):
        s = s.replace(a, b)
    return ' '.join(unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().split())

def samples(raw):
    """The microphone sends 32 bits a sample, with the sound at the top. Keep 16, turned up."""
    a = array.array('i', raw[:len(raw) // 4 * 4])
    if sys.byteorder == 'big': a.byteswap()
    return array.array('h', (max(-32768, min(32767, (x >> 16) * LOUDER)) for x in a))

def save(path, a):
    with wave.open(path, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(RATE); w.writeframes(a.tobytes())

ears = None
def hear(a):
    """Speech to words."""
    global ears
    if ears is None:
        from faster_whisper import WhisperModel
        ears = WhisperModel(HEARING, device='cpu', compute_type='int8')
    with tempfile.TemporaryDirectory() as d:
        save(os.path.join(d, 'q.wav'), a)
        parts, _ = ears.transcribe(os.path.join(d, 'q.wav'), beam_size=5)
        return plain(' '.join(p.text for p in parts))

def think(q):
    body = json.dumps({'model': MODEL, 'stream': False, 'messages': [{'role': 'system', 'content': STYLE}, {'role': 'user', 'content': q}]}).encode()
    with urllib.request.urlopen(urllib.request.Request(AI, body, {'Content-Type': 'application/json'}), timeout=120) as r:
        return plain(json.load(r)['message']['content'])[:600]

def speak(text):
    """Words to sound, with the voice your computer already has."""
    with tempfile.TemporaryDirectory() as d:
        f, t = os.path.join(d, 'a.wav'), os.path.join(d, 't.txt')
        with open(t, 'w') as o: o.write(text)
        os_name = platform.system()
        if os_name == 'Darwin': cmd = ['say', '-f', t, '-o', f, '--data-format=LEI16@16000']
        elif os_name == 'Windows':
            cmd = ['powershell', '-NoProfile', '-Command', "Add-Type -AssemblyName System.Speech; $s = New-Object System.Speech.Synthesis.SpeechSynthesizer; $s.SetOutputToWaveFile('%s'); $s.Speak([IO.File]::ReadAllText('%s')); $s.Dispose()" % (f, t)]
        else: cmd = ['espeak-ng', '-f', t, '-w', f]      # on Linux:  sudo apt install espeak-ng
        subprocess.run(cmd, check=True, timeout=60)
        with wave.open(f) as w:
            rate, width, ch = w.getframerate(), w.getsampwidth(), w.getnchannels()
            a = array.array('h', w.readframes(w.getnframes())) if width == 2 else array.array('h')
    a = a[::ch]
    if rate == RATE or not a: return a
    n = int(len(a) * RATE / rate)                       # stretch it to the speaker's own speed
    return array.array('h', (int(a[int(i * rate / RATE)] * (1 - i * rate / RATE % 1) + a[min(len(a) - 1, int(i * rate / RATE) + 1)] * (i * rate / RATE % 1)) for i in range(n)))

class Speaker(socketserver.StreamRequestHandler):
    timeout = 90
    def handle(self):
        if not hmac.compare_digest(self.rfile.readline(200).strip(), KEY.encode()): return print('Wrong key from', self.client_address[0])
        raw = bytearray()
        while len(raw) < RATE * 4 * 25:
            n = int.from_bytes(self.rfile.read(2), 'little')
            if not n: break
            raw += self.rfile.read(n)
        a = samples(bytes(raw))
        try:
            q = hear(a) if len(a) > RATE // 4 else ''
            text = think(q) if q else "Sorry, I didn't catch that."
        except Exception as e:
            q, text = '', 'Something went wrong on your computer.'
            print('Error:', e)
        print('You:', q, '\nIt: ', text)
        self.wfile.write(('%s\n%s\n' % (q or '(nothing)', text)).encode())
        v = speak(text)
        if sys.byteorder == 'big': v.byteswap()
        self.wfile.write(v.tobytes())

class Server(socketserver.ThreadingTCPServer):
    allow_reuse_address = daemon_threads = True

if __name__ == '__main__':
    if KEY == 'pick your own key': sys.exit('Change KEY first, here and in main.py.')
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try: s.connect(('192.0.2.1', 9)); ip = s.getsockname()[0]
    except OSError: ip = 'this computer'
    print('SERVER is', ip, 'and PORT is', PORT)
    Server(('0.0.0.0', PORT), Speaker).serve_forever()
