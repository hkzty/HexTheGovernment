# Stand-in for MicroPython's ntptime module: it takes the time from the page instead of the internet.
import _sim, time
host = "pool.ntp.org"
def settime():
    n = _sim.wall()
    if not n: raise OSError(110)
    _sim.adv(0.05); time._off = int(n) - _sim.ms() // 1000
