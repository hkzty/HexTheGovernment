# Stand-in for MicroPython's requests module. It only ever reaches the pretend computer on this page.
import _sim, json as _json
class Response:
    def __init__(self, code, text): self.status_code = code; self.text = text; self.content = text.encode()
    def json(self): return _json.loads(self.text)
    def close(self): pass
def request(method, url, data=None, json=None, headers=None, stream=None, auth=None, timeout=None, **k):
    if json is not None: data = _json.dumps(json)
    if isinstance(data, bytes): data = data.decode()
    r = _sim.http(method, url, data or "", _json.dumps(headers or {}), float(timeout or 0))
    if r is None: raise OSError(110)
    n = r.index("\n")
    return Response(int(r[:n]), r[n + 1:])
def get(url, **k): return request("GET", url, **k)
def post(url, **k): return request("POST", url, **k)
