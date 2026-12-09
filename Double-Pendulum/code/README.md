# Double-Pendulum
## CHAOS — the double pendulum · Amer Karim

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
g++ -std=c++17 -O2 main.cpp -o double-pendulum
./double-pendulum          # متحركة
./double-pendulum --once   # لقطة واحدة بدون حركة
```

A double pendulum integrated live, nine times over, from starting angles a thousandth of a radian apart. Watch the copies agree, then disagree completely. Real equations 

---
Eng Amer Karim — https://eng-amer-karim.vercel.app
