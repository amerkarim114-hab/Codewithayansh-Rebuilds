# Laser-Lab
## LASER LAB — population inversion, cavity and beam in 3D · Amer Karim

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
g++ -std=c++17 -O2 main.cpp -o laser-lab
./laser-lab          # متحركة
./laser-lab --once   # لقطة واحدة بدون حركة
```

A 3D laser lab: pumped atoms, stimulated emission, the mirror cavity, the beam spreading with distance, a step-by-step solver and a simulation. Built by Amer Karim.

---
Eng Amer Karim — https://eng-amer-karim.vercel.app
