# Knot-Explorer
## KNOT — torus knots, genus, crossings and solver · Amer Karim

كود المشروع كامل، بأربع لغات. الكود ده هو نفسه الكود الشغال على الموقع.

| الملف | إيه فيه |
|---|---|
| `index.html` | صفحة المشروع كاملة (نفس الصفحة اللي شغالة) |
| `effects.css` | التنسيقات والمؤثرات البصرية |
| `app.js` | الجافاسكريبت: نفس الكود اللي جوه الصفحة، مفصول في ملف |
| `main.cpp` | نسخة ++C من نفس الفكرة: نفس المعادلات الرياضية ونفس تدرّج الألوان، مرسومة في الطرفية. |

**الملفات الموجودة:** HTML, CSS, JavaScript, JavaScript (module), C++

### تشغيل
```bash
# المتصفح
open index.html

# الطرفية (C++)
g++ -std=c++17 -O2 main.cpp -o knot-explorer
./knot-explorer          # متحركة
./knot-explorer --once   # لقطة واحدة بدون حركة
```

A 3D torus-knot explorer: change the winding numbers and watch a real tube geometry rebuild, with curvature colouring and a length readout. Built by Amer Karim.

---
Eng Amer Karim — https://eng-amer-karim.vercel.app
