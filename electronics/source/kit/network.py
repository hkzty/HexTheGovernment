# Stand-in for MicroPython's network module: joining one pretend Wi-Fi, or making one.
import _sim
if not _sim.wifi(): raise ImportError("no module named 'network'")
STA_IF = 0; AP_IF = 1
def country(c=None): return c
def hostname(n=None): return n
class WLAN:
    IF_STA = 0; IF_AP = 1; PM_NONE = 0
    def __init__(self, i=0): self._i = i; self._on = False
    def active(self, v=None):
        if v is None: return self._on
        self._on = bool(v); _sim.radio(self._i, int(self._on))
    def config(self, *a, **k):
        p = k.get('password', k.get('key'))
        if self._i == 1 and p is not None and len(p) < 8: raise ValueError("AP password must be at least 8 characters")
    def connect(self, ssid, key=None, **k):
        if not self._on: raise OSError("STA must be active")
    def disconnect(self): pass
    def isconnected(self): return self._on
    def status(self, *a): return 3 if self._on else 1
    def ifconfig(self, *a): return (("192.168.4.1" if self._i else "192.168.1.57"), "255.255.255.0", "192.168.1.1", "192.168.1.1")
