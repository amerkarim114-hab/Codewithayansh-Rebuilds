// Generates one complete, crawlable page per flagship project, refreshes the
// projects index page, and keeps sitemap.xml in sync. Data comes from the
// project list below (all of it taken from the site and the live apps).
import fs from 'node:fs';
import path from 'node:path';

const BASE = 'https://eng-amer-karim.vercel.app';
const TODAY = '2026-12-08';
const PROJECTS = [
 {
  "slug": "hub",
  "name": "الموقع الشخصي الكامل (The Hub)",
  "live": "https://eng-amer-karim.vercel.app/",
  "frame": "https://eng-amer-karim.vercel.app/",
  "cat": "نظام كامل",
  "stack": "HTML ثابت + CSS + JavaScript، PWA (manifest + service worker)، مستضاف على Vercel، الكود على GitHub.",
  "what": "الموقع الشخصي الرسمي لبشمهندس عامر كريم: بيت واحد على النت فيه أنا وناسي وعالمي، وجوّاه 500 مشروع ويب شغال بيفتحوا ويشتغلوا من نفس الدومين، مش لينكات برّه. عربي RTL بوضع داكن وفاتح، وفيه قسم شهادات بمصادرها الرسمية، وأرشيف محادثات، وصفحة كتاباتي.",
  "how": "كل مشروع في مجلد لوحده على نفس الدومين، والصفحة الرئيسية بتعرضهم بالبحث والتصفية والتحميل على دفعات. الموقع بيتثبت كتطبيق (PWA) وبيشتغل على الموبايل والتابلت، وكل صفحة ليها canonical و sitemap و robots عشان تتقرا صح من محركات البحث.",
  "built": "الفكرة والتصميم والكود كله من Eng. Amer Karim: 500 مشروع، قسم الشهادات، أرشيف المحادثات، وصفحة المشاريع النصية اللي بتخلي كل مشروع مقروء من غير جافاسكريبت."
 },
 {
  "slug": "solver",
  "name": "حلّال مسائل الفيزياء والرياضيات",
  "live": "https://eng-amer-karim.vercel.app/solver.html",
  "frame": "https://eng-amer-karim.vercel.app/solver.html",
  "cat": "أداة تعليمية",
  "stack": "HTML + CSS + JavaScript، رسم بياني على canvas، من غير أي مكتبات خارجية.",
  "what": "تدخل معطيات المسألة، فيطلعلك القانون المستخدم والتعويض والناتج النهائي بالوحدات، ومعاهم رسم بياني للنتيجة.",
  "how": "الصفحة بتقرا المعطيات، بتختار القانون المناسب، بتعرض خطوات التعويض، وبتحسب الناتج بالوحدات، وبعدين بترسم الشكل البياني على canvas.",
  "built": "مبني جوه الموقع نفسه بشمهندس عامر كريم، ومربوط من قسم مشاريعي في الصفحة الرئيسية."
 },
 {
  "slug": "coding-lab",
  "name": "معمل البرمجة",
  "live": "https://eng-amer-karim.vercel.app/coding-lab/",
  "frame": "https://eng-amer-karim.vercel.app/coding-lab/",
  "cat": "معمل مشاريع",
  "stack": "HTML + CSS + JavaScript، صفحات ثابتة على نفس الدومين.",
  "what": "معمل فيه مشاريع برمجة صغيرة شغالة، بيتزود على دفعات، وكل مشروع بيفتح ويشتغل من غير أي إعداد.",
  "how": "كل دفعة بتتضاف كصفحات مستقلة جوه المعمل، وكل واحدة مشروع كامل بيشتغل لوحده، والمعمل بيعرضهم كلهم في مكان واحد.",
  "built": "من مشاريع بشمهندس عامر كريم، ومربوط من قسم مشاريعي في الموقع."
 },
 {
  "slug": "maths-lab",
  "name": "معمل الرياضيات",
  "live": "https://amer-karim-maths-lab.vercel.app/",
  "frame": "https://amer-karim-maths-lab.vercel.app/",
  "cat": "منصة رياضيات تطبيقية",
  "stack": "HTML + CSS + JavaScript، مستضاف على Vercel، من غير اعتماديات خارجية.",
  "what": "أدوات رياضيات تطبيقية: ذات الحدين، التفاضل والمعدلات المرتبطة، والهندسة الفراغية. أكبر مشاريع المنصات اللي برّه الموقع من ناحية المحتوى.",
  "how": "كل أداة بتاخد معطيات الحالة العملية، وبتعرض القانون والخطوات والناتج، وبتوصل النتيجة بشكل هندسي أو بياني.",
  "built": "من مشاريع Eng. Amer Karim المنشورة باسمه، ولينك الكود على GitHub في قسم منظومتي على الموقع."
 },
 {
  "slug": "salah-compass",
  "name": "Salah Compass — مواقيت الصلاة والقبلة",
  "live": "https://amer-karim-salah-compass.vercel.app/",
  "frame": "https://amer-karim-salah-compass.vercel.app/",
  "cat": "أداة دينية",
  "stack": "HTML + CSS + JavaScript، بتشتغل أوفلاين جوه المتصفح، من غير سيرفر ومن غير إرسال بيانات.",
  "what": "مواقيت الصلاة واتجاه القبلة. بتشتغل كاملة جوه المتصفح، أوفلاين، ومفيش أي بيانات بتتبعت لأي مكان.",
  "how": "بتدخل خط الطول والعرض والتاريخ وفرق التوقيت وطريقة الحساب ومذهب العصر، وبيطلعلك المواقيت واتجاه القبلة محسوبين على الجهاز نفسه.",
  "built": "كتبها Eng. Amer Karim، واسمه مكتوب على الأداة نفسها."
 },
 {
  "slug": "csv-lens",
  "name": "CSV Lens — فحص جودة البيانات",
  "live": "https://amer-karim-csv-lens.vercel.app/",
  "frame": "https://amer-karim-csv-lens.vercel.app/",
  "cat": "أداة بيانات",
  "stack": "HTML + CSS + JavaScript، المعالجة كلها في المتصفح، الملف مبيطلعش من الجهاز.",
  "what": "بتسحب ملف CSV فبيطلعلك تقرير جودة للبيانات: أنواع الأعمدة، القيم الناقصة، التكرار، الإحصاءات، والقيم الشاذة. الملف نفسه مبيسبش جهازك.",
  "how": "الصفحة بتقرا الملف محليًا في المتصفح، بتحلل كل عمود، وبتحسب الأنواع والنواقص والتكرار والإحصاءات والشواذ، وبتعرضهم في تقرير.",
  "built": "من مشاريع Eng. Amer Karim، واسمه مكتوب على الأداة."
 },
 {
  "slug": "dimensio",
  "name": "Dimensio — تحليل الأبعاد",
  "live": "https://amer-karim-dimensio.vercel.app/",
  "frame": "https://amer-karim-dimensio.vercel.app/",
  "cat": "أداة فيزياء",
  "stack": "HTML + CSS + JavaScript، أوفلاين، من غير اعتماديات.",
  "what": "تحليل أبعاد للفيزياء: بتتأكد إذا كانت المعادلة متسقة في الأبعاد ولا لأ، وبتعمل تحويل وحدات. بتشتغل أوفلاين.",
  "how": "بتدخل المعادلة والأبعاد الأساسية، والأداة بتقارن أبعاد الطرفين وبتقولك متسقة ولا فيها خطأ، ومعاها تحويل الوحدات.",
  "built": "من مشاريع Eng. Amer Karim، واسمه مكتوب على الأداة."
 },
 {
  "slug": "projectile-motion-lab",
  "name": "Projectile Motion Lab",
  "live": "https://amer-karim-projectile-motion-lab.vercel.app/",
  "frame": "https://amer-karim-projectile-motion-lab.vercel.app/",
  "cat": "تجربة فيزياء",
  "stack": "HTML + CSS + JavaScript، حسابات ورسم متحرك في المتصفح.",
  "what": "معمل حركة المقذوفات لفيزياء الثانوية العامة: سرعة الإطلاق والزاوية والارتفاع والجاذبية، والحل خطوة بخطوة مع رسم متحرك للحركة.",
  "how": "بتدخل سرعة الإطلاق والزاوية والارتفاع والجاذبية، والأداة بتحسب المسار والمدى وأقصى ارتفاع، وبتعرض خطوات الحل وبتشغل حركة متحركة للنتيجة.",
  "built": "من مشاريع Eng. Amer Karim المنشورة باسمه على Vercel وHugging Face."
 },
 {
  "slug": "study-planner",
  "name": "Amer Karim Study Planner",
  "live": "https://amer-karim-study-planner.vercel.app/",
  "frame": "https://amer-karim-study-planner.vercel.app/",
  "cat": "أداة مذاكرة",
  "stack": "JavaScript، بيحفظ في المتصفح بس، من غير سيرفر.",
  "what": "مخطّط جدول امتحانات الثانوية: بيوزّع ساعات المذاكرة على الأيام حسب صعوبة كل مادة وثقتك فيها وقرب الامتحان.",
  "how": "بتدخل المواد وصعوبتها وثقتك فيها وتاريخ الامتحان، والأداة بتقسم ساعات اليوم على المواد وبتطلعلك خطة مذاكرة، وبتتحفظ في المتصفح بس.",
  "built": "من مشاريع Eng. Amer Karim، وموجود على Vercel وعلى Hugging Face باسمه."
 }
];

const esc = (s) => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');

function page(p) {
  const url = `${BASE}/projects/${p.slug}/`;
  const desc = `${p.name}: ${p.what}`.slice(0, 250);
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: p.name,
    url: url,
    description: p.what,
    applicationCategory: p.cat,
    operatingSystem: 'Web browser',
    inLanguage: 'ar',
    author: { '@type': 'Person', name: 'Eng. Amer Karim', url: BASE + '/' },
    isPartOf: { '@type': 'WebSite', name: 'Eng. Amer Karim', url: BASE + '/' }
  };
  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(p.name)} | Eng. Amer Karim</title>
<meta name="description" content="${esc(desc)}">
<meta name="author" content="Eng. Amer Karim">
<meta name="robots" content="index, follow, max-image-preview:large">
<link rel="canonical" href="${url}">
<link rel="alternate" hreflang="ar" href="${url}">
<link rel="alternate" hreflang="x-default" href="${url}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Eng. Amer Karim">
<meta property="og:title" content="${esc(p.name)} | Eng. Amer Karim">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${BASE}/og.png">
<meta property="og:locale" content="ar_EG">
<link rel="icon" href="/favicon.ico" sizes="any"><link rel="icon" href="/favicon.png" type="image/png" sizes="256x256">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/style.css">
<script type="application/ld+json">${JSON.stringify(ld)}</script>
<style>
.prj-meta{display:flex;flex-wrap:wrap;gap:10px;margin:14px 0 0;padding:0;list-style:none}
.prj-meta li{background:var(--card);border:1px solid var(--ln);border-radius:999px;padding:6px 14px;font-size:13.5px;color:var(--mut)}
.prj-frame{width:100%;height:560px;border:1px solid var(--ln);border-radius:14px;background:#fff;margin-top:14px}
@media(max-width:640px){.prj-frame{height:420px}}
</style>
</head>
<body>
<header class="top"><a class="brand" href="/"><span>Eng. Amer Karim</span></a>
<nav id="nav" aria-label="التنقل الرئيسي"><a href="/">الرئيسية</a><a href="/projects.html">كل المشاريع</a><a href="/#certs">شهاداتي</a><a href="/#about">عني</a><a href="/#contact">تواصل</a></nav></header>
<main>
<section class="sec" id="top">
<h1>${esc(p.name)} — Eng. Amer Karim</h1>
<ul class="prj-meta"><li>${esc(p.cat)}</li><li>مشروع من مشاريع بشمهندس عامر كريم</li><li>شغال على ${esc(new URL(p.live).host)}</li></ul>
<p class="big">${esc(p.what)}</p>
<p class="big"><a class="btn pri" href="${esc(p.live)}" rel="noopener">افتح المشروع</a> <a class="btn" href="/projects.html">كل المشاريع</a></p>
</section>
<section class="sec" id="how"><h2>إزاي بيشتغل</h2><p class="big">${esc(p.how)}</p></section>
<section class="sec" id="stack"><h2>التقنيات</h2><p class="big">${esc(p.stack)}</p></section>
<section class="sec" id="built"><h2>اللي أنا عملته</h2><p class="big">${esc(p.built)}</p></section>
<section class="sec" id="live"><h2>المشروع شغال هنا</h2>
<iframe class="prj-frame" src="${esc(p.frame)}" title="${esc(p.name)}" loading="lazy" referrerpolicy="no-referrer"></iframe>
<p class="sub">لو الإطار مش ظاهر عندك، افتح المشروع من اللينك اللي فوق.</p>
</section>
<section class="sec" id="links"><h2>لينكات</h2>
<p class="big"><a href="${esc(p.live)}" rel="noopener">المشروع المباشر</a> · <a href="/projects.html">كل المشاريع</a> · <a href="/">الصفحة الرئيسية</a> · <a href="https://github.com/amerkarim114-hab" rel="noopener">GitHub</a> · <a href="https://huggingface.co/AmerKarim114" rel="noopener">Hugging Face</a></p>
</section>
</main>
</body>
</html>
`;
}

// 1) one page per flagship project
for (const p of PROJECTS) {
  const dir = path.join('projects', p.slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), page(p));
}

// 2) sitemap: add any missing URL, keep everything already there
let sm = fs.readFileSync('sitemap.xml', 'utf8');
const add = (loc) => {
  if (!sm.includes(`<loc>${loc}</loc>`)) {
    sm = sm.replace('</urlset>', `<url><loc>${loc}</loc><lastmod>${TODAY}</lastmod></url>\n</urlset>`);
  }
};
add(`${BASE}/projects.html`);
for (const p of PROJECTS) add(`${BASE}/projects/${p.slug}/`);
fs.writeFileSync('sitemap.xml', sm);

// 3) projects index page: flagship block on top, then all 500 as text rows
const raw = fs.readFileSync('projects.js', 'utf8');
const all = JSON.parse(raw.slice(raw.indexOf('['), raw.lastIndexOf(']') + 1));
const L = { love: 'قلوب وحب', game: 'ألعاب', sci: 'علوم ومحاكاة', tool: 'أدوات', algo: 'خوارزميات', ui: 'واجهات', art: 'فن وحركة' };
const ONE = { love: 'مشروع قلوب وحب', game: 'لعبة في المتصفح', sci: 'تجربة علوم ومحاكاة', tool: 'أداة بتشتغل من المتصفح', algo: 'خوارزمية تفاعلية', ui: 'واجهة وتجربة تصميم', art: 'فن وحركة' };
const order = ['sci', 'tool', 'love', 'ui', 'game', 'art', 'algo'];
const by = {};
for (const p of all) (by[p.c] = by[p.c] || []).push(p);

const flags = PROJECTS.map((p) =>
  `<li><a href="/projects/${p.slug}/">${esc(p.name)}</a> <span>${esc(p.cat)} — ${esc(p.what.slice(0, 90))}…</span></li>`
).join('\n');

let rows = [];
for (const c of order) {
  const items = by[c] || [];
  rows.push(`<h2 id="c-${c}">${L[c]} <small>(${items.length} مشروع)</small></h2>\n<ul class="plist">`);
  for (const p of items) {
    rows.push(`<li><a href="${BASE}/${esc(p.f)}/">${esc(p.t)}</a> <span>${ONE[c]}</span></li>`);
  }
  rows.push('</ul>');
}

const index = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>مشاريعي | Eng. Amer Karim - 500 مشروع شغال</title>
<meta name="description" content="كل مشاريع بشمهندس عامر كريم (Eng Amer Karim): 500 مشروع ويب شغال جوّا الموقع، من 7 أنواع، ألعاب وتجارب علوم وأدوات وواجهات وفن وخوارزميات، وكل مشروع بلينكه ووصفه.">
<meta name="author" content="Eng. Amer Karim">
<meta name="robots" content="index, follow, max-image-preview:large">
<link rel="canonical" href="${BASE}/projects.html">
<link rel="alternate" hreflang="ar" href="${BASE}/projects.html">
<link rel="alternate" hreflang="x-default" href="${BASE}/projects.html">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Eng. Amer Karim">
<meta property="og:title" content="مشاريعي | Eng. Amer Karim - 500 مشروع شغال">
<meta property="og:description" content="500 مشروع ويب شغال: ألعاب، تجارب علوم، أدوات، واجهات، فن، خوارزميات. كل مشروع بلينكه.">
<meta property="og:url" content="${BASE}/projects.html">
<meta property="og:image" content="${BASE}/og.png">
<meta property="og:locale" content="ar_EG">
<link rel="icon" href="/favicon.ico" sizes="any"><link rel="icon" href="/favicon.png" type="image/png" sizes="256x256">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/style.css">
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'ItemList', name: 'مشاريع Eng. Amer Karim', numberOfItems: all.length, itemListElement: all.map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: x.t, url: `${BASE}/${x.f}/` })) })}</script>
<style>
.flags{list-style:none;padding:0;margin:16px 0 0;display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px}
.flags li{background:var(--card);border:1px solid var(--ln);border-radius:14px;padding:14px 16px;display:flex;flex-direction:column;gap:6px}
.flags a{color:var(--gold);text-decoration:none;font-weight:800;font-size:17px}
.flags span{color:var(--mut);font-size:13px;line-height:1.6}
.plist{list-style:none;padding:0;margin:14px 0 0;display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:10px}
.plist li{background:var(--card);border:1px solid var(--ln);border-radius:12px;padding:10px 12px;display:flex;flex-direction:column;gap:4px}
.plist a{color:var(--gold);text-decoration:none;font-weight:700;font-size:15px;line-height:1.5}
.plist span{color:var(--mut);font-size:12.5px}
.lvl{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px;margin:16px 0 0;padding:0;list-style:none}
.lvl li{background:var(--card);border:1px solid var(--ln);border-radius:12px;padding:12px 14px;font-size:14.5px;line-height:1.7}
.lvl b{color:var(--gold);display:block;font-size:16px}
h2 small{color:var(--mut);font-size:14px;font-weight:400}
</style>
</head>
<body>
<header class="top"><a class="brand" href="/"><span>Eng. Amer Karim</span></a>
<nav id="nav" aria-label="التنقل الرئيسي"><a href="/">الرئيسية</a><a href="/#projects">مشاريعي في الموقع</a><a href="/#certs">شهاداتي</a><a href="/#about">عني</a><a href="/#contact">تواصل</a></nav></header>
<main>
<section class="sec" id="top">
<h1>مشاريعي — 500 مشروع شغال</h1>
<p class="sub">دي صفحة نصية كاملة لكل مشاريع <b>بشمهندس عامر كريم (Eng. Amer Karim)</b>: <b>500</b> مشروع ويب شغال جوّا الموقع نفسه، من <b>7</b> أنواع. كل مشروع مكتوب باسمه ونوعه ولينكه المباشر، والصفحة دي بتتقرا من غير أي جافاسكريبت.</p>
</section>
<section class="sec" id="flagship">
<h2>المشاريع الأساسية</h2>
<p class="sub">كل مشروع من دول ليه صفحة كاملة: بيعمل إيه، وإزاي بيشتغل، والتقنيات، واللي أنا عملته فيه.</p>
<ul class="flags">
${flags}
</ul>
</section>
<section class="sec" id="level">
<h2>مستواي</h2>
<p class="big">أنا <strong>بشمهندس عامر كريم</strong> (Eng. Amer Karim)، من مصر. بفكر زي المهندس: أي فكرة لازم تتبني صح لحد آخرها، وعشان كده كل مشروع هنا كامل ويشتغل بجد، مش شكل بس.</p>
<ul class="lvl">
<li><b>500</b>مشروع ويب شغال جوّا الموقع، من 7 أنواع</li>
<li><b>113</b>تجربة علوم ومحاكاة</li>
<li><b>96</b>أداة بتشتغل من المتصفح</li>
<li><b>87</b>مشروع قلوب وحب</li>
<li><b>71</b>واجهة وتجربة تصميم</li>
<li><b>61</b>لعبة</li>
<li><b>61</b>تصميم وحركة</li>
<li><b>30</b>شهادة حقيقية على الموقع بمصادرها</li>
</ul>
<p class="big">الشهادات من Cisco و IBM SkillsBuild و Microsoft وغيرهم، منها: Python Essentials 1، Data Science Essentials with Python، Cyber Threat Management، Network Support and Security، و Microsoft Elevate Educator: Expert 2026-2027. كل شهادة معاها مصدرها الرسمي على الموقع في قسم <a href="/#certs">شهاداتي</a>.</p>
<p class="big">المشاريع بلغات وأدوات مختلفة: HTML وCSS وJavaScript لصفحات الويب، و Python وC وGo في مشاريع المنصات، ودفاتر على <a href="https://colab.research.google.com/" rel="noopener">Google Colab</a>، والكود كامل على <a href="https://github.com/amerkarim114-hab" rel="noopener">GitHub</a> باسمي.</p>
</section>
<section class="sec" id="list">
<h2>كل المشاريع</h2>
${rows.join('\n')}
</section>
<section class="sec" id="more">
<h2>لينكات</h2>
<p class="big"><a href="/">الصفحة الرئيسية</a> · <a href="/#projects">مشاريعي مع الصور داخل الموقع</a> · <a href="/#certs">شهاداتي</a> · <a href="https://github.com/amerkarim114-hab" rel="noopener">GitHub</a> · <a href="https://huggingface.co/AmerKarim114" rel="noopener">Hugging Face</a> · <a href="https://www.youtube.com/@Elfolazy" rel="noopener">YouTube</a></p>
</section>
</main>
</body>
</html>
`;
fs.writeFileSync('projects.html', index);

console.log('generated', PROJECTS.length, 'project pages, projects.html and sitemap.xml');
