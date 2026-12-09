# Image-Filter-Studio  -  native Python version (true-colour terminal, no packages needed)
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

class Cube:
    # rotating 3D wireframes and solids: cube, tesseract (4D), rubik cube with coloured faces, heart point cloud, torus rings
    def __init__(s, P): s.P = P; s.v = P['v']
    def proj(s, x, y, z, k=1.0): f = 6.0/(6.0+z); return (0.8+x*f*0.3*k, 0.5+y*f*0.3*k)
    def draw(s, g, t):
        A = s.P['acc']; v = s.v
        def rot(x, y, z, a, b): 
            x, z = x*math.cos(a)+z*math.sin(a), -x*math.sin(a)+z*math.cos(a); y, z = y*math.cos(b)-z*math.sin(b), y*math.sin(b)+z*math.cos(b); return x, y, z
        if v == 'tesseract':
            V = [(((i >> 0) & 1)*2-1, ((i >> 1) & 1)*2-1, ((i >> 2) & 1)*2-1, ((i >> 3) & 1)*2-1) for i in range(16)]; PV = []
            for x, y, z, w in V:
                c, sn = math.cos(t*0.7), math.sin(t*0.7); x, w = x*c-w*sn, x*sn+w*c; f4 = 2.2/(2.2-w*0.6); X, Y, Z = rot(x*f4, y*f4, z*f4, t*0.5, t*0.35); PV.append((s.proj(X, Y, Z, 0.5), Z))
            for i in range(16):
                for b in range(4):
                    j = i ^ (1 << b)
                    if j > i: g.line(PV[i][0][0], PV[i][0][1], PV[j][0][0], PV[j][0][1], 0.005, A[b % len(A)], 0.9)
            for p, z in PV: g.circle(p[0], p[1], 0.01, (255, 255, 255))
            return
        if v == 'rubik':
            faces = []
            for ax in range(3):
                for sg in (-1, 1):
                    for i in range(3):
                        for j in range(3):
                            c = [0, 0, 0]; c[ax] = sg*1.5; u, w = (ax+1) % 3, (ax+2) % 3; c[u] = (i-1)*1.0; c[w] = (j-1)*1.0
                            quad = []
                            for du, dw in ((-.45, -.45), (.45, -.45), (.45, .45), (-.45, .45)): q = list(c); q[u] += du; q[w] += dw; quad.append(rot(q[0], q[1], q[2], t*0.7, 0.5))
                            zc = sum(q[2] for q in quad)/4; faces.append((zc, quad, A[(ax*2+(sg > 0)) % len(A)] if ax != 2 else (255, 255, 255) if sg > 0 else (240, 200, 40)))
            for zc, quad, col in sorted(faces, key=lambda f: -f[0]):
                if zc < 0.2 or True:
                    pts = []
                    for q in quad: p = s.proj(q[0], q[1], q[2], 0.62); pts += [p[0], p[1]]
                    nz = (quad[1][0]-quad[0][0])*(quad[2][1]-quad[0][1])-(quad[1][1]-quad[0][1])*(quad[2][0]-quad[0][0])
                    g.poly(pts, col, 1.0); g.line(pts[0], pts[1], pts[2], pts[3], 0.004, (10, 10, 14)); g.line(pts[2], pts[3], pts[4], pts[5], 0.004, (10, 10, 14)); g.line(pts[4], pts[5], pts[6], pts[7], 0.004, (10, 10, 14)); g.line(pts[6], pts[7], pts[0], pts[1], 0.004, (10, 10, 14))
            return
        if v == 'heart3d':
            r = random.Random(4); pts = []
            for i in range(420):
                u = r.random()*6.2832; w = r.random()*3.1416-1.5708; k = r.random()**0.3
                x = 16*math.sin(u)**3/17; y = -(13*math.cos(u)-5*math.cos(2*u)-2*math.cos(3*u)-math.cos(4*u))/17; z = 0.5*math.cos(w)*(1-abs(x)*0.5)*(r.random()*2-1)
                X, Y, Z = rot(x*k, y*k, z*k, t*0.9, 0.15); pts.append((Z, s.proj(X, Y, Z, 1.15), i))
            for Z, p, i in sorted(pts): g.circle(p[0], p[1], 0.008+0.004*(1-Z/2), mix(A[i % len(A)], (255, 255, 255), 0.5-Z*0.2), 0.9)
            return
        if v == 'torus':
            for i in range(30):
                for j in range(12):
                    a, b = i/30*6.2832, j/12*6.2832; x, y, z = (1+0.4*math.cos(b))*math.cos(a), 0.4*math.sin(b), (1+0.4*math.cos(b))*math.sin(a); X, Y, Z = rot(x, y, z, t*0.5, t*0.8); p = s.proj(X, Y, Z, 0.95); g.circle(p[0], p[1], 0.007, mix(A[0], A[1 % len(A)], j/12), 0.5+0.5*(1-Z/2.0)/1.5)
            return
        V = [(x, y, z) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]; PV = [rot(x, y, z, t*0.8, t*0.5) for x, y, z in V]
        for i in range(8):
            for b in range(3):
                j = i ^ (1 << b)
                if j > i: a, c = s.proj(*PV[i]), s.proj(*PV[j]); g.line(a[0], a[1], c[0], c[1], 0.007, A[b % len(A)])
        for p in PV: q = s.proj(*p); g.glow(q[0], q[1], 0.06, A[0], 0.8)


P = dict(name='IMAGE-FILTER-STUDIO', title='Image Filter Studio', v='torus', seed=69757, bg='1e1b4b', acc=[hexc('4f46e5'), hexc('3730a3'), hexc('e11d48'), hexc('312e81')])
if __name__ == '__main__':
    run(Cube(P), P)
