# Atom-Orbitals
## ATOM — hydrogen orbitals in 3D, energy levels and solver · Amer Karim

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
g++ -std=c++17 -O2 main.cpp -o atom-orbitals
./atom-orbitals          # متحركة
./atom-orbitals --once   # لقطة واحدة بدون حركة
```

Hydrogen electron orbitals rendered as point clouds sampled from the real wavefunctions: 1s, 2s, 2p, 3s, 3p, 3d and 4f. Built by Amer Karim.

---
Eng Amer Karim — https://eng-amer-karim.vercel.app
