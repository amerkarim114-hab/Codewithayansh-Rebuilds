

#include <cstdio>
#include <cstdlib>
#include <cmath>
#include <cstring>
#include <string>
#include <vector>
#include <array>
#include <algorithm>
#include <random>
#include <chrono>
#include <thread>
#include <sstream>
#include <iomanip>
#include <iostream>

// ---------- terminal helpers (ANSI true colour + cursor control) ----------
namespace term {
  const char* ESC = "\033[";
  inline void hide()      { std::fputs("\033[?25l", stdout); }
  inline void show()      { std::fputs("\033[?25h", stdout); }
  inline void home()      { std::fputs("\033[H", stdout); }
  inline void clear()     { std::fputs("\033[2J\033[H", stdout); }
  inline void fg(int r,int g,int b){ std::printf("\033[38;2;%d;%d;%dm", r&255, g&255, b&255); }
  inline void bg(int r,int g,int b){ std::printf("\033[48;2;%d;%d;%dm", r&255, g&255, b&255); }
  inline void reset()     { std::fputs("\033[0m", stdout); }
  inline void frame_end() { std::fflush(stdout); }
  inline void sleep_ms(int ms){ std::this_thread::sleep_for(std::chrono::milliseconds(ms)); }
  struct Guard { Guard(){ hide(); } ~Guard(){ show(); reset(); } };
}

// ---------- small canvas used by the drawing projects ----------
struct Canvas {
  int w, h;
  std::vector<char> ch;
  std::vector<std::array<unsigned char,3>> col;
  Canvas(int W,int H): w(W), h(H), ch(size_t(W)*H,' '), col(size_t(W)*H, {0,0,0}) {}
  bool inside(int x,int y) const { return x>=0 && y>=0 && x<w && y<h; }
  void put(int x,int y,char c,int r,int g,int b){
    if(!inside(x,y)) return;
    size_t i=size_t(y)*w+x; ch[i]=c; col[i]={ (unsigned char)r,(unsigned char)g,(unsigned char)b };
  }
  void line(double x0,double y0,double x1,double y1,char c,int r,int g,int b,int steps=0){
    if(!steps) steps=(int)(std::max(std::fabs(x1-x0),std::fabs(y1-y0))*2)+1;
    for(int i=0;i<=steps;i++){ double t=double(i)/steps;
      put((int)std::lround(x0+(x1-x0)*t),(int)std::lround(y0+(y1-y0)*t),c,r,g,b); }
  }
  void draw() const {
    std::string out; out.reserve(size_t(w)*h*12);
    int pr=-1,pg=-1,pb=-1;
    for(int y=0;y<h;y++){
      for(int x=0;x<w;x++){
        size_t i=size_t(y)*w+x;
        if(ch[i]==' '){ if(pr!=-1){ out+="\033[0m"; pr=-1; } out+=' '; continue; }
        auto c=col[i];
        if(c[0]!=pr||c[1]!=pg||c[2]!=pb){ char buf[32]; std::snprintf(buf,sizeof buf,"\033[38;2;%d;%d;%dm",c[0],c[1],c[2]); out+=buf; pr=c[0]; pg=c[1]; pb=c[2]; }
        out+=ch[i];
      }
      out+="\033[0m\n"; pr=-1;
    }
    std::fputs(out.c_str(), stdout);
  }
};

static inline double clamp01(double v){ return v<0?0:(v>1?1:v); }
static inline int lerp8(int a,int b,double t){ return (int)std::lround(a+(b-a)*clamp01(t)); }

// ============================================================
//  Double-Pendulum
//  CHAOS — the double pendulum · Amer Karim
//  The same equations integrated with the same 1/60 s time step as the page loop.
//  نسخة ++C من المحاكاة: نفس المعادلات ونفس خطوة الزمن 1/60 ثانية.
//
//  Native C++ twin of the web project: Double-Pendulum/index.html
//  Build:  g++ -std=c++17 -O2 main.cpp -o double-pendulum
//  Run:    ./double-pendulum           (animated)
//          ./double-pendulum --once    (single frame, no animation)
//  Amer Karim  -  https://eng-amer-karim.vercel.app
// ============================================================

// ---- the simulation: same equations, same time step as the page's requestAnimationFrame loop ----
static int c_w = 78, c_h = 30;

struct Sim {
  double t = 0.0;
  double a1 = 1.9, a2 = 2.6, w1 = 0, w2 = 0, L1 = 1.0, L2 = 1.0, m1 = 1.0, m2 = 1.0, g = 9.81;

  void init() { a1 = 1.9; a2 = 2.6; w1 = 0; w2 = 0; }

  void step(double dt) {
    t += dt;
    double d = a1 - a2, den = 2*m1 + m2 - m2*std::cos(2*d);
    double a1a = (-g*(2*m1+m2)*std::sin(a1) - m2*g*std::sin(a1-2*a2) - 2*std::sin(d)*m2*(w2*w2*L2 + w1*w1*L1*std::cos(d))) / (L1*den);
    double a2a = (2*std::sin(d)*(w1*w1*L1*(m1+m2) + g*(m1+m2)*std::cos(a1) + w2*w2*L2*m2*std::cos(d))) / (L2*den);
    w1 += a1a*dt; w2 += a2a*dt; a1 += w1*dt; a2 += w2*dt;
  }

  void draw(Canvas& c) const { int cx = c.w/2, cy = 6;
    int x1 = (int)std::lround(cx + std::sin(a1)*9), y1 = (int)std::lround(cy + std::cos(a1)*9);
    int x2 = (int)std::lround(x1 + std::sin(a2)*9), y2 = (int)std::lround(y1 + std::cos(a2)*9);
    c.line(cx, cy, x1, y1, '|', 150, 180, 210, 12);
    c.line(x1, y1, x2, y2, '|', 210, 170, 255, 12);
    c.put(x1, y1, 'O', 190, 220, 255); c.put(x2, y2, 'O', 255, 170, 220);
    c.put(cx, cy, '+', 200, 200, 200); }

  void hud() const {
    std::printf("  ");
    std::printf("theta1 %7.3f   theta2 %7.3f   omega1 %7.3f   omega2 %7.3f", a1, a2, w1, w2);
    std::printf("\n");
  }
};

int main(int argc, char** argv) {
  bool once = argc > 1 && std::strcmp(argv[1], "--once") == 0;
  const int W = 78, H = 30;
  const double dt = 1.0 / 60.0;      // 60 fps, the same step the browser uses
  Sim s; s.init();
  term::Guard guard;
  if (!once) term::clear();
  const int frames = once ? 1 : 100000;
  for (int f = 0; f < frames; ++f) {
    if (!once) s.step(dt);
    Canvas c(W, H);
    s.draw(c);
    if (!once) term::home();
    std::printf("  \033[1mDouble-Pendulum\033[0m   t = %6.2f s%s\n", s.t, once ? "" : "   (Ctrl+C to stop)");
    s.hud();
    c.draw();
    if (once) break;
    term::sleep_ms(16);
  }
  return 0;
}
