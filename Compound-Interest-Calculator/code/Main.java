import java.util.*;
// Compound-Interest-Calculator  -  native Java (Swing/Java2D) version.  Build: javac Main.java && java Main     (java Main --png out.png 4  saves a frame)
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
    static class Chart implements Scene {
        Random r = new Random(SEED); double[] d = new double[10]; double[][] pts = new double[60][2];
        Chart() { for (int i = 0; i < 10; i++) d[i] = 0.2 + r.nextDouble() * 0.7; for (double[] p : pts) { p[0] = r.nextDouble(); p[1] = r.nextDouble(); } }
        public void draw(Gfx g, double t) {
            String v = V; double u = clamp(t * 0.5);
            g.line(0.15, 0.88, 1.5, 0.88, 0.004, c(200, 200, 215)); g.line(0.15, 0.12, 0.15, 0.88, 0.004, c(200, 200, 215)); for (int i = 0; i < 5; i++) g.line(0.15, 0.2 + i * 0.17, 1.5, 0.2 + i * 0.17, 0.002, WHITE, 0.12);
            if (v.equals("bar") || v.equals("hist")) for (int i = 0; i < 10; i++) { double h = 0.7 * d[i] * clamp(u * 1.5 - i * 0.04) * (1 + 0.04 * sin(t * 3 + i)); g.rect(0.22 + i * 0.13, 0.88 - h, 0.1, h, mix(A[0], AC(1), i / 9.0)); }
            else if (v.equals("line")) { double[] pr = null; for (int i = 0; i < 10; i++) { double x = 0.22 + i * 0.14, y = 0.88 - 0.7 * d[i]; if (pr != null && i / 9.0 <= u) g.line(pr[0], pr[1], x, y, 0.008, A[0]); if (i / 9.0 <= u) g.circle(x, y, 0.014, AC(1)); pr = new double[]{x, y}; } }
            else if (v.equals("donut")) { double a0 = -1.57, tot = 0; for (int i = 0; i < 6; i++) tot += d[i]; for (int i = 0; i < 6; i++) { double a1 = a0 + d[i] / tot * 6.2832 * u; for (int k = 0; k < 24; k++) { double a = a0 + (a1 - a0) * k / 24; g.line(0.8 + 0.28 * cos(a), 0.5 + 0.28 * sin(a), 0.8 + 0.4 * cos(a), 0.5 + 0.4 * sin(a), 0.016, AC(i)); } a0 = a1; } }
            else if (v.equals("scatter")) { int n = (int) (60 * u); for (int i = 0; i < n; i++) g.circle(0.25 + pts[i][0] * 1.15, 0.8 - (0.2 + 0.6 * (0.3 * pts[i][0] + 0.7 * pts[i][1] * 0.6)) * 0.9, 0.012, A[0], 0.9); if (u > 0.5) g.line(0.25, 0.8 - 0.2 * 0.9 * 0.8, 1.4, 0.8 - (0.2 + 0.6 * 0.3) * 0.9 - 0.12, 0.007, AC(1)); }
            else if (v.equals("galton")) { for (int rr = 0; rr < 8; rr++) for (int c = 0; c <= rr; c++) g.circle(0.8 + (c - rr / 2.0) * 0.1, 0.18 + rr * 0.07, 0.01, Main.c(200, 200, 215)); for (int k = 0; k < 24; k++) { double u2 = fmod(t * 0.4 + k / 24.0, 1); int rr = (int) (u2 * 8); g.circle(0.8 + sin(k * 12.9) * 0.5 * 0.05 * rr, 0.14 + u2 * 0.55, 0.012, A[0]); } for (int i = 0; i < 9; i++) { double h = 0.25 * Math.exp(-Math.pow((i - 4) / 2.2, 2)) * clamp(t * 0.3); g.rect(0.4 + i * 0.09, 0.9 - h, 0.08, h, AC(1)); } }
            else if (v.equals("pi")) { int n = (int) (t * 120), ins = 0; Random rr = new Random(5); g.ring(0.5, 0.5, 0.4, 0.004, WHITE, 0.5); g.rect(0.1, 0.1, 0.8, 0.8, WHITE, 0.05); for (int i = 0; i < n; i++) { double x = rr.nextDouble(), y = rr.nextDouble(); boolean ok = (x - .5) * (x - .5) + (y - .5) * (y - .5) < .25; if (ok) ins++; g.circle(0.1 + 0.8 * x, 0.1 + 0.8 * y, 0.006, ok ? A[0] : AC(1), 0.8); } g.text(String.format("PI = %.3f", 4.0 * ins / Math.max(1, n)), 1.2, 0.45, 0.07, WHITE, 1, true); }
            else { double S = 0.99, I = 0.01, R = 0; for (int i = 0; i < (int) (clamp(t * 0.25) * 140); i++) { double nw = 0.3 * S * I, rec = 0.1 * I; S -= nw; I += nw - rec; R += rec; double x = 0.2 + i / 140.0 * 1.2; g.circle(x, 0.88 - S * 0.7, 0.007, A[0]); g.circle(x, 0.88 - I * 0.7 * 2.2, 0.007, AC(1)); g.circle(x, 0.88 - R * 0.7, 0.007, AC(2)); } }
        }
    }

    static Scene make(String n) {
        switch (n) {
            case "Chart": return new Chart();
            default: return null;
        }
    }
    // project parameters, taken from the project's own palette / title
    static final String PROJECT = "Compound-Interest-Calculator", SCENE = "Chart";
    public static void main(String[] args) throws Exception {
        NAME = "Compound Interest Calculator"; V = "line"; SEED = 49860L; BG = hex("1e1b4b"); A = new Color[]{hex("4f46e5"), hex("3730a3"), hex("e11d48"), hex("312e81")};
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
