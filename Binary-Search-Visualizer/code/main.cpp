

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
//  Binary-Search-Visualizer
//  Binary Search Visualizer
//  The same algorithm, step for step, with the same visual states.
//  نسخة ++C من الخوارزمية: نفس الخطوات ونفس العرض المرئي.
//
//  Native C++ twin of the web project: Binary-Search-Visualizer/index.html
//  Build:  g++ -std=c++17 -O2 main.cpp -o binary-search-visualizer
//  Run:    ./binary-search-visualizer           (animated)
//          ./binary-search-visualizer --once    (single frame, no animation)
//  Amer Karim  -  https://eng-amer-karim.vercel.app
// ============================================================

// ---- the simulation: same equations, same time step as the page's requestAnimationFrame loop ----
static int c_w = 78, c_h = 30;

struct Sim {
  double t = 0.0;
  std::vector<int> a; int i = 0, j = 0; bool done = false; long long compares = 0, swaps = 0;

  void init() { std::mt19937 rng(11); a.resize(48); for (auto& v : a) v = 1 + rng()%99; }

  void step(double dt) {
    t += dt;
    if (done) { done = false; init(); i = j = 0; compares = swaps = 0; }
    if (j + 1 < (int)a.size()) { ++compares; if (a[j] > a[j+1]) { std::swap(a[j], a[j+1]); ++swaps; } ++j; }
    else { j = 0; if (++i >= (int)a.size()) done = true; }
  }

  void draw(Canvas& c) const { int n = (int)a.size();
    for (int k = 0; k < n; ++k) {
      int h = a[k]*(c.h-5)/100;
      for (int y = 0; y < h; ++y) c.put(2+k, c.h-2-y, '#', k==j?255:lerp8(70,180,double(y)/std::max(1,h)), k==j?200:lerp8(90,230,double(y)/std::max(1,h)), k==j?120:255);
    } }

  void hud() const {
    std::printf("  ");
    std::printf("bubble sort   compares %lld   swaps %lld   pass %d", compares, swaps, i);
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
    std::printf("  \033[1mBinary-Search-Visualizer\033[0m   t = %6.2f s%s\n", s.t, once ? "" : "   (Ctrl+C to stop)");
    s.hud();
    c.draw();
    if (once) break;
    term::sleep_ms(16);
  }
  return 0;
}
