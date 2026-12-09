// Elementary-Cellular-Automata  -  native C++ version (true-colour terminal, no libraries)
// build:  g++ -std=c++17 -O2 main.cpp -o app -pthread     run: ./app   (terminal about 160 columns x 50 rows)
#include <cstdio>
#include <cstdlib>
#include <cmath>
#include <cstring>
#include <ctime>
#include <string>
#include <vector>
#include <array>
#include <map>
#include <random>
#include <algorithm>
#include <chrono>
#include <thread>
using namespace std;
static const int PW = 160, PH = 100;
static const double WW = 1.6, SC = 100.0;   // world is 1.6 x 1.0 units, 100 pixels per unit
struct Col { double r, g, b; };
static Col C(double r, double g, double b) { return Col{r, g, b}; }
static Col hexc(const string& h) { return Col{(double)stoi(h.substr(0,2),0,16),(double)stoi(h.substr(2,2),0,16),(double)stoi(h.substr(4,2),0,16)}; }
static Col mixc(Col a, Col b, double t) { return Col{a.r+(b.r-a.r)*t, a.g+(b.g-a.g)*t, a.b+(b.b-a.b)*t}; }
static double clampd(double v, double lo=0.0, double hi=1.0) { return v<lo?lo:(v>hi?hi:v); }
static double fmodp(double a, double b) { double r = fmod(a, b); return r < 0 ? r + b : r; }
static const Col WHITE{255,255,255};
// small deterministic RNG
struct Rng { mt19937 g; Rng(unsigned s=1):g(s){} double f(){ return uniform_real_distribution<double>(0,1)(g);} int i(int n){ return (int)(f()*n);} };
static map<char,string> FONT = {
  {'A',"01110100011000110001111111000110001"},
  {'B',"11110100011000111110100011000111110"},
  {'C',"01111100001000010000100000100001111"},
  {'D',"11110100011000110001100011000111110"},
  {'E',"11111100001000011110100001000011111"},
  {'F',"11111100001000011110100001000010000"},
  {'G',"01111100001000010111100011000101110"},
  {'H',"10001100011000111111100011000110001"},
  {'I',"01110001000010000100001000010001110"},
  {'J',"00111000010000100001000011000101110"},
  {'K',"10001100101010011000101001001010001"},
  {'L',"10000100001000010000100001000011111"},
  {'M',"10001110111010110101100011000110001"},
  {'N',"10001110011010110011100011000110001"},
  {'O',"01110100011000110001100011000101110"},
  {'P',"11110100011000111110100001000010000"},
  {'Q',"01110100011000110001101011001001101"},
  {'R',"11110100011000111110101001001010001"},
  {'S',"01111100000100000111000001000011110"},
  {'T',"11111001000010000100001000010000100"},
  {'U',"10001100011000110001100011000101110"},
  {'V',"10001100011000110001100010101000100"},
  {'W',"10001100011000110101101011101110001"},
  {'X',"10001010100010000100010101000110001"},
  {'Y',"10001010100010000100001000010000100"},
  {'Z',"11111000010001000100010001000011111"},
  {'0',"01110100111010110101100111000101110"},
  {'1',"00100011000010000100001000010001110"},
  {'2',"01110100010000100010001000100011111"},
  {'3',"11110000010000101110000010000111110"},
  {'4',"00010001100101010010111110001000010"},
  {'5',"11111100001111000001000001000111110"},
  {'6',"00110010001000011110100011000101110"},
  {'7',"11111000010001000100010000100001000"},
  {'8',"01110100011000101110100011000101110"},
  {'9',"01110100011000101111000010001001100"},
  {'.',"00000000000000000000000000001100110"},
  {':',"00000011000110000000011000110000000"},
  {'-',"00000000000000011111000000000000000"},
  {'+',"00000001000010011111001000010000000"},
  {'/',"00001000010001000100010001000010000"},
  {'%',"11001110010001000100010011100100110"},
  {'=',"00000000001111100000111110000000000"},
  {'!',"00100001000010000100001000000000100"},
  {'?',"01110100010000100010001000000000100"},
  {'(',"00010001000100001000010000010000010"},
  {')',"01000001000001000010000100010001000"},
  {'*',"00000101010111011111011101010100000"},
  {' ',"00000000000000000000000000000000000"}
};
struct P_t { string name, title, v, bg; unsigned seed; vector<Col> acc; };
static P_t P = {"ELEMENTARY-CELLULAR-AUTOMATA", "Elementary Cellular Automata", "rule", "1e1b4b", 83918u, {hexc("4f46e5"), hexc("3730a3"), hexc("e11d48"), hexc("312e81")}};
static Col A(int i) { int n = (int)P.acc.size(); return P.acc[((i % n) + n) % n]; }
struct Gfx {
  Col bg; vector<Col> buf;
  Gfx(Col b): bg(b), buf(PW*PH, b) {}
  void clear() { for (auto& p : buf) p = bg; }
  void blend(int x, int y, Col c, double a) {
    if (x<0||x>=PW||y<0||y>=PH||a<=0) return; Col& p = buf[y*PW+x]; if (a>1) a=1;
    p = Col{p.r+(c.r-p.r)*a, p.g+(c.g-p.g)*a, p.b+(c.b-p.b)*a};
  }
  void add(int x, int y, Col c, double a) {
    if (x<0||x>=PW||y<0||y>=PH||a<=0) return; Col& p = buf[y*PW+x];
    p = Col{min(255.0,p.r+c.r*a), min(255.0,p.g+c.g*a), min(255.0,p.b+c.b*a)};
  }
  void circle(double x, double y, double r, Col c, double a=1) {
    double cx=x*SC, cy=y*SC, rr=r*SC;
    for (int py=(int)(cy-rr-1); py<(int)(cy+rr+2); py++) for (int px=(int)(cx-rr-1); px<(int)(cx+rr+2); px++) {
      double d=hypot(px+.5-cx, py+.5-cy), k=clampd(rr-d+0.5); if (k>0) blend(px,py,c,a*k); }
  }
  void ring(double x, double y, double r, double w, Col c, double a=1) {
    double cx=x*SC, cy=y*SC, rr=r*SC, ww=max(0.6,w*SC);
    for (int py=(int)(cy-rr-ww-1); py<(int)(cy+rr+ww+2); py++) for (int px=(int)(cx-rr-ww-1); px<(int)(cx+rr+ww+2); px++) {
      double d=fabs(hypot(px+.5-cx, py+.5-cy)-rr), k=clampd(ww/2-d+0.5); if (k>0) blend(px,py,c,a*k); }
  }
  void glow(double x, double y, double r, Col c, double a=1) {
    double cx=x*SC, cy=y*SC, rr=max(1.0,r*SC);
    for (int py=(int)(cy-rr); py<(int)(cy+rr+1); py++) for (int px=(int)(cx-rr); px<(int)(cx+rr+1); px++) {
      double d=hypot(px+.5-cx, py+.5-cy)/rr; if (d<1) add(px,py,c,a*(1-d)*(1-d)); }
  }
  void line(double x1, double y1, double x2, double y2, double w, Col c, double a=1) {
    double ax=x1*SC, ay=y1*SC, bx=x2*SC, by=y2*SC, ww=max(0.7,w*SC), dx=bx-ax, dy=by-ay, L2=dx*dx+dy*dy; if (L2<1e-9) L2=1e-9;
    for (int py=(int)(min(ay,by)-ww-1); py<(int)(max(ay,by)+ww+2); py++) for (int px=(int)(min(ax,bx)-ww-1); px<(int)(max(ax,bx)+ww+2); px++) {
      double t=clampd(((px+.5-ax)*dx+(py+.5-ay)*dy)/L2), d=hypot(px+.5-(ax+dx*t), py+.5-(ay+dy*t)), k=clampd(ww/2-d+0.5); if (k>0) blend(px,py,c,a*k); }
  }
  void rect(double x, double y, double w, double h, Col c, double a=1) {
    for (int py=(int)(y*SC); py<(int)((y+h)*SC+0.5); py++) for (int px=(int)(x*SC); px<(int)((x+w)*SC+0.5); px++) blend(px,py,c,a);
  }
  void poly(const vector<double>& pts, Col c, double a=1) {
    int n=pts.size()/2; if (n<3) return; vector<double> X(n), Y(n); double x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
    for (int i=0;i<n;i++){ X[i]=pts[2*i]*SC; Y[i]=pts[2*i+1]*SC; x0=min(x0,X[i]); x1=max(x1,X[i]); y0=min(y0,Y[i]); y1=max(y1,Y[i]); }
    for (int py=(int)y0; py<(int)y1+1; py++) for (int px=(int)x0; px<(int)x1+1; px++) {
      bool in=false; int j=n-1;
      for (int i=0;i<n;i++){ if ((Y[i]>py+.5)!=(Y[j]>py+.5) && px+.5 < (X[j]-X[i])*(py+.5-Y[i])/(Y[j]-Y[i])+X[i]) in=!in; j=i; }
      if (in) blend(px,py,c,a); }
  }
  void heart(double x, double y, double s, double rot, Col c, double a=1) {
    vector<double> p; for (int i=0;i<24;i++){ double u=i/24.0*2*M_PI, hx=16*pow(sin(u),3), hy=-(13*cos(u)-5*cos(2*u)-2*cos(3*u)-cos(4*u));
      double px=hx/17*s, py=hy/17*s; p.push_back(x+px*cos(rot)-py*sin(rot)); p.push_back(y+px*sin(rot)+py*cos(rot)); } poly(p,c,a);
  }
  void star(double x, double y, double r, double rot, Col c, double a=1) {
    vector<double> p; for (int i=0;i<10;i++){ double rr=i%2==0?r:r*0.45, u=rot+i*M_PI/5-M_PI/2; p.push_back(x+rr*cos(u)); p.push_back(y+rr*sin(u)); } poly(p,c,a);
  }
  void ellipse(double x, double y, double rx, double ry, double rot, Col c, double a=1) {
    vector<double> p; for (int i=0;i<16;i++){ double u=i/16.0*2*M_PI, px=rx*cos(u), py=ry*sin(u); p.push_back(x+px*cos(rot)-py*sin(rot)); p.push_back(y+px*sin(rot)+py*cos(rot)); } poly(p,c,a);
  }
  void text(string s, double x, double y, double h, Col c, double a=1, bool center=false) {
    for (auto& ch : s) ch = toupper(ch);
    int u=max(1,(int)(h*SC/7+0.5)); double cw=6.0*u/SC; if (center) x -= s.size()*cw/2;
    int X0=(int)(x*SC+0.5), Y0=(int)(y*SC+0.5);
    for (size_t k=0;k<s.size();k++){ auto it=FONT.find(s[k]); const string& b = it==FONT.end()?FONT['?']:it->second;
      for (int r=0;r<7;r++) for (int cc=0;cc<5;cc++) if (b[r*5+cc]=='1') for (int yy=0;yy<u;yy++) for (int xx=0;xx<u;xx++) blend(X0+k*6*u+cc*u+xx, Y0+r*u+yy, c, a); }
  }
  // true-colour terminal output: two pixel rows per text row (upper half block)
  string ansi() {
    string o="\033[H"; char b[96];
    for (int r=0;r<PH;r+=2){ int l[6]={-1,-1,-1,-1,-1,-1};
      for (int x=0;x<PW;x++){ Col t=buf[r*PW+x], u=buf[(r+1)*PW+x]; int k[6]={(int)t.r,(int)t.g,(int)t.b,(int)u.r,(int)u.g,(int)u.b};
        if (memcmp(k,l,sizeof k)){ snprintf(b,sizeof b,"\033[38;2;%d;%d;%d;48;2;%d;%d;%dm",k[0],k[1],k[2],k[3],k[4],k[5]); o+=b; memcpy(l,k,sizeof k); }
        o+="\xe2\x96\x80"; }
      o+="\033[0m\n"; }
    return o;
  }
  void ppm(const char* path, int sc=5) {
    FILE* f=fopen(path,"wb"); fprintf(f,"P6\n%d %d\n255\n",PW*sc,PH*sc);
    for (int y=0;y<PH*sc;y++) for (int x=0;x<PW*sc;x++){ Col p=buf[(y/sc)*PW+x/sc]; unsigned char c[3]={(unsigned char)p.r,(unsigned char)p.g,(unsigned char)p.b}; fwrite(c,1,3,f); }
    fclose(f);
  }
};
struct Scene { virtual void draw(Gfx& g, double t) = 0; virtual ~Scene() {} };
// grid simulations: game of life, rule-30, Langton's ant, falling sand, maze generator + BFS solve, sorting bars, tower of hanoi, board puzzles
struct Life : Scene {
  string v; static const int GW=48, GH=27; int cells[GH][GW]; int step=0; int ant[3]={24,13,0}; vector<double> arr;
  Life() { v=P.v; Rng r(P.seed); memset(cells,0,sizeof cells); for (int y=0;y<GH;y++) for (int x=0;x<GW;x++) cells[y][x]=r.f()<0.3; for (int i=0;i<30;i++) arr.push_back(r.f()); }
  void hanoi(int k,int a,int b,int c,vector<pair<int,int>>& m){ if(!k) return; hanoi(k-1,a,c,b,m); m.push_back({a,b}); hanoi(k-1,c,b,a,m); }
  void draw(Gfx& g, double t) override {
    int n=(int)(t*14); double cw=1.6/GW;
    if (v=="sort") {
      vector<double> a=arr; vector<pair<int,vector<double>>> steps;
      for (size_t i=0;i<a.size();i++) for (size_t j=0;j+i+1<a.size();j++) if (a[j]>a[j+1]) { swap(a[j],a[j+1]); steps.push_back({(int)j,a}); }
      int idx=min(n,(int)steps.size()-1); const auto& cur=steps[idx];
      for (size_t i=0;i<cur.second.size();i++){ double h=cur.second[i]; g.rect(0.1+i*0.047,0.92-h*0.75,0.04,h*0.75,(int)i!=cur.first?A(0):A(1)); }
      return; }
    if (v=="hanoi") {
      vector<pair<int,int>> mv; hanoi(4,0,2,1,mv); vector<int> pegs[3]={{4,3,2,1},{},{}};
      for (int i=0;i<n%16;i++){ int d=pegs[mv[i].first].back(); pegs[mv[i].first].pop_back(); pegs[mv[i].second].push_back(d); }
      for (int p=0;p<3;p++){ g.rect(0.4+p*0.4-0.01,0.35,0.02,0.55,C(180,180,200)); for (size_t i=0;i<pegs[p].size();i++){ int d=pegs[p][i]; g.rect(0.4+p*0.4-d*0.04,0.84-i*0.1,d*0.08,0.08,A(d)); } }
      return; }
    if (v=="maze") {
      Rng r(3); const int W2=15,H2=8; bool vis[H2][W2]={}; bool wr[H2][W2], wd[H2][W2]; for (int y=0;y<H2;y++) for (int x=0;x<W2;x++) wr[y][x]=wd[y][x]=true;
      vector<pair<int,int>> st={{0,0}}, order; vis[0][0]=true;
      while (!st.empty()){ int x=st.back().first,y=st.back().second; vector<array<int,4>> nb; int D[4][2]={{1,0},{-1,0},{0,1},{0,-1}};
        for (auto& d : D){ int nx=x+d[0],ny=y+d[1]; if (nx>=0&&nx<W2&&ny>=0&&ny<H2&&!vis[ny][nx]) nb.push_back({nx,ny,d[0],d[1]}); }
        if (nb.empty()){ st.pop_back(); continue; }
        auto c=nb[r.i(nb.size())]; int nx=c[0],ny=c[1],dx=c[2],dy=c[3]; vis[ny][nx]=true; order.push_back({nx,ny});
        if (dx==1) wr[y][x]=false; else if (dx==-1) wr[ny][nx]=false; else if (dy==1) wd[y][x]=false; else wd[ny][nx]=false; st.push_back({nx,ny}); }
      int carved=order.size(), k=min(n*2,carved); double cs=0.09;
      vector<pair<int,int>> sh={{0,0}}; for (int i=0;i<k;i++) sh.push_back(order[i]);
      for (auto& q : sh) g.rect(0.1+q.first*cs+0.01,0.1+q.second*cs+0.01,cs-0.02,cs-0.02,mixc(A(0),A(1),(q.first+q.second)/22.0),0.55);
      for (int y=0;y<H2;y++) for (int x=0;x<W2;x++){ if (wr[y][x]) g.line(0.1+(x+1)*cs,0.1+y*cs,0.1+(x+1)*cs,0.1+(y+1)*cs,0.004,C(230,230,240)); if (wd[y][x]) g.line(0.1+x*cs,0.1+(y+1)*cs,0.1+(x+1)*cs,0.1+(y+1)*cs,0.004,C(230,230,240)); }
      if (k>=carved) { // BFS solve from (0,0) to the far corner, drawn as a growing path
        int pr[H2][W2]; for (auto& row : pr) for (auto& q : row) q=-1; vector<int> qu={0}; pr[0][0]=0;
        for (size_t h=0;h<qu.size();h++){ int x=qu[h]%W2,y=qu[h]/W2; int nxt[4][3]={{1,0,0},{-1,0,1},{0,1,2},{0,-1,3}};
          for (auto& d : nxt){ int nx=x+d[0],ny=y+d[1]; if (nx<0||nx>=W2||ny<0||ny>=H2||pr[ny][nx]>=0) continue;
            bool open = d[2]==0?!wr[y][x] : d[2]==1?!wr[ny][nx] : d[2]==2?!wd[y][x] : !wd[ny][nx]; if (open){ pr[ny][nx]=y*W2+x; qu.push_back(ny*W2+nx); } } }
        vector<int> path; int cur=(H2-1)*W2+W2-1; while (cur!=0){ path.push_back(cur); cur=pr[cur/W2][cur%W2]; } path.push_back(0); reverse(path.begin(),path.end());
        int m=min((int)path.size(),(int)((t*14-carved/2.0)*1.0)); for (int i=1;i<m;i++){ int a=path[i-1],b=path[i]; g.line(0.1+(a%W2+.5)*cs,0.1+(a/W2+.5)*cs,0.1+(b%W2+.5)*cs,0.1+(b/W2+.5)*cs,0.012,A(2),0.95); }
        if (m>0&&m<=(int)path.size()){ int a=path[m-1]; g.glow(0.1+(a%W2+.5)*cs,0.1+(a/W2+.5)*cs,0.05,A(2),0.9); } }
      return; }
    if (v=="life") {
      while (step<n){ int nw[GH][GW];
        for (int y=0;y<GH;y++) for (int x=0;x<GW;x++){ int k=-cells[y][x]; for (int dx=-1;dx<=1;dx++) for (int dy=-1;dy<=1;dy++) k+=cells[(y+dy+GH)%GH][(x+dx+GW)%GW]; nw[y][x]=(k==3||(cells[y][x]&&k==2)); }
        memcpy(cells,nw,sizeof cells); step++; } }
    else if (v=="rule") {
      if (step==0){ memset(cells,0,sizeof cells); cells[0][GW/2]=1; }
      while (step<min(n,GH-1)){ int y=step; for (int x=0;x<GW;x++){ int l=cells[y][(x+GW-1)%GW],c=cells[y][x],r=cells[y][(x+1)%GW]; cells[y+1][x]=(30>>(l*4+c*2+r))&1; } step++; } }
    else if (v=="ant") {
      if (step==0) memset(cells,0,sizeof cells);
      while (step<n*12){ int x=ant[0],y=ant[1],d=ant[2],on=cells[y][x]; d=(d+(on==0?1:3))%4; cells[y][x]=1-on; int DX[4]={1,0,-1,0},DY[4]={0,1,0,-1}; ant[0]=(x+DX[d]+GW)%GW; ant[1]=(y+DY[d]+GH)%GH; ant[2]=d; step++; } }
    else if (v=="sand") {
      if (step==0) memset(cells,0,sizeof cells);
      while (step<n){ cells[0][24+(int)(sin(step*0.7)*3)]=1; step++;
        for (int y=GH-2;y>=0;y--) for (int x=0;x<GW;x++){ if (cells[y][x]&&!cells[y+1][x]){ cells[y][x]=0; cells[y+1][x]=1; }
          else if (cells[y][x]&&x>0&&x<GW-1){ int d=((x+y)%2)?1:-1; if (!cells[y+1][x+d]){ cells[y][x]=0; cells[y+1][x+d]=1; } } } } }
    else {
      for (int y=0;y<9;y++) for (int x=0;x<9;x++){ bool on=(x*9+y)<t*9; g.rect(0.42+x*0.085,0.1+y*0.088,0.078,0.08,on?mixc(C(50,54,76),A(x+y),0.5):C(36,40,60));
        if (on){ char b[2]={(char)('0'+(x*y)%5),0}; g.text(b,0.425+x*0.085+0.02,0.1+y*0.088+0.01,0.07,WHITE); } }
      return; }
    for (int y=0;y<GH;y++) for (int x=0;x<GW;x++) if (cells[y][x]) g.rect(x*cw+0.004,y*cw+0.004+0.07,cw-0.008,cw-0.008,mixc(A(0),A(1),(double)y/GH));
    if (v=="ant") g.circle((ant[0]+.5)*cw,(ant[1]+.5)*cw+0.07,0.015,WHITE);
  }
};

static void usage() { puts("usage: ./app [--once | --ppm file.ppm [seconds]]   (animated true-colour terminal by default, Ctrl+C stops)"); }
int main(int argc, char** argv) {
  Gfx g(P.bg.empty() ? C(0,0,0) : hexc(P.bg)); Life sc; string nm = P.name.substr(0, 24);
  auto frame = [&](double t) { g.clear(); sc.draw(g, t); g.text(nm, 0.03, 0.03, 0.07, WHITE, 0.85); };
  for (int i = 1; i < argc; i++) {
    if (!strcmp(argv[i], "--ppm") && i + 1 < argc) { double T = i + 2 < argc ? atof(argv[i+2]) : 4.0; for (double t = 0; t < T; t += 1/12.0) frame(t); frame(T); g.ppm(argv[i+1]); return 0; }
    if (!strcmp(argv[i], "--once")) { frame(0.0); fputs(g.ansi().c_str(), stdout); return 0; }
    usage(); return 1;
  }
  fputs("\033[?25l\033[2J", stdout);
  for (double t = 0;; t += 1/25.0) { frame(t); fputs(g.ansi().c_str(), stdout); fflush(stdout); this_thread::sleep_for(chrono::milliseconds(40)); }
}
