# Clock-3D
## CLOCK — a 3D escapement you can wind · Amer Karim

كود المشروع كامل، بأربع لغات. الكود ده هو نفسه الكود الشغال على الموقع.

| الملف | إيه فيه |
|---|---|
| `index.html` | صفحة المشروع كاملة (نفس الصفحة اللي شغالة) |
| `effects.css` | التنسيقات والمؤثرات البصرية |
| `app.js` | الجافاسكريبت: نفس الكود اللي جوه الصفحة، مفصول في ملف |
| `main.cpp` | نسخة ++C من نفس الفكرة: نفس حساب الزوايا والأرقام من وقت الجهاز. |

**الملفات الموجودة:** HTML, CSS, JavaScript, JavaScript (module), C++

### تشغيل
```bash
# المتصفح
open index.html

# الطرفية (C++)
g++ -std=c++17 -O2 main.cpp -o clock-3d
./clock-3d          # متحركة
./clock-3d --once   # لقطة واحدة بدون حركة
```

A working clock movement in 3D: a five-wheel gear train, a Graham deadbeat escapement and a pendulum, built to real tooth ratios so the minute hand turns once an hour. Wi

---
Eng Amer Karim — https://eng-amer-karim.vercel.app
