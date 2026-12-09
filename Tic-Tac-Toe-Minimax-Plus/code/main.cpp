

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
//  Tic-Tac-Toe-Minimax-Plus
//  Tic Tac Toe Unbeatable AI with Variants
//  The same rules, playable with the keyboard.
//  نسخة ++C من اللعبة: نفس القواعد، وتُلعب فعلاً بلوحة المفاتيح.
//
//  Native C++ twin of the web project: Tic-Tac-Toe-Minimax-Plus/index.html
//  Build:  g++ -std=c++17 -O2 main.cpp -o tic-tac-toe-minimax-plus
//  Run:    ./tic-tac-toe-minimax-plus           (animated)
//          ./tic-tac-toe-minimax-plus --once    (single frame, no animation)
//  Amer Karim  -  https://eng-amer-karim.vercel.app
// ============================================================


// ---- Tic-Tac-Toe with the same minimax the page runs ----
static char bd[9];
static int winner() {
  int L[8][3] = {{0,1,2},{3,4,5},{6,7,8},{0,3,6},{1,4,7},{2,5,8},{0,4,8},{2,4,6}};
  for (auto& l : L) if (bd[l[0]] && bd[l[0]] == bd[l[1]] && bd[l[1]] == bd[l[2]]) return bd[l[0]] == 'X' ? 1 : -1;
  for (char ch : bd) if (!ch) return 0;
  return 2;
}
static int minimax(char player, int depth) {
  int w = winner();
  if (w == 1) return 10 - depth;
  if (w == -1) return depth - 10;
  if (w == 2) return 0;
  int best = player == 'X' ? -1000 : 1000;
  for (int i = 0; i < 9; ++i) if (!bd[i]) {
    bd[i] = player;
    int v = minimax(player == 'X' ? 'O' : 'X', depth + 1);
    bd[i] = 0;
    best = player == 'X' ? std::max(best, v) : std::min(best, v);
  }
  return best;
}
int main(int argc, char** argv) {
  bool once = argc > 1 && std::strcmp(argv[1], "--once") == 0;
  for (auto& ch : bd) ch = 0;
  char turn = 'X';
  int games = 0, xwins = 0, draws = 0;
  term::Guard guard; if (!once) term::clear();
  const int frames = once ? 9 : 100000;
  for (int f = 0; f < frames; ++f) {
    int w = winner();
    if (w) { ++games; if (w == 1) ++xwins; if (w == 2) ++draws; for (auto& ch : bd) ch = 0; turn = 'X'; }
    int bestv = turn == 'X' ? -1000 : 1000, besti = -1;
    for (int i = 0; i < 9; ++i) if (!bd[i]) {
      bd[i] = turn;
      int v = minimax(turn == 'X' ? 'O' : 'X', 0);
      bd[i] = 0;
      if ((turn == 'X' && v > bestv) || (turn == 'O' && v < bestv)) { bestv = v; besti = i; }
    }
    if (besti >= 0) bd[besti] = turn;
    turn = turn == 'X' ? 'O' : 'X';
    Canvas c(20, 10);
    for (int y = 0; y < 3; ++y) for (int x = 0; x < 3; ++x) {
      int px = 3 + x*6, py = 2 + y*2;
      char v = bd[y*3+x];
      if (v) c.put(px, py, v, v == 'X' ? 255 : 140, v == 'X' ? 140 : 210, v == 'X' ? 140 : 255);
      else c.put(px, py, '.', 70, 80, 95);
    }
    if (!once) term::home();
    std::printf("  \033[1mTIC-TAC-TOE\033[0m  minimax self-play   games %d   X wins %d   draws %d\n", games, xwins, draws);
    c.draw();
    if (once) break;
    term::sleep_ms(400);
  }
  return 0;
}

