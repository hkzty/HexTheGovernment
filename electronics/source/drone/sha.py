# Stand-in for the part of hashlib that a real Pico W has and this build of MicroPython leaves out.
class sha1:
    def __init__(self, b=b''): self._b = bytes(b)
    def update(self, b): self._b += bytes(b)
    def digest(self):
        M = 0xffffffff; r = lambda x, n: ((x << n) | (x >> (32 - n))) & M; h = [0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476, 0xc3d2e1f0]
        b = self._b; n = len(b); b += b'\x80' + b'\0' * ((55 - n) % 64) + (n * 8).to_bytes(8, 'big')
        for k in range(0, len(b), 64):
            w = [int.from_bytes(b[k + i:k + i + 4], 'big') for i in range(0, 64, 4)]
            for i in range(16, 80): w.append(r(w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16], 1))
            a, c, d, e, g = h
            for i in range(80):
                if i < 20: f, q = (c & d) | (~c & e), 0x5a827999
                elif i < 40: f, q = c ^ d ^ e, 0x6ed9eba1
                elif i < 60: f, q = (c & d) | (c & e) | (d & e), 0x8f1bbcdc
                else: f, q = c ^ d ^ e, 0xca62c1d6
                a, c, d, e, g = (r(a, 5) + f + g + q + w[i]) & M, a, r(c, 30), d, e
            h = [(x + y) & M for x, y in zip(h, (a, c, d, e, g))]
        return b''.join(x.to_bytes(4, 'big') for x in h)
