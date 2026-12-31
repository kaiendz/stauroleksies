#!/usr/bin/env python3
"""Σχεδιάζει τα φόντα bg/*.svg. Το πάνω μέρος μένει στο χρώμα του --bg, ώστε να μη φαίνεται ένωση."""
import math, os, random
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'bg')
W, H = 1200, 800
def R(x, y, w, h, f, rx=0): return f'<rect x="{x:.0f}" y="{y:.0f}" width="{w:.0f}" height="{h:.0f}" fill="{f}"' + (f' rx="{rx}"' if rx else '') + '/>'
def P(d, f, extra=''): return f'<path d="{d}" fill="{f}" {extra}/>'
def C(x, y, r, f): return f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{r:.0f}" fill="{f}"/>'
def save(name, bg, body):
    with open(f'{OUT}/{name}.svg', 'w') as f:
        f.write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMax slice">{R(0, 0, W, H, bg)}{"".join(body)}</svg>')

def kafeneio():
    b, n, tw = [], 12, W / 12
    for i in range(n):
        x = i * tw
        b.append(P(f'M{x+4:.0f} 770L{x+tw/2:.0f} {470}L{x+tw-4:.0f} 770z', '#c98a2b' if i % 2 else '#7f2f24'))
    b.append(R(0, 770, W, 30, '#5b3418')); b.append(R(0, 770, W, 5, '#8a5527'))
    def pouli(i, k, dark):
        x, y = i * tw + tw / 2, 770 - 38 - k * 74
        a, c = ('#22201a', '#4b463a') if dark else ('#f6ecd2', '#cdb98a')
        b.append(C(x, y, 37, a) + f'<circle cx="{x:.0f}" cy="{y:.0f}" r="24" fill="none" stroke="{c}" stroke-width="5"/>')
    for i, k, d in [(0, 3, 0), (3, 2, 1), (4, 1, 0), (5, 2, 0), (7, 3, 1), (8, 1, 1), (11, 2, 0)]:
        for j in range(k): pouli(i, j, d)
    def zari(x, y, r, dots):
        b.append(f'<g transform="translate({x} {y}) rotate({r})">{R(-31, -31, 62, 62, "#fffaf0", 11)}' + ''.join(C(px * 16, py * 16, 6, '#22201a') for px, py in dots) + '</g>')
    zari(655, 640, -14, [(-1, -1), (1, -1), (-1, 0), (1, 0), (-1, 1), (1, 1)])
    zari(745, 685, 18, [(-1, -1), (1, -1), (0, 0), (-1, 1), (1, 1)])
    save('kafeneio', '#1d5140', b)

def aigaio():
    b = [C(300, 455, 62, '#ffc55c')]
    b.append(P('M700 640C800 560 880 575 960 545S1130 560 1200 540V800H700z', '#2f69a0'))            # μακρινό νησί
    b.append(P('M0 640C60 560 170 520 300 545C420 565 520 520 640 560C760 600 800 660 900 690H0z', '#8d6b4d'))
    b.append(P('M0 690C100 600 250 600 380 610C520 620 640 600 800 690z', '#a98460'))
    def house(x, y, w, h, door=True, win=1):
        b.append(R(x, y, w, h, '#fbf7ee')); b.append(R(x + w * .78, y, w * .22, h, '#d8dfe6'))
        if door: b.append(P(f'M{x+w*.14:.0f} {y+h}v{-h*.42:.0f}a{w*.12:.0f} {w*.12:.0f} 0 0 1 {w*.24:.0f} 0v{h*.42:.0f}z', '#1b62b5'))
        for i in range(win): b.append(R(x + w * .5, y + h * (.2 + .34 * i), w * .15, h * .16, '#1b62b5'))
    def church(x, y, w, h):
        r = w * .36
        b.append(P(f'M{x+w/2-r:.0f} {y}a{r:.0f} {r:.0f} 0 0 1 {2*r:.0f} 0z', '#1b62b5'))
        b.append(R(x + w / 2 - 2.5, y - r - 26, 5, 28, '#fbf7ee')); b.append(R(x + w / 2 - 9, y - r - 18, 18, 5, '#fbf7ee')); house(x, y, w, h)
    def mill(x, y):
        b.append(P(f'M{x-28} {y}L{x-22} {y-86}h44L{x+28} {y}z', '#fbf7ee')); b.append(P(f'M{x-28} {y-84}L{x} {y-122}L{x+28} {y-84}z', '#8b5a34'))
        for k in range(8):
            a = k * math.pi / 4 + .2; ex, ey = x + 58 * math.cos(a), y - 84 + 58 * math.sin(a); a2 = a + .42
            b.append(P(f'M{x} {y-84}L{ex:.0f} {ey:.0f}L{x+46*math.cos(a2):.0f} {y-84+46*math.sin(a2):.0f}z', '#f3e3bd', 'stroke="#8b5a34" stroke-width="2"'))
    mill(120, 580); mill(700, 610)
    for x, y, w, h, wi in [(205, 540, 84, 70, 1), (300, 520, 70, 90, 2), (455, 530, 90, 80, 1), (560, 545, 74, 70, 1)]: house(x, y, w, h, win=wi)
    church(368, 540, 92, 80)
    for x, y, w, h, wi in [(150, 600, 92, 74, 1), (252, 612, 80, 66, 1), (430, 612, 86, 66, 1), (526, 604, 96, 76, 1), (634, 630, 70, 54, 1)]: house(x, y, w, h, win=wi)
    church(340, 616, 80, 64)
    b.append(R(0, 684, W, 116, '#1560a8'))
    for row in range(4):
        for k in range(8):
            x, y = k * 160 + (row % 2) * 80 - 40, 706 + row * 25
            b.append(f'<path d="M{x} {y}q20 -11 40 0t40 0" fill="none" stroke="#5a9fd8" stroke-width="4" stroke-linecap="round"/>')
    b.append(P('M880 716h150l-26 34h-96z', '#c1392b')); b.append(R(948, 610, 6, 106, '#5b3418')); b.append(P('M960 616L960 704h64z', '#fffaf0')); b.append(P('M942 632L942 704h-48z', '#f3e3bd'))
    save('aigaio', '#17406e', b)

def elaionas():
    b, rnd = [C(905, 440, 74, '#ffcf6b')], random.Random(8)
    b.append(P('M0 560C180 460 330 500 470 540S800 470 960 520S1130 500 1200 530V800H0z', '#5f7038'))
    b.append(P('M0 640C200 570 420 610 620 620S1000 570 1200 620V800H0z', '#7d8a45'))
    b.append(P('M0 710C260 660 520 700 760 690S1080 670 1200 700V800H0z', '#a59a55'))
    for i in range(9): b.append(P(f'M{i*150-60} 800C{i*150} 760 {i*150+30} 730 {i*150+50} 700h8C{i*150+44} 740 {i*150+24} 770 {i*150-20} 800z', '#b9ac66'))
    def tree(x, y, s):
        b.append(P(f'M{x-16*s:.0f} {y}C{x-4*s:.0f} {y-40*s:.0f} {x-22*s:.0f} {y-60*s:.0f} {x-34*s:.0f} {y-96*s:.0f}L{x-20*s:.0f} {y-100*s:.0f}L{x} {y-66*s:.0f}L{x+24*s:.0f} {y-104*s:.0f}L{x+38*s:.0f} {y-96*s:.0f}C{x+12*s:.0f} {y-56*s:.0f} {x+10*s:.0f} {y-36*s:.0f} {x+20*s:.0f} {y}z', '#4a3420'))
        for col, off in [('#41552b', 10), ('#6d8450', 0), ('#93a871', -14)]:
            for k in range(7):
                a = k * 2 * math.pi / 7; q = .62 if off < 0 else 1
                b.append(C(x + 52 * s * q * math.cos(a), y - 128 * s + 28 * s * q * math.sin(a) + off * s, (36 if off >= 0 else 20) * s, col))
        for k in range(12): b.append(C(x + rnd.uniform(-66, 66) * s, y - 128 * s + rnd.uniform(-34, 40) * s, 4.5 * s, '#2a2233'))
    for x, y, s in [(330, 610, .62), (520, 622, .55), (760, 612, .6), (1080, 612, .66), (110, 690, 1.05), (640, 720, 1.2), (985, 715, 1.05), (385, 745, .95)]: tree(x, y, s)
    save('elaionas', '#3d4a24', b)

def akropoli():
    b = [C(890, 420, 80, '#ffd98a')]
    b.append(P('M0 640C120 560 240 590 380 570S760 600 900 560S1100 580 1200 555V800H0z', '#8e4733'))
    b.append(P('M170 690L215 610L250 600L280 566L920 566L948 604L985 612L1030 690z', '#b8704a')); b.append(P('M170 690L215 610L250 600L262 690zM620 566L650 640L600 690H760L720 620L740 566z', '#a35e3d'))
    lt, md, sh = '#fbe6c0', '#e8c58f', '#c0905c'
    x0, x1, base = 330, 870, 566
    for i, ins in enumerate((0, 10, 20)): b.append(R(x0 + ins, base - 10 * (i + 1), x1 - x0 - 2 * ins, 10, [sh, md, lt][i]))
    top = 416; b.append(R(x0 + 34, top + 14, x1 - x0 - 68, base - 30 - top - 14, '#6a2f26'))
    n = 8; step = (x1 - x0 - 60) / n
    for i in range(n):
        x = x0 + 30 + step * i + step / 2
        b.append(P(f'M{x-19:.0f} {base-30}L{x-15:.0f} {top+18}h30L{x+19:.0f} {base-30}z', lt)); b.append(P(f'M{x+5:.0f} {base-30}L{x+4:.0f} {top+18}h11L{x+19:.0f} {base-30}z', md))
        b.append(R(x - 23, top + 6, 46, 12, lt)); b.append(R(x - 6, top + 22, 2.5, base - 56 - top, sh))
    b.append(R(x0 + 18, top - 16, x1 - x0 - 36, 22, md)); b.append(R(x0 + 10, top - 34, x1 - x0 - 20, 18, lt))
    for i in range(16): b.append(R(x0 + 24 + i * 31.3, top - 32, 11, 14, sh))
    mid = (x0 + x1) / 2
    b.append(P(f'M{x0} {top-34}L{mid} {top-104}L{x1} {top-34}z', lt)); b.append(P(f'M{x0+58} {top-42}L{mid} {top-90}L{x1-58} {top-42}z', sh))
    def cyp(x, y, h): b.append(P(f'M{x} {y}C{x-h*.2:.0f} {y-h*.2:.0f} {x-h*.1:.0f} {y-h*.7:.0f} {x} {y-h}C{x+h*.1:.0f} {y-h*.7:.0f} {x+h*.2:.0f} {y-h*.2:.0f} {x} {y}z', '#3c3a22'))
    for x, y, h in [(70, 720, 190), (130, 730, 150), (1070, 725, 200), (1135, 735, 160), (1010, 735, 120), (205, 740, 110)]: cyp(x, y, h)
    b.append(P('M0 725C200 680 420 710 640 700S1000 690 1200 715V800H0z', '#54291f'))
    s = 11                                                                  # μαίανδρος στη βάση
    x = 0; d = 'M0 788'
    while x < W: d += f'h{s}v{-4*s}h{4*s}v{2.4*s}h{-2*s}v{-s*.6}' + f'M{x+3*s} 788h{4*s}'; x += 7 * s
    b.append(f'<path d="{d}" fill="none" stroke="#e0a03a" stroke-width="5" stroke-linejoin="miter"/>')
    save('akropoli', '#5e2b26', b)

if __name__ == '__main__':
    for f in (kafeneio, aigaio, elaionas, akropoli): f()
