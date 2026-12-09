import java.util.*;
// Qibla-Direction-Finder  -  native Java (Swing/Java2D) version.  Build: javac Main.java && java Main     (java Main --png out.png 4  saves a frame)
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
    static class Orbit implements Scene {
        Random r = new Random(SEED); double[][] stars = new double[60][3];
        Orbit() { for (double[] s : stars) { s[0] = r.nextDouble() * WW; s[1] = r.nextDouble(); s[2] = r.nextDouble(); } }
        public void draw(Gfx g, double t) {
            String v = V; double cx = 0.8, cy = 0.52;
            for (double[] s : stars) g.circle(s[0], s[1], 0.003, WHITE, 0.3 + 0.5 * abs(sin(t + s[2] * 9)));
            if (v.equals("compass")) {
                g.ring(cx, cy, 0.4, 0.012, A[0], 0.9);
                for (int i = 0; i < 36; i++) { double a = i / 36.0 * 6.28; g.line(cx + 0.37 * cos(a), cy + 0.37 * sin(a), cx + 0.4 * cos(a), cy + 0.4 * sin(a), 0.004, WHITE, 0.7); }
                double a = -1.2 + 0.5 * sin(t * 0.9) + 0.1 * sin(t * 3.1);
                g.poly(pts(cx + 0.33 * cos(a), cy + 0.33 * sin(a), cx + 0.04 * cos(a + 1.57), cy + 0.04 * sin(a + 1.57), cx - 0.3 * cos(a), cy - 0.3 * sin(a), cx + 0.04 * cos(a - 1.57), cy + 0.04 * sin(a - 1.57)), A[0], 1);
                g.circle(cx, cy, 0.03, WHITE, 1); return; }
            if (v.equals("atom")) { g.glow(cx, cy, 0.18, A[0], 0.9); g.circle(cx, cy, 0.05, A[0], 1);
                for (int k = 0; k < 3; k++) { double tilt = k * 1.047; for (int e = 0; e < 2; e++) { double a = t * (1.4 + k * 0.3) + e * 3.14, x = 0.3 * cos(a), y = 0.3 * sin(a) * 0.35; double X = cx + x * cos(tilt) - y * sin(tilt), Y = cy + x * sin(tilt) + y * cos(tilt); g.glow(X, Y, 0.06, AC(k + 1), 0.9); g.circle(X, Y, 0.015, WHITE, 1); } }
                return; }
            g.glow(cx, cy, 0.22, c(255, 200, 90), 0.9); g.circle(cx, cy, 0.06, c(255, 214, 120), 1);
            int n = (v.equals("solar") || v.equals("orrery")) ? 6 : 4;
            for (int k = 0; k < n; k++) { double R = 0.12 + k * 0.075, sp = 1.6 / (1 + k * 0.7); g.ring(cx, cy, R, 0.0025, WHITE, 0.18);
                for (int j = 0; j < 10; j++) { double a = t * sp + k * 1.3 - j * 0.05; g.circle(cx + R * 1.25 * cos(a), cy + R * 0.62 * sin(a), 0.006, AC(k), 0.5 * (1 - j / 10.0)); }
                double a = t * sp + k * 1.3, x = cx + R * 1.25 * cos(a), y = cy + R * 0.62 * sin(a); g.circle(x, y, 0.014 + 0.003 * k, AC(k), 1);
                if (k == 2) g.circle(x + 0.03 * cos(t * 4), y + 0.03 * sin(t * 4), 0.006, c(230, 230, 230), 1); }
            if (v.equals("rings")) for (int k = 0; k < 5; k++) g.ring(cx, cy, 0.1 + k * 0.07, 0.01, AC(k), 0.6);
        }
    }

    static Scene make(String n) {
        switch (n) {
            case "Orbit": return new Orbit();
            default: return null;
        }
    }
    // project parameters, taken from the project's own palette / title
    static final String PROJECT = "Qibla-Direction-Finder", SCENE = "Orbit";
    public static void main(String[] args) throws Exception {
        NAME = "Qibla Direction Finder"; V = "compass"; SEED = 40495L; BG = hex("1e1b4b"); A = new Color[]{hex("4f46e5"), hex("3730a3"), hex("e11d48"), hex("16a34a")};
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
