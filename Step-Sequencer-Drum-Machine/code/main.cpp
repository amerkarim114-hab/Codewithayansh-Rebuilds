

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
//  Step-Sequencer-Drum-Machine
//  Step Sequencer Drum Machine
//  The same dataset and the same scaling, charted in the terminal.
//  نسخة ++C من الرسم البياني: نفس الأرقام ونفس المقاييس.
//
//  Native C++ twin of the web project: Step-Sequencer-Drum-Machine/index.html
//  Build:  g++ -std=c++17 -O2 main.cpp -o step-sequencer-drum-machine
//  Run:    ./step-sequencer-drum-machine           (animated)
//          ./step-sequencer-drum-machine --once    (single frame, no animation)
//  Amer Karim  -  https://eng-amer-karim.vercel.app
// ============================================================

// ---- the chart, drawn with the same numbers and the same scaling as the page ----
int main(int argc, char** argv) {
  bool once = argc > 1 && std::strcmp(argv[1], "--once") == 0;
  const int W = 76, H = 26;
  std::vector<std::pair<std::string,double>> data = { {"Jan",42},{"Feb",58},{"Mar",51},{"Apr",73},{"May",66},{"Jun",89},{"Jul",95},{"Aug",81} };
  term::Guard guard;
  if (!once) term::clear();
  const int frames = once ? 1 : 60;
  for (int f = 0; f < frames; ++f) {
    double grow = once ? 1.0 : (0.5 - 0.5*std::cos(3.14159265*f/60.0));
    double vmax = 1e-9;
    for (auto& d : data) vmax = std::max(vmax, d.second);
    Canvas c(W, H);
int n = (int)data.size(); double bw = (W - 6.0)/n;
    for (int i = 0; i < n; ++i) {
      int h = (int)std::lround(data[i].second/vmax*(H-6)*grow);
      for (int y = 0; y < h; ++y)
        for (int x = 0; x < (int)bw-1; ++x)
          c.put(3 + (int)(i*bw) + x, H-3-y, '#', lerp8(60,120,double(y)/std::max(1,h)), lerp8(90,200,double(y)/std::max(1,h)), lerp8(140,255,double(y)/std::max(1,h)));
    }
    for (int x = 2; x < W-2; ++x) c.put(x, H-2, '_', 60, 80, 95);
    for (int y = 0; y < H-4; ++y) c.put(2, y, '|', 60, 80, 95);
    if (!once) term::home();
    std::printf("  \033[1mStep-Sequencer-Drum-Machine\033[0m   %s\n\n", "Step Sequencer Drum Machine");
    c.draw();
    if (once) break;
    term::sleep_ms(30);
  }
  return 0;
}
