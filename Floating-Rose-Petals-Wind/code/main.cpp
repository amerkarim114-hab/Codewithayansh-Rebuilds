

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
//  Floating-Rose-Petals-Wind
//  Rose Petals In Wind
//  The same emitter and the same forces (gravity, drag, wind) integrated frame by frame.
//  نسخة ++C من نظام الجزيئات: نفس نمط الانطلاق ونفس قوى الجذب والاحتكاك، مع ألوان حقيقية.
//
//  Native C++ twin of the web project: Floating-Rose-Petals-Wind/index.html
//  Build:  g++ -std=c++17 -O2 main.cpp -o floating-rose-petals-wind
//  Run:    ./floating-rose-petals-wind           (animated)
//          ./floating-rose-petals-wind --once    (single frame, no animation)
//  Amer Karim  -  https://eng-amer-karim.vercel.app
// ============================================================

// ---- particle system: same spawn pattern and same forces as the web canvas ----
struct Particle { double x, y, vx, vy, life, maxlife; int r, g, b; char ch; };

static const int    COUNT   = 160;
static const double GRAVITY = 0.006;
static const double DRAG    = 0.996;
static const double WIND    = 0.004;
static const int    W = 80, H = 34;

// spawn() reproduces the emitter the page uses
static void spawn(Particle& p, std::mt19937& rng, bool initial) {
  std::uniform_real_distribution<double> u(0.0, 1.0);
  p.ch = '%';
    p.x = u(rng)*W; p.y = initial ? u(rng)*H : -2;
  p.vx = 0.06*std::sin(u(rng)*6.28); p.vy = 0.10 + u(rng)*0.10;
  p.life = p.maxlife = 800;
  p.r=240+u(rng)*15; p.g=(int)(110+u(rng)*90); p.b=(int)(150+u(rng)*80);
  p.maxlife = p.life;
}

int main(int argc, char** argv) {
  bool once = argc > 1 && std::strcmp(argv[1], "--once") == 0;
  std::mt19937 rng(20260515u);
  std::vector<Particle> ps(COUNT);
  for (auto& p : ps) spawn(p, rng, true);
  term::Guard guard;
  if (!once) term::clear();
  const int frames = once ? 1 : 100000;
  for (int f = 0; f < frames; ++f) {
    Canvas c(W, H);
    for (auto& p : ps) {
      p.vy += GRAVITY;
      p.vx += WIND;
      p.vx *= DRAG; p.vy *= DRAG;
      p.x  += p.vx; p.y  += p.vy;
      p.life -= 1.0;
      if (p.life <= 0 || p.y > H + 4 || p.x < -6 || p.x > W + 6) spawn(p, rng, false);
      double a = p.maxlife > 0 ? clamp01(p.life / p.maxlife) : 1.0;
      c.put((int)std::lround(p.x), (int)std::lround(p.y), p.ch,
            lerp8(10, p.r, a), lerp8(10, p.g, a), lerp8(10, p.b, a));
    }
    if (!once) term::home();
    std::printf("  \033[1mFloating-Rose-Petals-Wind\033[0m  -  160 particles%s\n", once ? "" : "   (Ctrl+C to stop)");
    c.draw();
    if (once) break;
    term::sleep_ms(33);
  }
  return 0;
}
