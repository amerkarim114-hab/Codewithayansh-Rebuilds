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


### Python و Java (نسخ native بمؤثرات المشروع)
| الملف | إيه فيه |
|---|---|
| `main.py` | بايثون بدون أي مكتبات: بيرسم المشهد متحرك في الطرفية بألوان حقيقية (160 عمود × 50 صف). |
| `Main.java` | جافا (Swing/Java2D): نافذة متحركة بنفس المشهد. |

مشهد النوع ده: **Cube / cube**، بألوان واسم المشروع نفسه. ملحوظة صريحة: دي نسخة native من نفس *نوع* الحركة والشكل (مش نقل سطر بسطر من الجافاسكريبت)، وبتاخد ألوان المشروع وعنوانه.

```bash
python3 main.py            # متحركة (Ctrl+C توقفها)
python3 main.py --once     # لقطة واحدة
python3 main.py --png f.png 4   # حفظ صورة بعد 4 ثواني
java Main.java             # نافذة متحركة
java -Djava.awt.headless=true Main.java --png f.png 4
```

---
Eng Amer Karim — https://eng-amer-karim.vercel.app
