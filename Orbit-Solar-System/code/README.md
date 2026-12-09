# Orbit-Solar-System
## Orbit — Solar System Explorer

كود المشروع كامل، بأربع لغات. الكود ده هو نفسه الكود الشغال على الموقع.

| الملف | إيه فيه |
|---|---|
| `index.html` | صفحة المشروع كاملة (نفس الصفحة اللي شغالة) |
| `effects.css` | التنسيقات والمؤثرات البصرية |
| `app.js` | الجافاسكريبت: نفس الكود اللي جوه الصفحة، مفصول في ملف |
| `main.cpp` | نسخة ++C من نفس الفكرة: نفس المعادلات ونفس خطوة الزمن 1/60 ثانية. |

**الملفات الموجودة:** HTML, C++

### تشغيل
```bash
# المتصفح
open index.html

# الطرفية (C++)
g++ -std=c++17 -O2 main.cpp -o orbit-solar-system
./orbit-solar-system          # متحركة
./orbit-solar-system --once   # لقطة واحدة بدون حركة
```

An interactive solar system explorer with real orbital periods, planet data and a hand-built canvas renderer. Built by Amer Karim with HTML, CSS and JavaScript.

---
Eng Amer Karim — https://eng-amer-karim.vercel.app
