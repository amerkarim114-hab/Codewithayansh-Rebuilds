# Cloth-Simulation
## DRAPE — cloth simulation in 3D · Amer Karim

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
g++ -std=c++17 -O2 main.cpp -o cloth-simulation
./cloth-simulation          # متحركة
./cloth-simulation --once   # لقطة واحدة بدون حركة
```

A cloth simulation you can grab, pin, blow on and tear: verlet particles, structural, shear and bend constraints, wind gusts, a sphere to drape it over, and live stretch 

---
Eng Amer Karim — https://eng-amer-karim.vercel.app
