import _sim
_P = 1 << 30
def sleep(s):
    if s < 0: raise ValueError("sleep length must be non-negative")
    _sim.wait(float(s))
def sleep_ms(ms): _sim.wait(max(0, ms) / 1000)
def sleep_us(us): _sim.wait(max(0, us) / 1000000)
def ticks_ms(): return _sim.ms()
def ticks_us(): return _sim.us()
ticks_cpu = ticks_us
def ticks_add(t, d): return (t + d) & (_P - 1)
def ticks_diff(a, b): return ((a - b + _P // 2) & (_P - 1)) - _P // 2
def time(): return _sim.ms() // 1000
