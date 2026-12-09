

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
//  World-Clock-Meeting-Planner
//  World Clock and Meeting Planner
//  The same hand angles and digit maths, driven by the local system clock.
//  نسخة ++C من الساعة: نفس حساب الزوايا والأرقام من وقت الجهاز.
//
//  Native C++ twin of the web project: World-Clock-Meeting-Planner/index.html
//  Build:  g++ -std=c++17 -O2 main.cpp -o world-clock-meeting-planner
//  Run:    ./world-clock-meeting-planner           (animated)
//          ./world-clock-meeting-planner --once    (single frame, no animation)
//  Amer Karim  -  https://eng-amer-karim.vercel.app
// ============================================================

// ---- the clock face, drawn from the local time the same way the page does ----
int main(int argc, char** argv) {
  bool once = argc > 1 && std::strcmp(argv[1], "--once") == 0;
  const int W = 74, H = 30;
  term::Guard guard;
  if (!once) term::clear();
  const int frames = once ? 1 : 100000;
  for (int f = 0; f < frames; ++f) {
    std::time_t now = std::time(nullptr);
    std::tm lt{}; 
#if defined(_WIN32)
    localtime_s(&lt, &now);
#else
    localtime_r(&now, &lt);
#endif
    double sec = lt.tm_sec, min = lt.tm_min + sec/60.0, hr = (lt.tm_hour%12) + min/60.0;
    Canvas c(W, H);
double cx = W/2.0, cy = H/2.0, R = 11.0;
    for (int i = 0; i < 60; ++i) { double a = i*6.2831853/60.0;
      c.put((int)std::lround(cx + std::sin(a)*R*1.9), (int)std::lround(cy - std::cos(a)*R*0.95), i%5 ? '.' : 'o', 90, 110, 130); }
    auto hand = [&](double ang, double len, char ch, int r, int g, int b){
      for (double t = 0; t < len; t += 0.2) c.put((int)std::lround(cx + std::sin(ang)*t*1.9), (int)std::lround(cy - std::cos(ang)*t*0.95), ch, r, g, b); };
    hand(hr*6.2831853/12.0, R*0.5, 'H', 255, 220, 140);
    hand(min*6.2831853/60.0, R*0.75, 'M', 150, 210, 255);
    hand(sec*6.2831853/60.0, R*0.9, 'S', 255, 120, 150);
    c.put((int)cx, (int)cy, '+', 255, 255, 255);
    if (!once) term::home();
    std::printf("  \033[1mWorld-Clock-Meeting-Planner\033[0m   %02d:%02d:%02d%s\n\n", lt.tm_hour, lt.tm_min, lt.tm_sec, once ? "" : "   (Ctrl+C to stop)");
    c.draw();
    if (once) break;
    term::sleep_ms(200);
  }
  return 0;
}
