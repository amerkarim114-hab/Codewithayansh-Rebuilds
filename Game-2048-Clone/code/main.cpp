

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
//  Game-2048-Clone
//  2048 Sliding Tile Game
//  The same rules, playable with the keyboard.
//  نسخة ++C من اللعبة: نفس القواعد، وتُلعب فعلاً بلوحة المفاتيح.
//
//  Native C++ twin of the web project: Game-2048-Clone/index.html
//  Build:  g++ -std=c++17 -O2 main.cpp -o game-2048-clone
//  Run:    ./game-2048-clone           (animated)
//          ./game-2048-clone --once    (single frame, no animation)
//  Amer Karim  -  https://eng-amer-karim.vercel.app
// ============================================================


// ---- 2048: same merge rule as the page (a tile merges once per move) ----
static void slide_line(std::vector<int>& v, int& gained) {
  std::vector<int> out;
  for (int x : v) if (x) out.push_back(x);
  v.assign(4, 0);
  size_t w = 0;
  for (size_t i = 0; i < out.size(); ++i) {
    if (i + 1 < out.size() && out[i] == out[i+1]) { v[w++] = out[i]*2; gained += out[i]*2; ++i; }
    else v[w++] = out[i];
  }
}
int main(int argc, char** argv) {
  bool once = argc > 1 && std::strcmp(argv[1], "--once") == 0;
  std::mt19937 rng(2);
  int g[4][4] = {{0}};
  auto spawn = [&]{ std::vector<std::pair<int,int>> fr; for (int y=0;y<4;++y) for (int x=0;x<4;++x) if (!g[y][x]) fr.push_back({x,y});
    if (!fr.empty()) { auto p = fr[rng()%fr.size()]; g[p.second][p.first] = (rng()%10 == 0) ? 4 : 2; } };
  spawn(); spawn();
  int score = 0;
  term::Guard guard; if (!once) term::clear();
  const int frames = once ? 40 : 100000;
  for (int f = 0; f < frames; ++f) {
    int k = readkey();
    int dir = -1;
    if (k == 'w') dir = 0; if (k == 's') dir = 1; if (k == 'a') dir = 2; if (k == 'd') dir = 3;
    if (dir < 0) dir = (int)(rng()%4);
    int gained = 0;
    for (int line = 0; line < 4; ++line) {
      std::vector<int> v;
      for (int i = 0; i < 4; ++i) {
        int x, y;
        if (dir == 0) { x = line; y = i; } else if (dir == 1) { x = line; y = 3-i; }
        else if (dir == 2) { x = i; y = line; } else { x = 3-i; y = line; }
        v.push_back(g[y][x]);
      }
      slide_line(v, gained);
      for (int i = 0; i < 4; ++i) {
        int x, y;
        if (dir == 0) { x = line; y = i; } else if (dir == 1) { x = line; y = 3-i; }
        else if (dir == 2) { x = i; y = line; } else { x = 3-i; y = line; }
        g[y][x] = v[i];
      }
    }
    score += gained;
    spawn();
    Canvas c(30, 18);
    for (int y = 0; y < 4; ++y) for (int x = 0; x < 4; ++x) {
      int v = g[y][x];
      if (!v) continue;
      char buf[8]; std::snprintf(buf, sizeof buf, "%d", v);
      int px = 3 + x*7, py = 3 + y*3;
      for (int i = 0; buf[i]; ++i) {
        int shade = (int)std::min(255.0, 60 + std::log2((double)v)*45);
        c.put(px + i, py, buf[i], shade, (int)(shade*0.85), 255 - shade/3);
      }
    }
    if (!once) term::home();
    std::printf("  \033[1m2048\033[0m   score %d   (w a s d to move)\n", score);
    c.draw();
    if (once) break;
    term::sleep_ms(60);
  }
  return 0;
}

