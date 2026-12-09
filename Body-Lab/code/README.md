# Body-Lab
## BODY LAB — skeleton, organs and body numbers · Amer Karim

كود المشروع كامل، بأربع لغات. الكود ده هو نفسه الكود الشغال على الموقع.

| الملف | إيه فيه |
|---|---|
| `index.html` | صفحة المشروع كاملة (نفس الصفحة اللي شغالة) |
| `effects.css` | التنسيقات والمؤثرات البصرية |
| `app.js` | الجافاسكريبت: نفس الكود اللي جوه الصفحة، مفصول في ملف |
| `main.cpp` | نسخة ++C من نفس الفكرة: نفس العنصر ونفس التأثير الحركي بألوان الطرفية. |

**الملفات الموجودة:** HTML, CSS, JavaScript, JavaScript (module), C++

### تشغيل
```bash
# المتصفح
open index.html

# الطرفية (C++)
g++ -std=c++17 -O2 main.cpp -o body-lab
./body-lab          # متحركة
./body-lab --once   # لقطة واحدة بدون حركة
```

A 3D human body lab: male and female skeleton with organs, click any part to learn it, two solved physiology problems, a step-by-step solver and a heartbeat and breathing


### Python و Java (نسخ native بمؤثرات المشروع)
| الملف | إيه فيه |
|---|---|
| `main.py` | بايثون بدون أي مكتبات: بيرسم المشهد متحرك في الطرفية بألوان حقيقية (160 عمود × 50 صف). |
| `Main.java` | جافا (Swing/Java2D): نافذة متحركة بنفس المشهد. |

مشهد النوع ده: **Phys / bounce**، بألوان واسم المشروع نفسه. ملحوظة صريحة: دي نسخة native من نفس *نوع* الحركة والشكل (مش نقل سطر بسطر من الجافاسكريبت)، وبتاخد ألوان المشروع وعنوانه.

```bash
python3 main.py            # متحركة (Ctrl+C توقفها)
python3 main.py --once     # لقطة واحدة
python3 main.py --png f.png 4   # حفظ صورة بعد 4 ثواني
java Main.java             # نافذة متحركة
java -Djava.awt.headless=true Main.java --png f.png 4
```

---
Eng Amer Karim — https://eng-amer-karim.vercel.app
