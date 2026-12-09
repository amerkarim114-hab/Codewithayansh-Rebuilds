const c=document.getElementById('c'),g=c.getContext('2d'),m=document.getElementById('m');let B=Array.from({length:6},()=>Array(7).fill(0)),turn=1,over=false;
function d(){g.clearRect(0,0,490,420);for(let r=0;r<6;r++)for(let k=0;k<7;k++){g.fillStyle=['#0b1d3a','#ffd23f','#ff4d4d'][B[r][k]];g.beginPath();g.arc(35+k*70,35+r*70,28,0,7);g.fill()}}
function drop(k,p){for(let r=5;r>=0;r--)if(!B[r][k]){B[r][k]=p;return r}return -1}
function win(p){for(let r=0;r<6;r++)for(let k=0;k<7;k++)for(const [a,b] of [[0,1],[1,0],[1,1],[1,-1]]){let n=0;for(let i=0;i<4;i++){const y=r+a*i,x=k+b*i;if(y>=0&&y<6&&x>=0&&x<7&&B[y][x]==p)n++}if(n==4)return true}return false}
function ai(){for(const p of [2,1]){for(let k=0;k<7;k++){const r=drop(k,p);if(r>=0){const w=win(p);B[r][k]=0;if(w){drop(k,2);return}}}}const o=[3,2,4,1,5,0,6].filter(k=>!B[0][k]);drop(o[0],2)}
function play(k){if(over||B[0][k])return;drop(k,1);if(win(1)){m.textContent='You win';over=true}else{ai();if(win(2)){m.textContent='Computer wins';over=true}else m.textContent='Your move'}d()}
c.onclick=e=>play(Math.floor((e.clientX-c.getBoundingClientRect().left)/70));d();if(location.search.includes('demo'))[3,3,2,4,3].forEach(k=>play(k));