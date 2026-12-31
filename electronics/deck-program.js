// The program this build runs, the same file you would put on a real Pico.
export const MAIN = "# A volume and shortcut deck. Three sliders set how loud each app is, a dial does the main volume,\n\
# and eight keys press shortcuts or type things for you. Your computer sees an ordinary USB keyboard.\n\
# The same file runs on a real Pico with MicroPython, saved as main.py.\n\
# First put the keyboard library on the Pico, once:  mpremote mip install usb-device-keyboard\n\
# For the sliders, run the free program deej on Windows or Linux. It reads them down the same cable.\n\
from machine import Pin, ADC, I2C\n\
from usb.device.keyboard import KeyboardInterface, KeyCode as K\n\
from usb.device.hid import HIDInterface\n\
import framebuf, struct, time, usb.device\n\
\n\
# Which Pico pin each wire goes to.\n\
K1, K2, K3, K4, K5, K6, K7, K8 = 6, 7, 8, 9, 10, 11, 12, 13\n\
ONE, TWO, THREE = 26, 27, 28        # the sliders\n\
CLK, DT, SW = 16, 17, 18            # the dial, and its push\n\
SDA, SCL = 4, 5\n\
\n\
# ---------- what the keys do. Change these.\n\
CTRL, SHIFT, ALT, WIN = K.LEFT_CTRL, K.LEFT_SHIFT, K.LEFT_ALT, K.LEFT_UI\n\
MUTE, PLAY, NEXT, BACK, UP, DOWN = 0xE2, 0xCD, 0xB5, 0xB6, 0xE9, 0xEA    # media keys\n\
PAGES = [\n\
    ('EVERY DAY', [\n\
        ('COPY', (CTRL, K.C)), ('PASTE', (CTRL, K.V)), ('UNDO', (CTRL, K.Z)), ('SNIP', (WIN, SHIFT, K.S)),\n\
        ('PLAY', PLAY), ('NEXT', NEXT), ('MUTE', MUTE), ('LOCK', (WIN, K.L))]),\n\
    ('HELP DESK', [\n\
        ('RUN', (WIN, K.R)), ('IPCONF', 'ipconfig /all\\n\
'), ('FLUSH', 'ipconfig /flushdns\\n\
'), ('TASKS', (CTRL, SHIFT, K.ESCAPE)),\n\
        ('FILES', (WIN, K.E)), ('POLICY', 'gpupdate /force\\n\
'), ('THANKS', 'Thanks for your patience.'), ('LOCK', (WIN, K.L))]),\n\
]\n\
APPS = ['MUSIC', 'CHAT', 'GAME']    # names for the sliders. deej's own config decides which app each one moves\n\
TURNED_UP = True                    # False if up on your sliders reads as down\n\
\n\
# ---------- USB: a keyboard, and a second small device for the volume keys\n\
class Media(HIDInterface):\n\
    \"\"\"Volume and play keys. The keyboard library has none, so this describes them to the computer itself.\"\"\"\n\
    def __init__(self):\n\
        super().__init__(b'\\x05\\x0C\\x09\\x01\\xA1\\x01\\x15\\x00\\x26\\xFF\\x03\\x19\\x00\\x2A\\xFF\\x03\\x75\\x10\\x95\\x01\\x81\\x00\\xC0', interface_str='Volume keys')\n\
        self.report = bytearray(2)\n\
    def tap(self, key):\n\
        for k in (key, 0):                       # press, then let go\n\
            struct.pack_into('<H', self.report, 0, k)\n\
            self.send_report(self.report)\n\
            self.wait_idle()\n\
\n\
keyboard, media = KeyboardInterface(), Media()\n\
usb.device.get().init(keyboard, media, builtin_driver=True)    # True keeps the ordinary cable link as well\n\
\n\
def letter(c):\n\
    \"\"\"The key, or keys, that type one character on an Australian or US keyboard.\"\"\"\n\
    if 'a' <= c <= 'z': return (K.A + ord(c) - 97,)\n\
    if 'A' <= c <= 'Z': return (SHIFT, K.A + ord(c) - 65)\n\
    if '1' <= c <= '9': return (K.N1 + ord(c) - 49,)\n\
    plain = {'0': K.N0, ' ': K.SPACE, '\\n\
': K.ENTER, '-': K.MINUS, '=': K.EQUAL, '.': K.DOT, ',': K.COMMA, '/': K.SLASH, '\\\\': K.BACKSLASH, \"'\": K.QUOTE, ';': K.SEMICOLON}\n\
    moved = {'!': K.N1, '@': K.N2, '#': K.N3, '$': K.N4, '%': K.N5, '&': K.N7, '(': K.N9, ')': K.N0, '_': K.MINUS, '+': K.EQUAL, ':': K.SEMICOLON, '\"': K.QUOTE, '?': K.SLASH}\n\
    return (SHIFT, moved[c]) if c in moved else (plain.get(c, K.SPACE),)\n\
\n\
def do(what):\n\
    if isinstance(what, int): media.tap(what)\n\
    elif isinstance(what, str):\n\
        for c in what:\n\
            keyboard.send_keys(letter(c))\n\
            keyboard.send_keys(())\n\
    else:\n\
        keyboard.send_keys(what)\n\
        keyboard.send_keys(())\n\
\n\
# ---------- the little screen\n\
i2c = I2C(0, sda=Pin(SDA), scl=Pin(SCL), freq=400000)\n\
pic = bytearray(1025)\n\
pic[0] = 0x40\n\
fb = framebuf.FrameBuffer(memoryview(pic)[1:], 128, 64, framebuf.MONO_VLSB)\n\
seen = True\n\
try:\n\
    for c in (0xAE, 0xD5, 0x80, 0xA8, 63, 0xD3, 0, 0x40, 0x8D, 0x14, 0x20, 0, 0xA1, 0xC8, 0xDA, 0x12, 0x81, 0xCF, 0xD9, 0xF1, 0xDB, 0x40, 0xA4, 0xA6, 0xAF):\n\
        i2c.writeto(0x3C, bytes((0, c)))\n\
except OSError:\n\
    seen = False\n\
    print('The screen does not answer. The keys work without it.')\n\
\n\
def screen():\n\
    if not seen: return\n\
    fb.fill(0)\n\
    fb.fill_rect(0, 0, 128, 11, 1)\n\
    fb.text(PAGES[page][0], 2, 2, 0)\n\
    for i, (name, _) in enumerate(PAGES[page][1]): fb.text(name, 2 + 64 * (i % 2), 14 + 9 * (i // 2), 1)\n\
    for i in range(3):\n\
        fb.rect(i * 43, 53, 40, 10, 1)\n\
        fb.fill_rect(i * 43, 53, level[i] * 40 // 1023, 10, 1)\n\
    for c in (0x21, 0, 127, 0x22, 0, 7): i2c.writeto(0x3C, bytes((0, c)))\n\
    i2c.writeto(0x3C, pic)\n\
\n\
# ---------- main loop\n\
keys = [Pin(p, Pin.IN, Pin.PULL_UP) for p in (K1, K2, K3, K4, K5, K6, K7, K8)]\n\
push = Pin(SW, Pin.IN, Pin.PULL_UP)\n\
clk, dt = Pin(CLK, Pin.IN, Pin.PULL_UP), Pin(DT, Pin.IN, Pin.PULL_UP)\n\
sliders = [ADC(Pin(p)) for p in (ONE, TWO, THREE)]\n\
soft = [s.read_u16() / 64 for s in sliders]\n\
level, sent, spoke = [0, 0, 0], None, 0\n\
was, pushed, page = [1] * 8, 1, 0\n\
turn, steps = clk.value() << 1 | dt.value(), 0\n\
STEP = (0, -1, 1, 0, 1, 0, 0, -1, -1, 0, 0, 1, 0, 1, -1, 0)    # which way each change of the dial's two pins means\n\
drawn, dirty, quiet = 0, True, 0\n\
print('Ready. Your computer sees a keyboard.')\n\
while True:\n\
    t = time.ticks_ms()\n\
\n\
    # the dial: four small changes make one click\n\
    now = clk.value() << 1 | dt.value()\n\
    if now != turn:\n\
        steps += STEP[turn << 2 | now]\n\
        turn, quiet = now, t\n\
        if now == 3 and steps:                   # back at rest: a whole click has gone by\n\
            if abs(steps) >= 2: media.tap(UP if steps > 0 else DOWN)\n\
            steps = 0\n\
    p = push.value()\n\
    if pushed and not p:\n\
        page, dirty = (page + 1) % len(PAGES), True\n\
        print('Page', PAGES[page][0])\n\
    pushed = p\n\
\n\
    # the keys\n\
    for i in range(8):\n\
        v = keys[i].value()\n\
        if was[i] and not v:\n\
            name, what = PAGES[page][1][i]\n\
            print('Key', name)\n\
            do(what)\n\
        was[i] = v\n\
\n\
    # the sliders: say where they are, the way deej expects, 0 to 1023 with a bar between\n\
    for i in range(3):\n\
        soft[i] += (sliders[i].read_u16() / 64 - soft[i]) * 0.2\n\
        v = int(soft[i])\n\
        if abs(v - level[i]) > 5 or v in (0, 1023): level[i] = v\n\
    say = [v if TURNED_UP else 1023 - v for v in level]\n\
    if say != sent or time.ticks_diff(t, spoke) > 500:\n\
        dirty = dirty or say != sent\n\
        sent, spoke = say, t\n\
        print('|'.join(str(v) for v in say))\n\
\n\
    # the screen takes a moment to draw, so wait until the dial is still\n\
    if dirty and time.ticks_diff(t, drawn) > 150 and time.ticks_diff(t, quiet) > 200:\n\
        drawn, dirty = t, False\n\
        screen()\n\
    time.sleep_ms(1)\n\
";
