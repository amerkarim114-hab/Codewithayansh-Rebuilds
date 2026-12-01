/* AMER NURVERSE — vanilla JS, no external libs (CSP script-src 'self') */
(function(){
"use strict";
/* ---------- تخزين محلي (على هذا الجهاز فقط) ---------- */
const LS="nurverse.v1";
const store={
  get(){try{return JSON.parse(localStorage.getItem(LS))||{}}catch(e){return{}}},
  set(o){localStorage.setItem(LS,JSON.stringify(o))},
  patch(p){const o=store.get();Object.assign(o,p);store.set(o);return o;}
};
let S=store.get();
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const el=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e;};

/* ---------- إعدادات العالم ---------- */
const CFG=Object.assign({
  ramadanStart:"2027-02-08", eidStart:"2027-03-09", // أم القرى 1448هـ — قابل للتعديل من الإعدادات
  city:"القاهرة", lat:30.0444, lon:31.2357, method:"egypt",
  effects:true, quality:"high"
},S.cfg||{});
function saveCfg(){store.patch({cfg:CFG});}

const CITIES={"القاهرة":[30.0444,31.2357],"الإسكندرية":[31.2001,29.9187],"الجيزة":[30.0131,31.2089],
"المنصورة":[31.0364,31.3807],"طنطا":[30.7865,31.0004],"أسيوط":[27.1809,31.1837],"الأقصر":[25.6872,32.6396],"أسوان":[24.0889,32.8998]};
const METHODS={egypt:{n:"الهيئة المصرية العامة للمساحة",f:19.5,i:17.5},makkah:{n:"أم القرى",f:18.5,i:"90min"},
mwa:{n:"رابطة العالم الإسلامي",f:18,i:17},isna:{n:"ISNA",f:15,i:15},karachi:{n:"جامعة كراتشي",f:18,i:18}};

/* ---------- تواريخ ---------- */
const hijriFmt=new Intl.DateTimeFormat("ar-EG-u-ca-islamic-umalqura",{day:"numeric",month:"long",year:"numeric"});
const gregFmt=new Intl.DateTimeFormat("ar-EG",{weekday:"long",day:"numeric",month:"long",year:"numeric"});
function ramadanInfo(now){
  const start=new Date(CFG.ramadanStart+"T00:00:00"), eid=new Date(CFG.eidStart+"T00:00:00");
  const day=Math.floor((new Date(now.getFullYear(),now.getMonth(),now.getDate())-start)/864e5)+1;
  const total=Math.round((eid-start)/864e5);
  if(day>=1&&day<=total)return{state:"ramadan",day,total};
  if(day<1)return{state:"before",left:-day+1,total};
  return{state:"eid",total};
}
function moonPhase(date){ // كسور الشهر القمري التقريبي
  const syn=29.530588853, ref=Date.UTC(2000,0,6,18,14)/864e5;
  const d=(date.getTime()/864e5-ref)%syn, age=d<0?d+syn:d;
  return{age,illum:(1-Math.cos(2*Math.PI*age/syn))/2,frac:age/syn};
}

/* ---------- حساب مواقيت الصلاة (خوارزمية فلكية قياسية) ---------- */
function egDST(y,m,d){ // التوقيت الصيفي المصري: آخر جمعة من أبريل → آخر خميس من أكتوبر
  const lastFri=(()=>{const e=new Date(y,4,0);return e.getDate()-((e.getDay()+2)%7)})();
  const lastThu=(()=>{const e=new Date(y,10,0);return e.getDate()-((e.getDay()+3)%7)})();
  const v=m*100+d;
  return (v>400+lastFri||(v===400+lastFri))&& (v<1000+lastThu||v===1000+lastThu)?false:(m>4&&m<10)||(m===4&&d>lastFri)||(m===10&&d<lastThu);
}
function tzOffset(date){ // مصر: +2 شتاء، +3 صيفًا
  const off=egDST(date.getFullYear(),date.getMonth()+1,date.getDate())?3:2;
  return off;
}
function sunPos(jd){
  const D=jd-2451545.0, g=(357.529+0.98560028*D)%360, q=(280.459+0.98564736*D)%360;
  const L=(q+1.915*Math.sin(g*Math.PI/180)+0.020*Math.sin(2*g*Math.PI/180))%360;
  const e=23.439-0.00000036*D, RA=Math.atan2(Math.cos(e*Math.PI/180)*Math.sin(L*Math.PI/180),Math.cos(L*Math.PI/180))*180/Math.PI/15;
  return{decl:Math.asin(Math.sin(e*Math.PI/180)*Math.sin(L*Math.PI/180))*180/Math.PI,eqt:q/15-((RA+24)%24)};
}
function prayerTimes(date,lat,lon,method){
  const tz=tzOffset(date);
  const jd=(y,m,d)=>367*y-Math.floor(7*(y+Math.floor((m+9)/12))/4)+Math.floor(275*m/9)+d+1721013.5;
  const J=jd(date.getFullYear(),date.getMonth()+1,date.getDate())-lon/(15*24);
  const sp=sunPos(J+0.5);
  const midDay=()=>12-sp.eqt;
  const ha=(ang)=>{const c=(-Math.sin(ang*Math.PI/180)-Math.sin(sp.decl*Math.PI/180)*Math.sin(lat*Math.PI/180))/
    (Math.cos(sp.decl*Math.PI/180)*Math.cos(lat*Math.PI/180));return Math.acos(Math.min(1,Math.max(-1,c)))*180/Math.PI/15;};
  const asrAng=-Math.atan(1/(1+Math.tan(Math.abs(lat-sp.decl)*Math.PI/180)))*180/Math.PI;
  const M=METHODS[method]||METHODS.egypt;
  const t={};
  t.fajr=midDay()-ha(M.f); t.sunrise=midDay()-ha(0.833); t.dhuhr=midDay()+2/60;
  t.asr=midDay()+ha(asrAng); t.maghrib=midDay()+ha(0.833);
  t.isha=M.i==="90min"?t.maghrib+1.5:midDay()+ha(M.i);
  const out={};
  for(const k in t){const h=t[k]+tz-lon/15;const d2=new Date(date);d2.setHours(0,0,0,0);out[k]=new Date(d2.getTime()+h*36e5);}
  return out;
}
const fmtT=d=>d.toLocaleTimeString("ar-EG",{hour:"numeric",minute:"2-digit"});

/* ---------- السماء ---------- */
function buildStars(){
  const c=$("#stars");c.innerHTML="";
  const n=(CFG.quality==="low")?45:130;
  for(let i=0;i<n;i++){const s=el("i");const z=Math.random();
    s.style.cssText=`left:${Math.random()*100}%;top:${Math.random()*70}%;width:${z<.8?1:2}px;height:${z<.8?1:2}px;animation-delay:${(Math.random()*3).toFixed(1)}s`;
    c.appendChild(s);}
}
function skyPhase(now,pt){
  if(!pt)return"night";
  const t=now.getTime(),F=pt.fajr.getTime(),SR=pt.sunrise.getTime(),MG=pt.maghrib.getTime(),I=pt.isha.getTime();
  if(t>=F-30*6e4&&t<SR)return"fajr";
  if(t>=SR&&t<SR+2*36e5)return"morning";
  if(t>=SR+2*36e5&&t<MG-45*6e4)return"day";
  if(t>=MG-45*6e4&&t<I-20*6e4)return"sunset";
  return"night";
}
function renderMoon(){
  const ph=moonPhase(new Date());
  const m=$("#moon .m");
  // الجزء المضيء من القمر حسب طوره: متنامٍ من اليمين، متناقص من اليسار
  const px=Math.round(ph.illum*110)*(ph.frac<0.5?-1:1);
  m.style.boxShadow=`inset ${px}px 0 0 0 #E8CE8F`;
}
let PT=null;
function refreshSky(){
  const now=new Date();
  PT=prayerTimes(now,CFG.lat,CFG.lon,CFG.method);
  const ph=skyPhase(now,PT);
  $("#sky").className="phase-"+ph;
  $("#stars").classList.toggle("off",ph==="morning"||ph==="day");
  $("#hud .date").textContent=hijriFmt.format(now)+" • "+gregFmt.format(now);
  const r=ramadanInfo(now);
  const rd=$("#hud .rday");
  if(r.state==="ramadan")rd.textContent=`رمضان ${r.day} من ${r.total}`;
  else if(r.state==="before")rd.textContent=`متبقٍ على رمضان ${r.left} يوم`;
  else rd.textContent="أيام العيد";
  renderMoon();
}

/* ---------- الفانوس ---------- */
function setLit(on){
  document.body.classList.toggle("lit",on);
  store.patch({lit:on});
  $("#cordBtn").textContent=on?"إطفاء الفانوس":"إضاءة الفانوس";
}

/* ---------- حلقة البوابات ---------- */
const GATES=[
 {id:"quran",n:"القرآن الكريم",s:"۞",c:"#19A77A"},
 {id:"masbaha",n:"المسبحة",s:"📿",c:"#8CF0C2"},
 {id:"time",n:"مركز الوقت",s:"☾",c:"#D9B66F"},
 {id:"taamul",n:"التأمل",s:"✦",c:"#7C6AAE"},
 {id:"deeds",n:"الأعمال الطيبة",s:"❀",c:"#19A77A"},
 {id:"memories",n:"ذكريات رمضان",s:"🖼",c:"#C77F92"},
 {id:"patterns",n:"مولّد الزخارف",s:"✺",c:"#6FA8C9"},
 {id:"mosaic",n:"فسيفساء رمضان",s:"▦",c:"#D9B66F"},
 {id:"cards",n:"بطاقات العيد",s:"✉",c:"#D9B66F"},
 {id:"letter",n:"رسالة من القلب",s:"❞",c:"#C77F92"},
 {id:"eid",n:"عالم العيد",s:"🎉",c:"#D9B66F"},
 {id:"audio",n:"الصوتيات",s:"♪",c:"#8CF0C2"},
];
let rot=0;
function buildRing(){
  const ring=$("#ring");ring.innerHTML="";
  const R=Math.min(innerWidth*.42,430);
  GATES.forEach((g,i)=>{
    const a=i*(360/GATES.length);
    const d=el("button","gate");
    d.style.setProperty("--gc",g.c);
    d.style.transform=`rotateY(${a}deg) translateZ(${R}px)`;
    d.dataset.a=a;d.dataset.id=g.id;
    d.innerHTML=`<span class="arch"><span class="sym">${g.s}</span></span><span class="lbl">${g.n}</span>`;
    d.addEventListener("click",()=>openRoom(g.id));
    ring.appendChild(d);
  });
}
function rotateGates(){ // إعادة بناء التحويل مع مواجهة اللافتات
  const R=Math.min(innerWidth*.42,430);
  $("#ring").style.transform=`translateZ(-${R}px) rotateY(${rot}deg)`;
  $$("#ring .gate").forEach(g=>{
    const a=parseFloat(g.dataset.a);
    g.style.transform=`rotateY(${a+rot}deg) translateZ(${R}px) rotateY(${-(a+rot)}deg)`;
    const facing=Math.cos((a+rot)*Math.PI/180);
    g.style.opacity=facing>-0.2?1:.18;
    g.style.pointerEvents=facing>-0.55?"auto":"none";
  });
}
function bindDrag(){
  const sc=$("#scene");let down=false,x0=0,r0=0,moved=0;
  const start=x=>{down=true;x0=x;r0=rot;moved=0;};
  const move=x=>{if(!down)return;const dx=x-x0;moved=Math.max(moved,Math.abs(dx));rot=r0+dx*.15;rotateGates();};
  const end=()=>{down=false;};
  sc.addEventListener("pointerdown",e=>{if(e.target.closest(".gate")||e.target.closest("button"))return;start(e.clientX);});
  addEventListener("pointermove",e=>move(e.clientX));
  addEventListener("pointerup",end);
  $("#rotR").addEventListener("click",()=>{rot-=360/GATES.length;rotateGates();});
  $("#rotL").addEventListener("click",()=>{rot+=360/GATES.length;rotateGates();});
}

/* ---------- الافتتاح ---------- */
function playIntro(done){
  const iv=$("#intro");iv.style.display="flex";
  const seq=["#iCres","#iLamp","#iTitle","#iSub","#iBtns"];
  if(!CFG.effects||matchMedia("(prefers-reduced-motion:reduce)").matches){
    seq.forEach(s=>$(s).classList.add("on"));return bindIntroBtns(done);
  }
  let i=0;const step=()=>{if(i<seq.length){$(seq[i]).classList.add("on");i++;setTimeout(step,1100);}};
  step();bindIntroBtns(done);
}
function bindIntroBtns(done){
  $("#iEnter").onclick=()=>{store.patch({introSeen:true});$("#intro").style.display="none";done();};
  $("#iSkip").onclick=$("#iEnter").onclick;
}

/* ---------- رسالة الترحيب (الوثيقة التاسعة — نص مالك المشروع حرفيًا) ---------- */
const LETTER=`يا حبيبة أحمد،

من ساعة ما افترقنا، وفي حاجات كتير بقت ناقصة. يمكن الأيام بتعدّي، والدنيا ماشية، وكل واحد فينا عنده تفاصيله وانشغالاته، لكن في لحظات كتير بتعدّي عليّا وألاقي نفسي فاكرِك، وفاكر ضحكتك وكلامك والوقت اللي كان بيبقى أحلى لمجرد إنك موجودة فيه.

وحشتيني يا حبيبة… وحشني وجودك، ووحشني إحساس إن في حد له مكانة مختلفة، وإن مجرد ذكر اسمه يقدر يغيّر شكل اليوم. أنا ضفت صورتي وصورتك هنا، مش لمجرد إنهم صورتين؛ لكن لأن كل صورة وراها ذكرى، وكل ذكرى ليها حكاية، وفي حكايات بتفضل عزيزة حتى لو المسافات اتغيّرت.

وأنا فاكر معنى الكلام اللي قلتيه عن الحب، وفاكر إنك ربطتيه بأغنية أم كلثوم «الحب كده». والست قالتها فعلًا: «الحب كده وصال ودلال ورضا وخصام». ويمكن أجمل ما في المعنى إن الحب مش لحظة واحدة؛ فيه قرب واهتمام، وفيه اختلاف وعتاب، وفيه شوق بيخلّي الواحد يعرف قيمة وجود اللي بيحبه.

والوصال عندي مش مجرد إن العين تشوف العين؛ الوصال إن يبقى فيه اهتمام متبادل، وإن الكلام يوصل من غير ما يحتاج شرح كتير، وإن كل واحد يحس إن التاني سامعه وفاهمه. وإن الإيد اللي بتسند تبقى موجودة وقت الاحتياج، حتى لو المسافة مش سامحة بالقرب.

أما الاشتياق، فده حكاية تانية… ساعات صورة واحدة ترجع تفاصيل يوم كامل، وأغنية قديمة تفتح باب ذكريات، ولحن من زمن أم كلثوم أو عبد الحليم أو شادية أو فريد الأطرش يخلي اللحظة كلها كأنها مشهد من فيلم أبيض وأسود. مشهد هادي، فيه نظرة صادقة، وكلمة قليلة، وإحساس أكبر من الكلام.

يمكن عشان كده بحب روح الزمن الجميل؛ زمن كانت فيه الرسالة تتكتب على ورق، والكلمة تتقال بحساب، والنظرة أوقات كانت توصل معنى رواية كاملة. وأجواء أفلام عمر الشريف وفاتن حمامة، وأنور وجدي وليلى مراد، بتفكرني إن أبسط التفاصيل ممكن تبقى أجمل ذكرى لما تكون صادقة.

يا حبيبة، أنا مش بكتب الكلام ده علشان أطلب منك حاجة، ولا علشان أحط عليكي أي ضغط. أنا بس حبيت أسيب هنا رسالة تقول إنك وحشتيني، وإن ليكي ذكرى طيبة ومكانة مقدّرة، وإن البُعد مش بالضرورة يمسح كل الحاجات الحلوة اللي عدّت.

ولو الأيام كتبت لنا طريق فيه خير، أتمنى يكون طريق واضح ومليان احترام وراحة وصدق. وربنا يوفقني ويوفقك، ويكتب لكل واحد فينا الخير، ويجعل القادم أجمل مما نتمنى. وده أصل الحكاية عندي: إن الدعاء بالخير يفضل موجود، مهما اختلفت الظروف أو المسافات.

الموقع ده كمان جزء من حلم بسعى إني أحققه؛ بتمنى ربنا يوفقني فيه، ويبارك في تعبي، ويوفقك في طريقك، ويجعل أيامك كلها خير ونجاح وراحة بال.

وحشتيني يا حبيبة… وربنا يكتب الخير دايمًا.`;
function openLetter(){
  $("#letter").classList.add("open");
  $("#letter .body").textContent=LETTER;
}
function bindLetter(){
  $("#letter .close").onclick=()=>$("#letter").classList.remove("open");
  $("#letter .read").onclick=()=>{$("#letter .body").classList.toggle("hidden");
    $("#letter .read").textContent=$("#letter .body").classList.contains("hidden")?"اقرأ الرسالة":"إخفاء الرسالة";};
}

/* ---------- إطار الغرف ---------- */
function openRoom(id){
  const g=GATES.find(x=>x.id===id);if(!g)return;
  const R=$("#room");R.classList.add("open");R.scrollTop=0;
  R.innerHTML="";
  const p=el("div","panel");p.style.setProperty("--rc",g.c);
  const br=el("div","backrow");
  const back=el("button","hbtn","→ عودة إلى العالم");back.onclick=closeRoom;
  br.append(back,el("span","",g.s));
  p.append(br,el("h2","",g.n));
  R.appendChild(p);
  (ROOMS[id]||roomFuture)(p,id);
  document.addEventListener("keydown",escClose);
}
function escClose(e){if(e.key==="Escape")closeRoom();}
function closeRoom(){$("#room").classList.remove("open");document.removeEventListener("keydown",escClose);}
function roomFuture(p,id){
  p.append(el("p","sub","هذه الغرفة قيد التجهيز وفق الوثائق الهندسية."));
  const ul=el("ul","future");p.appendChild(ul);
}
function note(t){return el("p","note",t);}
function dl(name,text){const a=el("a");a.href=URL.createObjectURL(new Blob([text],{type:"application/json"}));a.download=name;a.click();}

/* ---------- غرفة القرآن: انتظار المصدر المعتمد (الوثيقتان 7-8) ---------- */
function roomQuran(p){
  p.append(el("p","sub","غرفة القراءة والتفسير والورد اليومي"));
  p.append(note("وفق الوثيقتين السابعة والثامنة: لا يُعرض أي نص قرآني داخل العالم قبل اعتماد ملف المصحف المرجعي الذي سيقدمه مالك المشروع وفحصه والتحقق من سلامة الرسم والضبط. عند استلام المصدر تُفعّل الغرفة كاملة."));
  const ul=el("ul","future");
  ["تصفح المصحف كاملًا بالرسم المعتمد من المصدر فقط","التفسير في مساحة مستقلة عند الضغط على الآية","حفظ موضع القراءة والإشارات المرجعية","الورد اليومي القابل للتخصيص وآية الافتتاح","البحث والتنقل بين السور والأجزاء"].forEach(t=>ul.append(el("li","",t)));
  p.appendChild(ul);
}
/* ---------- المسبحة ---------- */
const ADHKAR=["سبحان الله","الحمد لله","الله أكبر","لا إله إلا الله","أستغفر الله","سبحان الله وبحمده","لا حول ولا قوة إلا بالله","اللهم صلِّ على محمد"];
function roomMasbaha(p){
  p.append(el("p","sub","عداد تسبيح — يُحفظ على جهازك فقط"));
  const m=S.masbaha||{idx:0,counts:{},vib:false};S.masbaha=m;
  const wrap=el("div");wrap.id="tasbih";p.appendChild(wrap);
  const sets=el("div","sets");wrap.appendChild(sets);
  const list=[...ADHKAR,...(m.custom||[])];
  const dhk=el("div","dhikr"),cnt=el("div","count"),tap=el("button","tap","سَبِّح");
  wrap.append(dhk,cnt,tap);
  const row=el("div","row");row.style.justifyContent="center";row.style.marginTop="16px";
  const reset=el("button","abtn ghost","إعادة الضبط"),vib=el("button","abtn ghost"),add=el("button","abtn ghost","إضافة ذكر خاص");
  row.append(reset,vib,add);wrap.appendChild(row);
  const total=el("p","sub");total.style.textAlign="center";total.style.marginTop="12px";wrap.appendChild(total);
  function cur(){return list[m.idx]||list[0];}
  function render(){
    sets.innerHTML="";
    list.forEach((t,i)=>{const b=el("button",i===m.idx?"on":"",t);b.onclick=()=>{m.idx=i;save();render();};sets.appendChild(b);});
    dhk.textContent=cur();
    cnt.textContent=m.counts[cur()]||0;
    vib.textContent="الاهتزاز: "+(m.vib?"مفعّل":"متوقف");
    const tot=Object.values(m.counts).reduce((a,b)=>a+b,0);
    total.textContent="إجمالي التسبيحات المحفوظة: "+tot;
  }
  function save(){store.patch({masbaha:m});}
  tap.onclick=()=>{m.counts[cur()]=(m.counts[cur()]||0)+1;if(m.vib&&navigator.vibrate)navigator.vibrate(15);save();render();};
  reset.onclick=()=>{if(confirm("إعادة ضبط عدّاد «"+cur()+"»؟")){m.counts[cur()]=0;save();render();}};
  vib.onclick=()=>{m.vib=!m.vib;save();render();};
  add.onclick=()=>{const t=prompt("اكتب الذكر الخاص:");if(t&&t.trim()){m.custom=m.custom||[];m.custom.push(t.trim());list.push(t.trim());m.idx=list.length-1;save();render();}};
  render();
}
/* ---------- مركز الوقت ---------- */
let cdownTimer=null;
function roomTime(p){
  p.append(el("p","sub","المواقيت محسوبة فلكيًا لمدينتك وطريقتك المختارة — قابلة للتعديل، وهي تقدير حسابي لا إعلان شرعي"));
  const row=el("div","row");
  const city=el("select"),meth=el("select");
  for(const c in CITIES){const o=el("option","",c);o.value=c;if(c===CFG.city)o.selected=true;city.appendChild(o);}
  for(const k in METHODS){const o=el("option","",METHODS[k].n);o.value=k;if(k===CFG.method)o.selected=true;meth.appendChild(o);}
  row.append(city,meth);p.appendChild(row);
  const grid=el("div","ptimes");p.appendChild(grid);
  const cdL=el("div");cdL.id="cdownLbl";const cd=el("div");cd.id="cdown";
  p.append(cdL,cd);
  const dua=el("div","dua","ذَهَبَ الظَّمَأُ وَابْتَلَّتِ الْعُرُوقُ وَثَبَتَ الْأَجْرُ إِنْ شَاءَ اللَّهُ<small>دعاء الإفطار — رواه أبو داود</small>");
  dua.style.display="none";p.appendChild(dua);
  p.append(note("مصدر المواقيت: حساب فلكي محلي (موضع الشمس) حسب المدينة وطريقة الحساب المختارة أعلاه. عند اختلاف دقائق يسيرة عن التقويم الرسمي فالمعتمد هو إعلان الجهة الرسمية في بلدك."));
  function render(){
    const now=new Date();
    PT=prayerTimes(now,CFG.lat,CFG.lon,CFG.method);
    const names={fajr:"الفجر",sunrise:"الشروق",dhuhr:"الظهر",asr:"العصر",maghrib:"المغرب",isha:"العشاء"};
    grid.innerHTML="";
    let nextK=null,nextT=null;
    for(const k of["fajr","sunrise","dhuhr","asr","maghrib","isha"]){
      const d=el("div","ptime",`<span>${names[k]}</span><b>${fmtT(PT[k])}</b>`);grid.appendChild(d);
      if(PT[k]>now&&(!nextT||PT[k]<nextT)){nextK=k;nextT=PT[k];}
    }
    if(!nextT){const tm=new Date(now.getTime()+864e5);const pt2=prayerTimes(tm,CFG.lat,CFG.lon,CFG.method);nextK="fajr";nextT=pt2.fajr;}
    grid.children[["fajr","sunrise","dhuhr","asr","maghrib","isha"].indexOf(nextK)].classList.add("next");
    if(cdownTimer)clearInterval(cdownTimer);
    cdownTimer=setInterval(()=>{
      const t=new Date();let diff=nextT-t;
      const fasting=t>=PT.fajr&&t<PT.maghrib;
      const target=fasting?PT.maghrib:nextT;
      diff=target-t;
      if(diff<0)diff+=864e5;
      const h=Math.floor(diff/36e5),mn=Math.floor(diff%36e5/6e4),s=Math.floor(diff%6e4/1e3);
      cd.textContent=`${h}:${String(mn).padStart(2,"0")}:${String(s).padStart(2,"0")}`;
      cdL.textContent=fasting?"متبقٍ على الإفطار (المغرب)":"حتى "+names[nextK];
      const near=PT.maghrib-t<10*6e4&&PT.maghrib-t>-30*6e4;
      dua.style.display=near?"block":"none";
    },1000);
  }
  city.onchange=()=>{CFG.city=city.value;[CFG.lat,CFG.lon]=CITIES[city.value];saveCfg();refreshSky();render();};
  meth.onchange=()=>{CFG.method=meth.value;saveCfg();refreshSky();render();};
  render();
}
/* ---------- التأمل: 30 سؤالًا على المحاور الخمسة ---------- */
const QUESTIONS=[
"ما الصفة التي تحبها في نفسك وتريد أن تحافظ عليها هذا الشهر؟",
"من الشخص الذي أسعدك قربه مؤخرًا، ولماذا؟",
"ما الذي تشعر تجاهه بالامتنان اليوم؟",
"ما الحلم الذي ما زلت تتمسك به رغم انشغال الأيام؟",
"ما العادة الصغيرة التي لو بدأتها الآن لغيّرت كثيرًا؟",
"متى كانت آخر مرة سامحت فيها نفسك على خطأ؟",
"ما الرسالة التي تودّ أن تقولها لشخص تقدّره؟",
"ما الآية أو الكلمة التي ترتاح لها نفسك حين تتذكرها؟",
"لو كان المستقبل يسمعك الآن، ماذا تطلب منه؟",
"ما البداية الجديدة التي تنتظر منك قرارًا؟",
"ما الذي يهدّئ قلبك حين تضيق الدنيا؟",
"من علّمك معنى جميلًا دون أن يقصد؟",
"بمَ تشعر حين تكون وحدك في سكون الليل؟",
"ما المكان الذي تتمنى أن تقف فيه يومًا؟",
"ما الشيء الذي تؤجله وتعلم أنه يستحق البدء؟",
"ما الدرس الذي علّمك إياه العام الماضي؟",
"كيف تحب أن يتذكرك الناس؟",
"ما الدعاء الذي لا تفارق شفتيك هذه الأيام؟",
"لو تحقق حلم واحد قبل رمضان القادم، ماذا تختار؟",
"ما العادة التي تريد أن تودّعها مع نهاية الشهر؟",
"ما النعمة القريبة التي نادرًا ما تتوقف عندها؟",
"من تحتاج أن تطمئن عليه اليوم؟",
"ما اللحظة التي غيّرت نظرتك للحياة؟",
"ماذا تقول لنفسك بعد عشر سنوات؟",
"ما الخطوة الأولى نحو ما تخاف البدء فيه؟",
"كيف عرفت معنى الصبر هذا الشهر؟",
"ما الذكرى التي تريد أن تحفظها من رمضان هذا؟",
"لمن توجه شكرك الليلة؟",
"ما الذي تعلمته عن نفسك في أيام الصيام؟",
"بأي شعور تودّع رمضان، وبأي عهد تستقبل ما بعده؟"];
function roomTaamul(p){
  p.append(el("p","sub","سؤال واحد لكل يوم — إجاباتك خاصة ومحفوظة على جهازك فقط"));
  const r=ramadanInfo(new Date());
  const today=r.state==="ramadan"?r.day:1;
  const t=S.taamul||{answers:{}};S.taamul=t;
  let day=today;
  const head=el("div","row");p.appendChild(head);
  const q=el("h3","");q.style.color="var(--violet)";q.style.margin="10px 0";p.appendChild(q);
  const ta=el("textarea");ta.placeholder="اكتب بحرّية… لا توجد إجابة صحيحة أو خاطئة";p.appendChild(ta);
  const row=el("div","row");
  const save=el("button","abtn","حفظ"),del=el("button","abtn danger","حذف"),exp=el("button","abtn ghost","تصدير الإجابات");
  row.append(save,del,exp);p.appendChild(row);
  p.append(note("إجاباتك خاصة افتراضيًا: لا تحليل ولا تقييم ولا مشاركة تلقائية. تُحفظ محليًا على هذا الجهاز."));
  function render(){
    head.innerHTML="";
    const prev=el("button","hbtn","‹ السابق"),nx=el("button","hbtn","التالي ›");
    prev.disabled=day<=1;nx.disabled=day>=30;
    prev.onclick=()=>{day--;render();};nx.onclick=()=>{day++;render();};
    head.append(prev,el("span","sub",`اليوم ${day} من 30`),nx);
    q.textContent=QUESTIONS[day-1];
    ta.value=t.answers[day]||"";
  }
  save.onclick=()=>{t.answers[day]=ta.value;store.patch({taamul:t});save.textContent="تم الحفظ ✓";setTimeout(()=>save.textContent="حفظ",1200);};
  del.onclick=()=>{if(confirm("حذف إجابة اليوم "+day+"؟")){delete t.answers[day];store.patch({taamul:t});render();}};
  exp.onclick=()=>dl("taamul-answers.json",JSON.stringify(t.answers,null,2));
  render();
}
/* ---------- سجل الأعمال الطيبة ---------- */
function roomDeeds(p){
  p.append(el("p","sub","سجل شخصي خاص — بلا ترتيب ولا نقاط ولا تقييم"));
  const d=S.deeds||{items:[]};S.deeds=d;
  const txt=el("input");txt.placeholder="عمل طيب تريد تذكّره…";
  const cat=el("select");["","صلة رحم","صدقة","مساعدة","كلمة طيبة","دعاء","أخرى"].forEach(c=>{const o=el("option","",c||"بدون تصنيف");o.value=c;cat.appendChild(o);});
  const add=el("button","abtn","تسجيل");
  const row=el("div","row");row.append(txt,cat,add);p.appendChild(row);
  txt.style.flex="2";
  const list=el("div","list");p.appendChild(list);
  const exp=el("button","abtn ghost","تصدير السجل");p.appendChild(exp);
  exp.style.marginTop="12px";
  function render(){
    list.innerHTML="";
    if(!d.items.length)list.append(el("p","sub","لا سجلات بعد."));
    [...d.items].reverse().forEach(it=>{
      const i=el("div","item");
      i.append(el("div","t",it.t));
      const meta=el("div","meta",`<span>${it.cat||""}</span><span>${it.ts}</span>`);
      const b=el("button","","حذف");b.onclick=()=>{d.items=d.items.filter(x=>x.id!==it.id);store.patch({deeds:d});render();};
      meta.appendChild(b);i.appendChild(meta);list.appendChild(i);
    });
  }
  add.onclick=()=>{const v=txt.value.trim();if(!v)return;
    d.items.push({id:Date.now(),t:v,cat:cat.value,ts:new Date().toLocaleString("ar-EG")});
    store.patch({deeds:d});txt.value="";render();};
  exp.onclick=()=>dl("deeds.json",JSON.stringify(d.items,null,2));
  render();
}
/* ---------- مولّد الزخارف الهندسية ---------- */
function roomPatterns(p){
  p.append(el("p","sub","زخارف نجمة ثمانية بتوليد إجرائي — معاينة مباشرة وتصدير صورة"));
  const cv=el("canvas");cv.id="patCanvas";cv.width=900;cv.height=900;p.appendChild(cv);
  const row=el("div","row");
  const dens=el("input");dens.type="range";dens.min=4;dens.max=24;dens.value=10;dens.style.flex="1";
  const pal=el("select");[["زمردي وذهبي","#19A77A|#D9B66F"],["ليلي ونعناعي","#101B2B|#8CF0C2"],["ذهبي احتفالي","#071F1A|#D9B66F"],["بنفسجي هادئ","#2A2140|#B9A7E8"]]
    .forEach(([n,v])=>{const o=el("option","",n);o.value=v;pal.appendChild(o);});
  const seed=el("button","abtn ghost","نمط جديد"),ex=el("button","abtn","تصدير PNG");
  row.append(el("span","sub","الكثافة"),dens,pal,seed,ex);p.appendChild(row);
  let sd=Math.random()*1e4|0;
  function rnd(){sd=(sd*9301+49297)%233280;return sd/233280;}
  function draw(){
    const g=cv.getContext("2d"),W=cv.width,[bg,fg]=pal.value.split("|");
    const n=+dens.value;
    g.fillStyle=bg;g.fillRect(0,0,W,W);
    g.strokeStyle=fg;g.lineWidth=Math.max(1,W/600);
    const cell=W/n;
    let r=rnd;
    for(let i=0;i<n;i++)for(let j=0;j<n;j++){
      const cx=i*cell+cell/2,cy=j*cell+cell/2,rad=cell*.42;
      const rot=(i+j)%2?Math.PI/8:0;
      g.beginPath();
      for(let k=0;k<16;k++){
        const a=rot+k*Math.PI/8,rr=k%2?rad*.42:rad;
        const x=cx+rr*Math.cos(a),y=cy+rr*Math.sin(a);
        k?g.lineTo(x,y):g.moveTo(x,y);
      }
      g.closePath();
      if((i+j)%3===0){g.globalAlpha=.12;g.fillStyle=fg;g.fill();g.globalAlpha=1;}
      g.stroke();
      // نقطة مركزية
      g.beginPath();g.arc(cx,cy,cell*.05,0,7);g.fillStyle=fg;g.fill();
    }
  }
  dens.oninput=draw;pal.onchange=draw;
  seed.onclick=()=>{sd=Math.random()*1e4|0;draw();};
  ex.onclick=()=>{const a=el("a");a.href=cv.toDataURL("image/png");a.download="nurverse-pattern.png";a.click();};
  draw();
}
/* ---------- الذكريات ---------- */
function roomMemories(p){
  p.append(el("p","sub","ألبومك الزمني الخاص — يُحفظ على جهازك فقط"));
  const m=S.memories||{items:[]};S.memories=m;
  const t=el("input");t.placeholder="عنوان الذكرى";
  const ds=el("textarea");ds.placeholder="وصف قصير…";ds.style.minHeight="70px";
  const cat=el("select");["","إفطار","عائلة","عبادة","أصدقاء","لحظة هادئة","أخرى"].forEach(c=>{const o=el("option","",c||"بدون تصنيف");o.value=c;cat.appendChild(o);});
  const ph=el("input");ph.type="file";ph.accept="image/*";
  const add=el("button","abtn","حفظ الذكرى");
  p.append(t,ds,cat,ph,add);
  const list=el("div","list");p.appendChild(list);
  const exp=el("button","abtn ghost","تصدير الذكريات (نصوص)");exp.style.marginTop="12px";p.appendChild(exp);
  p.append(note("الصور تُحفظ داخل متصفحك على هذا الجهاز ولا تُرفع لأي خادم. التصدير يشمل النصوص فقط."));
  let photo=null;
  ph.onchange=()=>{const f=ph.files[0];if(!f){photo=null;return;}
    if(f.size>2.5e6){alert("الصورة أكبر من 2.5MB — اختر صورة أصغر حفاظًا على مساحة جهازك.");ph.value="";return;}
    const r=new FileReader();r.onload=()=>photo=r.result;r.readAsDataURL(f);};
  function render(){
    list.innerHTML="";
    if(!m.items.length)list.append(el("p","sub","لا ذكريات بعد."));
    [...m.items].sort((a,b)=>b.id-a.id).forEach(it=>{
      const i=el("div","item");
      if(it.photo){const im=el("img");im.src=it.photo;im.style.cssText="width:100%;border-radius:8px;margin-bottom:8px";i.appendChild(im);}
      i.append(el("div","t",it.t));
      if(it.d)i.append(el("div","d",it.d));
      const meta=el("div","meta",`<span>${it.cat||""}</span><span>${it.ts}</span>`);
      const b=el("button","","حذف");b.onclick=()=>{m.items=m.items.filter(x=>x.id!==it.id);store.patch({memories:m});render();};
      meta.appendChild(b);i.appendChild(meta);list.appendChild(i);
    });
  }
  add.onclick=()=>{if(!t.value.trim())return;
    m.items.push({id:Date.now(),t:t.value.trim(),d:ds.value.trim(),cat:cat.value,photo,ts:new Date().toLocaleString("ar-EG")});
    try{store.patch({memories:m});}catch(e){alert("مساحة التخزين المحلية امتلأت — احذف بعض الصور.");return;}
    t.value=ds.value="";ph.value="";photo=null;render();};
  exp.onclick=()=>dl("memories.json",JSON.stringify(m.items.map(({photo,...r})=>r),null,2));
  render();
}
/* ---------- فسيفساء رمضان ---------- */
function roomMosaic(p){
  p.append(el("p","sub","قطعة لكل يوم — اللوحة تكتمل مع نهاية الشهر"));
  const mo=S.mosaic||{done:[]};S.mosaic=mo;
  const r=ramadanInfo(new Date());
  const today=r.state==="ramadan"?r.day:null;
  p.append(note(today?`اليوم ${today} من رمضان — اضغط على قطعة اليوم لتثبيتها.`:"الفسيفساء تُفتح مع أول أيام رمضان؛ يمكنك استكشاف اللوحة الآن."));
  const grid=el("div","pgrid");p.appendChild(grid);
  const PATS=["✺","✦","❋","◈","❖","✳","۞","❂"];
  const COLS=["#19A77A","#D9B66F","#8CF0C2","#7C6AAE","#C77F92","#6FA8C9"];
  function render(){
    grid.innerHTML="";
    for(let d=1;d<=30;d++){
      const done=mo.done.includes(d),isToday=d===today;
      const tile=el("button","ptile"+(done?" done":""));
      tile.style.color=COLS[d%6];
      tile.style.fontSize="1.4rem";
      tile.textContent=done?PATS[d%8]:(isToday?"+":"");
      if(isToday||done)tile.style.borderColor=isToday?"var(--mint)":"";
      tile.title="اليوم "+d;
      tile.onclick=()=>{if(!today)return alert("تُثبَّت القطع أيام رمضان.");
        if(done)return;
        mo.done.push(d);store.patch({mosaic:mo});render();};
      grid.appendChild(tile);
    }
    const st=el("p","sub",`مكتمل: ${mo.done.length} من 30`);st.style.marginTop="12px";grid.after(st);
    if(grid.nextSibling&&grid.nextSibling.classList&&grid.nextSibling.classList.contains("sub"))grid.nextSibling.remove();
  }
  render();
}
/* ---------- بطاقات العيد ---------- */
function roomCards(p){
  p.append(el("p","sub","صمّم بطاقة تهنئة وصدّرها صورة"));
  const cv=el("canvas");cv.id="patCanvas";cv.width=900;cv.height=1200;p.appendChild(cv);
  const msg=el("textarea");msg.placeholder="اكتب التهنئة…";msg.value="كل عام وأنتم بخير";msg.style.minHeight="60px";
  const nm=el("input");nm.placeholder="الاسم (اختياري)";
  const pal=el("select");[["ذهبي على زمردي","#0D3328|#D9B66F"],["ليلي احتفالي","#101B2B|#E8C87A"],["عاجي كلاسيكي","#F4EAD3|#5c2e2e"]]
    .forEach(([n,v])=>{const o=el("option","",n);o.value=v;pal.appendChild(o);});
  const ex=el("button","abtn","تصدير PNG");
  const row=el("div","row");row.append(pal,ex);p.append(msg,nm,row);
  function draw(){
    const g=cv.getContext("2d"),W=cv.width,H=cv.height,[bg,fg]=pal.value.split("|");
    g.fillStyle=bg;g.fillRect(0,0,W,H);
    // إطار مزخرف
    g.strokeStyle=fg;g.lineWidth=4;g.strokeRect(40,40,W-80,H-80);
    g.lineWidth=1;g.strokeRect(58,58,W-116,H-116);
    // هلال
    g.beginPath();g.arc(W/2,220,90,0,7);g.fillStyle=fg;g.fill();
    g.beginPath();g.arc(W/2+34,208,80,0,7);g.fillStyle=bg;g.fill();
    // نجمة
    g.font="64px serif";g.textAlign="center";g.fillStyle=fg;g.fillText("✦",W/2,130);
    g.font="700 72px 'Segoe UI',Tahoma,Arial";g.fillText("عيد سعيد",W/2,430);
    g.font="48px 'Segoe UI',Tahoma,Arial";
    // التفاف النص
    const words=(msg.value||"").split(" ");let line="",y=560;
    for(const w of words){const test=line?line+" "+w:w;
      if(g.measureText(test).width>W-200){g.fillText(line,W/2,y);y+=70;line=w;}else line=test;}
    if(line)g.fillText(line,W/2,y);
    if(nm.value){g.font="36px Georgia,serif";g.fillText(nm.value,W/2,H-130);}
  }
  msg.oninput=draw;nm.oninput=draw;pal.onchange=draw;
  ex.onclick=()=>{const a=el("a");a.href=cv.toDataURL("image/png");a.download="eid-card.png";a.click();};
  draw();
}
/* ---------- الصوتيات ---------- */
function roomAudio(p){
  p.append(el("p","sub","غرفة الاستماع"));
  p.append(note("وفق ضوابط المحتوى في الوثائق: لا تُضاف تلاوات أو أناشيد أو مقطوعات إلا من مصادر موثوقة ومصرّح بها يعتمدها مالك المشروع. عند اعتماد المواد الصوتية يعمل المشغل هنا مباشرة. لا يبدأ أي صوت تلقائيًا."));
  const ul=el("ul","future");
  ["مشغل مركزي وقوائم تشغيل","بدء الصوت بضغطة مستخدم فقط مع زر إيقاف واضح","توثيق مصدر كل مادة صوتية"].forEach(t=>ul.append(el("li","",t)));
  p.appendChild(ul);
}
/* ---------- عالم العيد ---------- */
function roomEid(p){
  const r=ramadanInfo(new Date());
  const eid=new Date(CFG.eidStart+"T00:00:00");
  const left=Math.ceil((eid-new Date())/864e5);
  if(r.state==="eid"){
    p.append(el("p","sub","عيد سعيد — كل عام وأنتم بخير"));
    p.append(el("p","note","تحوّل العالم إلى بهجة العيد: إضاءة ذهبية احتفالية مع بقاء أرشيف رمضان كاملًا."));
  }else{
    p.append(el("p","sub",`يفتح عالم العيد مع أول أيام العيد — متبقٍ نحو ${left} يومًا (حسب تاريخ العيد المضبوط في الإعدادات)`));
    p.append(note("عند حلول العيد يتحول المشهد تدريجيًا: هلال العيد، إضاءة احتفالية، بطاقات التهنئة — دون حذف أي شيء من رمضان."));
  }
  const b=el("button","abtn","فتح استوديو بطاقات العيد");b.onclick=()=>openRoom("cards");p.appendChild(b);
}
/* ---------- رسالة من القلب ---------- */
function roomLetter(p){
  p.append(el("p","sub","واجهة الترحيب ورسالة الحنين — الوثيقة التاسعة"));
  const b=el("button","abtn","فتح الرسالة");b.onclick=openLetter;p.appendChild(b);
}
const ROOMS={quran:roomQuran,masbaha:roomMasbaha,time:roomTime,taamul:roomTaamul,deeds:roomDeeds,
  memories:roomMemories,patterns:roomPatterns,mosaic:roomMosaic,cards:roomCards,audio:roomAudio,eid:roomEid,letter:roomLetter};

/* ---------- الإعدادات ---------- */
function openSettings(){
  openRoomShell("الإعدادات","#D9B66F",(p)=>{
    const wrap=el("div");wrap.id="settings";p.appendChild(wrap);
    function rowS(label,ctrl){const r=el("div","srow");r.append(el("span","",label),ctrl);wrap.appendChild(r);}
    const eff=el("button","hbtn","المؤثرات: "+(CFG.effects?"مفعّلة":"متوقفة"));
    eff.onclick=()=>{CFG.effects=!CFG.effects;saveCfg();eff.textContent="المؤثرات: "+(CFG.effects?"مفعّلة":"متوقفة");};
    rowS("المؤثرات الحركية والسماء الحية",eff);
    const q=el("button","hbtn","الجودة: "+(CFG.quality==="low"?"منخفضة":"عالية"));
    q.onclick=()=>{CFG.quality=CFG.quality==="low"?"high":"low";saveCfg();buildStars();q.textContent="الجودة: "+(CFG.quality==="low"?"منخفضة":"عالية");};
    rowS("جودة المشهد (للأجهزة الضعيفة)",q);
    const rs=el("input");rs.type="date";rs.value=CFG.ramadanStart;
    rs.onchange=()=>{CFG.ramadanStart=rs.value;saveCfg();refreshSky();};
    rowS("بداية رمضان (المضبوط: أم القرى — غيّره حسب إعلان بلدك)",rs);
    const ed=el("input");ed.type="date";ed.value=CFG.eidStart;
    ed.onchange=()=>{CFG.eidStart=ed.value;saveCfg();refreshSky();};
    rowS("أول أيام العيد",ed);
    const re=el("button","hbtn","إعادة مشاهدة المقدمة");
    re.onclick=()=>{closeRoom();playIntro(()=>openLetter());};
    rowS("مقدمة الافتتاح",re);
    const lt=el("button","hbtn","عرض رسالة الترحيب");lt.onclick=openLetter;
    rowS("رسالة الترحيب",lt);
    const docs=el("a","hbtn","الوثائق الهندسية");docs.href="docs.html";
    rowS("وثائق المشروع",docs);
    wrap.append(note("الحساب الموحد وتسجيل الدخول برقم الهاتف (الوثيقة السادسة) يتطلب خادمًا خلفيًا وخدمة رسائل SMS — حاليًا تُحفظ كل بياناتك على هذا الجهاز فقط ولا تغادره."));
  });
}
function openRoomShell(title,color,fill){
  const R=$("#room");R.classList.add("open");R.innerHTML="";
  const p=el("div","panel");p.style.setProperty("--rc",color);
  const br=el("div","backrow");
  const back=el("button","hbtn","→ عودة");back.onclick=closeRoom;
  br.appendChild(back);p.append(br,el("h2","",title));
  R.appendChild(p);fill(p);
}

/* ---------- تشغيل ---------- */
function start(){
  buildStars();
  // سحب خفيفة
  for(let i=0;i<3;i++){const c=el("div","cloud");c.style.cssText=`width:${30+Math.random()*30}vw;height:12vh;top:${8+Math.random()*30}vh;left:-30vw;animation-duration:${70+i*30}s;animation-delay:${-i*25}s`;document.body.appendChild(c);}
  buildRing();rotateGates();bindDrag();
  if(S.lit)setLit(true);
  refreshSky();setInterval(refreshSky,6e4);
  addEventListener("resize",()=>{rotateGates();});
  $("#cordBtn").onclick=()=>setLit(!document.body.classList.contains("lit"));
  $("#lantern").addEventListener("click",()=>setLit(!document.body.classList.contains("lit")));
  $("#menuBtn").onclick=()=>$("#menu").classList.toggle("open");
  $("#menu").innerHTML=GATES.map(g=>`<a href="#" data-id="${g.id}">${g.s} ${g.n}</a>`).join("");
  $$("#menu a").forEach(a=>a.onclick=e=>{e.preventDefault();$("#menu").classList.remove("open");openRoom(a.dataset.id);});
  $("#settingsBtn").onclick=openSettings;
  bindLetter();
  const qp=new URLSearchParams(location.search);
  if(qp.has("skip")){store.patch({introSeen:true});S.introSeen=true;}
  if(S.introSeen){$("#intro").style.display="none";}
  else playIntro(()=>{if(!S.letterSeen){openLetter();store.patch({letterSeen:true});}});
  if(qp.get("letter"))openLetter();
  if(qp.get("room"))openRoom(qp.get("room"));
  if(qp.get("lit"))setLit(true);
}
document.addEventListener("DOMContentLoaded",start);
})();
