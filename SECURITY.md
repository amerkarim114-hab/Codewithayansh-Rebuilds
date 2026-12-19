# SECURITY

آخر تحديث: 19 ديسمبر 2026 — كل القيم تحت متأكدة من هيدرز حقيقية اتقريت من الموقع الشغّال نفسه.

---

## العربية

### إيه اللي مفعّل

كل المواقع دي بترجّع الهيدرز دي فعليًا على الاستجابة نفسها:

| الدومين | CSP | HSTS | X-Frame-Options | XCTO | Referrer-Policy | Permissions-Policy | COOP |
|---|---|---|---|---|---|---|---|
| eng-amer-karim.vercel.app | مفعّل (enforce) | ✅ | SAMEORIGIN | ✅ | ✅ | ✅ | ✅ |
| amer-dafaa-100.vercel.app | مفعّل (enforce) | ✅ | SAMEORIGIN | ✅ | ✅ | ✅ | ✅ |
| senior-2027-team.vercel.app | مفعّل (enforce) | ✅ | SAMEORIGIN | ✅ | ✅ | ✅ | ✅ |
| ak-mcp-hub.vercel.app | مفعّل (enforce) | ✅ | SAMEORIGIN | ✅ | ✅ | ✅ | ✅ |
| social-platform-puce.vercel.app | مفعّل (enforce) | ✅ | SAMEORIGIN | ✅ | ✅ | ✅ | ✅ |
| ٣٠ موقع `ak-*.pages.dev` | مفعّل (enforce) | ✅ | SAMEORIGIN | ✅ | ✅ | ✅ | ✅ |

يعني إجمالي **٣٥ دومين** محمي.

### الهيدرز معناها إيه ببساطة

- **CSP (Content-Security-Policy)** — بيقول للمتصفح منين مسموح يحمّل سكربتات وصور وفونتات. أي حاجة مش في القايمة بتترفض. ده أهم هيدر لأنه بيوقف هجمات XSS اللي بتتنفّذ في متصفح الزائر.
- **HSTS** — بيجبر المتصفح يستخدم HTTPS بس، ومحدش يقدر ينزّله على HTTP.
- **X-Frame-Options: SAMEORIGIN** — بيمنع أي موقع تاني يعرض الموقع جوه إطار (إطار = أداة كلاسيكية في هجمات clickjacking).
- **X-Content-Type-Options: nosniff** — بيمنع المتصفح يخمّن نوع الملف غلط ويشغّل حاجة مش المفروض تتشغّل.
- **Referrer-Policy** — بيمنع تسريب روابط داخلية لمواقع خارجية.
- **Permissions-Policy** — بيقفل الكاميرا والميكروفون والموقع الجغرافي للموقع ده.
- **COOP (Cross-Origin-Opener-Policy)** — بيعزل نافذة الموقع عن أي نافذة تانية، فمحدش يقدر يتحكم فيها من برّه.

### طريقة التطبيق

- **فيرسل:** الهيدرز معرّفة في `vercel.json` جوه كل مشروع، وبتتطبّق على مستوى الـhosting مش الكود.
- **كلاودفلير Pages:** الهيدرز معرّفة في ملف `_headers` جوه كل موقع.
- **الـCSP اتجرّب الأول في وضع report-only** (بيسجّل المخالفات من غير ما يمنع حاجة)، واتأكدنا إن كل صفحة بتشتغل، وبعدين اتفعّل. مفيش موقع اتفعّل عليه قبل ما يتأكد.

### اللي لسه ناقص، وبصراحة

1. **`eng-amer-karim.pages.dev`** — المرآة (نسخة طبق الأصل) من الموقع الرئيسي على كلاودفلير. دي الوحيدة اللي **مفيهاش هيدرز**. السبب: إضافة `_headers` معناها إعادة نشر الموقع كله، وإعادة بنائه من كرول خطر إنه يضيّع ملفات الموقع بيحمّلها بشكل ديناميكي. الحل الصح إنها تتضاف وقت البناء نفسه، مش بإعادة نشر يدوية. النسخة الأصلية على فيرسل محمية، فالخطر محدود.
2. **جيت هاب Pages** — نسخ المرايا على جيت هاب **مش ممكن** يتبعتلها هيدرز مخصّصة، دي حاجة مش موجودة في الاستضافة نفسها مش إحنا اللي سايبينها.
3. **WAF حقيقي** — فيرسل Hobby فيه حماية DDoS وتخفيف تلقائي، بس قواعد WAF الاحترافية (OWASP ruleset، rate limiting مخصّص، bot management) مش متاحة على الخطة المجانية. الطريقة الوحيدة إنها تتفعّل على كل حاجة: دومين مخصّص على كلاودفلير (حوالي ١٠ دولار في السنة)، وبعدها كل القواعد دي بتبقى متاحة.
4. **Loop (`social-platform-puce`)** — قاعدة البيانات اتأمّنت واتأكدنا إن RLS شغّال (الزائر مش قادر يكتب، والإشعارات محمية). بس تأكيد الإيميل عند التسجيل محتاج خدمة SMTP عشان يبعت الإيميل فعلًا. سايبه شغّال زي ما هو لحد ما تقرر.
5. **ak-mcp-hub** — مسارّين للكتابة (`/api/workflows` و `/api/corrections`) بيتحققوا من البيانات قبل ما يتأكدوا مين اللي بيبعت، يعني حد مجهول يقدر يضيف مدخلات. البيانات الإدارية نفسها محمية (بترجع 401). المفروض يتحطلهم تسجيل دخول أو حد لعدد الطلبات لما الكود يتلمس تاني.

---

## English

Last updated 19 December 2026. Every value below was read from real response headers on the live site.

### What is active

| Domain | CSP | HSTS | X-Frame-Options | XCTO | Referrer-Policy | Permissions-Policy | COOP |
|---|---|---|---|---|---|---|---|
| eng-amer-karim.vercel.app | enforced | yes | SAMEORIGIN | yes | yes | yes | yes |
| amer-dafaa-100.vercel.app | enforced | yes | SAMEORIGIN | yes | yes | yes | yes |
| senior-2027-team.vercel.app | enforced | yes | SAMEORIGIN | yes | yes | yes | yes |
| ak-mcp-hub.vercel.app | enforced | yes | SAMEORIGIN | yes | yes | yes | yes |
| social-platform-puce.vercel.app | enforced | yes | SAMEORIGIN | yes | yes | yes | yes |
| 30 `ak-*.pages.dev` sites | enforced | yes | SAMEORIGIN | yes | yes | yes | yes |

35 domains in total.

### What each header does

- **Content-Security-Policy** — tells the browser which sources may load scripts, images and fonts. Anything not listed is refused. This is the important one: it stops XSS that would otherwise run in a visitor's browser.
- **Strict-Transport-Security** — forces HTTPS, so nobody can pull a visitor down to plain HTTP.
- **X-Frame-Options: SAMEORIGIN** — stops other sites from embedding these pages in a frame, which is how clickjacking works.
- **X-Content-Type-Options: nosniff** — stops the browser guessing a file's type and running something it should not.
- **Referrer-Policy** — stops internal URLs leaking to outside sites.
- **Permissions-Policy** — turns off camera, microphone and location for the site.
- **Cross-Origin-Opener-Policy** — isolates the page from any other window, so outside pages cannot reach into it.

### How it is applied

- **Vercel:** headers are declared in each project's `vercel.json` and applied by the host, not the app code.
- **Cloudflare Pages:** headers come from a `_headers` file in each site.
- **Every CSP ran in report-only first** (records violations without blocking), each site was checked working, then it was enforced. Nothing was enforced unverified.

### What is still open, honestly

1. **`eng-amer-karim.pages.dev`** — the Cloudflare mirror of the main site. It is the one domain without headers. Adding `_headers` means redeploying the whole project, and rebuilding 1,000+ pages from a crawl risks dropping files the site loads dynamically. It should be added at build time instead. The original on Vercel is protected, so the exposure is limited.
2. **GitHub Pages mirrors** — that host cannot send custom headers at all. That is a host limitation, not something left undone.
3. **Real WAF** — Vercel Hobby gives DDoS mitigation and system mitigations, but not professional WAF rules (OWASP ruleset, custom rate limits, bot management). The one change that unlocks all of it is a custom domain on Cloudflare (about $10/year).
4. **Loop (`social-platform-puce`)** — the database is locked down and RLS was tested (anonymous writes refused, notifications protected). Email confirmation at signup stays on, but it needs an SMTP service to actually deliver mail. Left as is pending a decision.
5. **ak-mcp-hub** — two write routes (`/api/workflows`, `/api/corrections`) validate input before checking who is calling, so an anonymous caller can add entries. The admin data behind them is protected (returns 401). They should get auth or rate limiting the next time that code is touched.

---

## Verification

To re-check any claim here:

```bash
curl -sS -D - -o /dev/null https://<domain>/ | grep -iE 'content-security-policy|x-frame-options|strict-transport|cross-origin-opener|permissions-policy|x-content-type'
```

A live response is the only proof. A config file saying a header exists is not proof that the host sent it.
