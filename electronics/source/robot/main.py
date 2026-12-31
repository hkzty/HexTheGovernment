# main.py: drive forward, look ahead, turn away from things.
# The same file runs on a real Pico with MicroPython.
from machine import Pin, PWM, time_pulse_us
import time, random

LEFT = 6, 7      # motor driver AIN1, AIN2
RIGHT = 8, 9     # motor driver BIN1, BIN2
TRIG = 3         # distance sensor
ECHO = 2

CRUISE = 0.45    # 0 to 0.9: fresh batteries are a bit much for the motors
TOO_CLOSE = 30   # cm

led = Pin(25, Pin.OUT)
trig = Pin(TRIG, Pin.OUT, value=0)
echo = Pin(ECHO, Pin.IN)
left = [PWM(Pin(p)) for p in LEFT]
right = [PWM(Pin(p)) for p in RIGHT]
for p in left + right:
    p.freq(1000)

def wheel(pair, speed):
    duty = int(min(0.9, abs(speed)) * 65535)
    pair[0].duty_u16(duty if speed > 0 else 0)
    pair[1].duty_u16(duty if speed < 0 else 0)

def drive(l, r):
    wheel(left, l)
    wheel(right, r)

def distance():
    trig.on()
    time.sleep_us(10)
    trig.off()
    us = time_pulse_us(echo, 1, 30000)
    return us / 58 if us > 0 else 999   # no echo: nothing close

def look(l, r, seconds):
    drive(l, r)
    time.sleep(seconds)
    drive(0, 0)
    time.sleep(0.2)
    return distance()

print("Hello from your robot")
time.sleep(1)
last = [0] * 12
while True:
    cm = distance()
    last = last[1:] + [cm]
    # The same reading 12 times in a row means the wheels are slipping.
    stuck = max(last) - min(last) < 0.5
    if cm < TOO_CLOSE or stuck:
        led.on()
        if stuck:
            drive(-0.45, -0.45)
            time.sleep(random.uniform(0.3, 0.6))
        a = look(-0.5, 0.5, 0.2)     # look left
        b = look(0.5, -0.5, 0.4)     # look right
        print("%s at %d cm, left %d, right %d" % ("stuck" if stuck else "blocked", cm, a, b))
        if a > b:
            look(-0.5, 0.5, 0.4)
        last = [0] * 12
        led.off()
    else:
        drive(CRUISE, CRUISE)
    time.sleep(0.06)
