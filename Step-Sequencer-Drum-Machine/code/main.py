# Step-Sequencer-Drum-Machine  -  native Python version (true-colour terminal, no packages needed)
# run:  python3 main.py        (animated, Ctrl+C stops)   python3 main.py --once   python3 main.py --png frame.png 4
# needs a terminal about 160 columns x 50 rows
import math, random, sys, time, zlib, struct
PW, PH = 160, 100          # pixel canvas (terminal: 160 cols x 50 rows, half-block cells)
WW, WH = 1.6, 1.0           # world units used by every scene
SC = PH / WH

def hexc(h): return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16))
def mix(a, b, t): return (a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t, a[2]+(b[2]-a[2])*t)
def clamp(v, lo=0.0, hi=1.0): return lo if v < lo else (hi if v > hi else v)

FONT = {
'A':'01110100011000110001111111000110001','B':'11110100011000111110100011000111110','C':'01111100001000010000100000100001111',
'D':'11110100011000110001100011000111110','E':'11111100001000011110100001000011111','F':'11111100001000011110100001000010000',
'G':'01111100001000010111100011000101110','H':'10001100011000111111100011000110001','I':'01110001000010000100001000010001110',
'J':'00111000010000100001000011000101110','K':'10001100101010011000101001001010001','L':'10000100001000010000100001000011111',
'M':'10001110111010110101100011000110001','N':'10001110011010110011100011000110001','O':'01110100011000110001100011000101110',
'P':'11110100011000111110100001000010000','Q':'01110100011000110001101011001001101','R':'11110100011000111110101001001010001',
'S':'01111100000100000111000001000011110','T':'11111001000010000100001000010000100','U':'10001100011000110001100011000101110',
'V':'10001100011000110001100010101000100','W':'10001100011000110101101011101110001','X':'10001010100010000100010101000110001',
'Y':'10001010100010000100001000010000100','Z':'11111000010001000100010001000011111','0':'01110100111010110101100111000101110',
'1':'00100011000010000100001000010001110','2':'01110100010000100010001000100011111','3':'11110000010000101110000010000111110',
'4':'00010001100101010010111110001000010','5':'11111100001111000001000001000111110','6':'00110010001000011110100011000101110',
'7':'11111000010001000100010000100001000','8':'01110100011000101110100011000101110','9':'01110100011000101111000010001001100',
'.':'00000000000000000000000000001100110',':':'00000011000110000000011000110000000','-':'00000000000000011111000000000000000',
'+':'00000001000010011111001000010000000','/':'00001000010001000100010001000010000','%':'11001110010001000100010011100100110',
'=':'00000000001111100000111110000000000','!':'00100001000010000100001000000000100','?':'01110100010000100010001000000000100',
'(':'00010001000100001000010000010000010',')':'01000001000001000010000100010001000','*':'00000101010111011111011101010100000',
' ':'0'*35}

class Gfx:
    def __init__(self, bg):
        self.bg = bg
        self.buf = [bg] * (PW * PH)
        self.n = 0
    def clear(self, col=None, fade=1.0):
        c = col or self.bg
        if fade >= 1.0: self.buf = [c] * (PW * PH)
        else: self.buf = [mix(p, c, fade) for p in self.buf]
    def blend(self, x, y, col, a):
        if 0 <= x < PW and 0 <= y < PH and a > 0:
            i = y * PW + x; p = self.buf[i]
            a = a if a < 1 else 1
            self.buf[i] = (p[0]+(col[0]-p[0])*a, p[1]+(col[1]-p[1])*a, p[2]+(col[2]-p[2])*a)
    def add(self, x, y, col, a):
        if 0 <= x < PW and 0 <= y < PH and a > 0:
            i = y * PW + x; p = self.buf[i]
            self.buf[i] = (min(255, p[0]+col[0]*a), min(255, p[1]+col[1]*a), min(255, p[2]+col[2]*a))
    def circle(self, x, y, r, col, a=1.0):
        cx, cy, rr = x*SC, y*SC, r*SC
        for py in range(int(cy-rr-1), int(cy+rr+2)):
            for px in range(int(cx-rr-1), int(cx+rr+2)):
                d = math.hypot(px+.5-cx, py+.5-cy)
                k = clamp(rr - d + 0.5)
                if k > 0: self.blend(px, py, col, a*k)
    def ring(self, x, y, r, w, col, a=1.0):
        cx, cy, rr, ww = x*SC, y*SC, r*SC, max(0.6, w*SC)
        for py in range(int(cy-rr-ww-1), int(cy+rr+ww+2)):
            for px in range(int(cx-rr-ww-1), int(cx+rr+ww+2)):
                d = abs(math.hypot(px+.5-cx, py+.5-cy) - rr)
                k = clamp(ww/2 - d + 0.5)
                if k > 0: self.blend(px, py, col, a*k)
    def glow(self, x, y, r, col, a=1.0):
        cx, cy, rr = x*SC, y*SC, max(1.0, r*SC)
        for py in range(int(cy-rr), int(cy+rr+1)):
            for px in range(int(cx-rr), int(cx+rr+1)):
                d = math.hypot(px+.5-cx, py+.5-cy) / rr
                if d < 1: self.add(px, py, col, a*(1-d)*(1-d))
    def line(self, x1, y1, x2, y2, w, col, a=1.0):
        ax, ay, bx, by = x1*SC, y1*SC, x2*SC, y2*SC
        ww = max(0.7, w*SC)
        dx, dy = bx-ax, by-ay; L2 = dx*dx+dy*dy or 1e-9
        for py in range(int(min(ay,by)-ww-1), int(max(ay,by)+ww+2)):
            for px in range(int(min(ax,bx)-ww-1), int(max(ax,bx)+ww+2)):
                t = clamp(((px+.5-ax)*dx+(py+.5-ay)*dy)/L2)
                d = math.hypot(px+.5-(ax+dx*t), py+.5-(ay+dy*t))
                k = clamp(ww/2 - d + 0.5)
                if k > 0: self.blend(px, py, col, a*k)
    def rect(self, x, y, w, h, col, a=1.0):
        for py in range(int(y*SC), int((y+h)*SC+0.5)):
            for px in range(int(x*SC), int((x+w)*SC+0.5)): self.blend(px, py, col, a)
    def poly(self, pts, col, a=1.0):
        P = [(pts[i]*SC, pts[i+1]*SC) for i in range(0, len(pts), 2)]
        y0 = int(min(p[1] for p in P)); y1 = int(max(p[1] for p in P)) + 1
        x0 = int(min(p[0] for p in P)); x1 = int(max(p[0] for p in P)) + 1
        for py in range(y0, y1):
            for px in range(x0, x1):
                inside = False; j = len(P)-1
                for i in range(len(P)):
                    if (P[i][1] > py+.5) != (P[j][1] > py+.5) and px+.5 < (P[j][0]-P[i][0])*(py+.5-P[i][1])/(P[j][1]-P[i][1]) + P[i][0]:
                        inside = not inside
                    j = i
                if inside: self.blend(px, py, col, a)
    def heart(self, x, y, s, rot, col, a=1.0):
        pts = []
        for i in range(24):
            u = i/24*2*math.pi
            hx = 16*math.sin(u)**3; hy = -(13*math.cos(u)-5*math.cos(2*u)-2*math.cos(3*u)-math.cos(4*u))
            px, py = hx/17*s, hy/17*s
            pts += [x+px*math.cos(rot)-py*math.sin(rot), y+px*math.sin(rot)+py*math.cos(rot)]
        self.poly(pts, col, a)
    def star(self, x, y, r, rot, col, a=1.0):
        pts = []
        for i in range(10):
            rr = r if i % 2 == 0 else r*0.45; u = rot + i*math.pi/5 - math.pi/2
            pts += [x+rr*math.cos(u), y+rr*math.sin(u)]
        self.poly(pts, col, a)
    def ellipse(self, x, y, rx, ry, rot, col, a=1.0):
        pts = []
        for i in range(16):
            u = i/16*2*math.pi; px, py = rx*math.cos(u), ry*math.sin(u)
            pts += [x+px*math.cos(rot)-py*math.sin(rot), y+px*math.sin(rot)+py*math.cos(rot)]
        self.poly(pts, col, a)
    def text(self, s, x, y, h, col, a=1.0, center=False):
        s = s.upper(); u = max(1, int(h*SC/7+0.5)); cw = 6*u/SC
        if center: x -= len(s)*cw/2
        X0 = int(x*SC+0.5); Y0 = int(y*SC+0.5)
        for k, ch in enumerate(s):
            bits = FONT.get(ch, FONT['?'])
            for r in range(7):
                for c in range(5):
                    if bits[r*5+c] == '1':
                        for yy in range(u):
                            for xx in range(u): self.blend(X0+k*6*u+c*u+xx, Y0+r*u+yy, col, a)
    def px(self, x, y, col, a=1.0): self.blend(x, y, col, a)
    # ---- output ----
    def ansi(self):
        out = ['\033[H']
        for r in range(0, PH, 2):
            last = None
            for x in range(PW):
                t = self.buf[r*PW+x]; b = self.buf[(r+1)*PW+x]
                key = (int(t[0]), int(t[1]), int(t[2]), int(b[0]), int(b[1]), int(b[2]))
                if key != last:
                    out.append('\033[38;2;%d;%d;%d;48;2;%d;%d;%dm' % key); last = key
                out.append('\u2580')
            out.append('\033[0m\n')
        return ''.join(out)
    def png(self, path, scale=6):
        W, H = PW*scale, PH*scale; raw = bytearray()
        for y in range(H):
            raw.append(0)
            for x in range(W):
                p = self.buf[(y//scale)*PW + x//scale]; raw += bytes((int(p[0]), int(p[1]), int(p[2])))
        def ch(t, d): c = struct.pack('>I', len(d)) + t + d; return c + struct.pack('>I', zlib.crc32(t+d) & 0xffffffff)
        open(path, 'wb').write(b'\x89PNG\r\n\x1a\n' + ch(b'IHDR', struct.pack('>IIBBBBB', W, H, 8, 2, 0, 0, 0)) + ch(b'IDAT', zlib.compress(bytes(raw), 6)) + ch(b'IEND', b''))

def run(scene, P):
    """python main.py            animated, true-colour terminal (Ctrl+C stops)
       python main.py --once     one frame in the terminal
       python main.py --png f.png [seconds]   save a frame (no terminal needed)"""
    bg = hexc(P['bg']); g = Gfx(bg)
    if '--png' in sys.argv:
        i = sys.argv.index('--png'); T = float(sys.argv[i+2]) if len(sys.argv) > i+2 else 4.0
        t = 0.0
        while t < T: g.clear(); scene.draw(g, t); t += 1/12
        g.clear(); scene.draw(g, T); g.text(P['name'][:24], 0.03, 0.03, 0.07, (255, 255, 255), 0.85); g.png(sys.argv[i+1], 5); return
    once = '--once' in sys.argv
    try:
        sys.stdout.write('\033[?25l\033[2J')
        t = 0.0
        while True:
            g.clear(); scene.draw(g, t)
            g.text(P['name'][:24], 0.03, 0.03, 0.07, (255, 255, 255), 0.85)
            sys.stdout.write(g.ansi()); sys.stdout.flush()
            if once: break
            time.sleep(1/25); t += 1/25
    except KeyboardInterrupt:
        pass
    finally:
        sys.stdout.write('\033[0m\033[?25h\n')

class Flow:
    # organic and romantic scenes: flower bloom, particles gathering into a heart, butterfly, candle, lake and moon, sunset sea, aurora, metaballs, flocking birds, flow field, neon heart, vinyl record, music bars, creature chain
    def __init__(s, P):
        s.P = P; s.v = P['v']; r = s.r = random.Random(P['seed'])
        s.p = [[r.random()*WW, r.random(), r.random(), r.random()] for _ in range(150)]
        s.bd = [[r.random()*WW, r.random(), r.random()-.5, r.random()-.5] for _ in range(50)]
    def draw(s, g, t):
        A = s.P['acc']; v = s.v
        if v == 'flower':
            bl = clamp((t % 6)/3.0 if (t % 12) < 6 else 2-(t % 6)/3.0+0.0); bl = clamp(0.35+0.65*math.sin(t*0.6)**2)
            g.line(0.8, 0.98, 0.8, 0.55, 0.018, (60, 140, 70)); g.ellipse(0.95, 0.8, 0.1, 0.035, -0.6, (60, 150, 80))
            for L in range(3):
                for k in range(8):
                    a = k/8*6.2832+t*0.2*(L+1)*0.5; Rr = (0.2-L*0.05)*bl; g.ellipse(0.8+Rr*0.55*math.cos(a), 0.45+Rr*0.55*math.sin(a), Rr*0.55, Rr*0.22, a, mix(A[L % len(A)], (255, 255, 255), 0.15*L), 0.85)
            g.circle(0.8, 0.45, 0.04, (255, 210, 90)); return
        if v == 'heartmorph':
            for i, (x, y, a, b) in enumerate(s.p):
                u = a*6.2832; hx = 0.8+0.016*16*math.sin(u)**3*1.7*(0.8+0.2*b)*1.0; hy = 0.42-0.016*1.7*(13*math.cos(u)-5*math.cos(2*u)-2*math.cos(3*u)-math.cos(4*u))*(0.8+0.2*b)
                e = (math.sin(t*0.8)+1)/2; e = e*e*(3-2*e); px = x+(hx-x)*e+0.01*math.sin(t*3+i); py = y+(hy-y)*e+0.01*math.cos(t*3+i); g.glow(px, py, 0.03, A[i % len(A)], 0.6); g.circle(px, py, 0.008, A[i % len(A)])
            return
        if v == 'butterfly':
            fl = abs(math.sin(t*4)); x, y = 0.8+0.5*math.sin(t*0.5), 0.5+0.2*math.sin(t*0.9)
            for sg in (-1, 1):
                for k, (rx, ry, ox, oy, c) in enumerate(((0.22, 0.14, 0.17, -0.1, 0), (0.15, 0.1, 0.12, 0.09, 1))):
                    g.ellipse(x+sg*ox*fl, y+oy, rx*fl+0.01, ry, sg*(-0.4 if k == 0 else 0.4), A[c % len(A)], 0.9); g.glow(x+sg*ox*fl, y+oy, 0.15, A[c % len(A)], 0.25)
            g.rect(x-0.006, y-0.12, 0.012, 0.24, (30, 20, 40)); return
        if v == 'candle':
            g.rect(0.74, 0.55, 0.12, 0.4, (240, 230, 210)); fl = 0.03*math.sin(t*9)+0.02*math.sin(t*13)
            g.glow(0.8, 0.45, 0.5, (255, 150, 50), 0.5+0.1*math.sin(t*7)); g.ellipse(0.8+fl, 0.46, 0.04, 0.09, 0, (255, 150, 40), 0.9); g.ellipse(0.8+fl*0.6, 0.48, 0.022, 0.06, 0, (255, 240, 170), 1); g.line(0.8, 0.53, 0.8, 0.56, 0.006, (30, 30, 30)); return
        if v in ('lake', 'sea'):
            hz = 0.55
            g.rect(0, 0, WW, hz, mix(g.bg, A[0], 0.25) if v == 'sea' else g.bg)
            if v == 'sea': 
                sy = 0.35+0.1*math.sin(t*0.3); g.glow(0.8, sy, 0.5, (255, 170, 80), 0.8); g.circle(0.8, sy, 0.1, (255, 200, 120))
            else:
                g.glow(1.1, 0.22, 0.3, (230, 235, 255), 0.6); g.circle(1.1, 0.22, 0.09, (240, 242, 255))
                for st in s.p[:50]: g.circle(st[0], st[1]*0.5, 0.003, (255, 255, 255), 0.4+0.5*abs(math.sin(t+st[2]*9)))
            g.rect(0, hz, WW, 1-hz, mix(g.bg, A[1 % len(A)], 0.25))
            for i in range(14): yy = hz+0.03+i*0.03; x = 0.8+0.12*math.sin(t*2+i)*(1+i*0.1); g.rect(x-0.12-i*0.02, yy, 0.24+i*0.04, 0.007, (255, 220, 170) if v == 'sea' else (230, 235, 255), 0.5-i*0.03)
            return
        if v == 'aurora':
            for L in range(4):
                for xi in range(PW):
                    x = xi/SC; y = 0.3+0.1*L+0.12*math.sin(x*3+t*0.7+L)+0.05*math.sin(x*7-t); g.rect(x, y-0.15, 1/SC+0.003, 0.3, A[L % len(A)], 0.13)
            for st in s.p[:40]: g.circle(st[0], st[1], 0.003, (255, 255, 255), 0.6)
            return
        if v == 'metaballs':
            for py in range(0, PH):
                for px in range(PW):
                    x, y = (px+.5)/SC, (py+.5)/SC; f = 0
                    for i in range(5): bx = 0.8+0.55*math.sin(t*0.8+i*1.9); by = 0.5+0.32*math.cos(t*0.6+i*2.3); f += 0.0035/((x-bx)**2+(y-by)**2+1e-4)
                    k = clamp((f-0.7)*3); 
                    if f > 0.7: g.buf[py*PW+px] = mix(A[0], A[1 % len(A)], clamp(f-0.7)*0.9+0.0)
                    else: g.buf[py*PW+px] = mix(g.bg, A[0], clamp(f*0.35))
            return
        if v == 'boids':
            for i, b in enumerate(s.bd):
                a = t*0.5+i*0.13; ex = 0.8+0.55*math.cos(a*2+b[0])*math.cos(a*0.5)+0.08*math.sin(i*1.7+t*3); ey = 0.5+0.35*math.sin(a*2+b[0])+0.05*math.cos(i+t*3)
                g.circle(ex, ey, 0.012, A[i % len(A)]); g.line(ex, ey, ex-0.03*math.cos(a*2+b[0]+1.5), ey-0.03*math.sin(a*2+b[0]+1.5), 0.006, A[i % len(A)], 0.5)
            return
        if v == 'field':
            for i, (x, y, a, b) in enumerate(s.p):
                px, py = x, y
                for k in range(8):
                    ang = math.sin(px*4+t*0.4)+math.cos(py*5-t*0.3); nx, ny = px+0.012*math.cos(ang*2), py+0.012*math.sin(ang*2); g.line(px, py, nx, ny, 0.004, A[i % len(A)], 0.2+0.08*k); px, py = nx, ny
            return
        if v == 'neonheart':
            f = 0.75+0.25*math.sin(t*3)
            for k in range(60):
                a = k/60*6.2832; b = (k+1)/60*6.2832
                x1, y1 = 0.8+0.0155*16*math.sin(a)**3*1.5, 0.46-0.0155*1.5*(13*math.cos(a)-5*math.cos(2*a)-2*math.cos(3*a)-math.cos(4*a)); x2, y2 = 0.8+0.0155*16*math.sin(b)**3*1.5, 0.46-0.0155*1.5*(13*math.cos(b)-5*math.cos(2*b)-2*math.cos(3*b)-math.cos(4*b))
                g.glow(x1, y1, 0.07, A[0], 0.5*f); g.line(x1, y1, x2, y2, 0.014, mix(A[0], (255, 255, 255), 0.6), f)
            return
        if v == 'vinyl':
            g.glow(0.8, 0.5, 0.5, A[0], 0.2); g.circle(0.8, 0.5, 0.42, (18, 18, 24))
            for k in range(8): g.ring(0.8, 0.5, 0.15+k*0.035, 0.002, (60, 60, 75), 0.8)
            a = t*2.4; g.circle(0.8, 0.5, 0.12, A[0]); g.heart(0.8+0.0*math.cos(a), 0.5, 0.1, a, (255, 255, 255), 0.9); g.circle(0.8, 0.5, 0.012, (0, 0, 0))
            g.line(1.45, 0.1, 1.0, 0.42, 0.012, (200, 200, 215)); return
        if v == 'music':
            for i in range(24): h = 0.08+0.45*abs(math.sin(t*3+i*0.7)*math.cos(t*1.3+i*0.31)); g.rect(0.2+i*0.052, 0.85-h, 0.04, h, mix(A[0], A[1 % len(A)], i/23)); g.glow(0.22+i*0.052, 0.85-h, 0.05, A[0], 0.4)
            return
        if v == 'garden':
            for k in range(7):
                x = 0.2+k*0.19; h = 0.25+0.18*((k*37) % 5)/5; g.line(x, 1.0, x+0.02*math.sin(t+k), 1.0-h, 0.012, (70, 150, 80))
                for p in range(6): a = p/6*6.2832+t*0.3; g.ellipse(x+0.02*math.sin(t+k)+0.035*math.cos(a), 1.0-h+0.035*math.sin(a), 0.035, 0.018, a, A[k % len(A)], 0.9)
                g.circle(x+0.02*math.sin(t+k), 1.0-h, 0.015, (255, 220, 100))
            return
        # creature chain following a Lissajous path (cursor-follower: spider / dragon / scorpion / cat / bat)
        pts = [(0.8+0.6*math.sin(t*0.9-i*0.18), 0.5+0.3*math.sin(t*1.3-i*0.18+1)) for i in range(26)]
        for i in range(25): g.line(pts[i][0], pts[i][1], pts[i+1][0], pts[i+1][1], 0.04*(1-i/30), A[i % len(A)])
        for i in range(26): g.circle(pts[i][0], pts[i][1], 0.022*(1-i/32), A[(i//4) % len(A)])
        g.circle(pts[0][0], pts[0][1], 0.012, (255, 255, 255)); g.circle(pts[0][0], pts[0][1], 0.005, (0, 0, 0))


P = dict(name='STEP-SEQUENCER-DRUM-MACHINE', title='Step Sequencer Drum Machine', v='music', seed=51749, bg='1e1b4b', acc=[hexc('4f46e5'), hexc('3730a3'), hexc('e11d48'), hexc('312e81')])
if __name__ == '__main__':
    run(Flow(P), P)
