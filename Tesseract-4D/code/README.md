# Tesseract-4D
## TESSERACT — n-cubes, 4D counts and solver · Amer Karim

كود المشروع كامل، بأربع لغات. الكود ده هو نفسه الكود الشغال على الموقع.

| الملف | إيه فيه |
|---|---|
| `index.html` | صفحة المشروع كاملة (نفس الصفحة اللي شغالة) |
| `effects.css` | التنسيقات والمؤثرات البصرية |
| `app.js` | الجافاسكريبت: نفس الكود اللي جوه الصفحة، مفصول في ملف |
| `main.cpp` | نسخة ++C من نفس الفكرة: نفس المعادلات الرياضية ونفس تدرّج الألوان، مرسومة في الطرفية. |

**الملفات الموجودة:** HTML, CSS, JavaScript, JavaScript (module), C++

### تشغيل
```bash
# المتصفح
open index.html

# الطرفية (C++)
g++ -std=c++17 -O2 main.cpp -o tesseract-4d
./tesseract-4d          # متحركة
./tesseract-4d --once   # لقطة واحدة بدون حركة
```

A 4D polytope viewer: tesseract, 5-cell and 16-cell rotated in four dimensions and projected into 3D, with live control of each rotation plane. Built by Amer Karim.

---
Eng Amer Karim — https://eng-amer-karim.vercel.app
