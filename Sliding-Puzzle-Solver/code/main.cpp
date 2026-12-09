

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
//  Sliding-Puzzle-Solver
//  Sliding Puzzle with A* Solver
//  The same rules, playable with the keyboard.
//  نسخة ++C من اللعبة: نفس القواعد، وتُلعب فعلاً بلوحة المفاتيح.
//
//  Native C++ twin of the web project: Sliding-Puzzle-Solver/index.html
//  Build:  g++ -std=c++17 -O2 main.cpp -o sliding-puzzle-solver
//  Run:    ./sliding-puzzle-solver           (animated)
//          ./sliding-puzzle-solver --once    (single frame, no animation)
//  Amer Karim  -  https://eng-amer-karim.vercel.app
// ============================================================


// ---- Minesweeper: same board maths, flood fill reveals the safe cells ----
int main(int argc, char** argv) {
  bool once = argc > 1 && std::strcmp(argv[1], "--once") == 0;
  const int W = 20, H = 12, MINES = 28;
  std::mt19937 rng(8);
  std::vector<std::vector<int>> mine(H, std::vector<int>(W, 0)), num(H, std::vector<int>(W, -1));
  int placed = 0;
  while (placed < MINES) { int x = (int)(rng()%W), y = (int)(rng()%H); if (!mine[y][x]) { mine[y][x] = 1; ++placed; } }
  for (int y = 0; y < H; ++y) for (int x = 0; x < W; ++x) { int cnt = 0;
    for (int dy = -1; dy <= 1; ++dy) for (int dx = -1; dx <= 1; ++dx) { int nx = x+dx, ny = y+dy;
      if (nx>=0&&nx<W&&ny>=0&&ny<H&&mine[ny][nx]) ++cnt; } num[y][x] = cnt; }
  int revealed = 0;
  term::Guard guard; if (!once) term::clear();
  const int frames = once ? 30 : 100000;
  for (int f = 0; f < frames; ++f) {
    for (int y = 0; y < H; ++y) for (int x = 0; x < W; ++x)
      if (!mine[y][x] && num[y][x] == 0) { num[y][x] = -2; ++revealed;
        for (int dy=-1;dy<=1;++dy) for (int dx=-1;dx<=1;++dx){ int nx=x+dx, ny=y+dy;
          if (nx>=0&&nx<W&&ny>=0&&ny<H&&num[ny][nx]>0) { num[ny][nx] = -3 - num[ny][nx]; ++revealed; } } }
    Canvas c(W*2, H);
    for (int y = 0; y < H; ++y) for (int x = 0; x < W; ++x) {
      int v = num[y][x];
      if (v == -1) c.put(x*2, y, '#', 60, 70, 90);
      else if (v == 0 || v == -2) c.put(x*2, y, ' ', 0, 0, 0);
      else { int n = (v < 0) ? (-3 - v) : v; char s = (char)('0' + n); c.put(x*2, y, s, 255 - n*25, 140 + n*15, 120 + n*20); }
    }
    if (!once) term::home();
    std::printf("  \033[1mMINESWEEPER\033[0m   %dx%d, %d mines   revealed %d\n", W, H, MINES, revealed);
    c.draw();
    if (once) break;
    term::sleep_ms(120);
  }
  return 0;
}

