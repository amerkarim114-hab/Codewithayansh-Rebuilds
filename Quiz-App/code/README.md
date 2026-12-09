# Quiz-App
## Amer Karim | Quiz App

كود المشروع كامل، بأربع لغات. الكود ده هو نفسه الكود الشغال على الموقع.

| الملف | إيه فيه |
|---|---|
| `index.html` | صفحة المشروع كاملة (نفس الصفحة اللي شغالة) |
| `effects.css` | التنسيقات والمؤثرات البصرية |
| `app.js` | الجافاسكريبت: نفس الكود اللي جوه الصفحة، مفصول في ملف |
| `main.cpp` | نسخة ++C من نفس الفكرة: نفس القواعد، وتُلعب فعلاً بلوحة المفاتيح. |

**الملفات الموجودة:** HTML, C++

### تشغيل
```bash
# المتصفح
open index.html

# الطرفية (C++)
g++ -std=c++17 -O2 main.cpp -o quiz-app
./quiz-app          # متحركة
./quiz-app --once   # لقطة واحدة بدون حركة
```

A timed HTML quiz built by Amer Karim with plain HTML, CSS and JavaScript: nine questions, a countdown per question, instant scoring and a best-score record.

---
Eng Amer Karim — https://eng-amer-karim.vercel.app
