# Stand-in for MicroPython's socket module: a phone that opens the page, then keeps one line open and talks down it.
import _sim
from binascii import hexlify, unhexlify
AF_INET = 2; SOCK_STREAM = 1; SOL_SOCKET = 4095; SO_REUSEADDR = 4
def getaddrinfo(h, p, *a): return [(2, 1, 0, '', (h, p))]
class _Phone:
    def __init__(self, first): self._p = first.encode(); self._ws = 'Upgrade' in first; self._up = False
    def settimeout(self, t): self._t = t
    def setblocking(self, b): self._t = None if b else 0
    def recv(self, n):
        if self._p: r = self._p[:n]; self._p = self._p[n:]; _sim.adv(0.002); return r
        r = _sim.frames(n)
        if r == 'gone': return b''
        if not r: raise OSError(11)
        _sim.adv(0.0003); return unhexlify(r)
    def send(self, b): _sim.told(hexlify(bytes(b)).decode() if self._ws else ''); _sim.adv(0.003 if len(b) > 200 else 0.0004); return len(b)
    def sendall(self, b): self.send(b)
    write = send
    def close(self): pass
class socket:
    def __init__(self, *a): pass
    def setsockopt(self, *a): pass
    def bind(self, a): pass
    def listen(self, n=1): pass
    def settimeout(self, t): pass
    def setblocking(self, b): pass
    def accept(self):
        p = _sim.door(); _sim.adv(0.00005)
        if not p: raise OSError(11)
        return _Phone(p), ("192.168.4.16", 50000)
    def close(self): pass
