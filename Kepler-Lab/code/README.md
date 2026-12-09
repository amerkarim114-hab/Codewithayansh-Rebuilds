# Kepler-Lab
## KEPLER LAB: the three laws of planetary motion, simulator and solver · Amer Karim

كود المشروع كامل، بأربع لغات. الكود ده هو نفسه الكود الشغال على الموقع.

| الملف | إيه فيه |
|---|---|
| `index.html` | صفحة المشروع كاملة (نفس الصفحة اللي شغالة) |
| `effects.css` | التنسيقات والمؤثرات البصرية |
| `app.js` | الجافاسكريبت: نفس الكود اللي جوه الصفحة، مفصول في ملف |
| `main.cpp` | نسخة ++C من نفس الفكرة: نفس المعادلات ونفس خطوة الزمن 1/60 ثانية. |

**الملفات الموجودة:** HTML, CSS, JavaScript, C++

### تشغيل
```bash
# المتصفح
open index.html

# الطرفية (C++)
g++ -std=c++17 -O2 main.cpp -o kepler-lab
./kepler-lab          # متحركة
./kepler-lab --once   # لقطة واحدة بدون حركة
```

Interactive Kepler lab: ellipse and focus, equal areas in equal times, T² = a³, a step-by-step solver and simulations. Built with HTML, CSS and JavaScript by Amer Karim.

---
Eng Amer Karim — https://eng-amer-karim.vercel.app
