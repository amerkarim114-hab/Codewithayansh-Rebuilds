# Magnet-Lab
## MAGNET LAB — magnetic effects of electric current in 3D · Amer Karim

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
g++ -std=c++17 -O2 main.cpp -o magnet-lab
./magnet-lab          # متحركة
./magnet-lab --once   # لقطة واحدة بدون حركة
```

A 3D lab on the magnetic effects of current: solenoid field lines from the Biot-Savart law, the force on a current-carrying rod, two solved problems, a step-by-step solve

---
Eng Amer Karim — https://eng-amer-karim.vercel.app
