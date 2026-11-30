# Eng. Amer Karim | موقع بشمهندس عامر كريم

الموقع الشخصي لبشمهندس عامر كريم، ومعاه 500 مشروع شغال، كلهم بيتقدموا من نفس الدومين.

- الموقع: https://eng-amer-karim.vercel.app/
- نسخة احتياطية: https://amerkarim114-hab.github.io/Codewithayansh-Rebuilds/

## الهيكل
- `index.html` `style.css` `app.js` `projects.js`: الصفحة الرئيسية (HTML ثابت، من غير framework).
- `<اسم-المشروع>/index.html`: كل مشروع صفحة مستقلة في مجلد خاص بيه (500 مجلد).
- `sitemap.xml` `robots.txt` `manifest.webmanifest` `vercel.json` `.well-known/security.txt`.
- `tests/check.py`: اختبار بيتشغل محليًا (`python3 tests/check.py`).
- `docs/`: ARCHITECTURE و RELEASE-REPORT.

## تشغيل محلي
`python3 -m http.server 8000` ثم افتح http://localhost:8000/

## الجودة
CSP و headers أمان، من غير cookies أو تتبع، تنقل بالكيبورد وتقليل الحركة، لغة وعربي RTL، SEO (canonical, hreflang, JSON-LD, sitemap). التفاصيل في `docs/RELEASE-REPORT.md`.
