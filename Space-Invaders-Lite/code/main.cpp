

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

#include <termios.h>
#include <unistd.h>
#include <deque>

// ---- keyboard: the terminal equivalent of the page's keydown listener ----
struct RawMode {
  termios old{}; bool ok = false;
  RawMode() { if (isatty(0) && tcgetattr(0, &old) == 0) { termios n = old; n.c_lflag &= ~(ICANON|ECHO); n.c_cc[VMIN] = 0; n.c_cc[VTIME] = 0; ok = (tcsetattr(0, TCSANOW, &n) == 0); } }
  ~RawMode() { if (ok) tcsetattr(0, TCSANOW, &old); }
};
static int readkey() { unsigned char ch; int n = (int)::read(0, &ch, 1); return n == 1 ? (int)ch : -1; }

// ============================================================
//  Space-Invaders-Lite
//  Space Invaders Lite
//  The same rules, playable with the keyboard.
//  نسخة ++C من اللعبة: نفس القواعد، وتُلعب فعلاً بلوحة المفاتيح.
//
//  Native C++ twin of the web project: Space-Invaders-Lite/index.html
//  Build:  g++ -std=c++17 -O2 main.cpp -o space-invaders-lite
//  Run:    ./space-invaders-lite           (animated)
//          ./space-invaders-lite --once    (single frame, no animation)
//  Amer Karim  -  https://eng-amer-karim.vercel.app
// ============================================================


// ---- Snake: same rules as the page (grow on food, die on wall or tail) ----
int main(int argc, char** argv) {
  bool once = argc > 1 && std::strcmp(argv[1], "--once") == 0;
  const int W = 40, H = 20;
  std::deque<std::pair<int,int>> body = {{10,10},{9,10},{8,10}};
  int dx = 1, dy = 0, fx = 25, fy = 10, score = 0, best = 0;
  std::mt19937 rng(4);
  RawMode raw; term::Guard guard; if (!once) term::clear();
  const int frames = once ? 120 : 100000;
  for (int f = 0; f < frames; ++f) {
    int k = readkey();
    if (k == 'q') break;
    if (k == 'w' && dy == 0) { dx = 0; dy = -1; }
    if (k == 's' && dy == 0) { dx = 0; dy = 1; }
    if (k == 'a' && dx == 0) { dx = -1; dy = 0; }
    if (k == 'd' && dx == 0) { dx = 1; dy = 0; }
    if (k < 0) {
      if (body.front().first < fx && dx >= 0) { dx = 1; dy = 0; }
      else if (body.front().first > fx && dx <= 0) { dx = -1; dy = 0; }
      else if (body.front().second < fy) { dx = 0; dy = 1; }
      else if (body.front().second > fy) { dx = 0; dy = -1; }
    }
    auto head = body.front();
    int nx = head.first + dx, ny = head.second + dy;
    bool dead = nx < 0 || ny < 0 || nx >= W || ny >= H;
    for (auto& p : body) if (p.first == nx && p.second == ny) dead = true;
    if (dead) { best = std::max(best, score); score = 0; body = {{10,10},{9,10},{8,10}}; dx = 1; dy = 0; continue; }
    body.push_front({nx, ny});
    if (nx == fx && ny == fy) { ++score; fx = rng()%W; fy = rng()%H; }
    else body.pop_back();
    Canvas c(W, H);
    for (int x = 0; x < W; ++x) { c.put(x, 0, '-', 60, 70, 90); c.put(x, H-1, '-', 60, 70, 90); }
    for (int y = 0; y < H; ++y) { c.put(0, y, '|', 60, 70, 90); c.put(W-1, y, '|', 60, 70, 90); }
    c.put(fx, fy, '@', 255, 120, 120);
    bool first = true;
    for (auto& p : body) { c.put(p.first, p.second, first ? 'O' : 'o', 140, 230, 170); first = false; }
    if (!once) term::home();
    std::printf("  \033[1mSNAKE\033[0m   score %d   best %d   (w a s d to steer, q to quit)\n", score, best);
    c.draw();
    if (once) break;
    term::sleep_ms(70);
  }
  return 0;
}

