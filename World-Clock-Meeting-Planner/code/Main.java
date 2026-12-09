import java.util.*;
// World-Clock-Meeting-Planner  -  native Java (Swing/Java2D) version.  Build: javac Main.java && java Main     (java Main --png out.png 4  saves a frame)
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
    static class Clock implements Scene {
        public void draw(Gfx g, double t) {
            String v = V; Calendar cal = Calendar.getInstance(); int hh = cal.get(Calendar.HOUR_OF_DAY), mm = cal.get(Calendar.MINUTE); double sec = cal.get(Calendar.SECOND) + cal.get(Calendar.MILLISECOND) / 1000.0;
            if (v.equals("analog") || v.equals("world") || v.equals("moon") || v.equals("sun")) { double cx = 0.8, cy = 0.5; g.glow(cx, cy, 0.5, A[0], 0.25); g.ring(cx, cy, 0.42, 0.012, A[0], 1);
                for (int i = 0; i < 60; i++) { double a = i / 60.0 * 6.2832 - 1.5708, l = i % 5 == 0 ? 0.05 : 0.02; g.line(cx + (0.4 - l) * cos(a), cy + (0.4 - l) * sin(a), cx + 0.4 * cos(a), cy + 0.4 * sin(a), i % 5 != 0 ? 0.004 : 0.009, c(235, 235, 245)); }
                double[][] hands = {{0.22, ((hh % 12) + mm / 60.0) / 12, 0.016, 0}, {0.33, (mm + sec / 60) / 60, 0.011, 0}, {0.37, sec / 60, 0.005, 1}};
                for (double[] h : hands) { double a = h[1] * 6.2832 - 1.5708; g.line(cx, cy, cx + h[0] * cos(a), cy + h[0] * sin(a), h[2], h[3] == 1 ? AC(1) : WHITE); } g.circle(cx, cy, 0.02, AC(1)); return; }
            if (v.equals("digital") || v.equals("flip") || v.equals("tube") || v.equals("stopwatch") || v.equals("pomodoro") || v.equals("countdown") || v.equals("tasbih")) {
                String txt; if (v.equals("stopwatch")) txt = String.format("%02d:%02d.%02d", (int) (t / 60), (int) t % 60, (int) (t * 100) % 100);
                else if (v.equals("pomodoro")) { int rem = 1500 - (int) (t * 7); txt = String.format("%02d:%02d", rem / 60 % 100, rem % 60); }
                else if (v.equals("countdown")) { int rem = 86400 - (int) (t * 50); txt = String.format("%02d:%02d:%02d", rem / 3600, rem / 60 % 60, rem % 60); }
                else if (v.equals("tasbih")) txt = String.format("%03d", (int) (t * 2) % 1000); else txt = String.format("%02d:%02d:%02d", hh, mm, (int) sec);
                double h = txt.length() < 7 ? 0.22 : 0.16, w = txt.length() * h * 6 / 7;
                if (v.equals("flip")) for (int k = 0; k < txt.length(); k++) { double x = 0.8 - w / 2 + k * h * 6 / 7; if (txt.charAt(k) != ':') { g.rect(x - 0.005, 0.4, h * 6 / 7 - 0.01, h * 1.4 - 0.02, c(40, 44, 60)); g.line(x, 0.4 + h * 0.62, x + h * 6 / 7 - 0.02, 0.4 + h * 0.62, 0.004, c(0, 0, 0)); } }
                g.glow(0.8, 0.5, 0.45, A[0], 0.2); g.text(txt, 0.8, 0.42, h, v.equals("tube") ? c(255, 160, 60) : A[0], 1, true);
                if (v.equals("pomodoro") || v.equals("countdown")) { g.ring(0.8, 0.5, 0.4, 0.012, c(70, 74, 96), 1); g.ring(0.8, 0.5, 0.4, 0.012, AC(1), 0.9); } return; }
            int[] ns = {hh / 10, hh % 10, mm / 10, mm % 10, (int) sec / 10, (int) sec % 10};
            for (int i = 0; i < 6; i++) for (int b = 0; b < 4; b++) { int on = (ns[i] >> b) & 1; g.glow(0.3 + i * 0.2, 0.8 - b * 0.15, 0.06, A[0], on * 0.8); g.circle(0.3 + i * 0.2, 0.8 - b * 0.15, 0.04, on == 1 ? A[0] : c(50, 54, 72)); }
        }
    }

    static Scene make(String n) {
        switch (n) {
            case "Clock": return new Clock();
            default: return null;
        }
    }
    // project parameters, taken from the project's own palette / title
    static final String PROJECT = "World-Clock-Meeting-Planner", SCENE = "Clock";
    public static void main(String[] args) throws Exception {
        NAME = "World Clock Meeting Planner"; V = "analog"; SEED = 8482L; BG = hex("1e1b4b"); A = new Color[]{hex("4f46e5"), hex("3730a3"), hex("e11d48"), hex("312e81")};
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
