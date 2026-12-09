# DNA-Helix
## HELIX — DNA in 3D · Amer Karim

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
g++ -std=c++17 -O2 main.cpp -o dna-helix
./dna-helix          # متحركة
./dna-helix --once   # لقطة واحدة بدون حركة
```

A DNA double helix you can unwind: real B-DNA geometry (10.5 base pairs per turn, 3.4 A rise, 10 A radius), base pairs coloured by type, a replication fork you can open, 

---
Eng Amer Karim — https://eng-amer-karim.vercel.app
