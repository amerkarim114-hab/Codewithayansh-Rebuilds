import java.util.*;
// Step-Sequencer-Drum-Machine  -  native Java (Swing/Java2D) version.  Build: javac Main.java && java Main     (java Main --png out.png 4  saves a frame)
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
    static class Flow implements Scene {
        Random r = new Random(SEED); double[][] p = new double[150][4], bd = new double[50][4];
        Flow() { for (double[] q : p) for (int i = 0; i < 4; i++) q[i] = i == 0 ? r.nextDouble() * WW : r.nextDouble(); for (double[] q : bd) { q[0] = r.nextDouble() * WW; q[1] = r.nextDouble(); q[2] = r.nextDouble() - .5; q[3] = r.nextDouble() - .5; } }
        double[] hp(double a, double k, double ox, double oy) { return new double[]{ox + 0.0155 * 16 * Math.pow(sin(a), 3) * k, oy - 0.0155 * k * (13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a))}; }
        public void draw(Gfx g, double t) {
            String v = V;
            if (v.equals("flower")) { double bl = clamp(0.35 + 0.65 * Math.pow(sin(t * 0.6), 2)); g.line(0.8, 0.98, 0.8, 0.55, 0.018, c(60, 140, 70)); g.ellipse(0.95, 0.8, 0.1, 0.035, -0.6, c(60, 150, 80), 1);
                for (int L = 0; L < 3; L++) for (int k = 0; k < 8; k++) { double a = k / 8.0 * 6.2832 + t * 0.2 * (L + 1) * 0.5, Rr = (0.2 - L * 0.05) * bl; g.ellipse(0.8 + Rr * 0.55 * cos(a), 0.45 + Rr * 0.55 * sin(a), Rr * 0.55, Rr * 0.22, a, mix(AC(L), WHITE, 0.15 * L), 0.85); } g.circle(0.8, 0.45, 0.04, c(255, 210, 90)); return; }
            if (v.equals("heartmorph")) { for (int i = 0; i < p.length; i++) { double x = p[i][0], y = p[i][1], u = p[i][2] * 6.2832, b = p[i][3]; double[] h = hp(u, 1.7 * (0.8 + 0.2 * b), 0.8, 0.42); double e = (sin(t * 0.8) + 1) / 2; e = e * e * (3 - 2 * e); double px = x + (h[0] - x) * e + 0.01 * sin(t * 3 + i), py = y + (h[1] - y) * e + 0.01 * cos(t * 3 + i); g.glow(px, py, 0.03, AC(i), 0.6); g.circle(px, py, 0.008, AC(i)); } return; }
            if (v.equals("butterfly")) { double fl = abs(sin(t * 4)), x = 0.8 + 0.5 * sin(t * 0.5), y = 0.5 + 0.2 * sin(t * 0.9); double[][] wg = {{0.22, 0.14, 0.17, -0.1, 0}, {0.15, 0.1, 0.12, 0.09, 1}}; for (int sg = -1; sg <= 1; sg += 2) for (int k = 0; k < 2; k++) { double[] w = wg[k]; g.ellipse(x + sg * w[2] * fl, y + w[3], w[0] * fl + 0.01, w[1], sg * (k == 0 ? -0.4 : 0.4), AC((int) w[4]), 0.9); g.glow(x + sg * w[2] * fl, y + w[3], 0.15, AC((int) w[4]), 0.25); } g.rect(x - 0.006, y - 0.12, 0.012, 0.24, c(30, 20, 40)); return; }
            if (v.equals("candle")) { g.rect(0.74, 0.55, 0.12, 0.4, c(240, 230, 210)); double fl = 0.03 * sin(t * 9) + 0.02 * sin(t * 13); g.glow(0.8, 0.45, 0.5, c(255, 150, 50), 0.5 + 0.1 * sin(t * 7)); g.ellipse(0.8 + fl, 0.46, 0.04, 0.09, 0, c(255, 150, 40), 0.9); g.ellipse(0.8 + fl * 0.6, 0.48, 0.022, 0.06, 0, c(255, 240, 170), 1); g.line(0.8, 0.53, 0.8, 0.56, 0.006, c(30, 30, 30)); return; }
            if (v.equals("lake") || v.equals("sea")) { double hz = 0.55; if (v.equals("sea")) { g.rect(0, 0, WW, hz, mix(BG, A[0], 0.25)); double sy = 0.35 + 0.1 * sin(t * 0.3); g.glow(0.8, sy, 0.5, c(255, 170, 80), 0.8); g.circle(0.8, sy, 0.1, c(255, 200, 120)); } else { g.glow(1.1, 0.22, 0.3, c(230, 235, 255), 0.6); g.circle(1.1, 0.22, 0.09, c(240, 242, 255)); for (int i = 0; i < 50; i++) g.circle(p[i][0], p[i][1] * 0.5, 0.003, WHITE, 0.4 + 0.5 * abs(sin(t + p[i][2] * 9))); }
                g.rect(0, hz, WW, 1 - hz, mix(BG, AC(1), 0.25)); for (int i = 0; i < 14; i++) { double yy = hz + 0.03 + i * 0.03, x = 0.8 + 0.12 * sin(t * 2 + i) * (1 + i * 0.1); g.rect(x - 0.12 - i * 0.02, yy, 0.24 + i * 0.04, 0.007, v.equals("sea") ? c(255, 220, 170) : c(230, 235, 255), 0.5 - i * 0.03); } return; }
            if (v.equals("aurora")) { for (int L = 0; L < 4; L++) for (int xi = 0; xi < PW; xi++) { double x = xi / SC, y = 0.3 + 0.1 * L + 0.12 * sin(x * 3 + t * 0.7 + L) + 0.05 * sin(x * 7 - t); g.rect(x, y - 0.15, 1 / SC + 0.003, 0.3, AC(L), 0.13); } for (int i = 0; i < 40; i++) g.circle(p[i][0], p[i][1], 0.003, WHITE, 0.6); return; }
            if (v.equals("metaballs")) { for (int py = 0; py < PH; py++) for (int px = 0; px < PW; px++) { double x = (px + .5) / SC, y = (py + .5) / SC, f = 0; for (int i = 0; i < 5; i++) { double bx = 0.8 + 0.55 * sin(t * 0.8 + i * 1.9), by = 0.5 + 0.32 * cos(t * 0.6 + i * 2.3); f += 0.0035 / ((x - bx) * (x - bx) + (y - by) * (y - by) + 1e-4); } g.px(px, py, f > 0.7 ? mix(A[0], AC(1), clamp(f - 0.7) * 0.9) : mix(BG, A[0], clamp(f * 0.35))); } return; }
            if (v.equals("boids")) { for (int i = 0; i < bd.length; i++) { double a = t * 0.5 + i * 0.13, b0 = bd[i][0], ex = 0.8 + 0.55 * cos(a * 2 + b0) * cos(a * 0.5) + 0.08 * sin(i * 1.7 + t * 3), ey = 0.5 + 0.35 * sin(a * 2 + b0) + 0.05 * cos(i + t * 3); g.circle(ex, ey, 0.012, AC(i)); g.line(ex, ey, ex - 0.03 * cos(a * 2 + b0 + 1.5), ey - 0.03 * sin(a * 2 + b0 + 1.5), 0.006, AC(i), 0.5); } return; }
            if (v.equals("field")) { for (int i = 0; i < p.length; i++) { double px = p[i][0], py = p[i][1]; for (int k = 0; k < 8; k++) { double ang = sin(px * 4 + t * 0.4) + cos(py * 5 - t * 0.3), nx = px + 0.012 * cos(ang * 2), ny = py + 0.012 * sin(ang * 2); g.line(px, py, nx, ny, 0.004, AC(i), 0.2 + 0.08 * k); px = nx; py = ny; } } return; }
            if (v.equals("neonheart")) { double f = 0.75 + 0.25 * sin(t * 3); for (int k = 0; k < 60; k++) { double[] a = hp(k / 60.0 * 6.2832, 1.5, 0.8, 0.46), b = hp((k + 1) / 60.0 * 6.2832, 1.5, 0.8, 0.46); g.glow(a[0], a[1], 0.07, A[0], 0.5 * f); g.line(a[0], a[1], b[0], b[1], 0.014, mix(A[0], WHITE, 0.6), f); } return; }
            if (v.equals("vinyl")) { g.glow(0.8, 0.5, 0.5, A[0], 0.2); g.circle(0.8, 0.5, 0.42, c(18, 18, 24)); for (int k = 0; k < 8; k++) g.ring(0.8, 0.5, 0.15 + k * 0.035, 0.002, c(60, 60, 75), 0.8); double a = t * 2.4; g.circle(0.8, 0.5, 0.12, A[0]); g.heart(0.8, 0.5, 0.1, a, WHITE, 0.9); g.circle(0.8, 0.5, 0.012, c(0, 0, 0)); g.line(1.45, 0.1, 1.0, 0.42, 0.012, c(200, 200, 215)); return; }
            if (v.equals("music")) { for (int i = 0; i < 24; i++) { double h = 0.08 + 0.45 * abs(sin(t * 3 + i * 0.7) * cos(t * 1.3 + i * 0.31)); g.rect(0.2 + i * 0.052, 0.85 - h, 0.04, h, mix(A[0], AC(1), i / 23.0)); g.glow(0.22 + i * 0.052, 0.85 - h, 0.05, A[0], 0.4); } return; }
            if (v.equals("garden")) { for (int k = 0; k < 7; k++) { double x = 0.2 + k * 0.19, h = 0.25 + 0.18 * ((k * 37) % 5) / 5.0, sx = 0.02 * sin(t + k); g.line(x, 1.0, x + sx, 1.0 - h, 0.012, c(70, 150, 80)); for (int q = 0; q < 6; q++) { double a = q / 6.0 * 6.2832 + t * 0.3; g.ellipse(x + sx + 0.035 * cos(a), 1.0 - h + 0.035 * sin(a), 0.035, 0.018, a, AC(k), 0.9); } g.circle(x + sx, 1.0 - h, 0.015, c(255, 220, 100)); } return; }
            double[][] ps = new double[26][2]; for (int i = 0; i < 26; i++) { ps[i][0] = 0.8 + 0.6 * sin(t * 0.9 - i * 0.18); ps[i][1] = 0.5 + 0.3 * sin(t * 1.3 - i * 0.18 + 1); }
            for (int i = 0; i < 25; i++) g.line(ps[i][0], ps[i][1], ps[i + 1][0], ps[i + 1][1], 0.04 * (1 - i / 30.0), AC(i)); for (int i = 0; i < 26; i++) g.circle(ps[i][0], ps[i][1], 0.022 * (1 - i / 32.0), AC(i / 4));
            g.circle(ps[0][0], ps[0][1], 0.012, WHITE); g.circle(ps[0][0], ps[0][1], 0.005, c(0, 0, 0));
        }
    }

    static Scene make(String n) {
        switch (n) {
            case "Flow": return new Flow();
            default: return null;
        }
    }
    // project parameters, taken from the project's own palette / title
    static final String PROJECT = "Step-Sequencer-Drum-Machine", SCENE = "Flow";
    public static void main(String[] args) throws Exception {
        NAME = "Step Sequencer Drum Machine"; V = "music"; SEED = 51749L; BG = hex("1e1b4b"); A = new Color[]{hex("4f46e5"), hex("3730a3"), hex("e11d48"), hex("312e81")};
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
