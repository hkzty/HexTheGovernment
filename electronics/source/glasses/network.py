# Stand-in for MicroPython's network module: one pretend Wi-Fi router.
import _sim
STA_IF = 0; AP_IF = 1
def country(c=None): return c
def hostname(n=None): return n
class WLAN:
    IF_STA = 0; IF_AP = 1
    def __init__(self, i=0):
        if i != 0: raise NotImplementedError("Only joining a network is simulated here.")
        self._on = False
    def active(self, v=None):
        if v is None: return self._on
        self._on = bool(v)
    def connect(self, ssid, key=None, **k):
        if not self._on: raise OSError("STA must be active")
        _sim.join(str(ssid))
    def disconnect(self): _sim.join("")
    def isconnected(self): return bool(self._on and _sim.linked())
    def status(self, *a): return 3 if self.isconnected() else 1
    def ifconfig(self, *a): return ("192.168.1.57", "255.255.255.0", "192.168.1.1", "192.168.1.1") if self.isconnected() else ("0.0.0.0",) * 4
    def config(self, *a, **k): return None
