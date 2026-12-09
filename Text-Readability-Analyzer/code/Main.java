import java.util.*;
// Text-Readability-Analyzer  -  native Java (Swing/Java2D) version.  Build: javac Main.java && java Main     (java Main --png out.png 4  saves a frame)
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
    static class Text implements Scene {
        String word; java.util.List<double[]> tg = new ArrayList<>(); double[][] pp; Random r = new Random(SEED);
        static double hh(String w) { return Math.min(0.17, 1.3 / (Math.max(1, w.length()) * 6.0 / 7)); }
        Text() { word = NAME.toUpperCase(); if (word.length() > 16) word = word.substring(0, 16); String[] F = font();
            for (int k = 0; k < word.length(); k++) { int gi = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789".indexOf(word.charAt(k)); if (gi < 0) continue; String bits = F[gi]; for (int rr = 0; rr < 7; rr++) for (int c = 0; c < 5; c++) if (bits.charAt(rr * 5 + c) == '1') tg.add(new double[]{0.8 - word.length() * hh(word) * 3 / 7 + k * hh(word) * 6 / 7 + c * hh(word) / 7, 0.42 + rr * 0.02}); }
            pp = new double[tg.size()][3]; for (double[] q : pp) { q[0] = r.nextDouble() * WW; q[1] = r.nextDouble(); q[2] = r.nextDouble(); } }
        String[] font() { return new String[]{"01110100011000110001111111000110001", "11110100011000111110100011000111110", "01111100001000010000100000100001111", "11110100011000110001100011000111110", "11111100001000011110100001000011111", "11111100001000011110100001000010000", "01111100001000010111100011000101110", "10001100011000111111100011000110001", "01110001000010000100001000010001110", "00111000010000100001000011000101110", "10001100101010011000101001001010001", "10000100001000010000100001000011111", "10001110111010110101100011000110001", "10001110011010110011100011000110001", "01110100011000110001100011000101110", "11110100011000111110100001000010000", "01110100011000110001101011001001101", "11110100011000111110101001001010001", "01111100000100000111000001000011110", "11111001000010000100001000010000100", "10001100011000110001100011000101110", "10001100011000110001100010101000100", "10001100011000110101101011101110001", "10001010100010000100010101000110001", "10001010100010000100001000010000100", "11111000010001000100010001000011111", "01110100111010110101100111000101110", "00100011000010000100001000010001110", "01110100010000100010001000100011111", "11110000010000101110000010000111110", "00010001100101010010111110001000010", "11111100001111000001000001000111110", "00110010001000011110100011000101110", "11111000010001000100010000100001000", "01110100011000101110100011000101110", "01110100011000101111000010001001100"}; }
        public void draw(Gfx g, double t) {
            String v = V, w = word; double h = hh(w), x0 = 0.8 - w.length() * h * 3 / 7;
            if (v.equals("typing")) { int n = (int) (t * 5) % (w.length() + 6); String txt = w.substring(0, Math.min(n, w.length())); g.text(txt, x0, 0.4, h, A[0], 1, false); if ((int) (t * 3) % 2 == 0) g.rect(x0 + txt.length() * h * 6 / 7, 0.4, 0.02, h, AC(1)); }
            else if (v.equals("glitch")) { double j = (int) (t * 9) % 5 == 0 ? 0.012 : 0; g.text(w, x0 - j, 0.4, h, c(255, 0, 70), 0.8, false); g.text(w, x0 + j, 0.4, h, c(0, 220, 255), 0.8, false); g.text(w, x0, 0.4, h, WHITE, 1, false); if (j > 0) g.rect(0, 0.3 + fmod(t * 7, 0.4), WW, 0.02, WHITE, 0.3); }
            else if (v.equals("marquee")) { double x = 1.6 - fmod(t * 0.35, w.length() * h + 1.6); for (int k = 0; k < 3; k++) g.text(w, x + k * (w.length() * h + 0.2) - w.length() * h - 0.2, 0.43, h * 0.85, AC(k), 1, false); }
            else if (v.equals("neon")) { double f = (int) (t * 11) % 13 == 0 ? 0.35 : 1.0; g.glow(0.8, 0.48, 0.55, A[0], 0.3 * f); g.text(w, x0, 0.4, h, mix(A[0], WHITE, 0.5), f, false); }
            else { double ph = fmod(t * 0.35, 2.2); double u = ((int) (t * 0.35 / 2.2 * 2.2) % 2 == 0) ? clamp(ph / 1.2) : clamp(1.0 - (ph - 1.0) / 1.0); double e = u * u * (3 - 2 * u); for (int i = 0; i < tg.size(); i++) { double[] a = tg.get(i), b = pp[i]; g.circle(b[0] + (a[0] - b[0]) * e, b[1] + (a[1] - b[1]) * e, 0.008, AC((int) (b[2] * 9)), 0.95); } }
        }
    }

    static Scene make(String n) {
        switch (n) {
            case "Text": return new Text();
            default: return null;
        }
    }
    // project parameters, taken from the project's own palette / title
    static final String PROJECT = "Text-Readability-Analyzer", SCENE = "Text";
    public static void main(String[] args) throws Exception {
        NAME = "Text Readability Analyzer"; V = "typing"; SEED = 62631L; BG = hex("1e1b4b"); A = new Color[]{hex("4f46e5"), hex("3730a3"), hex("e11d48"), hex("312e81")};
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
