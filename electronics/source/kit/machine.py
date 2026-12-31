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
    def duty_ns(self, d=None):
        if d is None: return int(self._d * 1e9 / 65535 / (self._f or 1))
        self._d = max(0, min(65535, round(d * self._f * 65535 / 1e9))); self._go()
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
class ADC:
    CORE_TEMP = 4
    def __init__(self, p, **k):
        n = p._n if isinstance(p, Pin) else p + 26 if 0 <= p <= 3 else p
        if not 26 <= n <= 29: raise ValueError("Pin doesn't have ADC capabilities")
        self._n = n
    def read_u16(self): return _sim.adc(self._n)
    def __repr__(self): return "<ADC channel=%d>" % (self._n - 26)
class I2S:
    RX = 0; TX = 1; MONO = 0; STEREO = 1
    def __init__(self, id, *, sck, ws, sd, mode, bits, format, rate, ibuf):
        if id not in (0, 1): raise ValueError("invalid id")
        if ws._n != sck._n + 1: raise ValueError("invalid ws (must be sck+1)")
        if mode == 1 and bits not in (16, 32): raise ValueError("invalid bits")
        self._i = id; self._m = mode; _sim.i2s(id, sck._n, sd._n, mode, bits, format, rate)
        self._b = bits // 8 * (2 if format else 1)
    def readinto(self, b): return _sim.i2sin(self._i, addressof(b), len(b))
    def write(self, b): return _sim.i2sout(self._i, addressof(b), len(b))
    def irq(self, h): _no("I2S.irq")
    @staticmethod
    def shift(*, buf, bits, shift): _sim.shift(addressof(buf), len(buf), shift)
    def deinit(self): _sim.i2s(self._i, -1, -1, 0, 0, 0, 0)
def SoftI2C(*a, **k): _no("SoftI2C")
def SoftSPI(*a, **k): _no("SoftSPI")
def UART(*a, **k): _no("UART")
def Timer(*a, **k): _no("Timer")
def freq(*a): return 125000000
def reset(): raise SystemExit

def idle(): _sim.adv(0.0005)
def disable_irq(): return 0
def enable_irq(s=0): pass
class USBDevice:
    """The Pico's own USB port, with a pretend computer on the other end that asks what's plugged in, as a real one does."""
    XFER_SUCCESS = 0
    class _Built:
        def __init__(self, cdc):
            self.desc_dev = b'\x12\x01\x00\x02\xef\x02\x01\x40\x8a\x2e\x05\x00\x00\x01\x01\x02\x03\x01'
            self.desc_cfg = b'\x09\x02\x09\x00\x02\x01\x00\x80\x7d' if cdc else b''
            self.itf_max = 2 if cdc else 0; self.ep_max = 3 if cdc else 0; self.str_max = 5 if cdc else 4
    BUILTIN_NONE = _Built(0); BUILTIN_DEFAULT = _Built(1); BUILTIN_CDC = BUILTIN_DEFAULT
    def __init__(self): self._a = False; self.builtin_driver = self.BUILTIN_NONE
    def config(self, dev, cfg, strs, open_cb, reset_cb, ctrl_cb, xfer_cb): self._c = (dev, bytes(cfg), strs, open_cb, reset_cb, ctrl_cb, xfer_cb)
    def active(self, v=None):
        if v is None: return self._a
        if v and not self._a:
            self._a = True; _sim.adv(0.4); cfg = self._c[1]; _sim.usbup(int(self.builtin_driver is not self.BUILTIN_NONE)); i = cfg[0]; cuts = []
            while i < len(cfg):
                if cfg[i + 1] == 4: cuts.append(i)
                if cfg[i] == 0: raise ValueError("bad descriptor")
                i += cfg[i]
            for a, b in zip(cuts, cuts[1:] + [len(cfg)]):
                d = cfg[a:b]; n = d[2]; ep = 0; i = 0; hid = False
                while i < len(d):
                    if d[i + 1] == 5: ep = d[i + 2]
                    if d[i + 1] == 0x21: hid = True
                    i += d[i]
                self._c[3](d)
                if hid: _sim.usbitf(ep, d[7], hexlify(bytes(self._c[5](1, bytes((0x81, 6, 0, 0x22, n, 0, 0xff, 0))))).decode())
        elif not v: self._a = False
        return self._a
    def submit_xfer(self, ep, data):
        _sim.adv(0.004); _sim.usb(ep, hexlify(bytes(data)).decode()); self._c[6](ep, 0, len(data)); return True
    def stall(self, ep, *a): return False
    def remote_wakeup(self): return True
