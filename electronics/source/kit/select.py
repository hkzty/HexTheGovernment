# Stand-in for MicroPython's select module: tells the program when its USB serial line has something to read.
import _sim
POLLIN = 1; POLLOUT = 4; POLLERR = 8; POLLHUP = 16
class poll:
    def __init__(self): self._o = []
    def register(self, o, m=1): self._o.append(o)
    def unregister(self, o): self._o.remove(o)
    def poll(self, ms=-1): return [(o, 1) for o in self._o] if _sim.waiting() else []
    ipoll = poll
def select(r, w, x, t=None): return (r if _sim.waiting() else [], w, [])
