const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];const rnd=(a,b)=>a+Math.random()*(b-a),ri=(a,b)=>Math.floor(rnd(a,b+1)),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const KEY=location.pathname;const load=(k,d)=>{try{const v=localStorage.getItem(KEY+k);return v==null?d:JSON.parse(v)}catch(e){return d}},save=(k,v)=>{try{localStorage.setItem(KEY+k,JSON.stringify(v))}catch(e){}};
function fit(c,w,h){const d=Math.min(devicePixelRatio||1,2);const W=w||c.clientWidth||c.parentElement.clientWidth,H=h||c.clientHeight||Math.round(W*.6);c.width=W*d;c.height=H*d;c.style.width=W+'px';c.style.height=H+'px';const g=c.getContext('2d');g.setTransform(d,0,0,d,0,0);c.W=W;c.H=H;return g}
function fmt(n,d=2){return Number.isFinite(n)?(+n.toFixed(d)).toLocaleString('en-US'):'-'}
function esc(s){return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}

let H=load('h',[{n:'Pray on time',d:{}},{n:'Study 2 hours',d:{}},{n:'Walk 20 minutes',d:{}}]);const N=28;const day=i=>{const d=new Date();d.setDate(d.getDate()-(N-1-i));return d.toISOString().slice(0,10)};
function streak(h){let s=0;for(let i=N-1;i>=0;i--){if(h.d[day(i)])s++;else if(i<N-1||true){if(i==N-1)continue;break}}return s}
function best(h){let b=0,c=0;for(let i=0;i<N;i++){if(h.d[day(i)]){c++;b=Math.max(b,c)}else c=0}return b}
function draw(){let s='<tr><th>Habit</th>';for(let i=0;i<N;i++){s+='<th style="padding:2px;text-align:center;font-size:10px">'+day(i).slice(8)+'</th>'}s+='<th>Streak</th><th>Best</th><th>Rate</th><th></th></tr>';
H.forEach((h,k)=>{s+='<tr><td style="white-space:nowrap"><b>'+esc(h.n)+'</b></td>';let c=0;for(let i=0;i<N;i++){const on=h.d[day(i)];if(on)c++;s+='<td style="padding:2px"><div data-k='+k+' data-i='+i+' style="width:16px;height:16px;border-radius:4px;cursor:pointer;background:'+(on?'#4f46e5':'#e5e7eb')+'"></div></td>'}
s+='<td>'+streak(h)+' d</td><td>'+best(h)+' d</td><td>'+Math.round(100*c/N)+'%</td><td><button class=red style="padding:2px 8px" data-del='+k+'>x</button></td></tr>'});$('#T').innerHTML=s;
$$('[data-i]').forEach(e=>e.onclick=()=>{const h=H[e.dataset.k],d=day(+e.dataset.i);h.d[d]=!h.d[d];save('h',H);draw()});$$('[data-del]').forEach(e=>e.onclick=()=>{H.splice(+e.dataset.del,1);save('h',H);draw()})}
$('#add').onclick=()=>{const n=$('#h').value.trim();if(!n)return;H.push({n,d:{}});$('#h').value='';save('h',H);draw()};draw();