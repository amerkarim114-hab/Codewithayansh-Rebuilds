# Orrery-3D
## ORRERY — the solar system, orbits and planets you can enter · Amer Karim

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
g++ -std=c++17 -O2 main.cpp -o orrery-3d
./orrery-3d          # متحركة
./orrery-3d --once   # لقطة واحدة بدون حركة
```

An educational 3D orrery: enter each planet, visit Egypt on Earth (Nile, pyramids, Mount Catherine), try Kepler

---
Eng Amer Karim — https://eng-amer-karim.vercel.app
