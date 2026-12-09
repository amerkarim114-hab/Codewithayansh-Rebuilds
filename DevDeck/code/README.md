# DevDeck
## DevDeck - AI dev tool index by AMER KARIM

كود المشروع كامل، بأربع لغات. الكود ده هو نفسه الكود الشغال على الموقع.

| الملف | إيه فيه |
|---|---|
| `index.html` | صفحة المشروع كاملة (نفس الصفحة اللي شغالة) |
| `effects.css` | التنسيقات والمؤثرات البصرية |
| `app.js` | الجافاسكريبت: نفس الكود اللي جوه الصفحة، مفصول في ملف |
| `main.cpp` | نسخة ++C من نفس الفكرة: نفس العنصر ونفس التأثير الحركي بألوان الطرفية. |

**الملفات الموجودة:** HTML, C++

### تشغيل
```bash
# المتصفح
open index.html

# الطرفية (C++)
g++ -std=c++17 -O2 main.cpp -o devdeck
./devdeck          # متحركة
./devdeck --once   # لقطة واحدة بدون حركة
```

DevDeck: a working index of AI developer tools that live inside Slack. Search, filter, compare and plan a stack.

---
Eng Amer Karim — https://eng-amer-karim.vercel.app
