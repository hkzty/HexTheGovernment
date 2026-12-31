# Stand-in for MicroPython's socket module: one plain connection to a pretend computer.
import _sim
from uctypes import addressof
AF_INET = 2; SOCK_STREAM = 1
def getaddrinfo(h, p, *a): return [(2, 1, 0, '', (h, p))]
class socket:
    def __init__(self, *a): self._t = None; self._up = False
    def settimeout(self, t): self._t = t
    def setblocking(self, b): self._t = None if b else 0
    def connect(self, a):
        if not _sim.dial(a[0], a[1]): _sim.adv(self._t or 1); raise OSError(113)
        self._up = True; _sim.adv(0.01)
    def send(self, b):
        if not self._up: raise OSError(128)
        _sim.put(addressof(b), len(b)); _sim.adv(0.0005 + len(b) / 400000); return len(b)
    def sendall(self, b): self.send(b)
    write = send
    def recv(self, n):
        if not self._up: raise OSError(128)
        b = bytearray(n); w = 0
        while True:
            k = _sim.take(addressof(b), n)
            if k >= 0: _sim.adv(0.0005 + k / 400000); return bytes(b[:k])
            if self._t == 0: raise OSError(11)
            w += 1
            if self._t and w * 0.01 > self._t: raise OSError(110)
            _sim.adv(0.01)
    read = recv
    def close(self): self._up = False; _sim.hang()
