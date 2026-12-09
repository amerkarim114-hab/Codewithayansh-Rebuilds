import java.util.*;
// Chemical-Equation-Balancer  -  native Java (Swing/Java2D) version.  Build: javac Main.java && java Main     (java Main --png out.png 4  saves a frame)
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
    static class Chem implements Scene {
        public void draw(Gfx g, double t) {
            String v = V;
            if (v.equals("beaker") || v.equals("ph") || v.equals("acid") || v.equals("electro") || v.equals("titration") || v.equals("equilib")) {
                double k = (sin(t * 0.5) + 1) / 2; Color ph = v.equals("electro") ? mix(A[0], AC(1), k) : mix(c(230, 60, 60), mix(c(240, 220, 80), c(70, 90, 220), clamp(k * 2 - 1)), clamp(k * 2));
                g.poly(pts(0.62, 0.3, 0.98, 0.3, 0.98, 0.9, 0.62, 0.9), mix(BG, WHITE, 0.08)); double lv = 0.78 - 0.05 * k;
                g.poly(pts(0.64, lv, 0.96, lv, 0.96, 0.88, 0.64, 0.88), ph, 0.85);
                for (int i = 0; i < 10; i++) { double u = fmod(t * 0.4 + i * 0.37, 1); g.circle(0.68 + fmod(i * 0.029, 0.26) + 0.01 * sin(t * 3 + i) + 0.01, 0.86 - u * (0.86 - lv), 0.01 + 0.004 * (i % 3), WHITE, 0.6); }
                g.line(0.8, 0.02, 0.8, 0.22, 0.02, c(200, 200, 210)); g.rect(0.78, 0.2, 0.04, 0.05, c(150, 150, 160));
                double d = fmod(t * 0.9, 1.0); g.circle(0.8, 0.27 + d * (lv - 0.3), 0.012, ph, 1 - d * 0.4);
                for (int i = 0; i < 30; i++) { double u = i / 29.0, yy = 0.9 - 0.5 * (1 / (1 + Math.exp(-(u - k) * 12))); g.circle(0.1 + 0.4 * u, yy, 0.007, A[0], 1); }
                g.line(0.08, 0.9, 0.52, 0.9, 0.004, c(200, 200, 210)); g.line(0.08, 0.35, 0.08, 0.9, 0.004, c(200, 200, 210)); return; }
            if (v.equals("periodic")) { for (int r = 0; r < 7; r++) for (int c = 0; c < 18; c++) { if ((r == 0 && c > 0 && c < 17) || ((r == 1 || r == 2) && c > 2 && c < 12)) continue; double u = (sin(t * 1.5 - c * 0.3 - r * 0.5) + 1) / 2; g.rect(0.1 + c * 0.08, 0.15 + r * 0.1, 0.07, 0.085, mix(c(50, 56, 80), AC(c / 4), u * 0.8 + 0.1)); } return; }
            if (v.equals("dna")) { for (int i = 0; i < 40; i++) { double u = i / 39.0, x = 0.2 + 1.2 * u, ph = t * 2 + u * 10, y1 = 0.5 + 0.28 * sin(ph), y2 = 0.5 - 0.28 * sin(ph); if (i % 2 == 0) g.line(x, y1, x, y2, 0.004, c(200, 200, 220), 0.5); g.glow(x, y1, 0.04, A[0], 0.8); g.circle(x, y1, 0.014, A[0], 0.6 + 0.4 * cos(ph)); g.glow(x, y2, 0.04, AC(1), 0.8); g.circle(x, y2, 0.014, AC(1), 0.6 - 0.4 * cos(ph)); } return; }
            if (v.equals("atom")) { g.glow(0.8, 0.5, 0.2, A[0], 0.8); g.circle(0.8, 0.5, 0.045, A[0]); int[] cnt = {2, 8, 8}; for (int n = 1; n <= 3; n++) { double R = 0.12 + n * 0.1; g.ring(0.8, 0.5, R, 0.003, WHITE, 0.3); for (int e = 0; e < cnt[n - 1]; e++) { double a = t * (1.5 / n) + e * 6.28 / cnt[n - 1]; g.circle(0.8 + R * cos(a), 0.5 + R * sin(a), 0.012, AC(n)); } } return; }
            double a = t * 0.8; double[][] at = {{0, 0, 0, 0, 0.075}, {cos(0.9), sin(0.9), 0, -1, 0.045}, {-cos(0.9), sin(0.9), 0, -1, 0.045}, {0, -0.9, 0, 1, 0.06}}; double[][] P2 = new double[4][4];
            for (int i = 0; i < 4; i++) { double x = at[i][0], y = at[i][1], z = at[i][2]; double X = x * cos(a) + z * sin(a), Z = -x * sin(a) + z * cos(a); P2[i] = new double[]{0.8 + X * 0.28, 0.5 + y * 0.28 + Z * 0.03, at[i][3], at[i][4] * (1 + Z * 0.15)}; }
            for (int i = 1; i < 4; i++) g.line(P2[0][0], P2[0][1], P2[i][0], P2[i][1], 0.012, c(190, 190, 205));
            for (int i = 0; i < 4; i++) { Color cc = P2[i][2] == -1 ? WHITE : AC((int) P2[i][2]); double x = P2[i][0], y = P2[i][1], r = P2[i][3]; g.glow(x, y, r * 2, cc, 0.5); g.circle(x, y, r, cc); g.circle(x - r * 0.3, y - r * 0.3, r * 0.25, WHITE, 0.6); }
        }
    }

    static Scene make(String n) {
        switch (n) {
            case "Chem": return new Chem();
            default: return null;
        }
    }
    // project parameters, taken from the project's own palette / title
    static final String PROJECT = "Chemical-Equation-Balancer", SCENE = "Chem";
    public static void main(String[] args) throws Exception {
        NAME = "Chemical Equation Balancer"; V = "beaker"; SEED = 50085L; BG = hex("1e1b4b"); A = new Color[]{hex("4f46e5"), hex("3730a3"), hex("e11d48"), hex("312e81")};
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
