# AC-Lab
## AC LAB — RLC circuits, reactance and resonance in 3D · Amer Karim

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
g++ -std=c++17 -O2 main.cpp -o ac-lab
./ac-lab          # متحركة
./ac-lab --once   # لقطة واحدة بدون حركة
```

A 3D alternating current lab: a series R-L-C circuit with a rotating phasor diagram, live voltage and current waves, a resonance curve, a step-by-step solver and a simula

---
Eng Amer Karim — https://eng-amer-karim.vercel.app
