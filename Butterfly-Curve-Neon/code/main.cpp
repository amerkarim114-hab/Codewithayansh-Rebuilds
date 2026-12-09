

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
//  Butterfly-Curve-Neon
//  Butterfly Curve with Neon Trails
//  The same parametric equations and the same colour ramp, drawn in the terminal.
//  نسخة ++C من نفس المنحنى: نفس المعادلات الرياضية ونفس تدرّج الألوان، مرسومة في الطرفية.
//
//  Native C++ twin of the web project: Butterfly-Curve-Neon/index.html
//  Build:  g++ -std=c++17 -O2 main.cpp -o butterfly-curve-neon
//  Run:    ./butterfly-curve-neon           (animated)
//          ./butterfly-curve-neon --once    (single frame, no animation)
//  Amer Karim  -  https://eng-amer-karim.vercel.app
// ============================================================

// ---- the curve, ported from the project's canvas code ----
struct Curve {
  static constexpr int SAMPLES = 900;
  static constexpr const char* NAME = "Butterfly-Curve-Neon";
  // t in [0,1] -> point in math space (y up). Same equations the web page draws.
  static void point(double t, double& x, double& y){
    double th = 12.0*6.28318530718*t;
    double r = std::exp(std::cos(th)) - 2*std::cos(4*th) + std::pow(std::sin(th/12.0),5);
    x = r*std::sin(th)/3.0; y = r*std::cos(th)/3.0;
  }
};

int main(int argc, char** argv){
  bool once = argc > 1 && std::strcmp(argv[1], "--once") == 0;
  const int W = 78, H = 34;
  term::Guard guard;
  if (!once) term::clear();
  double phase = 0.0;
  const int frames = once ? 1 : 900;
  for (int f = 0; f < frames; ++f) {
    std::vector<std::pair<double,double>> pts(Curve::SAMPLES + 1);
    double minx = 1e9, maxx = -1e9, miny = 1e9, maxy = -1e9;
    for (int i = 0; i <= Curve::SAMPLES; ++i) {
      double t = double(i) / Curve::SAMPLES, x, y;
      Curve::point(t, x, y);
      pts[i] = {x, y};
      minx = std::min(minx, x); maxx = std::max(maxx, x);
      miny = std::min(miny, y); maxy = std::max(maxy, y);
    }
    double cx = (minx + maxx) / 2, cy = (miny + maxy) / 2;
    double sx = (maxx - minx) / 2 + 1e-9, sy = (maxy - miny) / 2 + 1e-9;
    double scale = 0.90 * std::min((W / 2.0) / sx, (H / 2.0) / sy);
    auto to_px = [&](double x, double y, int& px, int& py) {
      px = (int)std::lround(W / 2.0 + (x - cx) * scale);
      py = (int)std::lround(H / 2.0 - (y - cy) * scale);
    };
    Canvas c(W, H);
    for (int i = 1; i <= Curve::SAMPLES; ++i) {
      int x0, y0, x1, y1;
      to_px(pts[i-1].first, pts[i-1].second, x0, y0);
      to_px(pts[i].first,   pts[i].second,   x1, y1);
      double t = double(i) / Curve::SAMPLES;
      double a = 0.5 + 0.5 * std::sin(6.2831853 * (t * 1 - phase));
      c.line(x0, y0, x1, y1, '#',
             lerp8(120, 255, a), lerp8(200, 160, a), lerp8(255, 80, a), 1);
    }
    if (!once) term::home();
    std::printf("  \033[1m%s\033[0m  -  %d samples%s\n", Curve::NAME, Curve::SAMPLES,
                once ? "" : "   (Ctrl+C to stop)");
    c.draw();
    if (once) break;
    phase += 0.012;
    term::sleep_ms(33);
  }
  return 0;
}
