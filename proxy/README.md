# بروكسي Gemini للعبة «مين اللاعب؟»

اللعبة static على GitHub Pages، فمفتاح Gemini **لا يوضع في كود اللعبة أبدًا**.
الأسئلة اللي مش موجودة في القاعدة المحلية بس بتروح لهذا البروكسي السيرفرلس،
وهو يرجع `{"answer":"أيوة"}` أو `{"answer":"لا"}` فقط، من غير شرح.

## البنية

- `api/ask.js` — Vercel Function: `POST {question, kind, target}` ← `{answer}`.
- اللعبة تكلمه من `gemini.js` بمهلة ٣ ثوانٍ؛ أي فشل يرجع لرسالة «مش فاهم السؤال» من غير ما تضيع الجولة.
- CORS مقيد افتراضيًا على `https://ezz221mo.github.io`، وحد معدل ٣٠ طلبًا/دقيقة لكل IP (best-effort لكل نسخة خادم).
- النموذج يرد بكلمة واحدة (`maxOutputTokens: 8`، حرارة 0) وأي رد فيه شرح يُرفض.

## خطوة إدخال المفتاح الآمنة (مرة واحدة عند النشر)

1. انشر مجلد `proxy/` كمشروع Vercel منفصل (Root Directory = `proxy`).
2. في إعدادات مشروع البروكسي على Vercel: **Settings ← Environment Variables**،
   أضف متغيرًا باسم **`GEMINI_API_KEY`** والصق قيمة المفتاح هناك مباشرة في
   واجهة Vercel الآمنة (Production). القيمة لا تمر بالشات ولا بـGit ولا بكود العميل.
3. اختياري: `GEMINI_MODEL` (الافتراضي `gemini-2.5-flash-lite`) و`ALLOWED_ORIGIN`.
4. أعد نشر البروكسي بعد إضافة المتغير، ثم ضع رابط الدالة في `config.js`:
   `geminiProxyUrl: "https://<proxy-project>.vercel.app/api/ask"`
   وانشر اللعبة. لحد الخطوة دي المسار الاحتياطي مقفول بأمان واللعبة شغالة محليًا بالكامل.

## اختبار محلي من غير شبكة

```bash
node proxy/ask.test.js
node gemini.test.js
node parse.test.js
```

> الحالة: البروكسي منشور على Vercel والمفتاح مضاف في Production، واللعبة مفعّلة عليه من `config.js` (2026-12-27).
