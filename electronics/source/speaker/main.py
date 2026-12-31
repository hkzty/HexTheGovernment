# A talking speaker. Hold the button, ask, let go. An AI on your own computer answers out loud.
# This Pico W only listens and speaks. voice-server.py on your computer does the thinking.
# The same file runs on a real Pico W with MicroPython, saved as main.py.
# Hold A: talk. Tap B: stop talking, or change the volume.
from machine import Pin, I2S, I2C
import framebuf, network, socket, time

# Change these four to match your Wi-Fi and the computer that runs voice-server.py.
WIFI, PASSWORD = 'your wi-fi', 'its password'
SERVER, PORT = '192.168.1.20', 8090
KEY = 'pick your own key'

# Which Pico pin each wire goes to. WS must be the pin after SCK, and LRC the pin after BCLK.
SCK, WS, SD = 10, 11, 12           # the microphone
BCLK, LRC, DIN = 18, 19, 20        # the amplifier
SDA, SCL = 4, 5                    # the little screen
A, B = 14, 15

RATE = 16000                       # sound samples a second, both ways
QUIET = [-3, -2, -1, 0]            # volume steps: each one halves the sound

# ---------- sound
mic = I2S(0, sck=Pin(SCK), ws=Pin(WS), sd=Pin(SD), mode=I2S.RX, bits=32, format=I2S.MONO, rate=RATE, ibuf=16000)
amp = I2S(1, sck=Pin(BCLK), ws=Pin(LRC), sd=Pin(DIN), mode=I2S.TX, bits=16, format=I2S.MONO, rate=RATE, ibuf=16000)
heard = bytearray(4096)            # 64 thousandths of a second from the microphone
speech = bytearray(2048)           # the same from the computer
hush = bytes(2048)
view = memoryview(speech)

def loud(b, step):
    """Roughly how loud, 0 to 60, from a few samples. step is the size of one sample."""
    top = 0
    for i in range(0, len(b) - step, step * 16):
        v = b[i + step - 1] << 8 | b[i + step - 2]
        top = max(top, 65536 - v if v > 32767 else v)
    return min(60, top // (120 if step == 4 else 400))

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
    print('The screen does not answer. It talks without it.')

def screen(top, words=''):
    """A heading, then up to five lines of words."""
    if not seen: return
    fb.fill(0)
    fb.fill_rect(0, 0, 128, 13, 1)
    fb.text(top, 4, 3, 0)
    y, line = 15, ''
    for w in words.split() + ['']:
        if len(line) + len(w) > 15 or not w:
            fb.text(line, 2, y, 1)
            y, line = y + 10, ''
            if y > 55: break
        line += w + ' '
    for c in (0x21, 0, 127, 0x22, 0, 7): i2c.writeto(0x3C, bytes((0, c)))
    i2c.writeto(0x3C, pic)

# ---------- Wi-Fi
wifi = network.WLAN(network.STA_IF)
wifi.active(True)
wifi.connect(WIFI, PASSWORD)
screen('JOINING WI-FI', WIFI)
for i in range(150):
    if wifi.isconnected(): break
    time.sleep_ms(100)
if not wifi.isconnected():
    screen('NO WI-FI', 'Check the name and password')
    print('Could not join the Wi-Fi. Check its name and password, and that it is 2.4 GHz.')
    raise SystemExit

# ---------- main loop
talk, other = Pin(A, Pin.IN, Pin.PULL_UP), Pin(B, Pin.IN, Pin.PULL_UP)
state, line, got, began, was, volume = 'REST', None, b'', 0, 1, 3
screen('HOLD A AND ASK')
print('Ready. Hold A and ask.')

def rest(top='HOLD A AND ASK', words=''):
    global line, state
    if line: line.close()
    line, state = None, 'REST'
    screen(top, words)

while True:
    now = time.ticks_ms()
    b = other.value()
    tapped, was = was and not b, b

    if state == 'REST':
        if not talk.value():
            try:
                line = socket.socket()
                line.settimeout(3)
                line.connect((SERVER, PORT))
                line.sendall(KEY.encode() + b'\n')
                state, began = 'LISTEN', now
                screen('LISTENING')
                print('Listening')
            except OSError:
                print('The computer does not answer at', SERVER)
                rest('NO COMPUTER', 'Is voice-server.py running?')
        elif tapped:
            volume = (volume + 1) % 4
            screen('VOLUME', '#' * (volume + 1) * 3)
            print('Volume', volume + 1)

    elif state == 'LISTEN':
        n = mic.readinto(heard)                       # waits for the next slice of sound
        try:
            line.sendall(n.to_bytes(2, 'little'))     # how much is coming, then the sound itself
            line.sendall(heard)
            if talk.value() or time.ticks_diff(now, began) > 20000:
                line.sendall(b'\0\0')                 # nothing more: that was the question
                line.setblocking(False)
                print('Asked for', time.ticks_diff(now, began) / 1000, 'seconds')
                state, began, got = 'THINK', now, b''
                screen('THINKING')
        except OSError:
            print('The computer hung up')
            rest('LOST IT', 'Try again')

    elif state == 'THINK':                            # two lines come back first: what it heard, what it says
        try: more = line.recv(256)
        except OSError: more = None                   # nothing yet
        if more: got += more
        if got.count(b'\n') >= 2:
            q, a, got = got.split(b'\n', 2)
            print('You:', q.decode())
            print('It:', a.decode())
            screen('SPEAKING', a.decode())
            state = 'SPEAK'
            line.setblocking(True)
        elif more == b'' or time.ticks_diff(now, began) > 60000 or tapped:
            print('No answer')
            rest('NO ANSWER', 'Try again')

    elif state == 'SPEAK':                            # then the voice itself, until the computer hangs up
        while len(got) < 2048:
            more = line.recv(2048 - len(got))
            if not more: break
            got += more
        if not got or tapped:
            for i in range(4): amp.write(hush)        # push the last of it out, then silence
            print('Stopped' if tapped else 'Done')
            rest()
        else:
            view[:len(got)] = got
            view[len(got):] = hush[len(got):]
            got = b''
            I2S.shift(buf=speech, bits=16, shift=QUIET[volume])
            amp.write(speech)                         # waits until there's room
    time.sleep_ms(2 if state != 'REST' else 15)
