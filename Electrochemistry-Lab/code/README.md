# Electrochemistry-Lab
## ELECTROCHEMISTRY LAB — galvanic cells and electrolysis in 3D · Amer Karim

كود المشروع كامل، بأربع لغات. الكود ده هو نفسه الكود الشغال على الموقع.

| الملف | إيه فيه |
|---|---|
| `index.html` | صفحة المشروع كاملة (نفس الصفحة اللي شغالة) |
| `effects.css` | التنسيقات والمؤثرات البصرية |
| `app.js` | الجافاسكريبت: نفس الكود اللي جوه الصفحة، مفصول في ملف |
| `main.cpp` | نسخة ++C من نفس الفكرة: نفس المعادلات ونفس المدخلات، مع عرض النتائج خطوة بخطوة. |

**الملفات الموجودة:** HTML, CSS, JavaScript, JavaScript (module), C++

### تشغيل
```bash
# المتصفح
open index.html

# الطرفية (C++)
g++ -std=c++17 -O2 main.cpp -o electrochemistry-lab
./electrochemistry-lab          # متحركة
./electrochemistry-lab --once   # لقطة واحدة بدون حركة
```

A 3D electrochemistry lab: a galvanic cell with Nernst voltage, electrolysis with Faraday mass, a step-by-step solver and a simulation. Built by Amer Karim.

---
Eng Amer Karim — https://eng-amer-karim.vercel.app
