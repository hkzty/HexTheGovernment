// The program the robot runs, the same file you would put on a real Pico.
export const MAIN = "# main.py: drive forward, look ahead, turn away from things.\n\
# The same file runs on a real Pico with MicroPython.\n\
from machine import Pin, PWM, time_pulse_us\n\
import time, random\n\
\n\
LEFT = 6, 7      # motor driver AIN1, AIN2\n\
RIGHT = 8, 9     # motor driver BIN1, BIN2\n\
TRIG = 3         # distance sensor\n\
ECHO = 2\n\
\n\
CRUISE = 0.45    # 0 to 0.9: fresh batteries are a bit much for the motors\n\
TOO_CLOSE = 30   # cm\n\
\n\
led = Pin(25, Pin.OUT)\n\
trig = Pin(TRIG, Pin.OUT, value=0)\n\
echo = Pin(ECHO, Pin.IN)\n\
left = [PWM(Pin(p)) for p in LEFT]\n\
right = [PWM(Pin(p)) for p in RIGHT]\n\
for p in left + right:\n\
    p.freq(1000)\n\
\n\
def wheel(pair, speed):\n\
    duty = int(min(0.9, abs(speed)) * 65535)\n\
    pair[0].duty_u16(duty if speed > 0 else 0)\n\
    pair[1].duty_u16(duty if speed < 0 else 0)\n\
\n\
def drive(l, r):\n\
    wheel(left, l)\n\
    wheel(right, r)\n\
\n\
def distance():\n\
    trig.on()\n\
    time.sleep_us(10)\n\
    trig.off()\n\
    us = time_pulse_us(echo, 1, 30000)\n\
    return us / 58 if us > 0 else 999   # no echo: nothing close\n\
\n\
def look(l, r, seconds):\n\
    drive(l, r)\n\
    time.sleep(seconds)\n\
    drive(0, 0)\n\
    time.sleep(0.2)\n\
    return distance()\n\
\n\
print(\"Hello from your robot\")\n\
time.sleep(1)\n\
last = [0] * 12\n\
while True:\n\
    cm = distance()\n\
    last = last[1:] + [cm]\n\
    # The same reading 12 times in a row means the wheels are slipping.\n\
    stuck = max(last) - min(last) < 0.5\n\
    if cm < TOO_CLOSE or stuck:\n\
        led.on()\n\
        if stuck:\n\
            drive(-0.45, -0.45)\n\
            time.sleep(random.uniform(0.3, 0.6))\n\
        a = look(-0.5, 0.5, 0.2)     # look left\n\
        b = look(0.5, -0.5, 0.4)     # look right\n\
        print(\"%s at %d cm, left %d, right %d\" % (\"stuck\" if stuck else \"blocked\", cm, a, b))\n\
        if a > b:\n\
            look(-0.5, 0.5, 0.4)\n\
        last = [0] * 12\n\
        led.off()\n\
    else:\n\
        drive(CRUISE, CRUISE)\n\
    time.sleep(0.06)\n\
";
