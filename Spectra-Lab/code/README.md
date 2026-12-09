# Spectra-Lab
## SPECTRA LAB — hydrogen levels and spectral lines in 3D · Amer Karim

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
g++ -std=c++17 -O2 main.cpp -o spectra-lab
./spectra-lab          # متحركة
./spectra-lab --once   # لقطة واحدة بدون حركة
```

A 3D hydrogen atom lab in the Bohr model: electron jumps between levels, the photon emitted, the Lyman, Balmer and Paschen series, the Rydberg formula, a step-by-step sol

---
Eng Amer Karim — https://eng-amer-karim.vercel.app
