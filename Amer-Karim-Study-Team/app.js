/* موقع عامر كريم: الراوتر، الحسابات، الصفحات، العجلة */
const LS = {
  get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},
  set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
};
const App = {
  users(){return LS.get('ak_users',{})},
  save(u){const us=this.users();us[u.id]=u;LS.set('ak_users',us)},
  me(){const id=LS.get('ak_session',null);if(!id)return null;return this.users()[id]||null},
  today(){const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()},
  dayNum(){return Math.floor(Date.now()/864e5)},
  async hash(s){
    try{const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('ak|'+s));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
    catch(e){let h=5381;for(const c of 'ak|'+s)h=((h<<5)+h+c.charCodeAt(0))|0;return 'f'+h}
  },
  normId(s){return s.trim().toLowerCase().replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\s+/g,'')},
  toast(m){const t=document.createElement('div');t.className='toast';t.textContent=m;document.body.appendChild(t);setTimeout(()=>t.remove(),2400)},
  touch(u){ // سلسلة الأيام
    const t=this.dayNum();
    if(u.lastDay===t)return u;
    u.streak=(u.lastDay===t-1)?(u.streak||0)+1:1;u.lastDay=t;this.save(u);return u;
  },
  addPoints(n){const u=this.me();if(!u)return;u.points=(u.points||0)+n;this.save(u)},
  share(text){
    if(navigator.share){navigator.share({text}).catch(()=>{})}
    else if(navigator.clipboard){navigator.clipboard.writeText(text).then(()=>this.toast('اتنسخ'),()=>this.toast('مقدرتش أنسخ'))}
  },
  copy(text){navigator.clipboard?navigator.clipboard.writeText(text).then(()=>this.toast('اتنسخ'),()=>this.toast('مقدرتش أنسخ')):this.toast('النسخ مش متاح')}
};

/* ---------- القالب العام ---------- */
function shell(inner){
  const u=App.me();
  return `<header class="top">
    <a class="logo" href="#/"><img class="ak-ava" src="../assets/9-amer-264.webp" alt="Eng. Amer Karim" width="34" height="34"><i>ع</i><span>${SITE.name}<small>${SITE.tagline}</small></span></a>
    <nav class="nav">${u?`<a class="pill gold" href="#/home">${$$.esc(u.name.split(' ')[0])} · ${$$.ar(u.points||0)} نقطة</a><button class="pill" id="lo">خروج</button>`:`<a class="pill" href="#/login">👤 دخول</a>`}</nav>
  </header><main>${inner}</main><footer>${SITE.tagline}.<small>موقع ${SITE.name} · الحسابات والنقط بتتحفظ على جهازك</small></footer>`;
}
function steps(n){return `<div class="steps">${['اختار مرحلتك','اعمل حسابك','لف العجلة'].map((s,i)=>`<span class="step ${i+1===n?'on':''}"><b>${$$.ar(i+1)}</b>${s}</span>`).join('')}</div>`}
function q(){return QUOTES[App.dayNum()%QUOTES.length]}
function gradeOf(id){return GRADES.find(g=>g.id===id)}
function backBtn(href,label){return `<a class="pill" href="${href}" style="margin:6px 0">${label||'رجوع'} ›</a>`}

/* ---------- الصفحات ---------- */
const Pages = {
  landing(){
    return `<section class="hero">
      <div class="mono" style="font-size:min(11vw,60px)">عامر</div>
      <h1 class="big" style="margin-top:22px">موقع <em>${SITE.name}</em></h1>
      <div class="tag">${SITE.tagline}</div>
      <p class="lead">${SITE.lead}</p>
      <div class="chips">
        <a class="chip" href="#/contests">مسابقات</a><a class="chip" href="#/games">ألعاب</a><a class="chip" href="#/quick">ع السريع</a>
        <a class="chip" href="#/tips">نصايح</a><a class="chip" href="#/videos">فيديوهات تحفيزية</a><a class="chip" href="#/daily">سؤال اليوم</a>
      </div>
      <p class="lead">هكون جزء من يومك</p>
      <a class="btn gold next" href="#/grades">الصفحة التالية ‹</a>
    </section>`;
  },
  grades(){
    const u=App.me();
    return `<div class="row" style="justify-content:flex-start">${backBtn('#/')}</div>
    <p class="eyebrow">أهلًا بيك في موقع ${SITE.name}</p>
    <div class="quote"><div class="q">“</div><div><small>هقولك إيه النهارده؟</small><b>${q()}</b></div></div>
    <h2 class="title">اختار مرحلتك</h2>${steps(1)}
    <div class="grid">${GRADES.map(g=>`<a class="card gcard" href="#/grades/${g.id}"><span class="arr">‹</span><span class="ic">${g.ic}</span><small>طلاب</small><b>${g.t}</b><small>${g.d}</small></a>`).join('')}</div>
    ${u?`<div class="row"><a class="btn gold" href="#/home">كمّل على حسابك</a></div>`:''}`;
  },
  grade(id){
    const g=gradeOf(id);if(!g)return Pages.grades();
    const u=App.me();
    return `<div class="row" style="justify-content:flex-start">${backBtn('#/grades','المراحل')}</div>
    <p class="eyebrow">${g.d}</p><h2 class="title">${g.t}</h2>${steps(2)}
    <div class="panel wide center"><h2>اعمل حسابك وابدأ</h2><p class="hint">${g.pitch} سجّل برقم موبايلك أو إيميلك، وهتلاقي عجلة بتختارلك كل يوم حاجة جديدة: ألعاب، «ع السريع»، مسابقات، نصيحة وسؤال اليوم.</p>
    <div class="row">${u?`<a class="btn gold" href="#/home">روح لحسابك</a>`:`<a class="btn gold" href="#/signup?grade=${g.id}">اعمل حساب</a><a class="btn ghost" href="#/login?next=${encodeURIComponent('/grades/'+g.id)}">عندي حساب</a>`}</div>
    <p class="foot"><a href="#/try">أو جرّب الألعاب الأول من غير حساب</a></p></div>`;
  },
  signup(p){
    const sel=p.get('grade')||'';
    return `<div class="row" style="justify-content:flex-start">${backBtn('#/grades')}</div>
    <div class="panel"><p class="note">انضم لموقع ${SITE.name}</p><h2>اعمل حسابك</h2><p class="hint">دقيقة واحدة، وهتلاقي ألعاب مرحلتك مستنياك</p>
    <form id="f" novalidate>
      <label>اسمك بالكامل</label><input type="text" id="n" autocomplete="name">
      <label>رقم الموبايل أو الإيميل</label><input type="text" id="i" autocomplete="username" inputmode="email" dir="ltr" style="text-align:right"><div class="note">هتسجل دخولك بيه بعد كده.</div>
      <label>كلمة السر</label><div class="pw"><input type="password" id="p" autocomplete="new-password"><button type="button" id="sh">إظهار</button></div>
      <label>مرحلتك</label><div class="radios">${GRADES.map(g=>`<label class="radio"><input type="radio" name="g" value="${g.id}" ${g.id===sel?'checked':''}><b>${g.t}</b><span>${g.d}</span></label>`).join('')}</div>
      <div class="err" id="e"></div>
      <button class="btn full gold" type="submit">يلا نبدأ</button>
    </form><p class="foot">عندك حساب؟ <a href="#/login">سجّل دخولك</a></p></div>`;
  },
  login(p){
    const next=p.get('next')||'';
    return `<div class="row" style="justify-content:flex-start">${backBtn('#/grades')}</div>
    <div class="panel"><p class="note">أهلًا بيك تاني</p><h2>سجّل دخولك</h2><p class="hint">ادخل بحسابك وكمّل من مكان ما وقفت</p>
    <form id="f" novalidate>
      <label>رقم الموبايل أو الإيميل</label><input type="text" id="i" autocomplete="username" dir="ltr" style="text-align:right">
      <label>كلمة السر</label><div class="pw"><input type="password" id="p" autocomplete="current-password"><button type="button" id="sh">إظهار</button></div>
      <div class="err" id="e"></div>
      <button class="btn full gold" type="submit">دخول</button>
    </form><p class="foot">معندكش حساب؟ <a href="#/signup${next?'?next='+encodeURIComponent(next):''}">اعمل حساب جديد</a></p></div>`;
  },
  home(){
    const u=App.touch(App.me());const g=gradeOf(u.grade)||GRADES[0];
    const mine=GAMES.filter(x=>x.grades.includes(u.grade));
    return `<p class="eyebrow">${g.d}</p><h2 class="title">أهلًا يا ${$$.esc(u.name.split(' ')[0])} 👋</h2>
    <div class="stats"><div class="stat"><b>${$$.ar(u.points||0)}</b>نقطة</div><div class="stat"><b>${$$.ar(Math.floor((u.points||0)/100)+1)}</b>المستوى</div><div class="stat"><b>${$$.ar(u.streak||1)}</b>يوم ورا بعض</div></div>
    <div class="quote"><div class="q">“</div><div><small>هقولك إيه النهارده؟</small><b>${q()}</b></div></div>
    <div class="row"><a class="btn gold" href="#/wheel" style="font-size:20px;padding:14px 34px">🎡 لف العجلة</a></div>
    <h2 class="title" style="font-size:26px;margin-top:26px">كل حاجة في مكان واحد</h2>
    <div class="chips"><a class="chip" href="#/contests">مسابقات</a><a class="chip" href="#/quick">ع السريع</a><a class="chip" href="#/tips">نصايح</a><a class="chip" href="#/videos">فيديوهات تحفيزية</a><a class="chip" href="#/daily">سؤال اليوم</a></div>
    <h2 class="title" style="font-size:26px">ألعاب ${g.t}</h2>
    <div class="grid">${mine.map(Pages.gameCard('play')).join('')}</div>`;
  },
  gameCard(mode){return x=>`<a class="card gcard" href="#/${mode}/${x.id}"><span class="arr">‹</span><span class="ic">🎮</span><small>${x.type}</small><b style="font-size:20px">${x.name}</b><small>${x.n} · ${x.lvl} · ${x.cat}</small></a>`},
  games(){return App.me()?Pages.home():Pages.try()},
  try(){
    return `<div class="row" style="justify-content:flex-start">${backBtn('#/grades')}</div>
    <p class="eyebrow">من غير حساب، ومن غير ما النتيجة تتحفظ</p><h2 class="title">جرّب الألعاب</h2>
    <p class="sub">لعبة من كل نوع عشان تاخد فكرة. ولما تعمل حساب، هتلاقي ألعاب مرحلتك ونقطك هتتحسب.</p>
    <div class="row" style="margin:0 0 6px"><a class="btn gold" href="#/signup">اعمل حساب</a><a class="btn ghost" style="color:var(--cream);border-color:var(--cream)" href="#/login">عندي حساب</a></div>
    <div class="grid">${GAMES.map(Pages.gameCard('try')).join('')}</div>`;
  },
  game(id,save){
    const g=GAMES.find(x=>x.id===id);if(!g)return Pages.try();
    const back=save?'#/home':'#/try';
    return `<div class="row" style="justify-content:flex-start">${backBtn(back,'الألعاب')}</div>
    <div id="gwrap"><div class="gamebox center"><span class="badge">${g.type}</span><h2 class="title" style="color:var(--ink);font-size:30px">${g.name}</h2>
    <p>${g.desc}</p><p style="margin:10px 0"><span class="badge">${g.n}</span><span class="badge">${g.lvl}</span><span class="badge">${g.cat}</span>${g.sec?`<span class="badge">${$$.ar(g.sec)} ثانية لكل سؤال</span>`:''}</p>
    <p class="note">${save?'نتيجتك هتتحسب في نقطك.':'دي لعبة تجريبية، نتيجتها مش بتتحفظ.'}</p>
    <div class="row"><button class="btn gold" id="go">يلا نبدأ</button></div></div></div>`;
  },
  tips(){
    return `<div class="row" style="justify-content:flex-start">${backBtn('#/')}</div>
    <p class="eyebrow">مني ليك</p><h2 class="title">نصايح</h2><p class="sub">نصيحة صغيرة ممكن تفرق معاك في المذاكرة.</p>
    <div class="panel wide center"><small class="note">نصيحة من ${SITE.name}</small><p id="tip" style="font-size:24px;font-weight:800;margin:10px 0;color:var(--ink)"></p><p class="note" id="tc"></p>
    <div class="row"><button class="btn" id="tn">نصيحة كمان</button><button class="btn ghost" id="ts">شارك النصيحة</button></div></div>`;
  },
  videos(){
    return `<div class="row" style="justify-content:flex-start">${backBtn('#/')}</div>
    <p class="eyebrow">دوس وشوف</p><h2 class="title">فيديوهات تحفيزية</h2><p class="sub">فيديوهات قصيرة تفكّرك إنت بتذاكر ليه.</p>
    <div class="grid" style="grid-template-columns:1fr">${VIDEOS.map(v=>`<div class="card vid"><span class="play">▶</span><div style="flex:1"><b>${v.t}</b><div class="note">${v.url?'فيديو على يوتيوب':v.note}</div></div>${v.url?`<a class="btn" href="${v.url}" target="_blank" rel="noopener">شغّل</a><button class="btn ghost" data-share="${v.url}">ابعته لصاحبك</button>`:'<span class="badge">قريبًا</span>'}</div>`).join('')}</div>`;
  },
  daily(){
    const d=App.dayNum(),u=App.me(),ans=(u&&u.answers)||{};
    const dateAr=n=>new Date(n*864e5+12*36e5).toLocaleDateString('ar-EG',{weekday:'long',day:'numeric',month:'long'});
    const qs=n=>DAILY[((n%DAILY.length)+DAILY.length)%DAILY.length];
    return `<div class="row" style="justify-content:flex-start">${backBtn('#/')}</div>
    <p class="eyebrow">${dateAr(d)}</p><h2 class="title">سؤال اليوم</h2><p class="sub">فكّر فيه كويس، واكتب إجابتك. هي ليك إنت.</p>
    <div class="panel wide"><small class="note">سؤال النهارده</small><p style="font-size:22px;font-weight:800;margin:6px 0 10px;color:var(--ink)" id="dq">${qs(d)}</p>
    ${u?`<textarea id="da" rows="4" placeholder="اكتب إجابتك هنا">${$$.esc(ans[d]||'')}</textarea><div class="row"><button class="btn" id="dsv">احفظ إجابتي</button><button class="btn ghost" id="dcp">انسخ السؤال</button></div>`:`<p class="note">سجّل دخولك عشان تحفظ إجاباتك.</p><div class="row"><a class="btn" href="#/login?next=%2Fdaily">دخول</a><button class="btn ghost" id="dcp">انسخ السؤال</button></div>`}</div>
    <h2 class="title" style="font-size:24px">أسئلة الأيام اللي فاتت</h2>
    <div class="panel wide"><div class="list">${[1,2,3,4,5,6].map(k=>`<div class="li"><div><small class="note">${dateAr(d-k)}</small><div>${qs(d-k)}</div>${ans[d-k]?`<div class="note">إجابتك: ${$$.esc(ans[d-k])}</div>`:''}</div></div>`).join('')}</div></div>`;
  },
  quick(){
    return `<div class="row" style="justify-content:flex-start">${backBtn('#/home','حسابي')}</div>
    <p class="eyebrow">سؤال في ثانية</p><h2 class="title">ع السريع</h2><p class="sub">سؤال ورا سؤال. كل إجابة صح بخمس نقط.</p>
    <div class="stats"><div class="stat"><b id="qs">٠</b>صح ورا بعض</div><div class="stat"><b id="qb">٠</b>أفضل سلسلة</div></div>
    <div class="gamebox" id="qbox"></div>`;
  },
  contests(){
    const u=App.me(),wk=Math.floor(App.dayNum()/7);
    const board=Object.values(App.users()).filter(x=>x.contest&&x.contest.wk===wk).sort((a,b)=>b.contest.s-a.contest.s).slice(0,10);
    const mine=u.contest&&u.contest.wk===wk?u.contest.s:null;
    return `<div class="row" style="justify-content:flex-start">${backBtn('#/home','حسابي')}</div>
    <p class="eyebrow">تحدّي الأسبوع</p><h2 class="title">مسابقات</h2><p class="sub">١٠ أسئلة مختلطة، ${$$.ar(20)} ثانية لكل سؤال. أحسن نتيجة في الأسبوع هي اللي بتتحسب.</p>
    <div id="cwrap"><div class="gamebox center"><p style="font-size:20px;font-weight:800">${mine!==null?'أحسن نتيجة ليك الأسبوع ده: '+$$.ar(mine)+' من ١٠':'لسه ما لعبتش تحدي الأسبوع ده'}</p><div class="row"><button class="btn gold" id="cgo">ابدأ التحدي</button></div></div></div>
    <h2 class="title" style="font-size:24px">لوحة الأسبوع</h2><div class="panel wide"><div class="list">${board.length?board.map((x,i)=>`<div class="li"><span>${$$.ar(i+1)}. ${$$.esc(x.name)}</span><b>${$$.ar(x.contest.s)} / ١٠</b></div>`).join(''):'<div class="li">اللوحة فاضية. كون إنت أول واحد.</div>'}</div><p class="note">اللوحة بتعرض الحسابات المسجّلة على الجهاز ده.</p></div>`;
  },
  wheel(){
    const u=App.me(),used=u.wheelDay===App.today();
    return `<div class="row" style="justify-content:flex-start">${backBtn('#/home','حسابي')}</div>
    <p class="eyebrow">لفّة النهارده</p><h2 class="title">لف العجلة</h2>${steps(3)}
    <div class="wheelwrap"><div style="position:relative"><div class="pointer"></div><div class="wheel" id="wh">${Pages.wheelSvg()}</div></div>
    <button class="btn gold" id="spin" style="font-size:20px;padding:14px 40px">${used?'لفّة إضافية (٣٠ نقطة)':'لف'}</button><div id="wres"></div></div>`;
  },
  wheelSvg(){
    const n=WHEEL.length,cols=['#1f6f6b','#e2b861','#c9684f','#0f3d3e'];let s='<svg viewBox="-100 -100 200 200">';
    WHEEL.forEach((w,i)=>{
      const a0=(i*360/n-90)*Math.PI/180,a1=((i+1)*360/n-90)*Math.PI/180,r=98;
      s+=`<path d="M0 0 L${r*Math.cos(a0)} ${r*Math.sin(a0)} A${r} ${r} 0 0 1 ${r*Math.cos(a1)} ${r*Math.sin(a1)}Z" fill="${cols[i%4]}" stroke="#fbf5e8" stroke-width="1"/>`;
      const am=(i+.5)*360/n;
      s+=`<g transform="rotate(${am}) translate(0 -66)"><text text-anchor="middle" font-size="17" y="0">${w.e}</text><text text-anchor="middle" font-size="7.5" y="11" fill="${i%4===1?'#0b2a2c':'#fbf5e8'}" font-family="Cairo,sans-serif" font-weight="800">${w.t}</text></g>`;
    });
    return s+'<circle r="10" fill="#fbf5e8"/><circle r="5" fill="#0f3d3e"/></svg>';
  }
};
const WHEEL=[
 {e:"🎮",t:"لعبة",k:"game"},{e:"⚡",t:"ع السريع",k:"quick"},{e:"💡",t:"نصيحة",k:"tip"},{e:"⭐",t:"٢٠ نقطة",k:"pts"},
 {e:"📖",t:"اقتباس",k:"quote"},{e:"🎯",t:"سؤال اليوم",k:"daily"},{e:"🏆",t:"تحدّي",k:"contest"},{e:"🌿",t:"بهدوء",k:"rest"}
];

/* ---------- الراوتر وربط الأحداث ---------- */
const PROTECTED=['home','contests','quick','wheel','play'];
function parse(){
  const h=location.hash.replace(/^#/,'')||'/';const [path,qs]=h.split('?');
  return {parts:path.split('/').filter(Boolean),p:new URLSearchParams(qs||'')};
}
function go(path){location.hash='#'+path}
function render(){
  Games.stop();window.onGameProgress=null;
  const {parts,p}=parse();const r=parts[0]||'',u=App.me();
  if(PROTECTED.includes(r)&&!u){go('/login?next='+encodeURIComponent('/'+parts.join('/')));return}
  if((r==='login'||r==='signup')&&u){go('/home');return}
  let html;
  switch(r){
    case '':html=Pages.landing();break;
    case 'grades':html=parts[1]?Pages.grade(parts[1]):Pages.grades();break;
    case 'signup':html=Pages.signup(p);break;
    case 'login':html=Pages.login(p);break;
    case 'home':html=Pages.home();break;
    case 'games':html=Pages.games();break;
    case 'try':html=parts[1]?Pages.game(parts[1],false):Pages.try();break;
    case 'play':html=Pages.game(parts[1],true);break;
    case 'tips':html=Pages.tips();break;
    case 'videos':html=Pages.videos();break;
    case 'daily':html=Pages.daily();break;
    case 'quick':html=Pages.quick();break;
    case 'contests':html=Pages.contests();break;
    case 'wheel':html=Pages.wheel();break;
    default:html=Pages.landing();
  }
  document.getElementById('app').innerHTML=shell(html);
  window.scrollTo(0,0);
  bind(r,parts,p);
}
function bind(r,parts,p){
  const $=s=>document.querySelector(s);
  const lo=$('#lo');if(lo)lo.onclick=()=>{LS.set('ak_session',null);App.toast('تم تسجيل الخروج');go('/')};
  const sh=$('#sh');if(sh)sh.onclick=()=>{const i=$('#p');const s=i.type==='password';i.type=s?'text':'password';sh.textContent=s?'إخفاء':'إظهار'};
  document.querySelectorAll('[data-share]').forEach(b=>b.onclick=()=>App.share(b.dataset.share));
  const err=m=>{const e=$('#e');e.textContent=m;e.classList.add('show')};
  if(r==='signup'){
    $('#f').onsubmit=async ev=>{
      ev.preventDefault();
      const name=$('#n').value.trim().replace(/\s+/g,' '),id=App.normId($('#i').value),pw=$('#p').value,gr=(document.querySelector('input[name=g]:checked')||{}).value;
      const okId=/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(id)||/^(\+?20|0)?1[0-9]{9}$/.test(id.replace(/^\+/,''));
      if(name.length<3)return err('اكتب اسمك بالكامل');
      if(!okId)return err('اكتب رقم موبايل أو إيميل صح');
      if(pw.length<6)return err('كلمة السر لازم تكون ٦ حروف على الأقل');
      if(!gr)return err('اختار مرحلتك');
      if(App.users()[id])return err('الرقم أو الإيميل ده عليه حساب بالفعل. سجّل دخولك');
      const u={id,name,grade:gr,pw:await App.hash(id+'|'+pw),points:0,streak:1,lastDay:App.dayNum(),created:Date.now(),answers:{}};
      App.save(u);LS.set('ak_session',id);App.toast('أهلًا بيك يا '+name.split(' ')[0]);go('/home');
    };
  }
  if(r==='login'){
    $('#f').onsubmit=async ev=>{
      ev.preventDefault();
      const id=App.normId($('#i').value),pw=$('#p').value,u=App.users()[id];
      if(!id||!pw)return err('اكتب الرقم أو الإيميل وكلمة السر');
      if(!u||u.pw!==await App.hash(id+'|'+pw))return err('البيانات دي مش مظبوطة');
      LS.set('ak_session',id);const nx=p.get('next');go(nx||'/home');
    };
  }
  if(r==='tips'){
    let i=App.dayNum()%TIPS.length,c=0;
    const show=()=>{$('#tip').textContent=TIPS[i];$('#tc').textContent=$$.ar(i+1)+' من '+$$.ar(TIPS.length)};show();
    $('#tn').onclick=()=>{i=(i+1)%TIPS.length;show()};
    $('#ts').onclick=()=>App.share(TIPS[i]+'\n— '+SITE.name);
  }
  if(r==='daily'){
    const d=App.dayNum();
    $('#dcp').onclick=()=>App.copy($('#dq').textContent);
    const sv=$('#dsv');if(sv)sv.onclick=()=>{const u=App.me();u.answers=u.answers||{};u.answers[d]=$('#da').value.trim();App.save(u);App.toast('اتحفظت إجابتك')};
  }
  if(r==='try'||r==='play'){
    const id=parts[1],save=r==='play',g=GAMES.find(x=>x.id===id);if(!g)return;
    $('#go').onclick=()=>{
      const w=$('#gwrap');
      w.innerHTML=`<div class="gamebar"><span>${g.name}</span><span id="gp" class="badge"></span><a class="pill" href="#/${save?'home':'try'}">خروج</a></div><div class="gamebox" id="gb"></div>`;
      window.onGameProgress=(a,b)=>{const e=document.getElementById('gp');if(e)e.textContent=$$.ar(a)+' / '+$$.ar(b)};
      Games.run(id,$('#gb'),(score,max)=>{
        const base=g.pts<=10?g.pts*max:g.pts,earned=Math.round(score/max*base);
        if(save)App.addPoints(earned);
        $('#gwrap').innerHTML=`<div class="gamebox center"><div class="big-score">${$$.ar(score)} / ${$$.ar(max)}</div><p style="font-size:20px;font-weight:800">${score===max?'ممتاز! كله صح 👏':score>=max/2?'كويس جدًا، كمّل':'محاولة حلوة. جرّب تاني وهتتحسن'}</p>
        ${save?`<p class="note" style="font-size:16px">+${$$.ar(earned)} نقطة اتضافت لحسابك</p>`:'<p class="note">دي تجربة، النقط ما اتحفظتش. اعمل حساب عشان تتحسب.</p>'}
        <div class="row"><a class="btn gold" href="#/${r}/${id}" id="again">العب تاني</a><a class="btn ghost" href="#/${save?'home':'try'}">ألعاب تانية</a>${save?'':'<a class="btn" href="#/signup">اعمل حساب</a>'}</div></div>`;
        $('#again').onclick=e=>{e.preventDefault();render()};
      });
    };
  }
  if(r==='quick'){
    const pool=[...MCQ_NAHW,...TF_BALAGHA.map(x=>({q:x.q,o:["صح","غلط"],a:x.a?0:1,why:x.why})),...FILL.map(x=>({q:x.q,o:x.o,a:x.a,why:"الصح: "+x.o[x.a]}))];
    let streak=0,best=LS.get('ak_qbest_'+App.me().id,0);$('#qb').textContent=$$.ar(best);
    const next=()=>{
      const it=pool[Math.floor(Math.random()*pool.length)],box=$('#qbox');
      box.innerHTML=`<div class="qtext">${$$.esc(it.q)}</div><div class="opts">${it.o.map((o,k)=>`<button class="opt" data-k="${k}">${$$.esc(o)}</button>`).join('')}</div><div id="why"></div>`;
      box.querySelectorAll('.opt').forEach(b=>b.onclick=()=>{
        const k=+b.dataset.k,bs=box.querySelectorAll('.opt');bs.forEach(x=>x.style.pointerEvents='none');bs[it.a].classList.add('ok');
        if(k===it.a){streak++;App.addPoints(5);if(streak>best){best=streak;LS.set('ak_qbest_'+App.me().id,best);$('#qb').textContent=$$.ar(best)}}else{b.classList.add('bad');streak=0}
        $('#qs').textContent=$$.ar(streak);
        box.querySelector('#why').innerHTML=`<div class="why">${k===it.a?'✅ صح +٥ نقط. ':'❌ غلط. '}${$$.esc(it.why||'')}</div><div class="row"><button class="btn" id="nx">اللي بعده</button></div>`;
        box.querySelector('#nx').onclick=next;
      });
    };next();
  }
  if(r==='contests'){
    $('#cgo').onclick=()=>{
      const qs=$$.shuffle([...MCQ_NAHW,...TF_BALAGHA.map(x=>({q:x.q,o:["صح","غلط"],a:x.a?0:1,why:x.why})),...FILL.map(x=>({q:x.q,o:x.o,a:x.a,why:"الصح: "+x.o[x.a]}))]).slice(0,10);
      const w=$('#cwrap');w.innerHTML=`<div class="gamebar"><span>تحدّي الأسبوع</span><span id="gp" class="badge"></span></div><div class="gamebox" id="gb"></div>`;
      window.onGameProgress=(a,b)=>{const e=document.getElementById('gp');if(e)e.textContent=$$.ar(a)+' / '+$$.ar(b)};
      Games.quiz($('#gb'),qs,20,(score,max)=>{
        const u=App.me(),wk=Math.floor(App.dayNum()/7);
        if(!u.contest||u.contest.wk!==wk||score>u.contest.s)u.contest={wk,s:score};
        u.points=(u.points||0)+score*5;App.save(u);
        w.innerHTML=`<div class="gamebox center"><div class="big-score">${$$.ar(score)} / ١٠</div><p class="note" style="font-size:16px">+${$$.ar(score*5)} نقطة</p><div class="row"><button class="btn gold" id="ag">جرّب تاني</button></div></div>`;
        $('#ag').onclick=()=>render();
      });
    };
  }
  if(r==='wheel')bindWheel();
}
function bindWheel(){
  const $=s=>document.querySelector(s);let rot=0,busy=false;
  $('#spin').onclick=()=>{
    if(busy)return;const u=App.me(),used=u.wheelDay===App.today();
    if(used){if((u.points||0)<30)return App.toast('محتاج ٣٠ نقطة للفّة إضافية. العب لعبة وارجع');u.points-=30}
    u.wheelDay=App.today();App.save(u);busy=true;$('#wres').innerHTML='';
    const idx=Math.floor(Math.random()*WHEEL.length),seg=360/WHEEL.length;
    const target=360-(idx*seg+seg/2)+(Math.random()*seg*.6-seg*.3);
    rot+=360*5+((target-(rot%360))+360)%360;
    $('#wh').style.transform=`rotate(${rot}deg)`;$('#spin').disabled=true;
    setTimeout(()=>{busy=false;$('#spin').disabled=false;$('#spin').textContent='لفّة إضافية (٣٠ نقطة)';result(WHEEL[idx])},5200);
  };
  function result(w){
    const u=App.me(),g=GAMES.filter(x=>x.grades.includes(u.grade));let body='';
    switch(w.k){
      case 'game':{const x=g[Math.floor(Math.random()*g.length)];body=`<h3>🎮 لعبتك النهارده</h3><p>${x.name}</p><div class="row"><a class="btn gold" href="#/play/${x.id}">يلا نلعب</a></div>`;break}
      case 'quick':body=`<h3>⚡ ع السريع</h3><p>سؤال ورا سؤال وكل صح بخمس نقط.</p><div class="row"><a class="btn gold" href="#/quick">ابدأ</a></div>`;break;
      case 'tip':body=`<h3>💡 نصيحة</h3><p style="font-size:20px;font-weight:700">${TIPS[Math.floor(Math.random()*TIPS.length)]}</p>`;break;
      case 'pts':App.addPoints(20);body=`<h3>⭐ مبروك</h3><p>خدت ٢٠ نقطة هدية.</p>`;break;
      case 'quote':body=`<h3>📖 اقتباس</h3><p style="font-size:20px;font-weight:700">${QUOTES[Math.floor(Math.random()*QUOTES.length)]}</p>`;break;
      case 'daily':body=`<h3>🎯 سؤال اليوم</h3><p>${DAILY[App.dayNum()%DAILY.length]}</p><div class="row"><a class="btn gold" href="#/daily">جاوب</a></div>`;break;
      case 'contest':body=`<h3>🏆 تحدّي</h3><p>١٠ أسئلة في تحدّي الأسبوع.</p><div class="row"><a class="btn gold" href="#/contests">ادخل التحدي</a></div>`;break;
      case 'rest':body=`<h3>🌿 بهدوء</h3><p>${RESTS[Math.floor(Math.random()*RESTS.length)]}</p><div class="breath">اتنفس</div>`;break;
    }
    $('#wres').innerHTML=`<div class="result">${body}</div>`;
    const hb=document.querySelector('header .pill.gold');if(hb)hb.textContent=$$.esc(u.name.split(' ')[0])+' · '+$$.ar(App.me().points||0)+' نقطة';
  }
}
window.addEventListener('hashchange',render);
render();
