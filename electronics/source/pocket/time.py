import _sim
from machine import _wait
_P = 1 << 30
def sleep(s):
    if s < 0: raise ValueError("sleep length must be non-negative")
    _wait(float(s))
def sleep_ms(ms): _wait(max(0, ms) / 1000)
def sleep_us(us): _wait(max(0, us) / 1000000)
def ticks_ms(): _wait(4e-6); return _sim.ms()
def ticks_us(): _wait(4e-6); return _sim.us()
ticks_cpu = ticks_us
def ticks_add(t, d): return (t + d) & (_P - 1)
def ticks_diff(a, b): return ((a - b + _P // 2) & (_P - 1)) - _P // 2
def time(): return _sim.ms() // 1000
