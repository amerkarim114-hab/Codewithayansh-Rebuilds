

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
//  Creative-Login-Page
//  Creative Login Page | AMER KARIM
//  The same formulas and the same default inputs, printed as a step-by-step result panel.
//  نسخة ++C من الحسابات: نفس المعادلات ونفس المدخلات، مع عرض النتائج خطوة بخطوة.
//
//  Native C++ twin of the web project: Creative-Login-Page/index.html
//  Build:  g++ -std=c++17 -O2 main.cpp -o creative-login-page
//  Run:    ./creative-login-page           (animated)
//          ./creative-login-page --once    (single frame, no animation)
//  Amer Karim  -  https://eng-amer-karim.vercel.app
// ============================================================

// ---- the maths, ported line for line from the project's JavaScript ----
namespace calc {
  struct Row { std::string label; double value; std::string unit; };
  static std::vector<Row> out;
  static void row(const std::string& label, double v, const std::string& unit = "") { out.push_back({label, v, unit}); }

  static std::vector<Row> run() {
    out.clear();
    int y1 = 2002, m1 = 5, d1 = 15;   // birth date
    int y2 = 2026, m2 = 12, d2 = 9;  // today
    int days = 0;
    int mdays[] = {31,28,31,30,31,30,31,31,30,31,30,31};
    auto leap = [](int y){ return (y%4==0 && y%100!=0) || y%400==0; };
    for (int y = y1; y < y2; ++y) days += leap(y) ? 366 : 365;
    for (int m = 1; m < m2; ++m) days += mdays[m-1] + (m==2 && leap(y2));
    days += d2 - d1;
    row("days alive", (double)days);
    row("years", days/365.2425);
    row("weeks", days/7.0);
    return out;
  }
}

static void panel(const std::vector<std::string>& inputs, const std::vector<calc::Row>& rows,
                  const std::string& note, double anim) {
  term::clear();
  std::printf("\n  \033[1mCreative-Login-Page\033[0m\n");
  std::printf("  %s\n\n", "Creative Login Page | AMER KARIM");
  if (!inputs.empty()) {
    std::printf("  \033[38;2;140;190;255mIN\033[0m\n");
    for (auto& s : inputs) std::printf("    %s\n", s.c_str());
    std::printf("\n");
  }
  std::printf("  \033[38;2;255;210;120mOUT\033[0m\n");
  double vmax = 1e-9;
  for (auto& r : rows) vmax = std::max(vmax, std::fabs(r.value));
  for (auto& r : rows) {
    double v = r.value * anim;
    int bar = (int)std::lround(28.0 * std::fabs(v) / vmax);
    std::string b(bar, '#');
    std::printf("    %-26s %14.4f %-4s  \033[38;2;120;220;190m%s\033[0m\n",
                r.label.c_str(), v, r.unit.c_str(), b.c_str());
  }
  if (!note.empty()) std::printf("\n  \033[38;2;170;180;200m%s\033[0m\n", note.c_str());
  std::printf("\n");
}

int main(int argc, char** argv) {
  bool once = argc > 1 && std::strcmp(argv[1], "--once") == 0;
  term::Guard guard;
  std::vector<std::string> inputs = { "born 2002-05-15", "today 2026-12-09" };
  auto rows = calc::run();
  if (once) { panel(inputs, rows, "real calendar arithmetic, leap years included", 1.0); return 0; }
  for (int f = 0; f <= 40; ++f) {
    double a = 0.5 - 0.5 * std::cos(3.14159265 * f / 40.0);   // ease-in-out count-up
    panel(inputs, rows, "real calendar arithmetic, leap years included", a);
    term::sleep_ms(28);
  }
  return 0;
}
