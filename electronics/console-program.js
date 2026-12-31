// The program the game console runs, the same file you would put on a real Pico.
export const MAIN = "# Three games for a Raspberry Pi Pico, a 1.69 inch colour screen and eight buttons.\n\
# The same file runs on a real Pico with MicroPython, saved as main.py.\n\
from machine import Pin, SPI, PWM\n\
import framebuf, random, time\n\
\n\
# Which Pico pin each wire goes to\n\
CLK, DIN, CS = 18, 19, 17\n\
DC, RST, BL = 20, 21, 22\n\
UP, DOWN, LEFT, RIGHT = 2, 3, 4, 5\n\
A, B, START, SOUND = 6, 7, 8, 9\n\
BUZZER = 15\n\
\n\
ROW0 = 20          # the glass starts 20 rows into the chip's memory\n\
INVERT = True      # change this if the colours look like a photo negative\n\
FPS = 30\n\
LIVES = 3\n\
\n\
# ---------- the screen\n\
spi = SPI(0, baudrate=15000000, sck=Pin(CLK), mosi=Pin(DIN))\n\
cs, dc = Pin(CS, Pin.OUT, value=1), Pin(DC, Pin.OUT, value=0)\n\
rst, light = Pin(RST, Pin.OUT, value=1), Pin(BL, Pin.OUT, value=0)\n\
W, H, TOP = 240, 280, 32\n\
work = bytearray(W * 24 * 2)       # every picture is put together here, then sent\n\
view = memoryview(work)\n\
\n\
def send(cmd, data=b''):\n\
    cs(0); dc(0); spi.write(bytes((cmd,)))\n\
    if data:\n\
        dc(1); spi.write(data)\n\
    cs(1)\n\
\n\
def push(x, y, w, h):\n\
    r = y + ROW0\n\
    send(0x2A, bytes((0, x, 0, x + w - 1)))\n\
    send(0x2B, bytes((r >> 8, r & 255, (r + h - 1) >> 8, (r + h - 1) & 255)))\n\
    send(0x2C, view[:w * h * 2])\n\
\n\
def rgb(r, g, b):\n\
    v = (r & 0xF8) << 8 | (g & 0xFC) << 3 | b >> 3\n\
    return (v & 255) << 8 | v >> 8     # the screen wants the high byte first\n\
\n\
def box(x, y, w, h, c):\n\
    rows = min(h, len(work) // (w * 2))\n\
    framebuf.FrameBuffer(work, w, rows, framebuf.RGB565).fill(c)\n\
    while h > 0:\n\
        n = min(rows, h)\n\
        push(x, y, w, n)\n\
        y += n\n\
        h -= n\n\
\n\
rst(0); time.sleep_ms(20); rst(1); time.sleep_ms(150)\n\
send(0x11); time.sleep_ms(120)          # wake up\n\
send(0x3A, b'\\x55'); send(0x36, b'\\x00')  # 16-bit colour, upright\n\
send(0x21 if INVERT else 0x20)\n\
\n\
# ---------- colours and pictures\n\
INK, PAPER, DIM = rgb(238, 232, 213), rgb(18, 22, 28), rgb(120, 126, 132)\n\
RED, GREEN, GOLD = rgb(226, 74, 51), rgb(92, 184, 92), rgb(240, 180, 41)\n\
BLUE, BROWN = rgb(66, 153, 225), rgb(150, 98, 52)\n\
DIRT, ROAD, SAND = rgb(120, 52, 28), rgb(66, 50, 44), rgb(206, 180, 140)\n\
CLEAR = rgb(248, 0, 248)\n\
INKS = {'.': CLEAR, 'w': INK, 'k': PAPER, 'r': RED, 'g': GREEN, 'y': GOLD, 'b': BLUE,\n\
        'n': BROWN, 's': SAND, 'd': DIM}\n\
\n\
class Pic:\n\
    def __init__(self, rows, swap=None):\n\
        rows = rows.split()\n\
        self.w, self.h = len(rows[0]) * 2, len(rows) * 2\n\
        self.fb = framebuf.FrameBuffer(bytearray(self.w * self.h * 2), self.w, self.h, framebuf.RGB565)\n\
        for y, row in enumerate(rows):\n\
            for x, ch in enumerate(row):\n\
                self.fb.fill_rect(x * 2, y * 2, 2, 2, INKS[swap.get(ch, ch) if swap else ch])\n\
\n\
UTE = Pic('''..kwwwwwwwk..  .kwwwwwwwwwk. .kwyywwwyywk. .kwwwwwwwwwk. kkwwwwwwwwwkk kkwbbbbbbbwkk\n\
kkwbbbbbbbwkk .kwwwwwwwwwk. .kwwwwwwwwwk. .kwwwwwwwwwk. .kbwwwwwwwbk. .kwbbbbbbbwk.\n\
.kdddddddddk. .kdkkkkkkkdk. .kdkkkkkkkdk. kkdkkkkkkkdkk kkdkkkkkkkdkk kkdkkkkkkkdkk\n\
.krdddddddrk. ..kkkkkkkkk..''')\n\
ROO = Pic('''..s.s......... ..sss......... .sksss........ .sssss........ ...sss........ ...ssss.......\n\
..s.ssss...... .s..sssss..... ....ssssss.... .....sssss.... ....ssssss...s ....ss.ssss.ss\n\
...ss...sssss. ...sss...sss.. ....sss.......''')\n\
CAN = Pic('''.ggggk.... .g..gkkk.. gggggggggg gwggggggwg ggwggggwgg gggwggwggg ggggwwgggg gggwggwggg\n\
ggwggggwgg gwggggggwg gggggggggg''')\n\
MOUND = Pic('''....nn...... ...nnnn..... ..nnnnn..... ..nnsnnn.... .nnnnnnn.... .nnnnsnnn... .nnsnnnnnn..\n\
nnnnnnnnnn.. nnnnnsnnnnn. nnnnnnnnnnnn''')\n\
BOTTLE = '..bb. ..bb. ..bb. .bbbb bbbbb bwbbb bwbbb bbbbb bbbbb bbbbb bbbbb'.replace('..bb.', '.bbb.').replace('.bbbb', 'bbbbb')\n\
SHELF = [Pic(BOTTLE), Pic(BOTTLE, {'b': 'g'}), Pic(BOTTLE, {'b': 'n'}), Pic(BOTTLE, {'b': 'y'})]\n\
BALL = Pic('.ww. wwww wwww .ww.')\n\
MOUSE = Pic('.d..d. dddddd dkddkd dddddd .dddd. ..dd..')\n\
SCALE, SCALE2 = Pic('.nnnn. nnynnn nnnnyn nynnnn nnnynn .nnnn.'), Pic('.nnnn. nnnnnn nsnnsn nnnnnn nnnnnn .nnnn.')\n\
\n\
def glyph(ch, fb, x, k, c, bits=bytearray(8)):\n\
    m = framebuf.FrameBuffer(bits, 8, 8, framebuf.MONO_HLSB)\n\
    m.fill(0)\n\
    m.text(ch, 0, 0, 1)\n\
    for r in range(8):\n\
        v = bits[r]\n\
        if v:\n\
            for q in range(8):\n\
                if v & (128 >> q):\n\
                    fb.fill_rect(x + q * k, r * k, k, k, c)\n\
\n\
def text(s, y, c, bg, k=2, x=None):\n\
    w = len(s) * 8 * k\n\
    if x is None:\n\
        x = (W - w) // 2\n\
    fb = framebuf.FrameBuffer(work, w, 8 * k, framebuf.RGB565)\n\
    fb.fill(bg)\n\
    for i, ch in enumerate(s):\n\
        glyph(ch, fb, i * 8 * k, k, c)\n\
    push(x, y, w, 8 * k)\n\
\n\
digits = []                            # ready-made, because the score changes a lot\n\
for ch in '0123456789':\n\
    d = framebuf.FrameBuffer(bytearray(512), 16, 16, framebuf.RGB565)\n\
    d.fill(PAPER)\n\
    glyph(ch, d, 0, 2, INK)\n\
    digits.append(d)\n\
\n\
def bar(score, lives):\n\
    fb = framebuf.FrameBuffer(work, 176, 16, framebuf.RGB565)\n\
    fb.fill(PAPER)\n\
    for i, ch in enumerate('%05d' % score):\n\
        fb.blit(digits[ord(ch) - 48], i * 16, 0)\n\
    for i in range(lives):\n\
        fb.fill_rect(164 - i * 18, 2, 12, 12, RED)\n\
    push(32, 10, 176, 16)\n\
\n\
def move(p, ox, oy, x, y, bg, low=H, extra=None):\n\
    \"\"\"Takes a picture from its old spot to a new one, in one go so it never flickers.\"\"\"\n\
    x0, y0 = min(ox, x), max(TOP, min(oy, y))\n\
    w, h = max(ox, x) + p.w - x0, min(low, max(oy, y) + p.h) - y0\n\
    if h <= 0:\n\
        return\n\
    fb = framebuf.FrameBuffer(work, w, h, framebuf.RGB565)\n\
    fb.fill(bg)\n\
    if extra:\n\
        extra(fb, x0, y0, w, h)\n\
    fb.blit(p.fb, x - x0, y - y0, CLEAR)\n\
    push(x0, y0, w, h)\n\
\n\
def wipe(p, x, y, bg):\n\
    y0, y1 = max(TOP, y), min(H, y + p.h)\n\
    if y1 > y0:\n\
        box(x, y0, p.w, y1 - y0, bg)\n\
\n\
# ---------- sound: a list of notes, played while the game runs\n\
horn = PWM(Pin(BUZZER))\n\
tune, loud, ends = [], True, 0\n\
\n\
def play(*notes):\n\
    tune[:] = notes\n\
\n\
def music():\n\
    global ends\n\
    if time.ticks_diff(time.ticks_ms(), ends) < 0:\n\
        return\n\
    if tune:\n\
        f, ms = tune.pop(0)\n\
        ends = time.ticks_add(time.ticks_ms(), ms)\n\
        if f and loud:\n\
            horn.freq(f)\n\
            horn.duty_u16(32768)\n\
            return\n\
    horn.duty_u16(0)\n\
\n\
# ---------- game 1: drive a ute down a dirt road at dusk\n\
class RooDodge:\n\
    name, tip = 'ROO DODGE', 'Miss the roos. Get fuel.'\n\
    def start(self):\n\
        self.score, self.lives = 0, LIVES\n\
        self.x, self.far, self.wait, self.safe, self.shown = 107, 0, 30, 0, -1\n\
        self.things = []\n\
        self.posts = [TOP + i * 62 for i in range(4)]\n\
        box(0, TOP, 34, H - TOP, DIRT)\n\
        box(34, TOP, 172, H - TOP, ROAD)\n\
        box(206, TOP, 34, H - TOP, DIRT)\n\
    def step(self, held, hit):\n\
        v = min(11, 4 + self.far // 2500)\n\
        self.far += v\n\
        ox = self.x\n\
        if held(LEFT): self.x = max(36, ox - 6)\n\
        if held(RIGHT): self.x = min(204 - UTE.w, ox + 6)\n\
        for i, y in enumerate(self.posts):           # white posts slide past\n\
            n = y + v\n\
            if n >= H: n = TOP\n\
            for x in (24, 212):\n\
                if n < y:\n\
                    box(x, y, 4, H - y, DIRT)\n\
                else:\n\
                    box(x, y, 4, min(v, 14), DIRT)\n\
                    if n + 14 <= H: box(x, n, 4, 14, INK)\n\
            self.posts[i] = n\n\
        self.wait -= 1\n\
        if self.wait <= 0:\n\
            k = random.choice((ROO, ROO, MOUND, CAN))\n\
            s = random.choice((-2, -1, 1, 2)) if k is ROO else 0\n\
            self.things.append([k, random.randint(38, 202 - k.w), TOP - k.h, s])\n\
            self.wait = max(9, 100 // v - self.far // 6000)\n\
        for t in self.things[:]:\n\
            k, x, y, s = t\n\
            nx = x + s\n\
            if nx < 36 or nx > 204 - k.w:\n\
                t[3] = -s\n\
                nx = x\n\
            ny = y + v\n\
            hop = ny < 208 + UTE.h - 4 and ny + k.h > 212 and nx < self.x + UTE.w - 5 and nx + k.w > self.x + 5\n\
            if ny >= H or hop and (k is CAN or not self.safe):\n\
                wipe(k, x, y, ROAD)\n\
                self.things.remove(t)\n\
                if ny < H:\n\
                    if k is CAN:\n\
                        self.score += 50\n\
                        play((880, 50), (1320, 90))\n\
                    else:\n\
                        self.lives -= 1\n\
                        self.safe = 45\n\
                        play((220, 90), (150, 160))\n\
            else:\n\
                t[1], t[2] = nx, ny\n\
                move(k, x, y, nx, ny, ROAD)\n\
        self.safe = max(0, self.safe - 1)\n\
        if self.safe & 4:\n\
            wipe(UTE, ox, 208, ROAD)\n\
        else:\n\
            move(UTE, ox, 208, self.x, 208, ROAD)\n\
        if self.far // 60 != self.shown:\n\
            self.shown = self.far // 60\n\
            self.score += 1\n\
        return self.lives > 0\n\
\n\
# ---------- game 2: knock every bottle off the shelves\n\
class BottleShelf:\n\
    name, tip = 'BOTTLE SHELF', 'Clear the shelves.'\n\
    def start(self):\n\
        self.score, self.lives, self.round, self.x = 0, LIVES, 0, 95\n\
        self.fill()\n\
    def fill(self):\n\
        self.round += 1\n\
        self.up = [[True] * 8 for r in range(4)]\n\
        self.left = 32\n\
        box(0, TOP, W, H - TOP, PAPER)\n\
        for r in range(4):\n\
            box(8, self.top(r) + 22, 224, 3, BROWN)\n\
            for c in range(8):\n\
                p = SHELF[r]\n\
                move(p, 17 + c * 28, self.top(r), 17 + c * 28, self.top(r), PAPER)\n\
        box(self.x, 252, 50, 6, INK)\n\
        self.hold()\n\
    def top(self, r):\n\
        return 40 + r * 28\n\
    def hold(self):\n\
        self.held, self.bx, self.by = True, (self.x + 21) * 16, 243 * 16\n\
    def back(self, fb, x0, y0, w, h):                # redraw what the ball passes over\n\
        for r in range(4):\n\
            t = self.top(r)\n\
            if t < y0 + h and t + 25 > y0:\n\
                fb.fill_rect(8 - x0, t + 22 - y0, 224, 3, BROWN)\n\
                for c in range(max(0, (x0 - 27) // 28), min(8, (x0 + w - 17) // 28 + 1)):\n\
                    if self.up[r][c]:\n\
                        fb.blit(SHELF[r].fb, 17 + c * 28 - x0, t - y0, CLEAR)\n\
    def step(self, held, hit):\n\
        ox = self.x\n\
        if held(LEFT): self.x = max(4, ox - 8)\n\
        if held(RIGHT): self.x = min(186, ox + 8)\n\
        if self.x > ox: box(ox, 252, self.x - ox, 6, PAPER)\n\
        if self.x < ox: box(self.x + 50, 252, ox - self.x, 6, PAPER)\n\
        if self.x != ox: box(self.x, 252, 50, 6, INK)\n\
        px, py = self.bx // 16, self.by // 16\n\
        if self.held:\n\
            self.bx = (self.x + 21) * 16\n\
            if hit(A):\n\
                self.held = False\n\
                self.vx, self.vy = random.choice((-34, -22, 22, 34)), -(56 + 8 * self.round)\n\
        else:\n\
            for half in range(2):\n\
                self.fly()\n\
        x, y = self.bx // 16, self.by // 16\n\
        if y >= H - 10:                              # missed it\n\
            wipe(BALL, px, py, PAPER)\n\
            self.lives -= 1\n\
            play((300, 80), (200, 80), (120, 160))\n\
            self.hold()\n\
            return self.lives > 0\n\
        move(BALL, px, py, x, y, PAPER, H, self.back if py < 156 or y < 156 else None)\n\
        if not self.left:\n\
            self.score += 100\n\
            play((523, 80), (659, 80), (784, 80), (1047, 160))\n\
            self.fill()\n\
        return True\n\
    def fly(self):\n\
        self.bx += self.vx // 2\n\
        self.by += self.vy // 2\n\
        x, y = self.bx // 16, self.by // 16\n\
        if x < 4 or x > 228:\n\
            self.vx = abs(self.vx) if x < 4 else -abs(self.vx)\n\
            self.bx = max(4, min(228, x)) * 16\n\
        if y < TOP + 2:\n\
            self.vy = abs(self.vy)\n\
            self.by = (TOP + 2) * 16\n\
        if self.vy > 0 and 244 <= y + 8 and y < 256 and self.x - 7 < x < self.x + 50:\n\
            self.vy = -abs(self.vy)\n\
            self.vx = max(-72, min(72, (x + 4 - self.x - 25) * 3))\n\
            self.by = 244 * 16\n\
            play((330, 25))\n\
        for r in range(4):\n\
            t = self.top(r)\n\
            if t - 8 < y < t + 22:\n\
                for c in ((x - 17) // 28, (x - 9) // 28):\n\
                    if 0 <= c < 8 and self.up[r][c] and 9 + c * 28 < x < 27 + c * 28:\n\
                        self.up[r][c] = False\n\
                        self.left -= 1\n\
                        self.score += 10\n\
                        self.vy = -self.vy\n\
                        wipe(SHELF[r], 17 + c * 28, t, PAPER)\n\
                        play((1200 + r * 150, 20), (1800, 25))\n\
                        return\n\
\n\
# ---------- game 3: a brown snake in the shed, after mice\n\
class ShedSnake:\n\
    name, tip = 'SHED SNAKE', 'Eat mice. Miss the walls.'\n\
    def at(self, i):\n\
        return 12 + i % 18 * 12, 36 + i // 18 * 12\n\
    def draw(self, p, i):\n\
        x, y = self.at(i)\n\
        move(p, x, y, x, y, PAPER)\n\
    def start(self):\n\
        self.score, self.lives = 0, 1\n\
        self.body = [167, 168, 169, 170]\n\
        self.way, self.next, self.tick = 1, [], 0\n\
        box(0, TOP, W, H - TOP, BROWN)\n\
        box(12, 36, 216, 228, PAPER)\n\
        for i in self.body:\n\
            self.draw(SCALE, i)\n\
        self.mouse()\n\
    def mouse(self):\n\
        self.food = random.randint(0, 341)\n\
        while self.food in self.body:\n\
            self.food = random.randint(0, 341)\n\
        self.draw(MOUSE, self.food)\n\
    def step(self, held, hit):\n\
        for k, d in ((UP, -18), (DOWN, 18), (LEFT, -1), (RIGHT, 1)):\n\
            if hit(k) and len(self.next) < 2:\n\
                self.next.append(d)\n\
        self.tick += 1\n\
        if self.tick < max(3, 8 - len(self.body) // 8):\n\
            return True\n\
        self.tick = 0\n\
        while self.next:\n\
            d = self.next.pop(0)\n\
            if d != -self.way and d != self.way:\n\
                self.way = d\n\
                break\n\
        old = self.body[-1]\n\
        head = old + self.way\n\
        wall = not 0 <= head < 342 or self.way in (1, -1) and head // 18 != old // 18\n\
        if wall or head in self.body[1:]:\n\
            play((200, 120), (140, 200))\n\
            return False\n\
        self.draw(SCALE, old)\n\
        self.body.append(head)\n\
        self.draw(SCALE2, head)\n\
        if head == self.food:\n\
            self.score += 10\n\
            play((990, 40), (1480, 60))\n\
            self.mouse()\n\
        else:\n\
            tail = self.body.pop(0)\n\
            if tail != head:                         # the head may have moved in already\n\
                x, y = self.at(tail)\n\
                box(x, y, 12, 12, PAPER)\n\
        return True\n\
\n\
# ---------- the menu, and the loop that runs it all\n\
games = [RooDodge(), BottleShelf(), ShedSnake()]\n\
best = [0, 0, 0]\n\
try:\n\
    best = [int(n) for n in open('best.txt').read().split()][:3]\n\
except (OSError, ValueError):\n\
    pass\n\
\n\
keys = [(n, Pin(n, Pin.IN, Pin.PULL_UP)) for n in (UP, DOWN, LEFT, RIGHT, A, B, START, SOUND)]\n\
now, new = set(), set()\n\
held, hit = now.__contains__, new.__contains__\n\
state, pick, game, shown = 'menu', 0, None, None\n\
\n\
def menu():\n\
    box(0, 0, W, H, PAPER)\n\
    text('THREE GAMES', 34, GOLD, PAPER)\n\
    rows()\n\
    text('Up and down, then A', 236, DIM, PAPER, 1)\n\
\n\
def rows():\n\
    for i, g in enumerate(games):\n\
        y, on = 78 + i * 50, i == pick\n\
        box(16, y, 208, 42, BLUE if on else PAPER)\n\
        text(g.name, y + 6, INK, BLUE if on else PAPER)\n\
        text('Best ' + str(best[i]), y + 28, INK if on else DIM, BLUE if on else PAPER, 1)\n\
\n\
def panel(title, line, c):\n\
    box(20, 108, 200, 76, c)\n\
    text(title, 118, INK, c)\n\
    text(line, 144, INK, c, 1)\n\
    text('A: play   B: menu', 164, INK, c, 1)\n\
\n\
def frame():\n\
    global state, pick, game, shown, loud\n\
    seen = {n for n, p in keys if not p.value()}\n\
    new.clear()\n\
    new.update(seen - now)\n\
    now.clear()\n\
    now.update(seen)\n\
    if hit(SOUND):\n\
        loud = not loud\n\
        play((880, 60))\n\
    if state == 'menu':\n\
        if hit(UP) or hit(DOWN):\n\
            pick = (pick + (1 if hit(DOWN) else 2)) % 3\n\
            play((660, 25))\n\
            rows()\n\
        elif hit(A) or hit(START):\n\
            random.seed(time.ticks_us())\n\
            begin(games[pick])\n\
    elif state == 'play':\n\
        if hit(START):\n\
            state = 'pause'\n\
            text(' PAUSED ', 10, GOLD, PAPER, 2, 32)\n\
            horn.duty_u16(0)\n\
            return\n\
        alive = game.step(held, hit)\n\
        if (game.score, game.lives) != shown:\n\
            shown = (game.score, game.lives)\n\
            bar(*shown)\n\
        if not alive:\n\
            state = 'over'\n\
            record = game.score > best[pick]\n\
            if record:\n\
                best[pick] = game.score\n\
                with open('best.txt', 'w') as f:\n\
                    f.write(' '.join(str(n) for n in best))\n\
            panel('GAME OVER', 'New best! ' + str(game.score) if record else 'Best ' + str(best[pick]), RED)\n\
    elif hit(B):\n\
        state = 'menu'\n\
        menu()\n\
    elif state == 'pause':\n\
        if hit(START) or hit(A):\n\
            state, shown = 'play', None\n\
    elif hit(A) or hit(START):\n\
        begin(game)\n\
    music()\n\
\n\
def begin(g):\n\
    global state, game, shown\n\
    box(0, 0, W, TOP, PAPER)\n\
    game, shown, state = g, None, 'play'\n\
    g.start()\n\
\n\
menu()\n\
send(0x29)          # picture on, then the light\n\
light(1)\n\
play((523, 70), (659, 70), (784, 120))\n\
print('Ready')\n\
\n\
while True:\n\
    began = time.ticks_ms()\n\
    frame()\n\
    spare = 1000 // FPS - time.ticks_diff(time.ticks_ms(), began)\n\
    time.sleep_ms(max(1, spare))\n\
";
