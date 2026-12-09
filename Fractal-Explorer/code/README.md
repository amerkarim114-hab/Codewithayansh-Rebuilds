# Fractal-Explorer
## FRACTAL — 3D fractals, dimension and solver · Amer Karim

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
g++ -std=c++17 -O2 main.cpp -o fractal-explorer
./fractal-explorer          # متحركة
./fractal-explorer --once   # لقطة واحدة بدون حركة
```

A 3D fractal explorer: 150,000 points forming Sierpinski, Menger and IFS structures you can orbit, morph and inspect. Built by Amer Karim.


### Python و Java (نسخ native بمؤثرات المشروع)
| الملف | إيه فيه |
|---|---|
| `main.py` | بايثون بدون أي مكتبات: بيرسم المشهد متحرك في الطرفية بألوان حقيقية (160 عمود × 50 صف). |
| `Main.java` | جافا (Swing/Java2D): نافذة متحركة بنفس المشهد. |

مشهد النوع ده: **Fractal / mandel**، بألوان واسم المشروع نفسه. ملحوظة صريحة: دي نسخة native من نفس *نوع* الحركة والشكل (مش نقل سطر بسطر من الجافاسكريبت)، وبتاخد ألوان المشروع وعنوانه.

```bash
python3 main.py            # متحركة (Ctrl+C توقفها)
python3 main.py --once     # لقطة واحدة
python3 main.py --png f.png 4   # حفظ صورة بعد 4 ثواني
java Main.java             # نافذة متحركة
java -Djava.awt.headless=true Main.java --png f.png 4
```

---
Eng Amer Karim — https://eng-amer-karim.vercel.app
