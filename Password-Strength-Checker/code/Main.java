import java.util.*;
// Password-Strength-Checker  -  native Java (Swing/Java2D) version.  Build: javac Main.java && java Main     (java Main --png out.png 4  saves a frame)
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
    static class Game implements Scene {
        Random r = new Random(SEED); java.util.List<int[]> snake = new ArrayList<>(); int[] food = {20, 8}; int step = 0, score = 0, grow = 0;
        Game() { snake.add(new int[]{10, 8}); snake.add(new int[]{9, 8}); snake.add(new int[]{8, 8}); }
        public void draw(Gfx g, double t) {
            String v = V; int n = (int) (t * 8);
            if (v.equals("snake")) { while (step < n) { int hx = snake.get(0)[0], hy = snake.get(0)[1], dx = Integer.compare(food[0], hx), dy = Integer.compare(food[1], hy); int[] d = (dx != 0 && hx != food[0]) ? new int[]{dx, 0} : new int[]{0, dy}; int nx = (hx + d[0] + 32) % 32, ny = (hy + d[1] + 18) % 18;
                    for (int[] s : snake) if (s[0] == nx && s[1] == ny) { while (snake.size() > 3) snake.remove(snake.size() - 1); break; } snake.add(0, new int[]{nx, ny}); if (nx == food[0] && ny == food[1]) { food = new int[]{r.nextInt(32), r.nextInt(18)}; score++; grow += 3; } if (grow > 0) grow--; else snake.remove(snake.size() - 1); step++; }
                for (int i = 0; i < snake.size(); i++) g.rect(0.05 + snake.get(i)[0] * 0.045, 0.1 + snake.get(i)[1] * 0.045, 0.04, 0.04, mix(A[0], AC(1), i / (double) Math.max(1, snake.size())));
                g.circle(0.05 + food[0] * 0.045 + 0.02, 0.1 + food[1] * 0.045 + 0.02, 0.018, AC(2)); g.text("SCORE " + score, 1.1, 0.03, 0.05, WHITE); g.line(0.05, 0.1, 1.49, 0.1, 0.003, WHITE, 0.3); return; }
            if (v.equals("pong")) { double bx = 0.8 + 0.7 * sin(t * 1.1), by = 0.5 + 0.38 * sin(t * 1.7 + 1); g.line(0.8, 0, 0.8, 1, 0.004, WHITE, 0.25); g.rect(0.05, by - 0.09, 0.025, 0.18, A[0]); g.rect(1.525, 0.5 + 0.38 * sin(t * 1.7 + 1.2) - 0.09, 0.025, 0.18, AC(1)); g.glow(bx, by, 0.07, WHITE, 0.6); g.circle(bx, by, 0.02, WHITE); g.text((int) t / 3 + "  " + (int) t / 4, 0.8, 0.07, 0.1, WHITE, 0.6, true); return; }
            if (v.equals("breakout")) { double bx = 0.8 + 0.7 * sin(t * 1.3), by = 0.9 - abs(0.55 * sin(t * 1.9)) - 0.05; for (int rr = 0; rr < 5; rr++) for (int c = 0; c < 12; c++) if (rr * 12 + c > fmod(t * 3, 60) || rr > 2) g.rect(0.1 + c * 0.115, 0.1 + rr * 0.06, 0.105, 0.05, AC(rr)); g.rect(bx - 0.12, 0.93, 0.24, 0.025, c(235, 235, 245)); g.circle(bx, by, 0.017, WHITE); return; }
            if (v.equals("runner")) { double sp = t * 0.5; for (int i = 0; i < 8; i++) g.rect(fmod(i * 0.3 - sp, 2.4) - 0.4, 0.8 - (i % 3) * 0.1, 0.18, 0.4, mix(BG, AC(1), 0.3)); for (int i = 0; i < 14; i++) g.rect(fmod(i * 0.2 - t * 0.9, 2.4) - 0.4, 0.9, 0.18, 0.1, i % 2 == 1 ? AC(2) : mix(AC(2), c(0, 0, 0), 0.3));
                double oc = fmod(1.2 - t * 0.9, 2.4) - 0.4; g.rect(oc, 0.8, 0.06, 0.1, A[0]); double jump = oc < 0.8 ? Math.max(0, sin(fmod(t * 0.9 - 0.3, 1.0) * 3.14159)) * 0.3 : 0, y = 0.78 - jump; g.rect(0.35, y, 0.08, 0.12, WHITE); g.circle(0.39, y - 0.03, 0.035, WHITE); return; }
            if (v.equals("shooter")) { for (int i = 0; i < 5; i++) for (int c = 0; c < 8; c++) { double x = 0.2 + c * 0.15 + 0.1 * sin(t * 0.6), y = 0.12 + i * 0.09 + fmod(t * 0.02, 0.1); g.rect(x, y, 0.08, 0.05, AC(i)); g.rect(x + 0.015, y + 0.015, 0.012, 0.012, c(0, 0, 0)); g.rect(x + 0.05, y + 0.015, 0.012, 0.012, c(0, 0, 0)); }
                double px = 0.8 + 0.6 * sin(t * 0.8); g.poly(pts(px - 0.06, 0.95, px + 0.06, 0.95, px, 0.86), c(235, 235, 245)); for (int k = 0; k < 3; k++) { double by = 0.86 - fmod(t * 1.1 + k / 3.0, 1) * 0.8; g.rect(px - 0.003, by, 0.006, 0.04, c(255, 240, 120)); } return; }
            if (v.equals("target")) { Color[] cs = {A[0], WHITE, AC(1), WHITE, AC(2)}; for (int k = 0; k < 5; k++) g.circle(1.2, 0.5, 0.3 - k * 0.055, cs[k]); double[][] st = {{1.12, 0.42}, {1.27, 0.56}, {1.2, 0.5}}; for (double[] s : st) { g.line(s[0] - 0.25, s[1] - 0.03, s[0], s[1], 0.007, c(230, 200, 140)); g.poly(pts(s[0] - 0.27, s[1] - 0.05, s[0] - 0.22, s[1] - 0.03, s[0] - 0.27, s[1] - 0.01), A[0]); }
                double u = fmod(t * 0.7, 1.0), x = 0.1 + u * 0.85, y = 0.85 - 0.35 * u - 0.35 * u * (1 - u) * 2; g.line(x - 0.2, y + 0.05 * (1 - u), x, y, 0.007, c(240, 220, 160)); g.glow(x, y, 0.05, c(255, 240, 200), 0.6); return; }
            for (int i = 1; i <= 2; i++) { g.line(0.55 + i * 0.17, 0.25, 0.55 + i * 0.17, 0.76, 0.01, c(230, 230, 240)); g.line(0.4, 0.25 + i * 0.17, 0.91, 0.25 + i * 0.17, 0.01, c(230, 230, 240)); }
            for (int i = 0; i < Math.min(9, n / 4); i++) { double cx = 0.485 + (i % 3) * 0.17, cy = 0.335 + (i / 3) * 0.17; if (i % 2 == 0) { g.line(cx - 0.05, cy - 0.05, cx + 0.05, cy + 0.05, 0.012, A[0]); g.line(cx - 0.05, cy + 0.05, cx + 0.05, cy - 0.05, 0.012, A[0]); } else g.ring(cx, cy, 0.05, 0.012, AC(1)); }
        }
    }

    static Scene make(String n) {
        switch (n) {
            case "Game": return new Game();
            default: return null;
        }
    }
    // project parameters, taken from the project's own palette / title
    static final String PROJECT = "Password-Strength-Checker", SCENE = "Game";
    public static void main(String[] args) throws Exception {
        NAME = "Password Strength Checker"; V = "board"; SEED = 85553L; BG = hex("1e1b4b"); A = new Color[]{hex("4f46e5"), hex("3730a3"), hex("e11d48"), hex("059669")};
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
