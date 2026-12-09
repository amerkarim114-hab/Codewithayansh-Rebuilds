// Bouncing-Ball-Physics-Sandbox  -  native C++ version (true-colour terminal, no libraries)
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
static P_t P = {"BOUNCING-BALL-PHYSICS-SANDBOX", "Bouncing Ball Physics Sandbox", "bounce", "1e1b4b", 26760u, {hexc("4f46e5"), hexc("3730a3"), hexc("e11d48"), hexc("312e81")}};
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
// physics: pendulum, double pendulum, spring-mass, newton cradle, bouncing balls / gas, projectile, incline, field lines, circuit
struct Phys : Scene {
  string v; struct B { double x,y,vx,vy,r; }; vector<B> b; double st[4]={2.0,2.5,0,0}, last=0; vector<pair<double,double>> tr;
  Phys() { v=P.v; Rng r(P.seed); int n=v=="gas"?26:7; for (int i=0;i<n;i++) b.push_back({0.2+r.f()*1.2,0.2+r.f()*0.6,(r.f()-.5)*0.8,(r.f()-.5)*0.8,0.02+r.f()*0.02}); }
  void draw(Gfx& g, double t) override {
    const Col G1=C(220,220,230);
    if (v=="pendulum") {
      for (int k=0;k<7;k++){ double L=0.5-k*0.03, a=0.5*cos(t*sqrt(9.8/(L*1.5))), x=0.45+k*0.11, y=0.08, bx=x+L*sin(a), by=y+L*cos(a);
        g.line(x,y,bx,by,0.003,C(200,200,220),0.7); g.glow(bx,by,0.06,A(k),0.8); g.circle(bx,by,0.03,A(k),1); }
      g.rect(0.55,0.06,0.5,0.02,C(120,120,140),1); return; }
    if (v=="double") {
      while (last<t) { double a1=st[0],a2=st[1],w1=st[2],w2=st[3], dt=0.004, Gc=9.8, d=a1-a2, den=2+1-cos(2*d);
        double aa1=(-Gc*3*sin(a1)-Gc*sin(a1-2*a2)-2*sin(d)*(w2*w2+w1*w1*cos(d)))/den;
        double aa2=(2*sin(d)*(w1*w1*2+Gc*2*cos(a1)+w2*w2*cos(d)))/den;
        st[0]=a1+w1*dt; st[1]=a2+w2*dt; st[2]=w1+aa1*dt; st[3]=w2+aa2*dt; last+=dt;
        tr.push_back({0.8+0.2*sin(st[0])+0.2*sin(st[1]), 0.35+0.2*cos(st[0])+0.2*cos(st[1])}); if (tr.size()>900) tr.erase(tr.begin()); }
      for (size_t i=0;i<tr.size();i+=6){ double f=i/6/150.0; g.circle(tr[i].first,tr[i].second,0.006,mixc(A(1),A(0),f),0.2+0.6*f); }
      double a1=st[0],a2=st[1],x1=0.8+0.2*sin(a1),y1=0.35+0.2*cos(a1),x2=x1+0.2*sin(a2),y2=y1+0.2*cos(a2);
      g.line(0.8,0.35,x1,y1,0.006,C(230,230,240)); g.line(x1,y1,x2,y2,0.006,C(230,230,240)); g.circle(x1,y1,0.025,A(0)); g.circle(x2,y2,0.025,A(1)); return; }
    if (v=="spring") {
      double x0=0.25,y=0.5,X=0.9+0.3*cos(t*2.2); double px=0,py=0;
      for (int i=0;i<41;i++){ double u=i/40.0, x=x0+(X-0.1-x0)*u, yy=y+((i>0&&i<40)?0.05*sin(u*40):0); if (i) g.line(px,py,x,yy,0.005,G1); px=x; py=yy; }
      g.rect(0.15,0.3,0.05,0.4,C(120,120,140)); g.rect(X-0.1,y-0.07,0.14,0.14,A(0)); g.glow(X-0.03,y,0.12,A(0),0.4);
      for (int i=0;i<90;i++) g.circle(0.1+1.4*i/90.0,0.85-0.1*cos(t*2.2-i*0.1),0.006,A(1),0.8); return; }
    if (v=="cradle") {
      double sw=max(0.0,sin(t*2.6)), sw2=max(0.0,-sin(t*2.6));
      for (int k=0;k<5;k++){ double a=k==0?-0.6*sw:(k==4?0.6*sw2:0.0), x=0.55+k*0.12, bx=x+0.4*sin(a), by=0.15+0.4*cos(a);
        g.line(x,0.15,bx,by,0.003,C(210,210,220)); g.glow(bx,by,0.06,A(0),0.5); g.circle(bx,by,0.06,mixc(A(0),C(230,230,240),0.4)); }
      g.rect(0.45,0.12,0.7,0.03,C(120,120,140)); return; }
    if (v=="projectile") {
      int angs[3]={35,50,65};
      for (int k=0;k<3;k++){ double a=angs[k]*M_PI/180, vx=cos(a), vy=sin(a), T=2*vy/1.6;
        for (int i=0;i<30;i++){ double u=T*i/30; g.circle(0.1+vx*u*1.4,0.9-(vy*u-0.8*u*u)*1.4,0.006,A(k),0.5); }
        double u=fmodp(t*0.4+k*0.3,T), x=0.1+vx*u*1.4, y=0.9-(vy*u-0.8*u*u)*1.4; g.glow(x,y,0.07,A(k),0.9); g.circle(x,y,0.02,WHITE); }
      g.rect(0,0.9,WW,0.1,C(40,60,40)); return; }
    if (v=="incline") {
      g.poly({0.15,0.85,1.45,0.85,1.45,0.3},C(70,80,110)); double u=fmodp(t*0.3,1.0), bx=1.38-1.15*u, by=0.32+0.48*u;
      g.poly({bx-0.05,by-0.09,bx+0.05,by-0.09,bx+0.05,by,bx-0.05,by},A(0));
      g.line(bx,by-0.05,bx,by+0.15,0.005,A(1)); g.line(bx,by-0.05,bx-0.18,by+0.03,0.005,A(2)); return; }
    if (v=="field") {
      double qs[2]={0.5,1.1}; int sg[2]={1,-1};
      for (int i=0;i<2;i++){ Col c=sg[i]>0?A(0):A(1); g.glow(qs[i],0.5,0.12,c,0.9); g.circle(qs[i],0.5,0.035,c); }
      for (int k=0;k<14;k++){ double a=k/14.0*6.28, x=0.5+0.04*cos(a), y=0.5+0.04*sin(a);
        for (int i=0;i<70;i++){ double ex=0,ey=0; for (int j=0;j<2;j++){ double d2=(x-qs[j])*(x-qs[j])+(y-0.5)*(y-0.5)+1e-4, d=sqrt(d2); ex+=sg[j]*(x-qs[j])/(d2*d); ey+=sg[j]*(y-0.5)/(d2*d); }
          double m=hypot(ex,ey)+1e-9; x+=ex/m*0.012; y+=ey/m*0.012; g.circle(x,y,0.004,WHITE,0.3+0.5*fabs(sin(i*0.2-t*5))); } }
      return; }
    if (v=="circuit") {
      double pts[4][2]={{0.3,0.3},{1.3,0.3},{1.3,0.75},{0.3,0.75}};
      for (int i=0;i<4;i++) g.line(pts[i][0],pts[i][1],pts[(i+1)%4][0],pts[(i+1)%4][1],0.008,C(170,180,200));
      g.rect(0.25,0.45,0.1,0.2,A(0)); g.text("V",0.265,0.5,0.1,WHITE); g.rect(0.75,0.26,0.3,0.08,A(1)); g.text("R",0.87,0.215,0.06,WHITE);
      for (int i=0;i<48;i++){ double u=fmodp(i/48.0+t*0.25,1.0)*4; int k=(int)u%4; double f=u-(int)u;
        g.glow(pts[k][0]+(pts[(k+1)%4][0]-pts[k][0])*f,pts[k][1]+(pts[(k+1)%4][1]-pts[k][1])*f,0.035,C(255,230,120),0.9); }
      return; }
    // bouncing balls / gas particles
    double dt=0.03;
    for (auto& q : b) { q.x+=q.vx*dt; q.y+=q.vy*dt; if (v!="gas") q.vy+=0.9*dt;
      if (q.x<q.r||q.x>WW-q.r) { q.vx=-q.vx; q.x=min(max(q.x,q.r),WW-q.r); }
      if (q.y>1-q.r) { q.vy=-fabs(q.vy)*(v!="gas"?0.95:1.0); q.y=1-q.r; }
      if (q.y<q.r) { q.vy=fabs(q.vy); q.y=q.r; } }
    for (size_t i=0;i<b.size();i++){ Col c=A(i); g.glow(b[i].x,b[i].y,b[i].r*3,c,0.5); g.circle(b[i].x,b[i].y,b[i].r,c); }
  }
};

static void usage() { puts("usage: ./app [--once | --ppm file.ppm [seconds]]   (animated true-colour terminal by default, Ctrl+C stops)"); }
int main(int argc, char** argv) {
  Gfx g(P.bg.empty() ? C(0,0,0) : hexc(P.bg)); Phys sc; string nm = P.name.substr(0, 24);
  auto frame = [&](double t) { g.clear(); sc.draw(g, t); g.text(nm, 0.03, 0.03, 0.07, WHITE, 0.85); };
  for (int i = 1; i < argc; i++) {
    if (!strcmp(argv[i], "--ppm") && i + 1 < argc) { double T = i + 2 < argc ? atof(argv[i+2]) : 4.0; for (double t = 0; t < T; t += 1/12.0) frame(t); frame(T); g.ppm(argv[i+1]); return 0; }
    if (!strcmp(argv[i], "--once")) { frame(0.0); fputs(g.ansi().c_str(), stdout); return 0; }
    usage(); return 1;
  }
  fputs("\033[?25l\033[2J", stdout);
  for (double t = 0;; t += 1/25.0) { frame(t); fputs(g.ansi().c_str(), stdout); fflush(stdout); this_thread::sleep_for(chrono::milliseconds(40)); }
}
