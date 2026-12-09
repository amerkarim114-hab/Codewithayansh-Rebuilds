# Noise-Terrain-Island-Generator
## Procedural Island Terrain Generator

كود المشروع كامل، بأربع لغات. الكود ده هو نفسه الكود الشغال على الموقع.

| الملف | إيه فيه |
|---|---|
| `index.html` | صفحة المشروع كاملة (نفس الصفحة اللي شغالة) |
| `effects.css` | التنسيقات والمؤثرات البصرية |
| `app.js` | الجافاسكريبت: نفس الكود اللي جوه الصفحة، مفصول في ملف |
| `main.cpp` | نسخة ++C من نفس الفكرة: نفس نمط الانطلاق ونفس قوى الجذب والاحتكاك، مع ألوان حقيقية. |

**الملفات الموجودة:** HTML, CSS, JavaScript, C++

### تشغيل
```bash
# المتصفح
open index.html

# الطرفية (C++)
g++ -std=c++17 -O2 main.cpp -o noise-terrain-island-generator
./noise-terrain-island-generator          # متحركة
./noise-terrain-island-generator --once   # لقطة واحدة بدون حركة
```



---
Eng Amer Karim — https://eng-amer-karim.vercel.app
