#!/usr/bin/env python3
"""Runs on your computer and gives your AI glasses their words. Needs only Python 3 and Ollama.

1. Change KEY here, and make KEY in the glasses' main.py the same.
2. Start Ollama with a model you have, and put its name in MODEL.
3. Run:  python3 ai-server.py
4. Open the address it prints on your phone, on the same Wi-Fi. Type or dictate a question.

Keep it on your home network. Don't open it to the internet."""
import hmac, json, socket, threading, time, unicodedata, urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

KEY = 'pick your own key'
MODEL = 'llama3.2'
AI = 'http://127.0.0.1:11434/api/chat'      # Ollama on this computer
PORT = 8080
STYLE = 'Your words appear on tiny glasses. Answer in 40 words or fewer, in plain text with no lists or symbols.'

lock = threading.Lock()
now = {'id': int(time.time()) % 100000 * 1000, 'kind': 'answer', 'text': 'Ready. Ask me something from your phone.'}

def plain(s):
    """The glasses can only draw plain letters."""
    for a, b in (('\u2019', "'"), ('\u2018', "'"), ('\u201c', '"'), ('\u201d', '"'), ('\u2013', '-'), ('\u2014', ', '), ('\u2026', '...'), ('\u00b0', ' degrees ')):
        s = s.replace(a, b)
    return unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().strip()

def put(kind, text):
    with lock:
        now.update(id=now['id'] + 1, kind=kind, text=plain(text)[:4000] or '(nothing)')
        return now['id']

def answer(q):
    mine = put('answer', 'Thinking...')
    body = json.dumps({'model': MODEL, 'stream': False, 'messages': [{'role': 'system', 'content': STYLE}, {'role': 'user', 'content': q}]}).encode()
    try:
        with urllib.request.urlopen(urllib.request.Request(AI, body, {'Content-Type': 'application/json'}), timeout=120) as r:
            text = json.load(r)['message']['content']
    except Exception as e:
        text = 'The AI on your computer did not answer: %s' % e
    with lock:
        late = now['id'] != mine
    if not late: put('answer', text)

PAGE = '''<!doctype html><meta name=viewport content="width=device-width,initial-scale=1"><title>Glasses</title>
<style>body{font:18px system-ui;max-width:32em;margin:auto;padding:16px}textarea{width:100%;height:7em;font:inherit;box-sizing:border-box}button{font:inherit;padding:12px 18px;margin:8px 8px 0 0}</style>
<h1>Glasses</h1><textarea id=t placeholder="Type or dictate"></textarea><button onclick="go('/ask',{q:t.value})">Ask the AI</button><button onclick="go('/say',{kind:'answer',text:t.value})">Show these words</button><button onclick="go('/say',{kind:'speech',text:t.value})">Scroll as a speech</button><p id=s></p>
<script>const t=document.getElementById('t'),s=document.getElementById('s'),k=decodeURIComponent(location.hash.slice(1));async function go(u,b){try{const r=await fetch(u,{method:'POST',headers:{'X-Key':k},body:JSON.stringify(b)});s.textContent=r.ok?'Sent.':r.status==401?'Wrong key. Use the whole address the server printed.':'Error '+r.status}catch{s.textContent='The server didn\\'t answer.'}}</script>'''

class Handler(BaseHTTPRequestHandler):
    def reply(self, code, body, kind='application/json'):
        b = body.encode()
        self.send_response(code)
        self.send_header('Content-Type', kind + '; charset=utf-8')
        self.send_header('Content-Length', str(len(b)))
        self.end_headers()
        self.wfile.write(b)
    def allowed(self):
        if hmac.compare_digest(self.headers.get('X-Key', '').encode(), KEY.encode()): return True
        self.reply(401, '{}')
    def do_GET(self):
        if self.path == '/': return self.reply(200, PAGE, 'text/html')
        if self.path != '/words': return self.reply(404, '{}')
        if self.allowed():
            with lock: d = dict(now)
            d['time'] = '%d:%02d' % (time.localtime().tm_hour % 12 or 12, time.localtime().tm_min)
            self.reply(200, json.dumps(d))
    def do_POST(self):
        if not self.allowed(): return
        try:
            n = int(self.headers.get('Content-Length', 0))
            if n > 20000: return self.reply(413, '{}')
            d = json.loads(self.rfile.read(n))
            if self.path == '/ask' and str(d['q']).strip(): threading.Thread(target=answer, args=(str(d['q']),), daemon=True).start()
            elif self.path == '/say' and d['kind'] in ('answer', 'speech'): put(d['kind'], str(d['text']))
            else: return self.reply(400, '{}')
        except (ValueError, KeyError, TypeError):
            return self.reply(400, '{}')
        self.reply(200, '{}')
    def log_message(self, *a): pass

if __name__ == '__main__':
    if KEY == 'pick your own key': raise SystemExit('Change KEY near the top of this file first, and in main.py too.')
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(('192.168.1.1', 9))               # sends nothing. It only finds this computer's own address
        ip = s.getsockname()[0]
    except OSError:
        ip = '127.0.0.1'
    print('In main.py:     SERVER = \'http://%s:%d\'' % (ip, PORT))
    print('On your phone:  http://%s:%d/#%s' % (ip, PORT, urllib.request.quote(KEY)))
    ThreadingHTTPServer(('', PORT), Handler).serve_forever()
