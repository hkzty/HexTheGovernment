import importlib.util, json, threading, time, urllib.request, urllib.error, os
from http.server import BaseHTTPRequestHandler, HTTPServer
s=importlib.util.spec_from_file_location('srv',os.path.join(os.path.dirname(os.path.abspath(__file__)),'ai-server.py')); m=importlib.util.module_from_spec(s); s.loader.exec_module(m)
seen=[]
class Fake(BaseHTTPRequestHandler):
    def do_POST(self):
        d=json.loads(self.rfile.read(int(self.headers['Content-Length']))); seen.append(d); b=json.dumps({'message':{'content':'It’s “fine” – 20° café…'}}).encode(); self.send_response(200); self.send_header('Content-Length',str(len(b))); self.end_headers(); self.wfile.write(b)
    def log_message(self,*a): pass
f=HTTPServer(('127.0.0.1',0),Fake); threading.Thread(target=f.serve_forever,daemon=True).start()
m.AI='http://127.0.0.1:%d/api/chat'%f.server_port; m.KEY='k é y'.replace(' é ','-'); g=m.ThreadingHTTPServer(('127.0.0.1',0),m.Handler); threading.Thread(target=g.serve_forever,daemon=True).start(); U='http://127.0.0.1:%d'%g.server_port
def call(p,b=None,key='k-y',raw=None):
    r=urllib.request.Request(U+p,raw if raw is not None else None if b is None else json.dumps(b).encode(),{'X-Key':key} if key else {})
    try:
        with urllib.request.build_opener(urllib.request.ProxyHandler({})).open(r,timeout=5) as x: return x.status,x.read().decode()
    except urllib.error.HTTPError as e: return e.code,e.read().decode()
os.environ['no_proxy']='127.0.0.1'
assert call('/',key=None)[0]==200; assert call('/words',key=None)[0]==401; assert call('/words',key='bad')[0]==401; assert call('/ask',{'q':'x'},key='bad')[0]==401; assert not seen
c,b=call('/words'); d=json.loads(b); assert c==200 and set(d)=={'id','kind','text','time'},d; first=d['id']
assert call('/ask',{'q':'hello'})[0]==200; time.sleep(.5); d=json.loads(call('/words')[1]); assert d['text']=='It\'s "fine" - 20 degrees  cafe...',d; assert d['id']==first+2; assert seen[0]['messages'][1]['content']=='hello' and seen[0]['stream'] is False
assert call('/say',{'kind':'speech','text':'Hi all'})[0]==200; assert json.loads(call('/words')[1])['kind']=='speech'
for b in ({'kind':'x','text':'a'},{'q':''},[1],{}): assert call('/say',b)[0]==400,b
assert call('/ask',{'q':'  '})[0]==400; assert call('/say',raw=b'{bad')[0]==400; assert call('/nope')[0]==404; assert call('/say',raw=b'x'*20001)[0]==413
m.AI='http://127.0.0.1:9/x'; call('/ask',{'q':'z'}); time.sleep(.4); assert 'did not answer' in json.loads(call('/words')[1])['text']
print('server ok')
