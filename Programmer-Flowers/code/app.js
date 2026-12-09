
const s=document.getElementById('s'),NS='http://www.w3.org/2000/svg';function el(n,a,p){const e=document.createElementNS(NS,n);for(const k in a)e.setAttribute(k,a[k]);(p||s).appendChild(e);return e}
function build(){s.innerHTML='';const g=el('g',{});
for(const side of [-1,1]){const X=x=>400+side*x;
const d=`M400 540 C ${X(40)} 470 ${X(210)} 420 ${X(230)} 250 C ${X(240)} 180 ${X(190)} 130 ${X(150)} 110`;
const p=el('path',{d,fill:'none',stroke:'#2a9d8f','stroke-width':4,'stroke-linecap':'round'},g);const L=p.getTotalLength();p.style.strokeDasharray=L;p.style.strokeDashoffset=L;p.style.animation='gr 3s ease-out forwards';
for(let i=1;i<=9;i++){const q=p.getPointAtLength(L*i/10);const dl=.5+i*.28;const ang=(i%2?-1:1)*40+(side>0?0:180)*0;
const lf=el('path',{d:'M0 0 C 14 -16 34 -14 44 0 C 34 14 14 16 0 0',fill:i%2?'#2a9d8f':'#1f7a70',transform:`translate(${q.x},${q.y}) rotate(${(i%2?-35:35)+(side<0?180-0:0)*(side<0?1:0)*0}) scale(${side*(i%2?1:-1)},1)`},g);lf.style.opacity=0;lf.style.animation=`pop .6s ${dl}s ease-out forwards`;}
const tip=p.getPointAtLength(L);const fg=el('g',{transform:`translate(${tip.x},${tip.y}) scale(1.9)`},g);fg.style.opacity=0;fg.style.animation='pop .9s 3s ease-out forwards';
for(let k=0;k<6;k++){el('ellipse',{cx:0,cy:-18,rx:9,ry:20,fill:k%2?'#ffb59a':'#ffcdb2',transform:`rotate(${k*60-150})`},fg)}el('circle',{r:6,fill:'#e76f51'},fg);
for(let k=0;k<4;k++){const q=p.getPointAtLength(L*(.35+k*.17));const dt=el('circle',{cx:q.x+side*14,cy:q.y-8,r:3,fill:'#e9f5db'},g);dt.style.opacity=0;dt.style.animation=`pop .5s ${1.5+k*.4}s ease-out forwards`}}
}
build();addEventListener('pointerdown',build);
