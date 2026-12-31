# A volume and shortcut deck. Three sliders set how loud each app is, a dial does the main volume,
# and eight keys press shortcuts or type things for you. Your computer sees an ordinary USB keyboard.
# The same file runs on a real Pico with MicroPython, saved as main.py.
# First put the keyboard library on the Pico, once:  mpremote mip install usb-device-keyboard
# For the sliders, run the free program deej on Windows or Linux. It reads them down the same cable.
from machine import Pin, ADC, I2C
from usb.device.keyboard import KeyboardInterface, KeyCode as K
from usb.device.hid import HIDInterface
import framebuf, struct, time, usb.device

# Which Pico pin each wire goes to.
K1, K2, K3, K4, K5, K6, K7, K8 = 6, 7, 8, 9, 10, 11, 12, 13
ONE, TWO, THREE = 26, 27, 28        # the sliders
CLK, DT, SW = 16, 17, 18            # the dial, and its push
SDA, SCL = 4, 5

# ---------- what the keys do. Change these.
CTRL, SHIFT, ALT, WIN = K.LEFT_CTRL, K.LEFT_SHIFT, K.LEFT_ALT, K.LEFT_UI
MUTE, PLAY, NEXT, BACK, UP, DOWN = 0xE2, 0xCD, 0xB5, 0xB6, 0xE9, 0xEA    # media keys
PAGES = [
    ('EVERY DAY', [
        ('COPY', (CTRL, K.C)), ('PASTE', (CTRL, K.V)), ('UNDO', (CTRL, K.Z)), ('SNIP', (WIN, SHIFT, K.S)),
        ('PLAY', PLAY), ('NEXT', NEXT), ('MUTE', MUTE), ('LOCK', (WIN, K.L))]),
    ('HELP DESK', [
        ('RUN', (WIN, K.R)), ('IPCONF', 'ipconfig /all\n'), ('FLUSH', 'ipconfig /flushdns\n'), ('TASKS', (CTRL, SHIFT, K.ESCAPE)),
        ('FILES', (WIN, K.E)), ('POLICY', 'gpupdate /force\n'), ('THANKS', 'Thanks for your patience.'), ('LOCK', (WIN, K.L))]),
]
APPS = ['MUSIC', 'CHAT', 'GAME']    # names for the sliders. deej's own config decides which app each one moves
TURNED_UP = True                    # False if up on your sliders reads as down

# ---------- USB: a keyboard, and a second small device for the volume keys
class Media(HIDInterface):
    """Volume and play keys. The keyboard library has none, so this describes them to the computer itself."""
    def __init__(self):
        super().__init__(b'\x05\x0C\x09\x01\xA1\x01\x15\x00\x26\xFF\x03\x19\x00\x2A\xFF\x03\x75\x10\x95\x01\x81\x00\xC0', interface_str='Volume keys')
        self.report = bytearray(2)
    def tap(self, key):
        for k in (key, 0):                       # press, then let go
            struct.pack_into('<H', self.report, 0, k)
            self.send_report(self.report)
            self.wait_idle()

keyboard, media = KeyboardInterface(), Media()
usb.device.get().init(keyboard, media, builtin_driver=True)    # True keeps the ordinary cable link as well

def letter(c):
    """The key, or keys, that type one character on an Australian or US keyboard."""
    if 'a' <= c <= 'z': return (K.A + ord(c) - 97,)
    if 'A' <= c <= 'Z': return (SHIFT, K.A + ord(c) - 65)
    if '1' <= c <= '9': return (K.N1 + ord(c) - 49,)
    plain = {'0': K.N0, ' ': K.SPACE, '\n': K.ENTER, '-': K.MINUS, '=': K.EQUAL, '.': K.DOT, ',': K.COMMA, '/': K.SLASH, '\\': K.BACKSLASH, "'": K.QUOTE, ';': K.SEMICOLON}
    moved = {'!': K.N1, '@': K.N2, '#': K.N3, '$': K.N4, '%': K.N5, '&': K.N7, '(': K.N9, ')': K.N0, '_': K.MINUS, '+': K.EQUAL, ':': K.SEMICOLON, '"': K.QUOTE, '?': K.SLASH}
    return (SHIFT, moved[c]) if c in moved else (plain.get(c, K.SPACE),)

def do(what):
    if isinstance(what, int): media.tap(what)
    elif isinstance(what, str):
        for c in what:
            keyboard.send_keys(letter(c))
            keyboard.send_keys(())
    else:
        keyboard.send_keys(what)
        keyboard.send_keys(())

# ---------- the little screen
i2c = I2C(0, sda=Pin(SDA), scl=Pin(SCL), freq=400000)
pic = bytearray(1025)
pic[0] = 0x40
fb = framebuf.FrameBuffer(memoryview(pic)[1:], 128, 64, framebuf.MONO_VLSB)
seen = True
try:
    for c in (0xAE, 0xD5, 0x80, 0xA8, 63, 0xD3, 0, 0x40, 0x8D, 0x14, 0x20, 0, 0xA1, 0xC8, 0xDA, 0x12, 0x81, 0xCF, 0xD9, 0xF1, 0xDB, 0x40, 0xA4, 0xA6, 0xAF):
        i2c.writeto(0x3C, bytes((0, c)))
except OSError:
    seen = False
    print('The screen does not answer. The keys work without it.')

def screen():
    if not seen: return
    fb.fill(0)
    fb.fill_rect(0, 0, 128, 11, 1)
    fb.text(PAGES[page][0], 2, 2, 0)
    for i, (name, _) in enumerate(PAGES[page][1]): fb.text(name, 2 + 64 * (i % 2), 14 + 9 * (i // 2), 1)
    for i in range(3):
        fb.rect(i * 43, 53, 40, 10, 1)
        fb.fill_rect(i * 43, 53, level[i] * 40 // 1023, 10, 1)
    for c in (0x21, 0, 127, 0x22, 0, 7): i2c.writeto(0x3C, bytes((0, c)))
    i2c.writeto(0x3C, pic)

# ---------- main loop
keys = [Pin(p, Pin.IN, Pin.PULL_UP) for p in (K1, K2, K3, K4, K5, K6, K7, K8)]
push = Pin(SW, Pin.IN, Pin.PULL_UP)
clk, dt = Pin(CLK, Pin.IN, Pin.PULL_UP), Pin(DT, Pin.IN, Pin.PULL_UP)
sliders = [ADC(Pin(p)) for p in (ONE, TWO, THREE)]
soft = [s.read_u16() / 64 for s in sliders]
level, sent, spoke = [0, 0, 0], None, 0
was, pushed, page = [1] * 8, 1, 0
turn, steps = clk.value() << 1 | dt.value(), 0
STEP = (0, -1, 1, 0, 1, 0, 0, -1, -1, 0, 0, 1, 0, 1, -1, 0)    # which way each change of the dial's two pins means
drawn, dirty, quiet = 0, True, 0
print('Ready. Your computer sees a keyboard.')
while True:
    t = time.ticks_ms()

    # the dial: four small changes make one click
    now = clk.value() << 1 | dt.value()
    if now != turn:
        steps += STEP[turn << 2 | now]
        turn, quiet = now, t
        if now == 3 and steps:                   # back at rest: a whole click has gone by
            if abs(steps) >= 2: media.tap(UP if steps > 0 else DOWN)
            steps = 0
    p = push.value()
    if pushed and not p:
        page, dirty = (page + 1) % len(PAGES), True
        print('Page', PAGES[page][0])
    pushed = p

    # the keys
    for i in range(8):
        v = keys[i].value()
        if was[i] and not v:
            name, what = PAGES[page][1][i]
            print('Key', name)
            do(what)
        was[i] = v

    # the sliders: say where they are, the way deej expects, 0 to 1023 with a bar between
    for i in range(3):
        soft[i] += (sliders[i].read_u16() / 64 - soft[i]) * 0.2
        v = int(soft[i])
        if abs(v - level[i]) > 5 or v in (0, 1023): level[i] = v
    say = [v if TURNED_UP else 1023 - v for v in level]
    if say != sent or time.ticks_diff(t, spoke) > 500:
        dirty = dirty or say != sent
        sent, spoke = say, t
        print('|'.join(str(v) for v in say))

    # the screen takes a moment to draw, so wait until the dial is still
    if dirty and time.ticks_diff(t, drawn) > 150 and time.ticks_diff(t, quiet) > 200:
        drawn, dirty = t, False
        screen()
    time.sleep_ms(1)
