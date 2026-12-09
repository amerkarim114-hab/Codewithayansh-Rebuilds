import java.util.*;
// Logistic-Bifurcation-Explorer  -  native Java (Swing/Java2D) version.  Build: javac Main.java && java Main     (java Main --png out.png 4  saves a frame)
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
    static class Fractal implements Scene {
        Random r = new Random(SEED); double cx0 = 0.2, cy0 = 0.3; java.util.List<double[]> pts = new ArrayList<>();
        boolean prime(int n) { if (n < 2) return false; for (int k = 2; k * k <= n; k++) if (n % k == 0) return false; return true; }
        void branch(Gfx g, double t, double x, double y, double a, double L, int d) { if (d == 0 || L < 0.01) return; double x2 = x + L * cos(a), y2 = y + L * sin(a); g.line(x, y, x2, y2, 0.004 + 0.006 * d / 9, mix(c(110, 70, 40), A[0], 1 - d / 9.0)); if (d <= 2) g.circle(x2, y2, 0.012, AC(1), 0.8); double sw = 0.25 + 0.06 * sin(t * 1.3 + d); branch(g, t, x2, y2, a - sw, L * 0.74, d - 1); branch(g, t, x2, y2, a + sw, L * 0.74, d - 1); }
        public void draw(Gfx g, double t) {
            String v = V;
            if (v.equals("mandel") || v.equals("julia")) { double z = 1.0 / (1 + t * 0.25), cx = v.equals("mandel") ? -0.7436 : 0, cy = v.equals("mandel") ? 0.1318 : 0, jr = -0.8, ji = 0.156 + 0.1 * sin(t * 0.5);
                for (int py = 0; py < PH; py++) for (int px = 0; px < PW; px++) { double x = cx + ((px + .5) / PW - 0.5) * 3.0 * z, y = cy + ((py + .5) / PH - 0.5) * 1.9 * z, zr = v.equals("mandel") ? 0 : x, zi = v.equals("mandel") ? 0 : y, cr = v.equals("mandel") ? x : jr, ci = v.equals("mandel") ? y : ji; int k = 0; while (k < 40 && zr * zr + zi * zi < 4) { double nz = zr * zr - zi * zi + cr; zi = 2 * zr * zi + ci; zr = nz; k++; } g.px(px, py, k == 40 ? BG : mix(A[0], AC(1), sqrt(k / 40.0))); } return; }
            if (v.equals("sierp")) { double[][] Vt = {{0.8, 0.1}, {0.25, 0.92}, {1.35, 0.92}}; for (int i = 0; i < (int) (t * 400) + 1; i++) { int k = r.nextInt(3); cx0 = (cx0 + Vt[k][0]) / 2; cy0 = (cy0 + Vt[k][1]) / 2; if (i > 3) pts.add(new double[]{cx0, cy0}); } while (pts.size() > 3000) pts.remove(0); for (int i = 0; i < pts.size(); i++) g.circle(pts.get(i)[0], pts.get(i)[1], 0.004, AC(i), 0.9); return; }
            if (v.equals("bifurc")) { for (int xi = 0; xi < PW; xi++) { double rr = 2.9 + 1.1 * xi / PW, x = 0.5; for (int i = 0; i < 60; i++) x = rr * x * (1 - x); for (int i = 0; i < 24; i++) { x = rr * x * (1 - x); g.rect(xi / SC, (PH * 0.95 - x * PH * 0.9) / SC, 1 / SC, 1 / SC, A[0], 0.8); } } double u = clamp(t * 0.3) * PW; g.line(u / SC, 0, u / SC, 1, 0.004, AC(1), 0.8); return; }
            if (v.equals("ulam")) { int x = 0, y = 0, dx = 1, dy = 0, seg = 1, cnt = 0, n = 1, shown = (int) (40 + t * 140); while (n < shown) { if (prime(n)) g.circle(0.8 + x * 0.026, 0.5 + y * 0.026, 0.01, mix(A[0], AC(1), n / 700.0), 1); x += dx; y += dy; cnt++; n++; if (cnt == seg) { cnt = 0; int tmp = dx; dx = -dy; dy = tmp; if (dy == 0) seg++; } } return; }
            branch(g, t, 0.8, 0.98, -1.5708, 0.2, 9);
        }
    }

    static Scene make(String n) {
        switch (n) {
            case "Fractal": return new Fractal();
            default: return null;
        }
    }
    // project parameters, taken from the project's own palette / title
    static final String PROJECT = "Logistic-Bifurcation-Explorer", SCENE = "Fractal";
    public static void main(String[] args) throws Exception {
        NAME = "Logistic Bifurcation Explorer"; V = "bifurc"; SEED = 33724L; BG = hex("1e1b4b"); A = new Color[]{hex("4f46e5"), hex("3730a3"), hex("e11d48"), hex("312e81")};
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
