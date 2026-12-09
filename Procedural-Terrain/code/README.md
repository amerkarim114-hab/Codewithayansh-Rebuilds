# Procedural-Terrain
## TERRAIN — procedural landscapes in 3D · Amer Karim

كود المشروع كامل، بأربع لغات. الكود ده هو نفسه الكود الشغال على الموقع.

| الملف | إيه فيه |
|---|---|
| `index.html` | صفحة المشروع كاملة (نفس الصفحة اللي شغالة) |
| `effects.css` | التنسيقات والمؤثرات البصرية |
| `app.js` | الجافاسكريبت: نفس الكود اللي جوه الصفحة، مفصول في ملف |
| `main.cpp` | نسخة ++C من نفس الفكرة: نفس نمط الانطلاق ونفس قوى الجذب والاحتكاك، مع ألوان حقيقية. |

**الملفات الموجودة:** HTML, CSS, JavaScript, JavaScript (module), C++

### تشغيل
```bash
# المتصفح
open index.html

# الطرفية (C++)
g++ -std=c++17 -O2 main.cpp -o procedural-terrain
./procedural-terrain          # متحركة
./procedural-terrain --once   # لقطة واحدة بدون حركة
```

A 3D procedural landscape generator: value-noise fBm heightfields with ridged mountains, sea level, erosion-style colouring and a fly-through camera. Built by Amer Karim.

---
Eng Amer Karim — https://eng-amer-karim.vercel.app
