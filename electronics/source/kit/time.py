import _sim
_P = 1 << 30
def sleep(s):
    if s < 0: raise ValueError("sleep length must be non-negative")
    _sim.adv(float(s))
def sleep_ms(ms): _sim.adv(max(0, ms) / 1000)
def sleep_us(us): _sim.adv(max(0, us) / 1000000)
# The page swaps the main loop's own sleeps for these, so the browser can draw and read your buttons.
def _a(s): return _sim.rest(max(0, float(s)))
def _a_ms(ms): return _sim.rest(max(0, ms) / 1000)
def _a_us(us): return _sim.rest(max(0, us) / 1000000)
def ticks_ms(): return _sim.ms()
def ticks_us(): return _sim.us()
ticks_cpu = ticks_us
def ticks_add(t, d): return (t + d) & (_P - 1)
def ticks_diff(a, b): return ((a - b + _P // 2) & (_P - 1)) - _P // 2
_off = 0    # ntptime sets this, as it sets the clock inside a real Pico
def time(): return _off + _sim.ms() // 1000
def gmtime(t=None):
    t = time() if t is None else int(t)
    d, s = divmod(t, 86400); w = (d + 3) % 7; z = d + 719468; e = z // 146097; a = z - e * 146097
    y = (a - a // 1460 + a // 36524 - a // 146096) // 365; n = a - (365 * y + y // 4 - y // 100); m = (5 * n + 2) // 153
    mo = m + 3 if m < 10 else m - 9; Y = y + e * 400 + (mo <= 2)
    leap = Y % 4 == 0 and (Y % 100 != 0 or Y % 400 == 0); q = (0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334)[mo - 1] + n - (153 * m + 2) // 5 + 1 + (leap and mo > 2)
    return (Y, mo, n - (153 * m + 2) // 5 + 1, s // 3600, s // 60 % 60, s % 60, w, q)
localtime = gmtime
