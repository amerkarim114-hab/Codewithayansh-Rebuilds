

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
//  Send-Button-Reimagined
//  Send Button Reimagined
//  The same component and the same hover/focus animation, redrawn in the terminal.
//  نسخة ++C من الواجهة: نفس العنصر ونفس التأثير الحركي بألوان الطرفية.
//
//  Native C++ twin of the web project: Send-Button-Reimagined/index.html
//  Build:  g++ -std=c++17 -O2 main.cpp -o send-button-reimagined
//  Run:    ./send-button-reimagined           (animated)
//          ./send-button-reimagined --once    (single frame, no animation)
//  Amer Karim  -  https://eng-amer-karim.vercel.app
// ============================================================

// ---- the component, redrawn in the terminal with the same palette and the same interaction ----
int main(int argc, char** argv) {
  bool once = argc > 1 && std::strcmp(argv[1], "--once") == 0;
  const int W = 70, H = 26;
  term::Guard guard;
  if (!once) term::clear();
  const int frames = once ? 1 : 100000;
  for (int f = 0; f < frames; ++f) {
    double t = f / 60.0;
    double focus = 0.5 + 0.5*std::sin(t*2.0);      // the hover / focus pulse the page animates
    Canvas c(W, H);
int cx = W/2, cy = H/2;
    const char* label = "Send Button Reimagined";
    int lw = (int)std::strlen(label);
    for (int x = cx-lw/2-4; x <= cx+lw/2+4; ++x) { c.put(x, cy-1, '-', lerp8(60,150,focus), lerp8(70,220,focus), lerp8(100,255,focus)); c.put(x, cy+1, '-', lerp8(60,150,focus), lerp8(70,220,focus), lerp8(100,255,focus)); }
    for (int y = cy-1; y <= cy+1; ++y) { c.put(cx-lw/2-4, y, '|', 90, 120, 150); c.put(cx+lw/2+4, y, '|', 90, 120, 150); }
    for (int k = 0; k < lw; ++k) c.put(cx-lw/2+k, cy, label[k], 255, 255, 255);
    for (int i = 0; i < 26; ++i) { double a = i*6.2831853/26.0; c.put((int)(cx+std::cos(a)*(lw+8)*focus), (int)(cy+std::sin(a)*3*focus), '.', 120, 200, 255); }

    if (!once) term::home();
    std::printf("  \033[1mSend-Button-Reimagined\033[0m   %s%s\n\n", "Send Button Reimagined", once ? "" : "   (Ctrl+C to stop)");
    c.draw();
    if (once) break;
    term::sleep_ms(40);
  }
  return 0;
}
