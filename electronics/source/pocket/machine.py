# Stand-ins for the Pico's machine module. The interpreter is real; these pins are simulated.
import _sim
from binascii import hexlify, unhexlify
_irq = {}
def _no(what):
    raise NotImplementedError(what + " isn't simulated here. It works on a real Pico.")
def _wait(s, inC=False):
    # Lets time pass, stopping for each interrupt on the way. Like the real thing, an ordinary
    # handler waits until the chip is back in Python; one made with hard=True doesn't.
    late = []
    r = _sim.wait(s)
    while r >= 0:
        n = _sim.due()
        h = _irq.get(n)
        if h:
            if h[1] or not inC: h[0](h[2])
            elif n not in late: late.append(n)
        r = _sim.wait(r)
    for n in late: _irq[n][0](_irq[n][2])
class Pin:
    IN = 0; OUT = 1; OPEN_DRAIN = 2; PULL_UP = 1; PULL_DOWN = 2; IRQ_RISING = 8; IRQ_FALLING = 4
    def __init__(self, id, mode=-1, pull=None, *, value=None):
        if id == "LED": id = 25
        if isinstance(id, str) and id.startswith("GP"): id = int(id[2:])
        if not isinstance(id, int) or not 0 <= id <= 29: raise ValueError("unknown named pin \"%s\"" % id)
        self._n = id
        if value is not None: _sim.write(id, 1 if value else 0)
        if mode != -1: self.init(mode, pull)
    def init(self, mode=-1, pull=None, *, value=None):
        _sim.mode(self._n, 1 if mode == 1 else 0, pull or 0)
        if value is not None: self.value(value)
    def value(self, v=None):
        _wait(3e-6)
        if v is None: return _sim.read(self._n)
        _sim.write(self._n, 1 if v else 0)
    __call__ = value
    def on(self): self.value(1)
    def off(self): self.value(0)
    high = on; low = off
    def toggle(self): self.value(0 if _sim.read(self._n) else 1)
    def irq(self, handler=None, trigger=12, *, hard=False):
        if handler is None: _irq.pop(self._n, None); _sim.irq(self._n, 0)
        else: _irq[self._n] = (handler, hard, self); _sim.irq(self._n, trigger)
    def __repr__(self): return "Pin(GPIO%d)" % self._n
class ADC:
    def __init__(self, p):
        n = p._n if isinstance(p, Pin) else p + 26 if isinstance(p, int) and 0 <= p <= 4 else p
        if n not in (26, 27, 28, 29, 30): raise ValueError("Pin doesn't have ADC capabilities")
        self._n = n
    def read_u16(self): _wait(18e-6); return _sim.adc(self._n)
class I2C:
    def __init__(self, id, *, scl=None, sda=None, freq=400000, timeout=50000):
        if id not in (0, 1): raise ValueError("I2C(%s) doesn't exist" % id)
        c = scl._n if scl else (5, 7)[id]; d = sda._n if sda else (4, 6)[id]
        if c % 4 != 1 + 2 * id: raise ValueError("bad SCL pin")
        if d % 4 != 2 * id: raise ValueError("bad SDA pin")
        self._c = c; self._d = d; self._f = freq
    def _x(self, a, w, n):
        _wait((len(w) + n + (2 if n and w else 1)) * 9 / self._f + 25e-6, True)
        r = _sim.i2c(self._d, self._c, a, hexlify(w).decode(), n)
        if r is None: raise OSError(5)
        return unhexlify(r) if n else None
    def scan(self):
        o = []
        for a in range(8, 120):
            try: self._x(a, b'', 0); o.append(a)
            except OSError: pass
        return o
    def writeto(self, a, b, stop=True): self._x(a, bytes(b), 0); return len(b)
    def writevto(self, a, v, stop=True): return self.writeto(a, b''.join(bytes(x) for x in v))
    def readfrom(self, a, n, stop=True): return self._x(a, b'', n)
    def readfrom_into(self, a, b, stop=True): b[:] = self._x(a, b'', len(b))
    def _r(self, m, s): return bytes((m,)) if s == 8 else bytes((m >> 8, m & 255))
    def writeto_mem(self, a, m, b, *, addrsize=8): self._x(a, self._r(m, addrsize) + bytes(b), 0)
    def readfrom_mem(self, a, m, n, *, addrsize=8): return self._x(a, self._r(m, addrsize), n)
    def readfrom_mem_into(self, a, m, b, *, addrsize=8): b[:] = self._x(a, self._r(m, addrsize), len(b))
def time_pulse_us(pin, level, timeout_us=1000000):
    t = 0
    for want in (level, 1 - level):
        t0 = _sim.now()
        while _sim.read(pin._n) != want:
            _wait(2e-6)
            if _sim.now() - t0 > timeout_us / 1e6: return -2 if want == level else -1
        t = _sim.now() - t0
    return int(t * 1e6)
def PWM(*a, **k): _no("PWM")
def SoftI2C(*a, **k): _no("SoftI2C")
def SPI(*a, **k): _no("SPI")
def UART(*a, **k): _no("UART")
def Timer(*a, **k): _no("Timer")
def freq(*a): return 125000000
def reset(): raise SystemExit
