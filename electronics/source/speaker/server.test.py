import importlib.util, os, socket, threading, array, math
s=importlib.util.spec_from_file_location('v',os.path.join(os.path.dirname(os.path.abspath(__file__)),'voice-server.py')); m=importlib.util.module_from_spec(s); s.loader.exec_module(m)
got=[]; m.KEY='k'; m.hear=lambda a:(got.append(a),'what is it')[1]; m.think=lambda q:m.plain('It’s “fine” – 20° café… 😀'); real=m.speak
srv=m.Server(('127.0.0.1',0),m.Speaker); threading.Thread(target=srv.serve_forever,daemon=True).start()
def ask(key,frames):
    c=socket.create_connection(srv.server_address,5); c.sendall(key+b'\n')
    try:
        for f in frames: c.sendall(len(f).to_bytes(2,'little')+f)
        c.sendall(b'\0\0')
    except OSError: pass
    out=b''
    while True:
        try: b=c.recv(65536)
        except OSError: break
        if not b: break
        out+=b
    return out
tone=array.array('i',(int(2000*math.sin(i/5))<<16 for i in range(1024))).tobytes()
o=ask(b'k',[tone]*8); q,a,v=o.split(b'\n',2); assert q==b'what is it' and a==b'It\'s "fine" - 20 degrees cafe...',(q,a); assert len(got[0])==8192 and 15000<max(got[0])<=16000,max(got[0]); assert len(v)>16000*2*1 and len(v)%2==0; x=array.array('h',v); assert max(x)>3000
assert ask(b'bad',[tone])==b''; assert ask(b'k',[tone]).startswith(b'(nothing)\n'); m.hear=lambda a:1/0; assert b'Something went wrong' in ask(b'k',[tone]*8)
print('server ok, voice',len(v)//32000,'s')
