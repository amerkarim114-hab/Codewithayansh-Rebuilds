# World-Explorer
## WORLD EXPLORER — a 3D globe of every region · Amer Karim

كود المشروع كامل، بأربع لغات. الكود ده هو نفسه الكود الشغال على الموقع.

| الملف | إيه فيه |
|---|---|
| `index.html` | صفحة المشروع كاملة (نفس الصفحة اللي شغالة) |
| `effects.css` | التنسيقات والمؤثرات البصرية |
| `app.js` | الجافاسكريبت: نفس الكود اللي جوه الصفحة، مفصول في ملف |
| `main.cpp` | نسخة ++C من نفس الفكرة: نفس العنصر ونفس التأثير الحركي بألوان الطرفية. |

**الملفات الموجودة:** HTML, CSS, JavaScript, JavaScript (module), C++

### تشغيل
```bash
# المتصفح
open index.html

# الطرفية (C++)
g++ -std=c++17 -O2 main.cpp -o world-explorer
./world-explorer          # متحركة
./world-explorer --once   # لقطة واحدة بدون حركة
```

A 3D world explorer: spin the globe, click any country, colour by region, population, output per person or density, measure great-circle distances, with a step-by-step so

---
Eng Amer Karim — https://eng-amer-karim.vercel.app
