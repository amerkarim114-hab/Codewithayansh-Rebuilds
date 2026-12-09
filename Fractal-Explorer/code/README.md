# Fractal-Explorer
## FRACTAL — 3D fractals, dimension and solver · Amer Karim

كود المشروع كامل، بأربع لغات. الكود ده هو نفسه الكود الشغال على الموقع.

| الملف | إيه فيه |
|---|---|
| `index.html` | صفحة المشروع كاملة (نفس الصفحة اللي شغالة) |
| `effects.css` | التنسيقات والمؤثرات البصرية |
| `app.js` | الجافاسكريبت: نفس الكود اللي جوه الصفحة، مفصول في ملف |
| `main.cpp` | نسخة ++C من نفس الفكرة: نفس الخطوات ونفس العرض المرئي. |

**الملفات الموجودة:** HTML, CSS, JavaScript, JavaScript (module), C++

### تشغيل
```bash
# المتصفح
open index.html

# الطرفية (C++)
g++ -std=c++17 -O2 main.cpp -o fractal-explorer
./fractal-explorer          # متحركة
./fractal-explorer --once   # لقطة واحدة بدون حركة
```

A 3D fractal explorer: 150,000 points forming Sierpinski, Menger and IFS structures you can orbit, morph and inspect. Built by Amer Karim.

---
Eng Amer Karim — https://eng-amer-karim.vercel.app
