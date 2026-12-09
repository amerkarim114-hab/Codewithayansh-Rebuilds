import java.util.*;
// Image-Filter-Studio  -  native Java (Swing/Java2D) version.  Build: javac Main.java && java Main     (java Main --png out.png 4  saves a frame)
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
    static class Cube implements Scene {
        double[] proj(double x, double y, double z, double k) { double f = 6.0 / (6.0 + z); return new double[]{0.8 + x * f * 0.3 * k, 0.5 + y * f * 0.3 * k}; }
        double[] rot(double x, double y, double z, double a, double b) { double x1 = x * cos(a) + z * sin(a), z1 = -x * sin(a) + z * cos(a); double y1 = y * cos(b) - z1 * sin(b), z2 = y * sin(b) + z1 * cos(b); return new double[]{x1, y1, z2}; }
        public void draw(Gfx g, double t) {
            String v = V;
            if (v.equals("tesseract")) { double[][] PV = new double[16][3]; for (int i = 0; i < 16; i++) { double x = (i & 1) * 2 - 1, y = ((i >> 1) & 1) * 2 - 1, z = ((i >> 2) & 1) * 2 - 1, w = ((i >> 3) & 1) * 2 - 1; double c = cos(t * 0.7), sn = sin(t * 0.7); double nx = x * c - w * sn, nw = x * sn + w * c; double f4 = 2.2 / (2.2 - nw * 0.6); double[] R = rot(nx * f4, y * f4, z * f4, t * 0.5, t * 0.35); double[] p = proj(R[0], R[1], R[2], 0.5); PV[i] = new double[]{p[0], p[1], R[2]}; }
                for (int i = 0; i < 16; i++) for (int b = 0; b < 4; b++) { int j = i ^ (1 << b); if (j > i) g.line(PV[i][0], PV[i][1], PV[j][0], PV[j][1], 0.005, AC(b), 0.9); } for (double[] p : PV) g.circle(p[0], p[1], 0.01, WHITE); return; }
            if (v.equals("rubik")) { java.util.List<double[]> faces = new ArrayList<>(); for (int ax = 0; ax < 3; ax++) for (int sg = -1; sg <= 1; sg += 2) for (int i = 0; i < 3; i++) for (int j = 0; j < 3; j++) { double[] cc = new double[3]; cc[ax] = sg * 1.5; int u = (ax + 1) % 3, w = (ax + 2) % 3; cc[u] = i - 1; cc[w] = j - 1; double[] f = new double[9 + 3]; double zc = 0; double[][] dd = {{-.45, -.45}, {.45, -.45}, {.45, .45}, {-.45, .45}};
                    for (int q = 0; q < 4; q++) { double[] qq = cc.clone(); qq[u] += dd[q][0]; qq[w] += dd[q][1]; double[] R = rot(qq[0], qq[1], qq[2], t * 0.7, 0.5); double[] p = proj(R[0], R[1], R[2], 0.62); f[2 * q] = p[0]; f[2 * q + 1] = p[1]; zc += R[2] / 4; } f[8] = zc; f[9] = ax; f[10] = sg; faces.add(f); }
                faces.sort((p, q) -> Double.compare(q[8], p[8])); for (double[] f : faces) { int ax = (int) f[9]; Color col = ax != 2 ? AC(ax * 2 + (f[10] > 0 ? 1 : 0)) : (f[10] > 0 ? WHITE : c(240, 200, 40)); g.poly(new double[]{f[0], f[1], f[2], f[3], f[4], f[5], f[6], f[7]}, col, 1); for (int q = 0; q < 4; q++) g.line(f[2 * q], f[2 * q + 1], f[2 * ((q + 1) % 4)], f[2 * ((q + 1) % 4) + 1], 0.004, c(10, 10, 14)); } return; }
            if (v.equals("heart3d")) { Random r = new Random(4); java.util.List<double[]> ps = new ArrayList<>(); for (int i = 0; i < 420; i++) { double u = r.nextDouble() * 6.2832, k = Math.pow(r.nextDouble(), 0.3), x = 16 * Math.pow(sin(u), 3) / 17, y = -(13 * cos(u) - 5 * cos(2 * u) - 2 * cos(3 * u) - cos(4 * u)) / 17, w = r.nextDouble() * 3.1416 - 1.5708, z = 0.5 * cos(w) * (1 - abs(x) * 0.5) * (r.nextDouble() * 2 - 1); double[] R = rot(x * k, y * k, z * k, t * 0.9, 0.15); double[] p = proj(R[0], R[1], R[2], 1.15); ps.add(new double[]{R[2], p[0], p[1], i}); }
                ps.sort((p, q) -> Double.compare(p[0], q[0])); for (double[] p : ps) g.circle(p[1], p[2], 0.008 + 0.004 * (1 - p[0] / 2), mix(AC((int) p[3]), WHITE, 0.5 - p[0] * 0.2), 0.9); return; }
            if (v.equals("torus")) { for (int i = 0; i < 30; i++) for (int j = 0; j < 12; j++) { double a = i / 30.0 * 6.2832, b = j / 12.0 * 6.2832; double[] R = rot((1 + 0.4 * cos(b)) * cos(a), 0.4 * sin(b), (1 + 0.4 * cos(b)) * sin(a), t * 0.5, t * 0.8); double[] p = proj(R[0], R[1], R[2], 0.95); g.circle(p[0], p[1], 0.007, mix(A[0], AC(1), j / 12.0), 0.5 + 0.5 * (1 - R[2] / 2.0) / 1.5); } return; }
            double[][] PV = new double[8][]; for (int i = 0; i < 8; i++) PV[i] = rot((i & 1) * 2 - 1, ((i >> 1) & 1) * 2 - 1, ((i >> 2) & 1) * 2 - 1, t * 0.8, t * 0.5);
            for (int i = 0; i < 8; i++) for (int b = 0; b < 3; b++) { int j = i ^ (1 << b); if (j > i) { double[] a = proj(PV[i][0], PV[i][1], PV[i][2], 1), cc = proj(PV[j][0], PV[j][1], PV[j][2], 1); g.line(a[0], a[1], cc[0], cc[1], 0.007, AC(b), 1); } }
            for (double[] p : PV) { double[] q = proj(p[0], p[1], p[2], 1); g.glow(q[0], q[1], 0.06, A[0], 0.8); }
        }
    }

    static Scene make(String n) {
        switch (n) {
            case "Cube": return new Cube();
            default: return null;
        }
    }
    // project parameters, taken from the project's own palette / title
    static final String PROJECT = "Image-Filter-Studio", SCENE = "Cube";
    public static void main(String[] args) throws Exception {
        NAME = "Image Filter Studio"; V = "torus"; SEED = 69757L; BG = hex("1e1b4b"); A = new Color[]{hex("4f46e5"), hex("3730a3"), hex("e11d48"), hex("312e81")};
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
