# Maze-3D
## LABYRINTH — a 3D maze you can solve · Amer Karim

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
g++ -std=c++17 -O2 main.cpp -o maze-3d
./maze-3d          # متحركة
./maze-3d --once   # لقطة واحدة بدون حركة
```

A perfect maze generated in the browser and built in 3D: recursive backtracking, instanced walls, a breadth-first solve drawn as a glowing path, and a camera you can walk

---
Eng Amer Karim — https://eng-amer-karim.vercel.app
