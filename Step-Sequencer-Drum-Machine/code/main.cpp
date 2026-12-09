// Step-Sequencer-Drum-Machine  -  native C++ version (true-colour terminal, no libraries)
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
static P_t P = {"STEP-SEQUENCER-DRUM-MACHINE", "Step Sequencer Drum Machine", "music", "1e1b4b", 51749u, {hexc("4f46e5"), hexc("3730a3"), hexc("e11d48"), hexc("312e81")}};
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
// organic and romantic scenes: flower, particles gathering into a heart, butterfly, candle, lake and moon, sunset sea, aurora, metaballs, birds, flow field, neon heart, vinyl, music bars, garden, creature chain
struct Flow : Scene {
  string v; struct Pp { double x,y,a,b; }; vector<Pp> p, bd;
  Flow() { v=P.v; Rng r(P.seed); for (int i=0;i<150;i++) p.push_back({r.f()*WW,r.f(),r.f(),r.f()}); for (int i=0;i<50;i++) bd.push_back({r.f()*WW,r.f(),r.f()-.5,r.f()-.5}); }
  static double hx(double a,double s){ return 0.0155*16*pow(sin(a),3)*s; }
  static double hy(double a,double s){ return 0.0155*s*(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a)); }
  void draw(Gfx& g, double t) override {
    if (v=="flower") {
      double bl=clampd(0.35+0.65*pow(sin(t*0.6),2)); g.line(0.8,0.98,0.8,0.55,0.018,C(60,140,70)); g.ellipse(0.95,0.8,0.1,0.035,-0.6,C(60,150,80));
      for (int L=0;L<3;L++) for (int k=0;k<8;k++){ double a=k/8.0*6.2832+t*0.2*(L+1)*0.5, Rr=(0.2-L*0.05)*bl; g.ellipse(0.8+Rr*0.55*cos(a),0.45+Rr*0.55*sin(a),Rr*0.55,Rr*0.22,a,mixc(A(L),WHITE,0.15*L),0.85); }
      g.circle(0.8,0.45,0.04,C(255,210,90)); return; }
    if (v=="heartmorph") {
      for (size_t i=0;i<p.size();i++){ double u=p[i].a*6.2832, k=0.8+0.2*p[i].b, X=0.8+hx(u,1.7)*k, Y=0.42-hy(u,1.7)*k, e=(sin(t*0.8)+1)/2; e=e*e*(3-2*e);
        double px=p[i].x+(X-p[i].x)*e+0.01*sin(t*3+i), py=p[i].y+(Y-p[i].y)*e+0.01*cos(t*3+i); g.glow(px,py,0.03,A(i),0.6); g.circle(px,py,0.008,A(i)); }
      return; }
    if (v=="butterfly") {
      double fl=fabs(sin(t*4)), x=0.8+0.5*sin(t*0.5), y=0.5+0.2*sin(t*0.9);
      double W[2][5]={{0.22,0.14,0.17,-0.1,0},{0.15,0.1,0.12,0.09,1}};
      for (int sg=-1;sg<=1;sg+=2) for (int k=0;k<2;k++){ g.ellipse(x+sg*W[k][2]*fl,y+W[k][3],W[k][0]*fl+0.01,W[k][1],sg*(k==0?-0.4:0.4),A((int)W[k][4]),0.9); g.glow(x+sg*W[k][2]*fl,y+W[k][3],0.15,A((int)W[k][4]),0.25); }
      g.rect(x-0.006,y-0.12,0.012,0.24,C(30,20,40)); return; }
    if (v=="candle") {
      g.rect(0.74,0.55,0.12,0.4,C(240,230,210)); double fl=0.03*sin(t*9)+0.02*sin(t*13);
      g.glow(0.8,0.45,0.5,C(255,150,50),0.5+0.1*sin(t*7)); g.ellipse(0.8+fl,0.46,0.04,0.09,0,C(255,150,40),0.9); g.ellipse(0.8+fl*0.6,0.48,0.022,0.06,0,C(255,240,170),1); g.line(0.8,0.53,0.8,0.56,0.006,C(30,30,30)); return; }
    if (v=="lake"||v=="sea") {
      double hz=0.55; g.rect(0,0,WW,hz,v=="sea"?mixc(g.bg,A(0),0.25):g.bg);
      if (v=="sea"){ double sy=0.35+0.1*sin(t*0.3); g.glow(0.8,sy,0.5,C(255,170,80),0.8); g.circle(0.8,sy,0.1,C(255,200,120)); }
      else { g.glow(1.1,0.22,0.3,C(230,235,255),0.6); g.circle(1.1,0.22,0.09,C(240,242,255)); for (int i=0;i<50;i++) g.circle(p[i].x,p[i].y*0.5,0.003,WHITE,0.4+0.5*fabs(sin(t+p[i].a*9))); }
      g.rect(0,hz,WW,1-hz,mixc(g.bg,A(1),0.25));
      for (int i=0;i<14;i++){ double yy=hz+0.03+i*0.03, x=0.8+0.12*sin(t*2+i)*(1+i*0.1); g.rect(x-0.12-i*0.02,yy,0.24+i*0.04,0.007,v=="sea"?C(255,220,170):C(230,235,255),0.5-i*0.03); }
      return; }
    if (v=="aurora") {
      for (int L=0;L<4;L++) for (int xi=0;xi<PW;xi++){ double x=xi/SC, y=0.3+0.1*L+0.12*sin(x*3+t*0.7+L)+0.05*sin(x*7-t); g.rect(x,y-0.15,1/SC+0.003,0.3,A(L),0.13); }
      for (int i=0;i<40;i++) g.circle(p[i].x,p[i].y,0.003,WHITE,0.6); return; }
    if (v=="metaballs") {
      for (int py=0;py<PH;py++) for (int px=0;px<PW;px++){ double x=(px+.5)/SC, y=(py+.5)/SC, f=0;
        for (int i=0;i<5;i++){ double bx=0.8+0.55*sin(t*0.8+i*1.9), by=0.5+0.32*cos(t*0.6+i*2.3); f+=0.0035/((x-bx)*(x-bx)+(y-by)*(y-by)+1e-4); }
        g.buf[py*PW+px]= f>0.7?mixc(A(0),A(1),clampd(f-0.7)*0.9):mixc(g.bg,A(0),clampd(f*0.35)); }
      return; }
    if (v=="boids") {
      for (size_t i=0;i<bd.size();i++){ double a=t*0.5+i*0.13, ex=0.8+0.55*cos(a*2+bd[i].x)*cos(a*0.5)+0.08*sin(i*1.7+t*3), ey=0.5+0.35*sin(a*2+bd[i].x)+0.05*cos(i+t*3);
        g.circle(ex,ey,0.012,A(i)); g.line(ex,ey,ex-0.03*cos(a*2+bd[i].x+1.5),ey-0.03*sin(a*2+bd[i].x+1.5),0.006,A(i),0.5); }
      return; }
    if (v=="field") {
      for (size_t i=0;i<p.size();i++){ double px=p[i].x, py=p[i].y;
        for (int k=0;k<8;k++){ double ang=sin(px*4+t*0.4)+cos(py*5-t*0.3), nx=px+0.012*cos(ang*2), ny=py+0.012*sin(ang*2); g.line(px,py,nx,ny,0.004,A(i),0.2+0.08*k); px=nx; py=ny; } }
      return; }
    if (v=="neonheart") {
      double f=0.75+0.25*sin(t*3);
      for (int k=0;k<60;k++){ double a=k/60.0*6.2832, b=(k+1)/60.0*6.2832; double x1=0.8+hx(a,1.5), y1=0.46-hy(a,1.5), x2=0.8+hx(b,1.5), y2=0.46-hy(b,1.5);
        g.glow(x1,y1,0.07,A(0),0.5*f); g.line(x1,y1,x2,y2,0.014,mixc(A(0),WHITE,0.6),f); }
      return; }
    if (v=="vinyl") {
      g.glow(0.8,0.5,0.5,A(0),0.2); g.circle(0.8,0.5,0.42,C(18,18,24)); for (int k=0;k<8;k++) g.ring(0.8,0.5,0.15+k*0.035,0.002,C(60,60,75),0.8);
      double a=t*2.4; g.circle(0.8,0.5,0.12,A(0)); g.heart(0.8,0.5,0.1,a,WHITE,0.9); g.circle(0.8,0.5,0.012,C(0,0,0)); g.line(1.45,0.1,1.0,0.42,0.012,C(200,200,215)); return; }
    if (v=="music") {
      for (int i=0;i<24;i++){ double h=0.08+0.45*fabs(sin(t*3+i*0.7)*cos(t*1.3+i*0.31)); g.rect(0.2+i*0.052,0.85-h,0.04,h,mixc(A(0),A(1),i/23.0)); g.glow(0.22+i*0.052,0.85-h,0.05,A(0),0.4); }
      return; }
    if (v=="garden") {
      for (int k=0;k<7;k++){ double x=0.2+k*0.19, h=0.25+0.18*((k*37)%5)/5.0; g.line(x,1.0,x+0.02*sin(t+k),1.0-h,0.012,C(70,150,80));
        for (int q=0;q<6;q++){ double a=q/6.0*6.2832+t*0.3; g.ellipse(x+0.02*sin(t+k)+0.035*cos(a),1.0-h+0.035*sin(a),0.035,0.018,a,A(k),0.9); }
        g.circle(x+0.02*sin(t+k),1.0-h,0.015,C(255,220,100)); }
      return; }
    double px[26], py[26]; for (int i=0;i<26;i++){ px[i]=0.8+0.6*sin(t*0.9-i*0.18); py[i]=0.5+0.3*sin(t*1.3-i*0.18+1); }
    for (int i=0;i<25;i++) g.line(px[i],py[i],px[i+1],py[i+1],0.04*(1-i/30.0),A(i));
    for (int i=0;i<26;i++) g.circle(px[i],py[i],0.022*(1-i/32.0),A(i/4));
    g.circle(px[0],py[0],0.012,WHITE); g.circle(px[0],py[0],0.005,C(0,0,0));
  }
};

static void usage() { puts("usage: ./app [--once | --ppm file.ppm [seconds]]   (animated true-colour terminal by default, Ctrl+C stops)"); }
int main(int argc, char** argv) {
  Gfx g(P.bg.empty() ? C(0,0,0) : hexc(P.bg)); Flow sc; string nm = P.name.substr(0, 24);
  auto frame = [&](double t) { g.clear(); sc.draw(g, t); g.text(nm, 0.03, 0.03, 0.07, WHITE, 0.85); };
  for (int i = 1; i < argc; i++) {
    if (!strcmp(argv[i], "--ppm") && i + 1 < argc) { double T = i + 2 < argc ? atof(argv[i+2]) : 4.0; for (double t = 0; t < T; t += 1/12.0) frame(t); frame(T); g.ppm(argv[i+1]); return 0; }
    if (!strcmp(argv[i], "--once")) { frame(0.0); fputs(g.ansi().c_str(), stdout); return 0; }
    usage(); return 1;
  }
  fputs("\033[?25l\033[2J", stdout);
  for (double t = 0;; t += 1/25.0) { frame(t); fputs(g.ansi().c_str(), stdout); fflush(stdout); this_thread::sleep_for(chrono::milliseconds(40)); }
}
