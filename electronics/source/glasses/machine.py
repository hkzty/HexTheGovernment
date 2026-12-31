# Stand-ins for the Pico's machine module. The interpreter is real; these pins are simulated.
import _sim
from uctypes import addressof
from binascii import hexlify, unhexlify
def _no(what):
    raise NotImplementedError(what + " isn't simulated here. It works on a real Pico.")
class Pin:
    IN = 0; OUT = 1; OPEN_DRAIN = 2; PULL_UP = 1; PULL_DOWN = 2; IRQ_RISING = 8; IRQ_FALLING = 4
    def __init__(self, id, mode=-1, pull=None, *, value=None):
        if id == "LED": id = 25   # on the Pico W it sits behind the Wi-Fi chip
        if isinstance(id, str) and id.startswith("GP"): id = int(id[2:])
        if not isinstance(id, int) or not 0 <= id <= 29: raise ValueError("unknown named pin \"%s\"" % id)
        self._n = id
        if value is not None: _sim.write(id, 1 if value else 0)
        if mode != -1: self.init(mode, pull)
    def init(self, mode=-1, pull=None, *, value=None):
        _sim.mode(self._n, 1 if mode == 1 else 0, pull or 0)
        if value is not None: self.value(value)
    def value(self, v=None):
        if v is None: return _sim.read(self._n)
        _sim.write(self._n, 1 if v else 0)
    __call__ = value
    def on(self): self.value(1)
    def off(self): self.value(0)
    high = on; low = off
    def toggle(self): self.value(0 if _sim.read(self._n) else 1)
    def irq(self, *a, **k): _no("Pin.irq")
    def __repr__(self): return "Pin(GPIO%d)" % self._n
class PWM:
    def __init__(self, p, *, freq=0, duty_u16=None):
        self._n = p._n; self._f = freq; self._d = duty_u16 or 0; self._go()
    def _go(self): _sim.pwm(self._n, self._f, self._d)
    def init(self, *, freq=None, duty_u16=None):
        if freq is not None: self._f = freq
        if duty_u16 is not None: self._d = duty_u16
        self._go()
    def freq(self, f=None):
        if f is None: return self._f
        if not 8 <= f <= 62500000: raise ValueError("freq too small" if f < 8 else "freq too large")
        self._f = int(f); self._go()
    def duty_u16(self, d=None):
        if d is None: return self._d
        self._d = max(0, min(65535, int(d))); self._go()
    def deinit(self): self._d = 0; self._go()
class SPI:
    MSB = 1; LSB = 0
    def __init__(self, id, baudrate=1000000, *, polarity=0, phase=0, bits=8, firstbit=1, sck=None, mosi=None, miso=None):
        if id not in (0, 1): raise ValueError("SPI(%s) doesn't exist" % id)
        c = sck._n if sck else (18, 10)[id]; d = mosi._n if mosi else (19, 11)[id]
        if c % 4 != 2 or c // 8 % 2 != id: raise ValueError("bad SCK pin")
        if d % 4 != 3 or d // 8 % 2 != id: raise ValueError("bad MOSI pin")
        self._a = (c, d); self.init(baudrate, polarity=polarity, phase=phase)
    def init(self, baudrate=1000000, *, polarity=0, phase=0, **k): _sim.spi(self._a[0], self._a[1], baudrate, polarity * 2 + phase)
    def write(self, b):
        n = len(b)
        if n: _sim.out(self._a[0], self._a[1], addressof(b), n)
    def read(self, *a): _no("SPI.read")
    readinto = write_readinto = read
class I2C:
    def __init__(self, id, *, scl=None, sda=None, freq=400000, timeout=50000):
        if id not in (0, 1): raise ValueError("I2C(%s) doesn't exist" % id)
        c = scl._n if scl else (5, 7)[id]; d = sda._n if sda else (4, 6)[id]
        if c % 4 != 1 + 2 * id: raise ValueError("bad SCL pin")
        if d % 4 != 2 * id: raise ValueError("bad SDA pin")
        self._c = c; self._d = d; self._f = freq
    def _x(self, a, w, n):
        _sim.adv((len(w) + n + (2 if n and w else 1)) * 9 / self._f + 25e-6)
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
def ADC(*a, **k): _no("ADC")
def SoftI2C(*a, **k): _no("SoftI2C")
def SoftSPI(*a, **k): _no("SoftSPI")
def UART(*a, **k): _no("UART")
def Timer(*a, **k): _no("Timer")
def freq(*a): return 125000000
def reset(): raise SystemExit
