# Three games for a Raspberry Pi Pico, a 1.69 inch colour screen and eight buttons.
# The same file runs on a real Pico with MicroPython, saved as main.py.
from machine import Pin, SPI, PWM
import framebuf, random, time

# Which Pico pin each wire goes to
CLK, DIN, CS = 18, 19, 17
DC, RST, BL = 20, 21, 22
UP, DOWN, LEFT, RIGHT = 2, 3, 4, 5
A, B, START, SOUND = 6, 7, 8, 9
BUZZER = 15

ROW0 = 20          # the glass starts 20 rows into the chip's memory
INVERT = True      # change this if the colours look like a photo negative
FPS = 30
LIVES = 3

# ---------- the screen
spi = SPI(0, baudrate=15000000, sck=Pin(CLK), mosi=Pin(DIN))
cs, dc = Pin(CS, Pin.OUT, value=1), Pin(DC, Pin.OUT, value=0)
rst, light = Pin(RST, Pin.OUT, value=1), Pin(BL, Pin.OUT, value=0)
W, H, TOP = 240, 280, 32
work = bytearray(W * 24 * 2)       # every picture is put together here, then sent
view = memoryview(work)

def send(cmd, data=b''):
    cs(0); dc(0); spi.write(bytes((cmd,)))
    if data:
        dc(1); spi.write(data)
    cs(1)

def push(x, y, w, h):
    r = y + ROW0
    send(0x2A, bytes((0, x, 0, x + w - 1)))
    send(0x2B, bytes((r >> 8, r & 255, (r + h - 1) >> 8, (r + h - 1) & 255)))
    send(0x2C, view[:w * h * 2])

def rgb(r, g, b):
    v = (r & 0xF8) << 8 | (g & 0xFC) << 3 | b >> 3
    return (v & 255) << 8 | v >> 8     # the screen wants the high byte first

def box(x, y, w, h, c):
    rows = min(h, len(work) // (w * 2))
    framebuf.FrameBuffer(work, w, rows, framebuf.RGB565).fill(c)
    while h > 0:
        n = min(rows, h)
        push(x, y, w, n)
        y += n
        h -= n

rst(0); time.sleep_ms(20); rst(1); time.sleep_ms(150)
send(0x11); time.sleep_ms(120)          # wake up
send(0x3A, b'\x55'); send(0x36, b'\x00')  # 16-bit colour, upright
send(0x21 if INVERT else 0x20)

# ---------- colours and pictures
INK, PAPER, DIM = rgb(238, 232, 213), rgb(18, 22, 28), rgb(120, 126, 132)
RED, GREEN, GOLD = rgb(226, 74, 51), rgb(92, 184, 92), rgb(240, 180, 41)
BLUE, BROWN = rgb(66, 153, 225), rgb(150, 98, 52)
DIRT, ROAD, SAND = rgb(120, 52, 28), rgb(66, 50, 44), rgb(206, 180, 140)
CLEAR = rgb(248, 0, 248)
INKS = {'.': CLEAR, 'w': INK, 'k': PAPER, 'r': RED, 'g': GREEN, 'y': GOLD, 'b': BLUE,
        'n': BROWN, 's': SAND, 'd': DIM}

class Pic:
    def __init__(self, rows, swap=None):
        rows = rows.split()
        self.w, self.h = len(rows[0]) * 2, len(rows) * 2
        self.fb = framebuf.FrameBuffer(bytearray(self.w * self.h * 2), self.w, self.h, framebuf.RGB565)
        for y, row in enumerate(rows):
            for x, ch in enumerate(row):
                self.fb.fill_rect(x * 2, y * 2, 2, 2, INKS[swap.get(ch, ch) if swap else ch])

UTE = Pic('''..kwwwwwwwk..  .kwwwwwwwwwk. .kwyywwwyywk. .kwwwwwwwwwk. kkwwwwwwwwwkk kkwbbbbbbbwkk
kkwbbbbbbbwkk .kwwwwwwwwwk. .kwwwwwwwwwk. .kwwwwwwwwwk. .kbwwwwwwwbk. .kwbbbbbbbwk.
.kdddddddddk. .kdkkkkkkkdk. .kdkkkkkkkdk. kkdkkkkkkkdkk kkdkkkkkkkdkk kkdkkkkkkkdkk
.krdddddddrk. ..kkkkkkkkk..''')
ROO = Pic('''..s.s......... ..sss......... .sksss........ .sssss........ ...sss........ ...ssss.......
..s.ssss...... .s..sssss..... ....ssssss.... .....sssss.... ....ssssss...s ....ss.ssss.ss
...ss...sssss. ...sss...sss.. ....sss.......''')
CAN = Pic('''.ggggk.... .g..gkkk.. gggggggggg gwggggggwg ggwggggwgg gggwggwggg ggggwwgggg gggwggwggg
ggwggggwgg gwggggggwg gggggggggg''')
MOUND = Pic('''....nn...... ...nnnn..... ..nnnnn..... ..nnsnnn.... .nnnnnnn.... .nnnnsnnn... .nnsnnnnnn..
nnnnnnnnnn.. nnnnnsnnnnn. nnnnnnnnnnnn''')
BOTTLE = '..bb. ..bb. ..bb. .bbbb bbbbb bwbbb bwbbb bbbbb bbbbb bbbbb bbbbb'.replace('..bb.', '.bbb.').replace('.bbbb', 'bbbbb')
SHELF = [Pic(BOTTLE), Pic(BOTTLE, {'b': 'g'}), Pic(BOTTLE, {'b': 'n'}), Pic(BOTTLE, {'b': 'y'})]
BALL = Pic('.ww. wwww wwww .ww.')
MOUSE = Pic('.d..d. dddddd dkddkd dddddd .dddd. ..dd..')
SCALE, SCALE2 = Pic('.nnnn. nnynnn nnnnyn nynnnn nnnynn .nnnn.'), Pic('.nnnn. nnnnnn nsnnsn nnnnnn nnnnnn .nnnn.')

def glyph(ch, fb, x, k, c, bits=bytearray(8)):
    m = framebuf.FrameBuffer(bits, 8, 8, framebuf.MONO_HLSB)
    m.fill(0)
    m.text(ch, 0, 0, 1)
    for r in range(8):
        v = bits[r]
        if v:
            for q in range(8):
                if v & (128 >> q):
                    fb.fill_rect(x + q * k, r * k, k, k, c)

def text(s, y, c, bg, k=2, x=None):
    w = len(s) * 8 * k
    if x is None:
        x = (W - w) // 2
    fb = framebuf.FrameBuffer(work, w, 8 * k, framebuf.RGB565)
    fb.fill(bg)
    for i, ch in enumerate(s):
        glyph(ch, fb, i * 8 * k, k, c)
    push(x, y, w, 8 * k)

digits = []                            # ready-made, because the score changes a lot
for ch in '0123456789':
    d = framebuf.FrameBuffer(bytearray(512), 16, 16, framebuf.RGB565)
    d.fill(PAPER)
    glyph(ch, d, 0, 2, INK)
    digits.append(d)

def bar(score, lives):
    fb = framebuf.FrameBuffer(work, 176, 16, framebuf.RGB565)
    fb.fill(PAPER)
    for i, ch in enumerate('%05d' % score):
        fb.blit(digits[ord(ch) - 48], i * 16, 0)
    for i in range(lives):
        fb.fill_rect(164 - i * 18, 2, 12, 12, RED)
    push(32, 10, 176, 16)

def move(p, ox, oy, x, y, bg, low=H, extra=None):
    """Takes a picture from its old spot to a new one, in one go so it never flickers."""
    x0, y0 = min(ox, x), max(TOP, min(oy, y))
    w, h = max(ox, x) + p.w - x0, min(low, max(oy, y) + p.h) - y0
    if h <= 0:
        return
    fb = framebuf.FrameBuffer(work, w, h, framebuf.RGB565)
    fb.fill(bg)
    if extra:
        extra(fb, x0, y0, w, h)
    fb.blit(p.fb, x - x0, y - y0, CLEAR)
    push(x0, y0, w, h)

def wipe(p, x, y, bg):
    y0, y1 = max(TOP, y), min(H, y + p.h)
    if y1 > y0:
        box(x, y0, p.w, y1 - y0, bg)

# ---------- sound: a list of notes, played while the game runs
horn = PWM(Pin(BUZZER))
tune, loud, ends = [], True, 0

def play(*notes):
    tune[:] = notes

def music():
    global ends
    if time.ticks_diff(time.ticks_ms(), ends) < 0:
        return
    if tune:
        f, ms = tune.pop(0)
        ends = time.ticks_add(time.ticks_ms(), ms)
        if f and loud:
            horn.freq(f)
            horn.duty_u16(32768)
            return
    horn.duty_u16(0)

# ---------- game 1: drive a ute down a dirt road at dusk
class RooDodge:
    name, tip = 'ROO DODGE', 'Miss the roos. Get fuel.'
    def start(self):
        self.score, self.lives = 0, LIVES
        self.x, self.far, self.wait, self.safe, self.shown = 107, 0, 30, 0, -1
        self.things = []
        self.posts = [TOP + i * 62 for i in range(4)]
        box(0, TOP, 34, H - TOP, DIRT)
        box(34, TOP, 172, H - TOP, ROAD)
        box(206, TOP, 34, H - TOP, DIRT)
    def step(self, held, hit):
        v = min(11, 4 + self.far // 2500)
        self.far += v
        ox = self.x
        if held(LEFT): self.x = max(36, ox - 6)
        if held(RIGHT): self.x = min(204 - UTE.w, ox + 6)
        for i, y in enumerate(self.posts):           # white posts slide past
            n = y + v
            if n >= H: n = TOP
            for x in (24, 212):
                if n < y:
                    box(x, y, 4, H - y, DIRT)
                else:
                    box(x, y, 4, min(v, 14), DIRT)
                    if n + 14 <= H: box(x, n, 4, 14, INK)
            self.posts[i] = n
        self.wait -= 1
        if self.wait <= 0:
            k = random.choice((ROO, ROO, MOUND, CAN))
            s = random.choice((-2, -1, 1, 2)) if k is ROO else 0
            self.things.append([k, random.randint(38, 202 - k.w), TOP - k.h, s])
            self.wait = max(9, 100 // v - self.far // 6000)
        for t in self.things[:]:
            k, x, y, s = t
            nx = x + s
            if nx < 36 or nx > 204 - k.w:
                t[3] = -s
                nx = x
            ny = y + v
            hop = ny < 208 + UTE.h - 4 and ny + k.h > 212 and nx < self.x + UTE.w - 5 and nx + k.w > self.x + 5
            if ny >= H or hop and (k is CAN or not self.safe):
                wipe(k, x, y, ROAD)
                self.things.remove(t)
                if ny < H:
                    if k is CAN:
                        self.score += 50
                        play((880, 50), (1320, 90))
                    else:
                        self.lives -= 1
                        self.safe = 45
                        play((220, 90), (150, 160))
            else:
                t[1], t[2] = nx, ny
                move(k, x, y, nx, ny, ROAD)
        self.safe = max(0, self.safe - 1)
        if self.safe & 4:
            wipe(UTE, ox, 208, ROAD)
        else:
            move(UTE, ox, 208, self.x, 208, ROAD)
        if self.far // 60 != self.shown:
            self.shown = self.far // 60
            self.score += 1
        return self.lives > 0

# ---------- game 2: knock every bottle off the shelves
class BottleShelf:
    name, tip = 'BOTTLE SHELF', 'Clear the shelves.'
    def start(self):
        self.score, self.lives, self.round, self.x = 0, LIVES, 0, 95
        self.fill()
    def fill(self):
        self.round += 1
        self.up = [[True] * 8 for r in range(4)]
        self.left = 32
        box(0, TOP, W, H - TOP, PAPER)
        for r in range(4):
            box(8, self.top(r) + 22, 224, 3, BROWN)
            for c in range(8):
                p = SHELF[r]
                move(p, 17 + c * 28, self.top(r), 17 + c * 28, self.top(r), PAPER)
        box(self.x, 252, 50, 6, INK)
        self.hold()
    def top(self, r):
        return 40 + r * 28
    def hold(self):
        self.held, self.bx, self.by = True, (self.x + 21) * 16, 243 * 16
    def back(self, fb, x0, y0, w, h):                # redraw what the ball passes over
        for r in range(4):
            t = self.top(r)
            if t < y0 + h and t + 25 > y0:
                fb.fill_rect(8 - x0, t + 22 - y0, 224, 3, BROWN)
                for c in range(max(0, (x0 - 27) // 28), min(8, (x0 + w - 17) // 28 + 1)):
                    if self.up[r][c]:
                        fb.blit(SHELF[r].fb, 17 + c * 28 - x0, t - y0, CLEAR)
    def step(self, held, hit):
        ox = self.x
        if held(LEFT): self.x = max(4, ox - 8)
        if held(RIGHT): self.x = min(186, ox + 8)
        if self.x > ox: box(ox, 252, self.x - ox, 6, PAPER)
        if self.x < ox: box(self.x + 50, 252, ox - self.x, 6, PAPER)
        if self.x != ox: box(self.x, 252, 50, 6, INK)
        px, py = self.bx // 16, self.by // 16
        if self.held:
            self.bx = (self.x + 21) * 16
            if hit(A):
                self.held = False
                self.vx, self.vy = random.choice((-34, -22, 22, 34)), -(56 + 8 * self.round)
        else:
            for half in range(2):
                self.fly()
        x, y = self.bx // 16, self.by // 16
        if y >= H - 10:                              # missed it
            wipe(BALL, px, py, PAPER)
            self.lives -= 1
            play((300, 80), (200, 80), (120, 160))
            self.hold()
            return self.lives > 0
        move(BALL, px, py, x, y, PAPER, H, self.back if py < 156 or y < 156 else None)
        if not self.left:
            self.score += 100
            play((523, 80), (659, 80), (784, 80), (1047, 160))
            self.fill()
        return True
    def fly(self):
        self.bx += self.vx // 2
        self.by += self.vy // 2
        x, y = self.bx // 16, self.by // 16
        if x < 4 or x > 228:
            self.vx = abs(self.vx) if x < 4 else -abs(self.vx)
            self.bx = max(4, min(228, x)) * 16
        if y < TOP + 2:
            self.vy = abs(self.vy)
            self.by = (TOP + 2) * 16
        if self.vy > 0 and 244 <= y + 8 and y < 256 and self.x - 7 < x < self.x + 50:
            self.vy = -abs(self.vy)
            self.vx = max(-72, min(72, (x + 4 - self.x - 25) * 3))
            self.by = 244 * 16
            play((330, 25))
        for r in range(4):
            t = self.top(r)
            if t - 8 < y < t + 22:
                for c in ((x - 17) // 28, (x - 9) // 28):
                    if 0 <= c < 8 and self.up[r][c] and 9 + c * 28 < x < 27 + c * 28:
                        self.up[r][c] = False
                        self.left -= 1
                        self.score += 10
                        self.vy = -self.vy
                        wipe(SHELF[r], 17 + c * 28, t, PAPER)
                        play((1200 + r * 150, 20), (1800, 25))
                        return

# ---------- game 3: a brown snake in the shed, after mice
class ShedSnake:
    name, tip = 'SHED SNAKE', 'Eat mice. Miss the walls.'
    def at(self, i):
        return 12 + i % 18 * 12, 36 + i // 18 * 12
    def draw(self, p, i):
        x, y = self.at(i)
        move(p, x, y, x, y, PAPER)
    def start(self):
        self.score, self.lives = 0, 1
        self.body = [167, 168, 169, 170]
        self.way, self.next, self.tick = 1, [], 0
        box(0, TOP, W, H - TOP, BROWN)
        box(12, 36, 216, 228, PAPER)
        for i in self.body:
            self.draw(SCALE, i)
        self.mouse()
    def mouse(self):
        self.food = random.randint(0, 341)
        while self.food in self.body:
            self.food = random.randint(0, 341)
        self.draw(MOUSE, self.food)
    def step(self, held, hit):
        for k, d in ((UP, -18), (DOWN, 18), (LEFT, -1), (RIGHT, 1)):
            if hit(k) and len(self.next) < 2:
                self.next.append(d)
        self.tick += 1
        if self.tick < max(3, 8 - len(self.body) // 8):
            return True
        self.tick = 0
        while self.next:
            d = self.next.pop(0)
            if d != -self.way and d != self.way:
                self.way = d
                break
        old = self.body[-1]
        head = old + self.way
        wall = not 0 <= head < 342 or self.way in (1, -1) and head // 18 != old // 18
        if wall or head in self.body[1:]:
            play((200, 120), (140, 200))
            return False
        self.draw(SCALE, old)
        self.body.append(head)
        self.draw(SCALE2, head)
        if head == self.food:
            self.score += 10
            play((990, 40), (1480, 60))
            self.mouse()
        else:
            tail = self.body.pop(0)
            if tail != head:                         # the head may have moved in already
                x, y = self.at(tail)
                box(x, y, 12, 12, PAPER)
        return True

# ---------- the menu, and the loop that runs it all
games = [RooDodge(), BottleShelf(), ShedSnake()]
best = [0, 0, 0]
try:
    best = [int(n) for n in open('best.txt').read().split()][:3]
except (OSError, ValueError):
    pass

keys = [(n, Pin(n, Pin.IN, Pin.PULL_UP)) for n in (UP, DOWN, LEFT, RIGHT, A, B, START, SOUND)]
now, new = set(), set()
held, hit = now.__contains__, new.__contains__
state, pick, game, shown = 'menu', 0, None, None

def menu():
    box(0, 0, W, H, PAPER)
    text('THREE GAMES', 34, GOLD, PAPER)
    rows()
    text('Up and down, then A', 236, DIM, PAPER, 1)

def rows():
    for i, g in enumerate(games):
        y, on = 78 + i * 50, i == pick
        box(16, y, 208, 42, BLUE if on else PAPER)
        text(g.name, y + 6, INK, BLUE if on else PAPER)
        text('Best ' + str(best[i]), y + 28, INK if on else DIM, BLUE if on else PAPER, 1)

def panel(title, line, c):
    box(20, 108, 200, 76, c)
    text(title, 118, INK, c)
    text(line, 144, INK, c, 1)
    text('A: play   B: menu', 164, INK, c, 1)

def frame():
    global state, pick, game, shown, loud
    seen = {n for n, p in keys if not p.value()}
    new.clear()
    new.update(seen - now)
    now.clear()
    now.update(seen)
    if hit(SOUND):
        loud = not loud
        play((880, 60))
    if state == 'menu':
        if hit(UP) or hit(DOWN):
            pick = (pick + (1 if hit(DOWN) else 2)) % 3
            play((660, 25))
            rows()
        elif hit(A) or hit(START):
            random.seed(time.ticks_us())
            begin(games[pick])
    elif state == 'play':
        if hit(START):
            state = 'pause'
            text(' PAUSED ', 10, GOLD, PAPER, 2, 32)
            horn.duty_u16(0)
            return
        alive = game.step(held, hit)
        if (game.score, game.lives) != shown:
            shown = (game.score, game.lives)
            bar(*shown)
        if not alive:
            state = 'over'
            record = game.score > best[pick]
            if record:
                best[pick] = game.score
                with open('best.txt', 'w') as f:
                    f.write(' '.join(str(n) for n in best))
            panel('GAME OVER', 'New best! ' + str(game.score) if record else 'Best ' + str(best[pick]), RED)
    elif hit(B):
        state = 'menu'
        menu()
    elif state == 'pause':
        if hit(START) or hit(A):
            state, shown = 'play', None
    elif hit(A) or hit(START):
        begin(game)
    music()

def begin(g):
    global state, game, shown
    box(0, 0, W, TOP, PAPER)
    game, shown, state = g, None, 'play'
    g.start()

menu()
send(0x29)          # picture on, then the light
light(1)
play((523, 70), (659, 70), (784, 120))
print('Ready')

while True:
    began = time.ticks_ms()
    frame()
    spare = 1000 // FPS - time.ticks_diff(time.ticks_ms(), began)
    time.sleep_ms(max(1, spare))
