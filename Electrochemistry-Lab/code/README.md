# Electrochemistry-Lab
## ELECTROCHEMISTRY LAB — galvanic cells and electrolysis in 3D · Amer Karim

كود المشروع كامل، بست لغات. الكود ده هو نفسه الكود الشغال على الموقع.

| الملف | إيه فيه |
|---|---|
| `index.html` | صفحة المشروع كاملة (نفس الصفحة اللي شغالة) |
| `effects.css` | التنسيقات والمؤثرات البصرية |
| `app.js` | الجافاسكريبت: نفس الكود اللي جوه الصفحة، مفصول في ملف |
| `main.cpp` | نسخة ++C من نفس الفكرة: نفس المعادلات ونفس المدخلات، مع عرض النتائج خطوة بخطوة. |

**الملفات الموجودة:** HTML, CSS, JavaScript, JavaScript (module), C++

### تشغيل
```bash
# المتصفح
open index.html

# الطرفية (C++)
g++ -std=c++17 -O2 main.cpp -o electrochemistry-lab -pthread
./electrochemistry-lab          # متحركة
./electrochemistry-lab --once   # لقطة واحدة بدون حركة
```

A 3D electrochemistry lab: a galvanic cell with Nernst voltage, electrolysis with Faraday mass, a step-by-step solver and a simulation. Built by Amer Karim.


### Python و Java و C++ (نسخ native بمؤثرات المشروع)
| الملف | إيه فيه |
|---|---|
| `main.py` | بايثون بدون أي مكتبات: بيرسم المشهد متحرك في الطرفية بألوان حقيقية (160 عمود × 50 صف). |
| `Main.java` | جافا (Swing/Java2D): نافذة متحركة بنفس المشهد. |
| `main.cpp` | ++C بدون أي مكتبات: نفس المشهد متحرك في الطرفية بألوان حقيقية. |

مشهد المشروع ده: **Chem / beaker**، بألوان واسم المشروع نفسه. ملحوظة صريحة: النسخ دي native من نفس *نوع* الحركة والشكل (مش نقل سطر بسطر من الجافاسكريبت). فيه 111 تنويعة مشهد موزعة على الـ500 مشروع، والمشاريع من نفس النوع بتشارك المشهد وتختلف في الألوان والعنوان والسرعة.

```bash
python3 main.py            # متحركة (Ctrl+C توقفها)
python3 main.py --once     # لقطة واحدة
python3 main.py --png f.png 4   # حفظ صورة بعد 4 ثواني
java Main.java             # نافذة متحركة
java -Djava.awt.headless=true Main.java --png f.png 4
g++ -std=c++17 -O2 main.cpp -o app -pthread && ./app          # متحركة
./app --once               # لقطة واحدة
./app --ppm f.ppm 4        # حفظ صورة بعد 4 ثواني
```

---
Eng Amer Karim — https://eng-amer-karim.vercel.app
