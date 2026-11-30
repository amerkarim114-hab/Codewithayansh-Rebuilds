/* محرك الألعاب. كل لعبة بتاخد (عنصر الصفحة، دالة الإنهاء) */
const $$ = {
  shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a},
  ar(n){return Number(n).toLocaleString('ar-EG')},
  norm(s){return String(s).trim().replace(/[\u064B-\u0652\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\s+/g,' ')},
  esc(s){return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
};
const Games = {
  timers:[],
  stop(){this.timers.forEach(t=>{clearInterval(t);clearTimeout(t)});this.timers=[]},
  run(id, el, finish){
    this.stop();
    const g = GAMES.find(x=>x.id===id); if(!g){el.innerHTML='<p>اللعبة مش موجودة</p>';return}
    const fn = {
      "nahw-mcq":()=>this.quiz(el,MCQ_NAHW,g.sec,finish),
      "balagha-tf":()=>this.quiz(el,TF_BALAGHA.map(x=>({q:x.q,o:["صح","غلط"],a:x.a?0:1,why:x.why})),g.sec,finish),
      "vocab-matching":()=>this.match(el,MATCH,finish),
      "antonyms-memory":()=>this.memory(el,ANTONYMS,finish),
      "scramble-sentences":()=>this.scramble(el,finish),
      "fill-signs":()=>this.quiz(el,FILL.map(x=>({q:x.q,o:x.o,a:x.a,why:"الإجابة الصح: "+x.o[x.a]})),0,finish),
      "classify-irab":()=>this.classify(el,finish),
      "wordsearch-balagha":()=>this.wordsearch(el,finish),
      "puzzle-easy":()=>this.puzzle(el,PUZ_EASY,finish),
      "puzzle-hard":()=>this.puzzle(el,PUZ_HARD,finish),
      "escape-library":()=>this.escape(el,finish)
    }[id];
    fn();
  },
  /* اختيار من متعدد مع مؤقت اختياري */
  quiz(el,qs,sec,finish){
    qs=$$.shuffle(qs); let i=0,score=0;
    const show=()=>{
      const q=qs[i]; let locked=false;
      el.innerHTML=`${sec?'<div class="timer"><i id="tb"></i></div>':''}<div class="qtext">${$$.esc(q.q)}</div><div class="opts">${q.o.map((o,k)=>`<button class="opt" data-k="${k}">${$$.esc(o)}</button>`).join('')}</div><div id="why"></div>`;
      const lock=(k)=>{
        if(locked)return;locked=true;Games.stop();
        const bs=el.querySelectorAll('.opt');bs[q.a].classList.add('ok');
        if(k===q.a)score++;else if(k>=0)bs[k].classList.add('bad');
        el.querySelector('#why').innerHTML=`<div class="why">${k===q.a?'✅ صح. ':(k<0?'⏰ الوقت خلص. ':'❌ غلط. ')}${$$.esc(q.why||'')}</div><div class="row"><button class="btn" id="nx">${i+1<qs.length?'السؤال اللي بعده':'شوف نتيجتك'}</button></div>`;
        el.querySelector('#nx').onclick=()=>{i++;i<qs.length?show():finish(score,qs.length)};
        window.onGameProgress&&window.onGameProgress(i+1,qs.length);
      };
      el.querySelectorAll('.opt').forEach(b=>b.onclick=()=>lock(+b.dataset.k));
      if(sec){const t0=Date.now();const iv=setInterval(()=>{const r=1-(Date.now()-t0)/(sec*1000);const tb=el.querySelector('#tb');if(tb)tb.style.width=Math.max(0,r*100)+'%';if(r<=0)lock(-1)},100);Games.timers.push(iv)}
      window.onGameProgress&&window.onGameProgress(i,qs.length);
    };
    show();
  },
  /* وصّل */
  match(el,pairs,finish){
    const L=$$.shuffle(pairs.map((p,k)=>({t:p[0],k}))),R=$$.shuffle(pairs.map((p,k)=>({t:p[1],k})));
    let selL=null,done=0,mistakes=0;
    el.innerHTML=`<div class="qtext">وصّل كل كلمة بمعناها</div><div class="pairs"><div class="opts" id="l">${L.map(x=>`<button class="tile" data-k="${x.k}">${$$.esc(x.t)}</button>`).join('')}</div><div class="opts" id="r">${R.map(x=>`<button class="tile" data-k="${x.k}">${$$.esc(x.t)}</button>`).join('')}</div></div>`;
    const ls=[...el.querySelectorAll('#l .tile')],rs=[...el.querySelectorAll('#r .tile')];
    ls.forEach(b=>b.onclick=()=>{ls.forEach(x=>x.classList.remove('sel'));b.classList.add('sel');selL=b});
    rs.forEach(b=>b.onclick=()=>{
      if(!selL)return;
      if(selL.dataset.k===b.dataset.k){selL.classList.remove('sel');selL.classList.add('done');b.classList.add('done');selL=null;done++;window.onGameProgress&&window.onGameProgress(done,pairs.length);if(done===pairs.length)setTimeout(()=>finish(Math.max(0,pairs.length-mistakes),pairs.length),500)}
      else{mistakes++;b.classList.add('bad');setTimeout(()=>b.classList.remove('bad'),500)}
    });
  },
  /* ذاكرة */
  memory(el,pairs,finish){
    const cards=$$.shuffle(pairs.flatMap((p,k)=>[{t:p[0],k},{t:p[1],k}]));
    let open=[],found=0,moves=0,busy=false;
    el.innerHTML=`<div class="qtext">اقلب كارتين: الكلمة وعكسها</div><div class="mem">${cards.map((c,i)=>`<button class="tile down" data-i="${i}">${$$.esc(c.t)}</button>`).join('')}</div>`;
    const bs=[...el.querySelectorAll('.tile')];
    bs.forEach(b=>b.onclick=()=>{
      if(busy||!b.classList.contains('down'))return;
      b.classList.remove('down');open.push(b);
      if(open.length===2){
        moves++;busy=true;const [a,c]=open;
        if(cards[a.dataset.i].k===cards[c.dataset.i].k){a.classList.add('done');c.classList.add('done');found++;open=[];busy=false;window.onGameProgress&&window.onGameProgress(found,pairs.length);
          if(found===pairs.length)setTimeout(()=>finish(Math.max(1,pairs.length-Math.max(0,moves-pairs.length-2)),pairs.length),500)}
        else setTimeout(()=>{a.classList.add('down');c.classList.add('down');open=[];busy=false},800);
      }
    });
  },
  /* رتّب الجملة */
  scramble(el,finish){
    const ss=$$.shuffle(SCRAMBLE);let i=0,score=0;
    const show=()=>{
      const words=SCRAMBLE.includes(ss[i])?ss[i].split(' '):[];let pick=[];
      let bank=$$.shuffle(words.map((w,k)=>({w,k})));
      const draw=()=>{
        el.innerHTML=`<div class="qtext">رتّب الجملة (${$$.ar(i+1)} من ${$$.ar(ss.length)})</div><div class="words" id="ans">${pick.map(x=>`<button class="w" data-k="${x.k}">${$$.esc(x.w)}</button>`).join('')}</div><div class="words bank" id="bank">${bank.map(x=>`<button class="w" data-k="${x.k}">${$$.esc(x.w)}</button>`).join('')}</div><div class="row"><button class="btn ghost" id="rs">ابدأ من جديد</button><button class="btn" id="ck" ${bank.length?'disabled':''}>تأكيد</button></div><div id="why"></div>`;
        el.querySelectorAll('#bank .w').forEach(b=>b.onclick=()=>{const x=bank.find(y=>y.k==b.dataset.k);bank=bank.filter(y=>y!==x);pick.push(x);draw()});
        el.querySelectorAll('#ans .w').forEach(b=>b.onclick=()=>{const x=pick.find(y=>y.k==b.dataset.k);pick=pick.filter(y=>y!==x);bank.push(x);draw()});
        el.querySelector('#rs').onclick=()=>{bank=$$.shuffle(words.map((w,k)=>({w,k})));pick=[];draw()};
        el.querySelector('#ck').onclick=()=>{
          const ok=pick.map(x=>x.w).join(' ')===ss[i];if(ok)score++;
          el.querySelector('#why').innerHTML=`<div class="why">${ok?'✅ تمام':'❌ الجملة الصح: '+$$.esc(ss[i])}</div>`;
          el.querySelector('#ck').outerHTML=`<button class="btn" id="nx">${i+1<ss.length?'اللي بعدها':'شوف نتيجتك'}</button>`;
          el.querySelector('#nx').onclick=()=>{i++;i<ss.length?show():finish(score,ss.length)};
          window.onGameProgress&&window.onGameProgress(i+1,ss.length);
        };
      };draw();
    };show();
  },
  /* صنّف */
  classify(el,finish){
    const items=$$.shuffle(CLASSIFY);let i=0,score=0;
    const show=()=>{
      const it=items[i];
      el.innerHTML=`<div class="center"><span class="badge">${$$.ar(i+1)} من ${$$.ar(items.length)}</span></div><div class="qtext center">${$$.esc(it.w)}</div><div class="center" style="margin-bottom:12px">الكلمة: <b style="font-size:24px;color:var(--teal)">${$$.esc(it.t)}</b> إيه موقعها؟</div><div class="opts">${CLASSIFY_OPTS.map((o,k)=>`<button class="opt" data-k="${k}">${o}</button>`).join('')}</div>`;
      el.querySelectorAll('.opt').forEach(b=>b.onclick=()=>{
        const k=+b.dataset.k;const bs=el.querySelectorAll('.opt');bs.forEach(x=>x.style.pointerEvents='none');bs[it.a].classList.add('ok');
        if(k===it.a)score++;else b.classList.add('bad');
        window.onGameProgress&&window.onGameProgress(i+1,items.length);
        setTimeout(()=>{i++;i<items.length?show():finish(score,items.length)},900);
      });
    };show();
  },
  /* دوّر على الكلمة */
  wordsearch(el,finish){
    const N=9,letters='ابتثجحخدذرزسشصضطظعغفقكلمنهوي';
    const g=Array.from({length:N},()=>Array(N).fill(''));const placed=[];
    for(const w of $$.shuffle(WS_WORDS)){
      const cs=[...w];let ok=false;
      for(let t=0;t<200&&!ok;t++){
        const horiz=Math.random()<.5,rev=Math.random()<.5;const cc=rev?cs.slice().reverse():cs;
        const r=Math.floor(Math.random()*(horiz?N:N-cc.length+1)),c=Math.floor(Math.random()*(horiz?N-cc.length+1:N));
        const cells=cc.map((ch,k)=>horiz?[r,c+k]:[r+k,c]);
        if(cells.every(([a,b],k)=>g[a][b]===''||g[a][b]===cc[k])){cells.forEach(([a,b],k)=>g[a][b]=cc[k]);placed.push({w,cells});ok=true}
      }
    }
    for(let a=0;a<N;a++)for(let b=0;b<N;b++)if(!g[a][b])g[a][b]=letters[Math.floor(Math.random()*letters.length)];
    let first=null,found=new Set();
    el.innerHTML=`<div class="qtext center">دوس على أول حرف وبعدين آخر حرف في الكلمة</div><div class="ws" style="grid-template-columns:repeat(${N},1fr)">${g.flatMap((row,a)=>row.map((ch,b)=>`<button data-r="${a}" data-c="${b}">${ch}</button>`)).join('')}</div><div class="flist">${placed.map(p=>`<span data-w="${p.w}">${p.w}</span>`).join('')}</div>`;
    const cell=(a,b)=>el.querySelector(`.ws button[data-r="${a}"][data-c="${b}"]`);
    el.querySelectorAll('.ws button').forEach(btn=>btn.onclick=()=>{
      const r=+btn.dataset.r,c=+btn.dataset.c;
      if(!first){first=[r,c];btn.classList.add('sel');return}
      const [r0,c0]=first;cell(r0,c0).classList.remove('sel');first=null;
      if(r0!==r&&c0!==c)return;
      const cells=[];if(r0===r){const s=Math.min(c0,c),e=Math.max(c0,c);for(let k=s;k<=e;k++)cells.push([r,k])}else{const s=Math.min(r0,r),e=Math.max(r0,r);for(let k=s;k<=e;k++)cells.push([k,c])}
      const key=cells.map(x=>x.join()).join('|');
      for(const p of placed){
        const pk=p.cells.map(x=>x.join()).join('|');
        if(!found.has(p.w)&&(pk===key||p.cells.slice().reverse().map(x=>x.join()).join('|')===key)){
          found.add(p.w);cells.forEach(([a,b])=>cell(a,b).classList.add('found'));el.querySelector(`.flist [data-w="${p.w}"]`).classList.add('on');
          window.onGameProgress&&window.onGameProgress(found.size,placed.length);
          if(found.size===placed.length)setTimeout(()=>finish(placed.length,placed.length),600);
        }
      }
    });
  },
  /* ركّبها: بدّل قطعتين لحد ما الجملة تتظبط */
  puzzle(el,phrase,finish){
    const words=phrase.split(' ');let order=$$.shuffle(words.map((w,k)=>k));
    while(order.every((v,i)=>v===i))order=$$.shuffle(order);
    let sel=null,moves=0;const cols=words.length>10?3:2;
    const draw=()=>{
      el.innerHTML=`<div class="qtext center">بدّل مكان قطعتين لحد ما الجملة تتظبط (من اليمين للشمال)</div><div class="center note" style="margin-bottom:10px">حركات: ${$$.ar(moves)}</div><div class="puz" style="grid-template-columns:repeat(${cols+1},1fr)">${order.map((k,i)=>`<button class="tile ${sel===i?'sel':''} ${k===i?'done':''}" data-i="${i}">${$$.esc(words[k])}</button>`).join('')}</div>`;
      el.querySelectorAll('.tile').forEach(b=>b.onclick=()=>{
        const i=+b.dataset.i;
        if(order[i]===i)return;
        if(sel===null){sel=i;draw();return}
        if(sel===i){sel=null;draw();return}
        [order[sel],order[i]]=[order[i],order[sel]];sel=null;moves++;
        const right=order.filter((k,x)=>k===x).length;window.onGameProgress&&window.onGameProgress(right,words.length);
        draw();
        if(order.every((k,x)=>k===x))setTimeout(()=>{el.innerHTML=`<div class="center"><div class="qtext">${$$.esc(phrase)}</div></div>`;setTimeout(()=>finish(Math.max(1,words.length-Math.max(0,moves-words.length)),words.length),1200)},400);
      });
    };draw();
  },
  /* غرفة الهروب */
  escape(el,finish){
    let i=0,hints=0;
    const show=()=>{
      const q=ESCAPE[i];
      el.innerHTML=`<div class="locks">${ESCAPE.map((_,k)=>`<span class="${k<i?'open':''}">${k<i?ESCAPE_CODE[k]:'🔒'}</span>`).join('')}</div><div class="qtext center">${$$.esc(q.q)}</div><input type="text" id="ans" placeholder="اكتب الإجابة" autocomplete="off"><div class="row"><button class="btn" id="ok">افتح القفل</button><button class="btn ghost" id="hint">تلميح</button></div><div id="why"></div>`;
      const inp=el.querySelector('#ans');inp.focus();
      const check=()=>{
        const v=$$.norm(inp.value);
        if(q.a.map($$.norm).includes(v)){i++;window.onGameProgress&&window.onGameProgress(i,ESCAPE.length);
          if(i<ESCAPE.length)show();else{el.innerHTML=`<div class="locks">${[...ESCAPE_CODE].map(c=>`<span class="open">${c}</span>`).join('')}</div><div class="center"><div class="qtext">فتحت كل الأقفال! الكلمة السرية: «${ESCAPE_CODE}»</div></div>`;setTimeout(()=>finish(Math.max(1,ESCAPE.length-hints),ESCAPE.length),1500)}
        }else{el.querySelector('#why').innerHTML='<div class="why">❌ مش الإجابة دي. جرّب تاني.</div>'}
      };
      el.querySelector('#ok').onclick=check;inp.onkeydown=e=>{if(e.key==='Enter')check()};
      el.querySelector('#hint').onclick=()=>{hints++;el.querySelector('#why').innerHTML=`<div class="why">💡 ${$$.esc(q.h)}</div>`};
    };show();
  }
};
