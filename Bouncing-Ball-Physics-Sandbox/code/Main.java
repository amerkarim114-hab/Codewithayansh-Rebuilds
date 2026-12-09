import java.util.*;
// Bouncing-Ball-Physics-Sandbox  -  native Java (Swing/Java2D) version.  Build: javac Main.java && java Main     (java Main --png out.png 4  saves a frame)
import java.awt.*;
import java.awt.geom.*;
import java.awt.image.BufferedImage;
import javax.swing.*;

public class Main {
    static final double WW = 1.6, WH = 1.0;
    static final int PW = 160, PH = 100;          // logical pixel grid used by per-pixel effects
    static final int SCALE = 6;                     // window = 960 x 600
    static final double SC = PH / WH;
    static Color[] A; static Color BG; static String NAME, V; static long SEED;

    static Color c(int r, int g, int b) { return new Color(r, g, b); }
    static Color hex(String h) { return new Color(Integer.parseInt(h.substring(0, 2), 16), Integer.parseInt(h.substring(2, 4), 16), Integer.parseInt(h.substring(4, 6), 16)); }
    static Color mix(Color a, Color b, double t) { t = Math.max(0, Math.min(1, t)); return new Color((int) (a.getRed() + (b.getRed() - a.getRed()) * t), (int) (a.getGreen() + (b.getGreen() - a.getGreen()) * t), (int) (a.getBlue() + (b.getBlue() - a.getBlue()) * t)); }
    static double clamp(double v) { return v < 0 ? 0 : (v > 1 ? 1 : v); }
    static Color AC(int i) { return A[((i % A.length) + A.length) % A.length]; }
    static final Color WHITE = c(255, 255, 255);

    static class Gfx {
        BufferedImage img = new BufferedImage(PW * SCALE, PH * SCALE, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = img.createGraphics();
        final double S = SC * SCALE;
        Gfx() { g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON); g.setRenderingHint(RenderingHints.KEY_STROKE_CONTROL, RenderingHints.VALUE_STROKE_PURE); }
        Color al(Color c, double a) { return new Color(c.getRed(), c.getGreen(), c.getBlue(), (int) (255 * clamp(a))); }
        void clear() { g.setComposite(AlphaComposite.SrcOver); g.setColor(BG); g.fillRect(0, 0, img.getWidth(), img.getHeight()); }
        void circle(double x, double y, double r, Color c, double a) { g.setColor(al(c, a)); g.fill(new Ellipse2D.Double((x - r) * S, (y - r) * S, 2 * r * S, 2 * r * S)); }
        void circle(double x, double y, double r, Color c) { circle(x, y, r, c, 1); }
        void ring(double x, double y, double r, double w, Color c, double a) { g.setColor(al(c, a)); g.setStroke(new BasicStroke((float) Math.max(1, w * S))); g.draw(new Ellipse2D.Double((x - r) * S, (y - r) * S, 2 * r * S, 2 * r * S)); }
        void ring(double x, double y, double r, double w, Color c) { ring(x, y, r, w, c, 1); }
        void glow(double x, double y, double r, Color c, double a) {
            if (r <= 0) return; Color c0 = al(c, a * 0.9), c1 = al(c, 0);
            g.setPaint(new RadialGradientPaint(new Point2D.Double(x * S, y * S), (float) (r * S), new float[]{0f, 1f}, new Color[]{c0, c1}));
            g.fill(new Ellipse2D.Double((x - r) * S, (y - r) * S, 2 * r * S, 2 * r * S));
        }
        void line(double x1, double y1, double x2, double y2, double w, Color c, double a) { g.setColor(al(c, a)); g.setStroke(new BasicStroke((float) Math.max(1.2, w * S), BasicStroke.CAP_ROUND, BasicStroke.JOIN_ROUND)); g.draw(new Line2D.Double(x1 * S, y1 * S, x2 * S, y2 * S)); }
        void line(double x1, double y1, double x2, double y2, double w, Color c) { line(x1, y1, x2, y2, w, c, 1); }
        void rect(double x, double y, double w, double h, Color c, double a) { g.setColor(al(c, a)); g.fill(new Rectangle2D.Double(x * S, y * S, w * S, h * S)); }
        void rect(double x, double y, double w, double h, Color c) { rect(x, y, w, h, c, 1); }
        void poly(double[] p, Color c, double a) { Path2D.Double path = new Path2D.Double(); for (int i = 0; i < p.length; i += 2) { if (i == 0) path.moveTo(p[i] * S, p[i + 1] * S); else path.lineTo(p[i] * S, p[i + 1] * S); } path.closePath(); g.setColor(al(c, a)); g.fill(path); }
        void poly(double[] p, Color c) { poly(p, c, 1); }
        void heart(double x, double y, double s, double rot, Color c, double a) {
            double[] p = new double[48];
            for (int i = 0; i < 24; i++) { double u = i / 24.0 * 2 * Math.PI; double hx = 16 * Math.pow(Math.sin(u), 3), hy = -(13 * Math.cos(u) - 5 * Math.cos(2 * u) - 2 * Math.cos(3 * u) - Math.cos(4 * u)); double px = hx / 17 * s, py = hy / 17 * s; p[2 * i] = x + px * Math.cos(rot) - py * Math.sin(rot); p[2 * i + 1] = y + px * Math.sin(rot) + py * Math.cos(rot); }
            poly(p, c, a);
        }
        void star(double x, double y, double r, double rot, Color c, double a) { double[] p = new double[20]; for (int i = 0; i < 10; i++) { double rr = i % 2 == 0 ? r : r * 0.45, u = rot + i * Math.PI / 5 - Math.PI / 2; p[2 * i] = x + rr * Math.cos(u); p[2 * i + 1] = y + rr * Math.sin(u); } poly(p, c, a); }
        void ellipse(double x, double y, double rx, double ry, double rot, Color c, double a) { double[] p = new double[32]; for (int i = 0; i < 16; i++) { double u = i / 16.0 * 2 * Math.PI, px = rx * Math.cos(u), py = ry * Math.sin(u); p[2 * i] = x + px * Math.cos(rot) - py * Math.sin(rot); p[2 * i + 1] = y + px * Math.sin(rot) + py * Math.cos(rot); } poly(p, c, a); }
        void text(String s, double x, double y, double h, Color c, double a, boolean center) {
            g.setFont(new Font(Font.MONOSPACED, Font.BOLD, Math.max(8, (int) (h * S * 1.05)))); FontMetrics fm = g.getFontMetrics(); double w = fm.stringWidth(s);
            g.setColor(al(c, a)); g.drawString(s, (float) (center ? x * S - w / 2 : x * S), (float) (y * S + h * S * 0.85));
        }
        void text(String s, double x, double y, double h, Color c) { text(s, x, y, h, c, 1, false); }
        void px(int px, int py, Color c) { g.setColor(c); g.fillRect(px * SCALE, py * SCALE, SCALE, SCALE); }
        void save(String f) throws Exception { javax.imageio.ImageIO.write(img, "png", new java.io.File(f)); }
    }
    interface Scene { void draw(Gfx g, double t); }
    static double[] pts(double... v) { return v; }
    static double sin(double x) { return Math.sin(x); } static double cos(double x) { return Math.cos(x); }
    static double abs(double x) { return Math.abs(x); } static double sqrt(double x) { return Math.sqrt(x); }
    static double fmod(double a, double b) { double r = a % b; return r < 0 ? r + b : r; }
    static String f2(String s, double v) { return String.format(s, v); }
    static class Phys implements Scene {
        Random r = new Random(SEED); double[][] b; double[] st = {2.0, 2.5, 0, 0}; double last = 0; java.util.List<double[]> tr = new ArrayList<>();
        Phys() { int n = V.equals("gas") ? 26 : 7; b = new double[n][5]; for (double[] q : b) { q[0] = 0.2 + r.nextDouble() * 1.2; q[1] = 0.2 + r.nextDouble() * 0.6; q[2] = (r.nextDouble() - .5) * 0.8; q[3] = (r.nextDouble() - .5) * 0.8; q[4] = 0.02 + r.nextDouble() * 0.02; } }
        public void draw(Gfx g, double t) {
            String v = V;
            if (v.equals("pendulum")) { for (int k = 0; k < 7; k++) { double L = 0.5 - k * 0.03, a = 0.5 * cos(t * sqrt(9.8 / (L * 1.5))), x = 0.45 + k * 0.11, y = 0.08, bx = x + L * sin(a), by = y + L * cos(a); g.line(x, y, bx, by, 0.003, c(200, 200, 220), 0.7); g.glow(bx, by, 0.06, AC(k), 0.8); g.circle(bx, by, 0.03, AC(k), 1); } g.rect(0.4, 0.06, 0.8, 0.02, c(120, 120, 140), 1); return; }
            if (v.equals("double")) {
                while (last < t) { double a1 = st[0], a2 = st[1], w1 = st[2], w2 = st[3], dt = 0.004, G = 9.8, d = a1 - a2, den = 2 + 1 - cos(2 * d);
                    double aa1 = (-G * 3 * sin(a1) - G * sin(a1 - 2 * a2) - 2 * sin(d) * (w2 * w2 + w1 * w1 * cos(d))) / den, aa2 = (2 * sin(d) * (w1 * w1 * 2 + G * 2 * cos(a1) + w2 * w2 * cos(d))) / den;
                    st = new double[]{a1 + w1 * dt, a2 + w2 * dt, w1 + aa1 * dt, w2 + aa2 * dt}; last += dt; tr.add(new double[]{0.8 + 0.2 * sin(st[0]) + 0.2 * sin(st[1]), 0.35 + 0.2 * cos(st[0]) + 0.2 * cos(st[1])}); if (tr.size() > 900) tr.remove(0); }
                for (int i = 0; i < tr.size(); i += 6) { double[] p = tr.get(i); double u = i / 900.0; g.circle(p[0], p[1], 0.006, mix(AC(1), A[0], u), 0.2 + 0.6 * u); }
                double x1 = 0.8 + 0.2 * sin(st[0]), y1 = 0.35 + 0.2 * cos(st[0]), x2 = x1 + 0.2 * sin(st[1]), y2 = y1 + 0.2 * cos(st[1]);
                g.line(0.8, 0.35, x1, y1, 0.006, c(230, 230, 240)); g.line(x1, y1, x2, y2, 0.006, c(230, 230, 240)); g.circle(x1, y1, 0.025, A[0]); g.circle(x2, y2, 0.025, AC(1)); return; }
            if (v.equals("spring")) { double x0 = 0.25, y = 0.5, X = 0.9 + 0.3 * cos(t * 2.2); double px = x0, py = y;
                for (int i = 1; i <= 40; i++) { double u = i / 40.0, nx = x0 + (X - 0.1 - x0) * u, ny = y + (i < 40 ? 0.05 * sin(u * 40) : 0); g.line(px, py, nx, ny, 0.005, c(220, 220, 230)); px = nx; py = ny; }
                g.rect(0.15, 0.3, 0.05, 0.4, c(120, 120, 140)); g.rect(X - 0.1, y - 0.07, 0.14, 0.14, A[0]); g.glow(X - 0.03, y, 0.12, A[0], 0.4);
                for (int i = 0; i < 90; i++) g.circle(0.1 + 1.4 * i / 90, 0.85 - 0.1 * cos(t * 2.2 - i * 0.1), 0.006, AC(1), 0.8); return; }
            if (v.equals("cradle")) { double sw = Math.max(0, sin(t * 2.6)), sw2 = Math.max(0, -sin(t * 2.6)); for (int k = 0; k < 5; k++) { double a = k == 0 ? -0.6 * sw : (k == 4 ? 0.6 * sw2 : 0), x = 0.55 + k * 0.12, bx = x + 0.4 * sin(a), by = 0.15 + 0.4 * cos(a); g.line(x, 0.15, bx, by, 0.003, c(210, 210, 220)); g.glow(bx, by, 0.06, A[0], 0.5); g.circle(bx, by, 0.06, mix(A[0], c(230, 230, 240), 0.4)); } g.rect(0.45, 0.12, 0.7, 0.03, c(120, 120, 140)); return; }
            if (v.equals("projectile")) { int[] angs = {35, 50, 65}; for (int k = 0; k < 3; k++) { double a = Math.toRadians(angs[k]), vx = cos(a), vy = sin(a), T = 2 * vy / 1.6; for (int i = 0; i < 30; i++) { double u = T * i / 30; g.circle(0.1 + vx * u * 1.4, 0.9 - (vy * u - 0.8 * u * u) * 1.4, 0.006, AC(k), 0.5); } double u = fmod(t * 0.4 + k * 0.3, T), x = 0.1 + vx * u * 1.4, y = 0.9 - (vy * u - 0.8 * u * u) * 1.4; g.glow(x, y, 0.07, AC(k), 0.9); g.circle(x, y, 0.02, WHITE); } g.rect(0, 0.9, WW, 0.1, c(40, 60, 40)); return; }
            if (v.equals("incline")) { g.poly(pts(0.15, 0.85, 1.45, 0.85, 1.45, 0.3), c(70, 80, 110)); double u = fmod(t * 0.3, 1.0), bx = 1.38 - 1.15 * u, by = 0.32 + 0.48 * u; g.poly(pts(bx - 0.05, by - 0.09, bx + 0.05, by - 0.09, bx + 0.05, by, bx - 0.05, by), A[0]); g.line(bx, by - 0.05, bx, by + 0.15, 0.005, AC(1)); g.line(bx, by - 0.05, bx - 0.18, by + 0.03, 0.005, AC(2)); return; }
            if (v.equals("field")) { double[] qs = {0.5, 1.1}; int[] sg = {1, -1}; for (int i = 0; i < 2; i++) { g.glow(qs[i], 0.5, 0.12, sg[i] > 0 ? A[0] : AC(1), 0.9); g.circle(qs[i], 0.5, 0.035, sg[i] > 0 ? A[0] : AC(1)); }
                for (int k = 0; k < 14; k++) { double a = k / 14.0 * 6.28, x = 0.5 + 0.04 * cos(a), y = 0.5 + 0.04 * sin(a); for (int i = 0; i < 70; i++) { double ex = 0, ey = 0; for (int j = 0; j < 2; j++) { double d2 = (x - qs[j]) * (x - qs[j]) + (y - 0.5) * (y - 0.5) + 1e-4, d = sqrt(d2); ex += sg[j] * (x - qs[j]) / (d2 * d); ey += sg[j] * (y - 0.5) / (d2 * d); } double m = Math.hypot(ex, ey) + 1e-9; x += ex / m * 0.012; y += ey / m * 0.012; g.circle(x, y, 0.004, WHITE, 0.3 + 0.5 * abs(sin(i * 0.2 - t * 5))); } } return; }
            if (v.equals("circuit")) { double[][] p = {{0.3, 0.3}, {1.3, 0.3}, {1.3, 0.75}, {0.3, 0.75}}; for (int i = 0; i < 4; i++) g.line(p[i][0], p[i][1], p[(i + 1) % 4][0], p[(i + 1) % 4][1], 0.008, c(170, 180, 200));
                g.rect(0.25, 0.45, 0.1, 0.2, A[0]); g.text("V", 0.265, 0.5, 0.1, WHITE); g.rect(0.75, 0.26, 0.3, 0.08, AC(1)); g.text("R", 0.87, 0.215, 0.06, WHITE);
                for (int i = 0; i < 48; i++) { double u = fmod(i / 48.0 + t * 0.25, 1.0) * 4; int k = (int) u % 4; double f = u - (int) u; double[] a = p[k], b2 = p[(k + 1) % 4]; g.glow(a[0] + (b2[0] - a[0]) * f, a[1] + (b2[1] - a[1]) * f, 0.035, c(255, 230, 120), 0.9); } return; }
            double dt = 0.03;
            for (double[] q : b) { q[0] += q[2] * dt; q[1] += q[3] * dt; if (!v.equals("gas")) q[3] += 0.9 * dt; if (q[0] < q[4] || q[0] > WW - q[4]) { q[2] = -q[2]; q[0] = Math.min(Math.max(q[0], q[4]), WW - q[4]); } if (q[1] > 1 - q[4]) { q[3] = -abs(q[3]) * (v.equals("gas") ? 1 : 0.95); q[1] = 1 - q[4]; } if (q[1] < q[4]) { q[3] = abs(q[3]); q[1] = q[4]; } }
            for (int i = 0; i < b.length; i++) { Color cc = AC(i); g.glow(b[i][0], b[i][1], b[i][4] * 3, cc, 0.5); g.circle(b[i][0], b[i][1], b[i][4], cc); }
        }
    }

    static Scene make(String n) {
        switch (n) {
            case "Phys": return new Phys();
            default: return null;
        }
    }
    // project parameters, taken from the project's own palette / title
    static final String PROJECT = "Bouncing-Ball-Physics-Sandbox", SCENE = "Phys";
    public static void main(String[] args) throws Exception {
        NAME = "Bouncing Ball Physics Sandbox"; V = "bounce"; SEED = 26760L; BG = hex("1e1b4b"); A = new Color[]{hex("4f46e5"), hex("3730a3"), hex("e11d48"), hex("312e81")};
        int ip = Arrays.asList(args).indexOf("--png");
        if (ip >= 0) System.setProperty("java.awt.headless", "true");
        final Scene scene = make(SCENE); final Gfx g = new Gfx();
        if (ip >= 0) { double T = args.length > ip + 2 ? Double.parseDouble(args[ip + 2]) : 4.0; for (double t = 0; t < T; t += 1 / 12.0) { g.clear(); scene.draw(g, t); } g.clear(); scene.draw(g, T); g.text(PROJECT, 0.03, 0.03, 0.05, WHITE, 0.85, false); g.save(args[ip + 1]); return; }
        JFrame f = new JFrame(PROJECT + "  -  Amer Karim"); final long t0 = System.nanoTime();
        JPanel panel = new JPanel() { protected void paintComponent(Graphics gr) { double t = (System.nanoTime() - t0) / 1e9; g.clear(); scene.draw(g, t); g.text(PROJECT, 0.03, 0.03, 0.05, WHITE, 0.85, false); gr.drawImage(g.img, 0, 0, getWidth(), getHeight(), null); } };
        panel.setPreferredSize(new Dimension(960, 600)); f.add(panel); f.pack(); f.setDefaultCloseOperation(JFrame.EXIT_ON_CLOSE); f.setLocationRelativeTo(null); f.setVisible(true);
        new javax.swing.Timer(33, e -> panel.repaint()).start();
    }
}
