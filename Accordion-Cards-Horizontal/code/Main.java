import java.util.*;
// Accordion-Cards-Horizontal  -  native Java (Swing/Java2D) version.  Build: javac Main.java && java Main     (java Main --png out.png 4  saves a frame)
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
    static class Ui implements Scene {
        public void draw(Gfx g, double t) {
            String v = V; double u = (sin(t * 1.6) + 1) / 2; Color panel = mix(BG, WHITE, 0.07);
            g.rect(0.35, 0.18, 0.9, 0.66, panel); g.rect(0.35, 0.18, 0.9, 0.006, A[0]);
            if (v.equals("toggle")) { g.rect(0.62, 0.42, 0.36, 0.17, mix(c(70, 74, 96), A[0], u)); g.circle(0.71 + 0.18 * u, 0.505, 0.07, WHITE); g.glow(0.71 + 0.18 * u, 0.505, 0.14, A[0], u * 0.6); g.text(u > 0.5 ? "ON" : "OFF", 0.8, 0.68, 0.06, u > 0.5 ? A[0] : c(150, 150, 170), 1, true); }
            else if (v.equals("ripple")) { double R = fmod(t * 0.8, 1.0); g.rect(0.55, 0.42, 0.5, 0.16, A[0]); g.text("CLICK", 0.8, 0.46, 0.07, WHITE, 1, true); g.ring(0.8, 0.5, R * 0.3, 0.02, WHITE, (1 - R) * 0.8); }
            else if (v.equals("tilt")) { double a = 0.2 * sin(t * 1.2), w = 0.3, h = 0.22; double[] p = new double[8]; double[][] cs = {{-w, -h}, {w, -h}, {w, h}, {-w, h}}; for (int i = 0; i < 4; i++) { p[2 * i] = 0.8 + cs[i][0] * cos(a) + cs[i][1] * 0.2 * a; p[2 * i + 1] = 0.52 + cs[i][1] + cs[i][0] * a * 0.35; }
                double[] sh = new double[8]; for (int i = 0; i < 8; i++) sh[i] = p[i] + (i % 2 == 1 ? 0.03 : 0.02); g.poly(sh, c(0, 0, 0), 0.4); g.poly(p, mix(A[0], AC(1), 0.5 + a)); g.text("HOVER", 0.8, 0.47, 0.08, WHITE, 1, true); }
            else if (v.equals("menu")) { String[] lb = {"HOME", "WORK", "INFO"}; int k = (int) (t * 0.9) % 3; for (int i = 0; i < 3; i++) g.text(lb[i], 0.42 + i * 0.28, 0.45, 0.07, i == k ? WHITE : c(140, 144, 170), 1, false); double x = 0.42 + k * 0.28; g.rect(x, 0.54, 0.2, 0.012, A[0]); g.glow(x + 0.08, 0.54, 0.1, A[0], 0.4); }
            else if (v.equals("form")) { String[] lb = {"EMAIL", "PASSWORD"}; for (int i = 0; i < 2; i++) { g.text(lb[i], 0.42, 0.29 + i * 0.17, 0.05, c(150, 150, 175)); g.rect(0.42, 0.37 + i * 0.17, 0.76, 0.07, c(30, 34, 52)); g.rect(0.42, 0.435 + i * 0.17, 0.76 * ((int) t % 2 == i ? 1 : 0.2), 0.006, A[0]); }
                String typed = "AMER@MAIL.COM".substring(0, (int) (t * 6) % 14 > 13 ? 13 : (int) (t * 6) % 14); g.text(typed, 0.44, 0.385, 0.05, WHITE); if ((int) (t * 2) % 2 == 0) g.rect(0.44 + typed.length() * 0.054, 0.38, 0.006, 0.055, A[0]);
                g.rect(0.42, 0.7, 0.76, 0.08, u > 0.5 ? A[0] : mix(A[0], c(0, 0, 0), 0.3)); g.text("SIGN IN", 0.8, 0.718, 0.06, WHITE, 1, true); }
            else if (v.equals("slider")) { g.rect(0.45, 0.5, 0.7, 0.02, c(70, 74, 96)); g.rect(0.45, 0.5, 0.7 * u, 0.02, A[0]); g.circle(0.45 + 0.7 * u, 0.51, 0.04, WHITE); g.glow(0.45 + 0.7 * u, 0.51, 0.1, A[0], 0.5); g.text("" + (int) (u * 100), 0.8, 0.62, 0.08, A[0], 1, true); }
            else if (v.equals("tabs")) { int k = (int) (t * 0.9) % 3; for (int i = 0; i < 3; i++) g.text("TAB " + (i + 1), 0.45 + i * 0.28, 0.3, 0.07, i == k ? WHITE : c(140, 144, 170), 1, false); g.rect(0.45 + k * 0.28, 0.4, 0.2, 0.012, A[0]); g.rect(0.45, 0.52, 0.7, 0.05, c(40, 44, 64)); g.rect(0.45, 0.62, 0.5, 0.05, c(40, 44, 64)); }
            else if (v.equals("carousel")) { double off = fmod(t * 0.5, 3); for (int i = 0; i < 4; i++) { double x = 0.4 + (i - off) * 0.9; g.rect(x, 0.3, 0.8, 0.45, mix(AC(i), BG, 0.2)); g.text("SLIDE " + (i + 1), x + 0.4, 0.5, 0.07, WHITE, 1, true); } g.rect(0, 0, 0.35, 1, BG); g.rect(1.25, 0, 0.35, 1, BG); }
            else if (v.equals("accordion")) { double h = 0.03 + 0.25 * u; for (int i = 0; i < 3; i++) { double y = 0.3 + i * 0.12 + (i > 0 ? h : 0); g.rect(0.42, i > 0 ? y : 0.3, 0.76, 0.09, c(40, 44, 64)); g.text("Q" + (i + 1), 0.45, (i > 0 ? y : 0.3) + 0.01, 0.07, c(235, 235, 245)); } g.rect(0.42, 0.395, 0.76, h * 0.9, c(30, 34, 52)); }
            else if (v.equals("hamburger")) { double[] ys = {0.42, 0.5, 0.58}; for (int i = 0; i < 3; i++) { double yy = 0.5 + (ys[i] - 0.5) * (1 - u); g.line(0.7, yy, 0.9, yy, 0.025, A[0], i == 1 ? 1 - u : 1); } }
            else if (v.equals("keypad")) { String disp = "" + (int) (12345 * clamp(t * 0.4)); g.rect(0.42, 0.3, 0.76, 0.1, c(20, 24, 38)); g.text(disp, 1.12 - disp.length() * 0.05, 0.32, 0.06, A[0]); for (int i = 0; i < 12; i++) g.rect(0.42 + (i % 4) * 0.195, 0.45 + (i / 4) * 0.12, 0.17, 0.1, (int) (t * 3) % 12 == i ? AC(1) : c(50, 54, 76)); }
            else { for (int i = 0; i < 4; i++) { double y = 0.32 + i * 0.12; g.rect(0.42, y, 0.76, 0.09, c(40, 44, 64)); g.circle(0.47, y + 0.045, 0.02, AC(i)); g.rect(0.52, y + 0.02, 0.3 * (0.6 + 0.4 * ((i * 7) % 5) / 4), 0.015, c(160, 164, 190)); g.rect(0.52, y + 0.05, 0.2, 0.012, c(100, 104, 130)); } double sx = 0.35 + fmod(t * 0.5, 1.2) * 0.9; g.poly(pts(sx, 0.18, sx + 0.08, 0.18, sx + 0.04, 0.84, sx - 0.04, 0.84), WHITE, 0.07); }
        }
    }

    static Scene make(String n) {
        switch (n) {
            case "Ui": return new Ui();
            default: return null;
        }
    }
    // project parameters, taken from the project's own palette / title
    static final String PROJECT = "Accordion-Cards-Horizontal", SCENE = "Ui";
    public static void main(String[] args) throws Exception {
        NAME = "Accordion Cards Horizontal"; V = "tilt"; SEED = 20745L; BG = hex("0f172a"); A = new Color[]{hex("f43f5e"), hex("f59e0b"), hex("10b981"), hex("0ea5e9")};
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
