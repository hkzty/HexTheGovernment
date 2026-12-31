# Stand-ins for the Pico's machine and time modules. The interpreter is real; these pins are simulated.
import _sim
def _no(what):
    raise NotImplementedError(what + " isn't simulated here. It works on a real Pico.")
class Pin:
    IN = 0; OUT = 1; OPEN_DRAIN = 2; PULL_UP = 1; PULL_DOWN = 2; IRQ_RISING = 8; IRQ_FALLING = 4
    def __init__(self, id, mode=-1, pull=None, *, value=None):
        if id == "LED": id = 25
        if isinstance(id, str) and id.startswith("GP"): id = int(id[2:])
        if not isinstance(id, int) or not 0 <= id <= 29: raise ValueError("unknown named pin \"%s\"" % id)
        self._n = id; self._m = 0
        if value is not None: _sim.write(id, 1 if value else 0)
        if mode != -1: self.init(mode, pull)
    def init(self, mode=-1, pull=None, *, value=None):
        self._m = mode; _sim.mode(self._n, 1 if mode == 1 else 0, pull or 0)
        if value is not None: self.value(value)
    def value(self, v=None):
        if v is None: return _sim.read(self._n)
        _sim.write(self._n, 1 if v else 0)
    __call__ = value
    def on(self): _sim.write(self._n, 1)
    def off(self): _sim.write(self._n, 0)
    high = on; low = off
    def toggle(self): _sim.write(self._n, 0 if _sim.read(self._n) else 1)
    def irq(self, *a, **k): _no("Pin.irq")
    def __repr__(self): return "Pin(GPIO%d)" % self._n
class PWM:
    def __init__(self, pin, *, freq=0, duty_u16=None, duty_ns=None, invert=False):
        self._n = pin._n if isinstance(pin, Pin) else Pin(pin)._n; self._d = 0; self._f = 0
        if freq: self.freq(freq)
        self.duty_u16(duty_u16 or 0)
    def freq(self, f=None):
        if f is None: return self._f
        if not 8 <= f <= 62500000: raise ValueError("freq out of range")
        self._f = f; _sim.freq(self._n, f)
    def duty_u16(self, d=None):
        if d is None: return self._d
        if not isinstance(d, int): raise TypeError("can't convert %s to int" % type(d).__name__)
        self._d = max(0, min(65535, d)); _sim.pwm(self._n, self._d)
    def duty_ns(self, *a): _no("PWM.duty_ns")
    def deinit(self): _sim.pwm(self._n, 0)
def time_pulse_us(pin, level, timeout_us=1000000): return _sim.pulse(pin._n, level, timeout_us)
def ADC(*a, **k): _no("ADC")
def I2C(*a, **k): _no("I2C")
def SPI(*a, **k): _no("SPI")
def UART(*a, **k): _no("UART")
def Timer(*a, **k): _no("Timer")
def freq(*a): return 125000000
def reset(): raise SystemExit
