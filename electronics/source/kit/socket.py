# Stand-in for MicroPython's socket module: enough for a small web page. Visitors come from the page you're looking at.
import _sim
AF_INET = 2; SOCK_STREAM = 1; SOL_SOCKET = 4095; SO_REUSEADDR = 4
def getaddrinfo(h, p, *a): return [(2, 1, 0, '', (h, p))]
class _Visitor:
    def __init__(self, path): self._p = ("GET " + path + " HTTP/1.1\r\nHost: robot\r\n\r\n").encode()
    def settimeout(self, t): pass
    def setblocking(self, b): pass
    def recv(self, n): r = self._p[:n]; self._p = self._p[n:]; _sim.adv(0.003); return r
    def send(self, b): _sim.told(len(b)); _sim.adv(0.004); return len(b)
    def sendall(self, b): self.send(b)
    write = send
    def close(self): pass
class socket:
    def __init__(self, *a): self._up = False
    def setsockopt(self, *a): pass
    def bind(self, a): self._up = True
    def listen(self, n=1): pass
    def settimeout(self, t): self._t = t
    def setblocking(self, b): self._t = None if b else 0
    def accept(self):
        p = _sim.ask()
        if not p: raise OSError(11)
        return _Visitor(p), ("192.168.4.16", 50000)
    def close(self): pass
