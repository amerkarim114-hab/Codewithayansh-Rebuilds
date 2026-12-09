// Image-Filter-Studio  -  native C++ version (true-colour terminal, no libraries)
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
static P_t P = {"IMAGE-FILTER-STUDIO", "Image Filter Studio", "torus", "1e1b4b", 69757u, {hexc("4f46e5"), hexc("3730a3"), hexc("e11d48"), hexc("312e81")}};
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
// rotating 3D wireframes and solids: cube, tesseract (4D), rubik cube with coloured faces, heart point cloud, torus rings
struct Cube : Scene {
  string v; Cube() { v=P.v; }
  typedef array<double,3> V3;
  static V3 rot(double x,double y,double z,double a,double b){ double x2=x*cos(a)+z*sin(a), z2=-x*sin(a)+z*cos(a); double y2=y*cos(b)-z2*sin(b), z3=y*sin(b)+z2*cos(b); return {x2,y2,z3}; }
  static pair<double,double> proj(double x,double y,double z,double k=1.0){ double f=6.0/(6.0+z); return {0.8+x*f*0.3*k,0.5+y*f*0.3*k}; }
  void draw(Gfx& g, double t) override {
    if (v=="tesseract") {
      pair<pair<double,double>,double> PV[16];
      for (int i=0;i<16;i++){ double x=(i&1)*2-1,y=((i>>1)&1)*2-1,z=((i>>2)&1)*2-1,w=((i>>3)&1)*2-1; double c=cos(t*0.7),s=sin(t*0.7), nx=x*c-w*s, nw=x*s+w*c; double f4=2.2/(2.2-nw*0.6);
        V3 q=rot(nx*f4,y*f4,z*f4,t*0.5,t*0.35); PV[i]={proj(q[0],q[1],q[2],0.5),q[2]}; }
      for (int i=0;i<16;i++) for (int b=0;b<4;b++){ int j=i^(1<<b); if (j>i) g.line(PV[i].first.first,PV[i].first.second,PV[j].first.first,PV[j].first.second,0.005,A(b),0.9); }
      for (int i=0;i<16;i++) g.circle(PV[i].first.first,PV[i].first.second,0.01,WHITE); return; }
    if (v=="rubik") {
      struct F { double zc; V3 q[4]; Col c; }; vector<F> fs;
      for (int ax=0;ax<3;ax++) for (int sg=-1;sg<=1;sg+=2) for (int i=0;i<3;i++) for (int j=0;j<3;j++){ double c[3]={0,0,0}; c[ax]=sg*1.5; int u=(ax+1)%3, w=(ax+2)%3; c[u]=i-1; c[w]=j-1;
        double D[4][2]={{-.45,-.45},{.45,-.45},{.45,.45},{-.45,.45}}; F f; f.zc=0;
        for (int k=0;k<4;k++){ double q[3]={c[0],c[1],c[2]}; q[u]+=D[k][0]; q[w]+=D[k][1]; f.q[k]=rot(q[0],q[1],q[2],t*0.7,0.5); f.zc+=f.q[k][2]/4; }
        f.c = ax!=2 ? A(ax*2+(sg>0)) : (sg>0?WHITE:C(240,200,40)); fs.push_back(f); }
      sort(fs.begin(),fs.end(),[](const F&a,const F&b){ return a.zc>b.zc; });
      for (auto& f : fs){ vector<double> pts; for (int k=0;k<4;k++){ auto p=proj(f.q[k][0],f.q[k][1],f.q[k][2],0.62); pts.push_back(p.first); pts.push_back(p.second); }
        g.poly(pts,f.c,1.0); for (int k=0;k<4;k++){ int m=(k+1)%4; g.line(pts[2*k],pts[2*k+1],pts[2*m],pts[2*m+1],0.004,C(10,10,14)); } }
      return; }
    if (v=="heart3d") {
      Rng r(4); struct Q { double z; pair<double,double> p; int i; }; vector<Q> pts;
      for (int i=0;i<420;i++){ double u=r.f()*6.2832, w=r.f()*3.1416-1.5708, k=pow(r.f(),0.3), x=16*pow(sin(u),3)/17, y=-(13*cos(u)-5*cos(2*u)-2*cos(3*u)-cos(4*u))/17, z=0.5*cos(w)*(1-fabs(x)*0.5)*(r.f()*2-1);
        V3 q=rot(x*k,y*k,z*k,t*0.9,0.15); pts.push_back({q[2],proj(q[0],q[1],q[2],1.15),i}); }
      sort(pts.begin(),pts.end(),[](const Q&a,const Q&b){ return a.z<b.z; });
      for (auto& q : pts) g.circle(q.p.first,q.p.second,0.008+0.004*(1-q.z/2),mixc(A(q.i),WHITE,0.5-q.z*0.2),0.9); return; }
    if (v=="torus") {
      for (int i=0;i<30;i++) for (int j=0;j<12;j++){ double a=i/30.0*6.2832, b=j/12.0*6.2832, x=(1+0.4*cos(b))*cos(a), y=0.4*sin(b), z=(1+0.4*cos(b))*sin(a);
        V3 q=rot(x,y,z,t*0.5,t*0.8); auto p=proj(q[0],q[1],q[2],0.95); g.circle(p.first,p.second,0.007,mixc(A(0),A(1),j/12.0),0.5+0.5*(1-q[2]/2.0)/1.5); }
      return; }
    V3 PV[8]; for (int i=0;i<8;i++) PV[i]=rot((i&1)*2-1,((i>>1)&1)*2-1,((i>>2)&1)*2-1,t*0.8,t*0.5);
    for (int i=0;i<8;i++) for (int b=0;b<3;b++){ int j=i^(1<<b); if (j>i){ auto a=proj(PV[i][0],PV[i][1],PV[i][2]), c=proj(PV[j][0],PV[j][1],PV[j][2]); g.line(a.first,a.second,c.first,c.second,0.007,A(b)); } }
    for (int i=0;i<8;i++){ auto q=proj(PV[i][0],PV[i][1],PV[i][2]); g.glow(q.first,q.second,0.06,A(0),0.8); }
  }
};

static void usage() { puts("usage: ./app [--once | --ppm file.ppm [seconds]]   (animated true-colour terminal by default, Ctrl+C stops)"); }
int main(int argc, char** argv) {
  Gfx g(P.bg.empty() ? C(0,0,0) : hexc(P.bg)); Cube sc; string nm = P.name.substr(0, 24);
  auto frame = [&](double t) { g.clear(); sc.draw(g, t); g.text(nm, 0.03, 0.03, 0.07, WHITE, 0.85); };
  for (int i = 1; i < argc; i++) {
    if (!strcmp(argv[i], "--ppm") && i + 1 < argc) { double T = i + 2 < argc ? atof(argv[i+2]) : 4.0; for (double t = 0; t < T; t += 1/12.0) frame(t); frame(T); g.ppm(argv[i+1]); return 0; }
    if (!strcmp(argv[i], "--once")) { frame(0.0); fputs(g.ansi().c_str(), stdout); return 0; }
    usage(); return 1;
  }
  fputs("\033[?25l\033[2J", stdout);
  for (double t = 0;; t += 1/25.0) { frame(t); fputs(g.ansi().c_str(), stdout); fflush(stdout); this_thread::sleep_for(chrono::milliseconds(40)); }
}
