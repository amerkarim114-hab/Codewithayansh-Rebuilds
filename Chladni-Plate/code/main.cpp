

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
//  Chladni-Plate
//  WAVE — Chladni figures, plate frequency and solver · Amer Karim
//  The same equations integrated with the same 1/60 s time step as the page loop.
//  نسخة ++C من المحاكاة: نفس المعادلات ونفس خطوة الزمن 1/60 ثانية.
//
//  Native C++ twin of the web project: Chladni-Plate/index.html
//  Build:  g++ -std=c++17 -O2 main.cpp -o chladni-plate
//  Run:    ./chladni-plate           (animated)
//          ./chladni-plate --once    (single frame, no animation)
//  Amer Karim  -  https://eng-amer-karim.vercel.app
// ============================================================

// ---- the simulation: same equations, same time step as the page's requestAnimationFrame loop ----
static int c_w = 78, c_h = 30;

struct Sim {
  double t = 0.0;
  double k1 = 0.9, k2 = 1.05, w1 = 3.0, w2 = 3.4, A = 1.0;

  void init() {  }

  void step(double dt) {
    t += dt;
    // nothing to integrate: the interference pattern is a function of time
  }

  void draw(Canvas& c) const { for (int x = 0; x < c.w; ++x) {
      double xx = x*0.14;
      double y1 = A*std::sin(k1*xx - w1*t), y2 = A*std::sin(k2*xx - w2*t);
      double ys = y1 + y2;
      int py = (int)std::lround(c.h/2 - ys*5.0);
      c.put(x, py, '*', lerp8(90,255,clamp01((ys+2)/4.0)), lerp8(120,220,clamp01((ys+2)/4.0)), 255);
      c.put(x, (int)std::lround(c.h/2 - y1*5.0), '.', 70, 90, 120);
      c.put(x, (int)std::lround(c.h/2 - y2*5.0), '.', 70, 90, 120);
    } }

  void hud() const {
    std::printf("  ");
    std::printf("two waves, k = %.2f and %.2f, beat period %.2f s", k1, k2, 6.2831853/std::fabs(w1-w2));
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
    std::printf("  \033[1mChladni-Plate\033[0m   t = %6.2f s%s\n", s.t, once ? "" : "   (Ctrl+C to stop)");
    s.hud();
    c.draw();
    if (once) break;
    term::sleep_ms(16);
  }
  return 0;
}
