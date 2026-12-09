# DNA-Helix
## HELIX — DNA in 3D · Amer Karim

كود المشروع كامل، بست لغات. الكود ده هو نفسه الكود الشغال على الموقع.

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
g++ -std=c++17 -O2 main.cpp -o dna-helix -pthread
./dna-helix          # متحركة
./dna-helix --once   # لقطة واحدة بدون حركة
```

A DNA double helix you can unwind: real B-DNA geometry (10.5 base pairs per turn, 3.4 A rise, 10 A radius), base pairs coloured by type, a replication fork you can open, 


### Python و Java و C++ (نسخ native بمؤثرات المشروع)
| الملف | إيه فيه |
|---|---|
| `main.py` | بايثون بدون أي مكتبات: بيرسم المشهد متحرك في الطرفية بألوان حقيقية (160 عمود × 50 صف). |
| `Main.java` | جافا (Swing/Java2D): نافذة متحركة بنفس المشهد. |
| `main.cpp` | ++C بدون أي مكتبات: نفس المشهد متحرك في الطرفية بألوان حقيقية. |

مشهد المشروع ده: **Chem / dna**، بألوان واسم المشروع نفسه. ملحوظة صريحة: النسخ دي native من نفس *نوع* الحركة والشكل (مش نقل سطر بسطر من الجافاسكريبت). فيه 111 تنويعة مشهد موزعة على الـ500 مشروع، والمشاريع من نفس النوع بتشارك المشهد وتختلف في الألوان والعنوان والسرعة.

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
