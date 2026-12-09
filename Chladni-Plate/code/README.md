# Chladni-Plate
## WAVE — Chladni figures, plate frequency and solver · Amer Karim

كود المشروع كامل، بأربع لغات. الكود ده هو نفسه الكود الشغال على الموقع.

| الملف | إيه فيه |
|---|---|
| `index.html` | صفحة المشروع كاملة (نفس الصفحة اللي شغالة) |
| `effects.css` | التنسيقات والمؤثرات البصرية |
| `app.js` | الجافاسكريبت: نفس الكود اللي جوه الصفحة، مفصول في ملف |
| `main.cpp` | نسخة ++C من نفس الفكرة: نفس المعادلات ونفس خطوة الزمن 1/60 ثانية. |

**الملفات الموجودة:** HTML, CSS, JavaScript, JavaScript (module), C++

### تشغيل
```bash
# المتصفح
open index.html

# الطرفية (C++)
g++ -std=c++17 -O2 main.cpp -o chladni-plate
./chladni-plate          # متحركة
./chladni-plate --once   # لقطة واحدة بدون حركة
```

A 3D Chladni plate: sand grains migrate to the nodal lines of a real standing-wave solution as you change the mode. Built by Amer Karim.

---
Eng Amer Karim — https://eng-amer-karim.vercel.app
