import java.util.*;
// Elementary-Cellular-Automata  -  native Java (Swing/Java2D) version.  Build: javac Main.java && java Main     (java Main --png out.png 4  saves a frame)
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
    static class Life implements Scene {
        Random r = new Random(SEED); int GW = 48, GH = 27; int[][] cells = new int[GH][GW]; int step = 0; int[] ant = {24, 13, 0}; double[] arr = new double[30];
        Life() { for (int y = 0; y < GH; y++) for (int x = 0; x < GW; x++) cells[y][x] = r.nextDouble() < 0.3 ? 1 : 0; for (int i = 0; i < 30; i++) arr[i] = r.nextDouble(); }
        void hanoi(int k, int a, int b, int c, java.util.List<int[]> m) { if (k == 0) return; hanoi(k - 1, a, c, b, m); m.add(new int[]{a, b}); hanoi(k - 1, c, b, a, m); }
        public void draw(Gfx g, double t) {
            String v = V; int n = (int) (t * 14); double cw = 1.6 / GW;
            if (v.equals("sort")) { double[] a = arr.clone(); java.util.List<double[]> steps = new ArrayList<>(); java.util.List<Integer> idx = new ArrayList<>();
                for (int i = 0; i < a.length; i++) for (int j = 0; j < a.length - i - 1; j++) if (a[j] > a[j + 1]) { double tmp = a[j]; a[j] = a[j + 1]; a[j + 1] = tmp; steps.add(a.clone()); idx.add(j); }
                double[] cur = steps.isEmpty() ? a : steps.get(Math.min(n, steps.size() - 1)); int hi = idx.isEmpty() ? 0 : idx.get(Math.min(n, steps.size() - 1));
                for (int i = 0; i < cur.length; i++) g.rect(0.1 + i * 0.047, 0.92 - cur[i] * 0.75, 0.04, cur[i] * 0.75, i != hi ? A[0] : AC(1)); return; }
            if (v.equals("hanoi")) { java.util.List<int[]> mv = new ArrayList<>(); hanoi(4, 0, 2, 1, mv); java.util.List<java.util.List<Integer>> pegs = new ArrayList<>(); for (int i = 0; i < 3; i++) pegs.add(new ArrayList<>()); for (int d = 4; d >= 1; d--) pegs.get(0).add(d);
                for (int i = 0; i < n % 16 && i < mv.size(); i++) { java.util.List<Integer> from = pegs.get(mv.get(i)[0]); pegs.get(mv.get(i)[1]).add(from.remove(from.size() - 1)); }
                for (int p = 0; p < 3; p++) { g.rect(0.4 + p * 0.4 - 0.01, 0.35, 0.02, 0.55, c(180, 180, 200)); for (int i = 0; i < pegs.get(p).size(); i++) { int d = pegs.get(p).get(i); g.rect(0.4 + p * 0.4 - d * 0.04, 0.84 - i * 0.1, d * 0.08, 0.08, AC(d)); } } return; }
            if (v.equals("maze")) { Random rr = new Random(3); int W2 = 15, H2 = 8; boolean[][] vis = new boolean[H2][W2]; boolean[][] wr = new boolean[H2][W2], wd = new boolean[H2][W2]; for (int y = 0; y < H2; y++) for (int x = 0; x < W2; x++) { wr[y][x] = true; wd[y][x] = true; }
                Deque<int[]> st = new ArrayDeque<>(); st.push(new int[]{0, 0}); vis[0][0] = true; java.util.List<int[]> order = new ArrayList<>(); int[][] dirs = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
                while (!st.isEmpty()) { int[] cur = st.peek(); java.util.List<int[]> nb = new ArrayList<>(); for (int[] d : dirs) { int nx = cur[0] + d[0], ny = cur[1] + d[1]; if (nx >= 0 && nx < W2 && ny >= 0 && ny < H2 && !vis[ny][nx]) nb.add(new int[]{nx, ny, d[0], d[1]}); } if (nb.isEmpty()) { st.pop(); continue; }
                    int[] q = nb.get(rr.nextInt(nb.size())); vis[q[1]][q[0]] = true; order.add(new int[]{q[0], q[1]}); if (q[2] == 1) wr[cur[1]][cur[0]] = false; else if (q[2] == -1) wr[q[1]][q[0]] = false; else if (q[3] == 1) wd[cur[1]][cur[0]] = false; else wd[q[1]][q[0]] = false; st.push(new int[]{q[0], q[1]}); }
                int k = Math.min(n * 2, order.size()); double cs = 0.09; g.rect(0.11, 0.11, cs - 0.02, cs - 0.02, A[0], 0.55);
                for (int i = 0; i < k; i++) { int x = order.get(i)[0], y = order.get(i)[1]; g.rect(0.1 + x * cs + 0.01, 0.1 + y * cs + 0.01, cs - 0.02, cs - 0.02, mix(A[0], AC(1), (x + y) / 22.0), 0.55); }
                for (int y = 0; y < H2; y++) for (int x = 0; x < W2; x++) { if (wr[y][x]) g.line(0.1 + (x + 1) * cs, 0.1 + y * cs, 0.1 + (x + 1) * cs, 0.1 + (y + 1) * cs, 0.004, c(230, 230, 240)); if (wd[y][x]) g.line(0.1 + x * cs, 0.1 + (y + 1) * cs, 0.1 + (x + 1) * cs, 0.1 + (y + 1) * cs, 0.004, c(230, 230, 240)); } if (k >= order.size()) { int[] pr = new int[W2 * H2]; Arrays.fill(pr, -1); pr[0] = 0; java.util.List<Integer> qu = new ArrayList<>(); qu.add(0); for (int h = 0; h < qu.size(); h++) { int cx = qu.get(h) % W2, cy = qu.get(h) / W2; int[][] nx = {{1, 0, 0}, {-1, 0, 1}, {0, 1, 2}, {0, -1, 3}}; for (int[] d : nx) { int ax = cx + d[0], ay = cy + d[1]; if (ax < 0 || ax >= W2 || ay < 0 || ay >= H2 || pr[ay * W2 + ax] >= 0) continue; boolean open = d[2] == 0 ? !wr[cy][cx] : d[2] == 1 ? !wr[ay][ax] : d[2] == 2 ? !wd[cy][cx] : !wd[ay][ax]; if (open) { pr[ay * W2 + ax] = cy * W2 + cx; qu.add(ay * W2 + ax); } } } java.util.List<Integer> path = new ArrayList<>(); int cur2 = (H2 - 1) * W2 + W2 - 1; while (cur2 != 0) { path.add(0, cur2); cur2 = pr[cur2]; } path.add(0, 0); int m = Math.min(path.size(), (int) (t * 14 - order.size() / 2.0)); for (int i2 = 1; i2 < m; i2++) { int a = path.get(i2 - 1), b = path.get(i2); g.line(0.1 + (a % W2 + .5) * cs, 0.1 + (a / W2 + .5) * cs, 0.1 + (b % W2 + .5) * cs, 0.1 + (b / W2 + .5) * cs, 0.012, AC(2), 0.95); } if (m > 0) { int a = path.get(m - 1); g.glow(0.1 + (a % W2 + .5) * cs, 0.1 + (a / W2 + .5) * cs, 0.05, AC(2), 0.9); } } return; }
            if (v.equals("life")) { while (step < n) { int[][] nw = new int[GH][GW]; for (int y = 0; y < GH; y++) for (int x = 0; x < GW; x++) { int k = -cells[y][x]; for (int dx = -1; dx <= 1; dx++) for (int dy = -1; dy <= 1; dy++) k += cells[(y + dy + GH) % GH][(x + dx + GW) % GW]; nw[y][x] = (k == 3 || (cells[y][x] == 1 && k == 2)) ? 1 : 0; } cells = nw; step++; } }
            else if (v.equals("rule")) { if (step == 0) { cells = new int[GH][GW]; cells[0][GW / 2] = 1; } while (step < Math.min(n, GH - 1)) { int y = step; for (int x = 0; x < GW; x++) { int l = cells[y][(x - 1 + GW) % GW], c0 = cells[y][x], rr = cells[y][(x + 1) % GW]; cells[y + 1][x] = (30 >> (l * 4 + c0 * 2 + rr)) & 1; } step++; } }
            else if (v.equals("ant")) { if (step == 0) cells = new int[GH][GW]; while (step < n * 12) { int x = ant[0], y = ant[1], d = ant[2], on = cells[y][x]; d = (d + (on == 0 ? 1 : 3)) % 4; cells[y][x] = 1 - on; int[] dxs = {1, 0, -1, 0}, dys = {0, 1, 0, -1}; ant = new int[]{(x + dxs[d] + GW) % GW, (y + dys[d] + GH) % GH, d}; step++; } }
            else if (v.equals("sand")) { if (step == 0) cells = new int[GH][GW]; while (step < n) { cells[0][24 + (int) (sin(step * 0.7) * 3)] = 1; step++; for (int y = GH - 2; y >= 0; y--) for (int x = 0; x < GW; x++) { if (cells[y][x] == 1 && cells[y + 1][x] == 0) { cells[y][x] = 0; cells[y + 1][x] = 1; } else if (cells[y][x] == 1 && x > 0 && x < GW - 1) { int d = (x + y) % 2 == 1 ? 1 : -1; if (cells[y + 1][x + d] == 0) { cells[y][x] = 0; cells[y + 1][x + d] = 1; } } } } }
            else { for (int y = 0; y < 9; y++) for (int x = 0; x < 9; x++) { boolean on = (x * 9 + y) < t * 9; g.rect(0.42 + x * 0.085, 0.1 + y * 0.088, 0.078, 0.08, on ? mix(c(50, 54, 76), AC(x + y), 0.5) : c(36, 40, 60)); if (on) g.text("" + (x * y) % 5, 0.425 + x * 0.085 + 0.02, 0.1 + y * 0.088 + 0.01, 0.07, WHITE); } return; }
            for (int y = 0; y < GH; y++) for (int x = 0; x < GW; x++) if (cells[y][x] == 1) g.rect(x * cw + 0.004, y * cw + 0.004 + 0.07, cw - 0.008, cw - 0.008, mix(A[0], AC(1), y / (double) GH));
            if (v.equals("ant")) g.circle((ant[0] + .5) * cw, (ant[1] + .5) * cw + 0.07, 0.015, WHITE);
        }
    }

    static Scene make(String n) {
        switch (n) {
            case "Life": return new Life();
            default: return null;
        }
    }
    // project parameters, taken from the project's own palette / title
    static final String PROJECT = "Elementary-Cellular-Automata", SCENE = "Life";
    public static void main(String[] args) throws Exception {
        NAME = "Elementary Cellular Automata"; V = "rule"; SEED = 83918L; BG = hex("1e1b4b"); A = new Color[]{hex("4f46e5"), hex("3730a3"), hex("e11d48"), hex("312e81")};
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
