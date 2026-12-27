# حزمة مراجعة v11 — لعبة «مين اللاعب؟»

نسخة كاملة من المشروع من الفرع `preview/password-challenge` (٩ كوميتات فوق `main` عند 007d46d).
مفيش أي مفاتيح أو أسرار في الحزمة: مفتاح Gemini بيقعد في متغير بيئة البروكسي على Vercel بس، ومفيش ملف `.env`.

## إيه اللي اتغير من v10.1

1. **فلتر الأسئلة اللي بره اللعبة** — `topic.js` بيفلتر السؤال محليًا قبل ما يروح لـGemini. لو السؤال بره اللعبة (أكل، موسيقى، سياسة، رياضة تانية…)، اللعبة بترد «السؤال ده بره اللعبة…» من غير ما تستهلك طلب. والبروكسي كمان بيرفضها بـ `422 {error:"off_topic"}`.
2. **مود جديد: تحدي كلمة السر** — `password.js`:
   - الجولة الأولى: المستخدم بيدّي تلميح من كلمة واحدة والتطبيق بيخمّن.
   - الجولة التانية: العكس — التطبيق بيدّي التلميحات والمستخدم بيخمّن.
   - ٣٠ ثانية لكل تلميح، تلميح جديد مع كل إجابة غلط أو انتهاء وقت، واللي يوصل بتلميحات أقل هو اللي يكسب.
   - البروكسي بقى يدعم `{mode:"guess", hints:[...]}` ويرجع `{name}`.
3. **الهوية البصرية أبيض/أسود** — صفحة بيضا، تلات كور صغيرة باهتة (يمين، شمال، النص تحت)، وشكل اللاعب فيه علامة «؟» مرسومة جواه. الأيقونات والمانيفست اتحدّثوا، وكاش الـservice worker بقى `malaab-v11`.
4. **شاشة اللعب** — زرار «خروج» في الهيدر، شيب المود في الهيدر، عمود واحد على الديسكتوب، ومفيش أي تراكب.

## إزاي ترفعها

1. `push` للفرع `preview/password-challenge` وبعده `main` على `https://github.com/ezz221mo/who-is-the-player`.
2. GitHub Pages بيبني من `main` تلقائيًا → `https://ezz221mo.github.io/who-is-the-player/`.
3. **البروكسي على Vercel** (مشروع `who-is-the-player-gemini`، جذر المشروع فولدر `proxy`): لازم `GEMINI_API_KEY` في Environment Variables، ولازم redeploy بعد أي تغيير في `proxy/api/ask.js`. من غير الـredeploy ده مود «تحدي كلمة السر» وفلتر الأسئلة مش هيشتغلوا في الإنتاج.
4. الاختبارات قبل الرفع: `node topic.test.js` / `node password.test.js` / `node parse.test.js` / `node proxy/ask.test.js`.

## English

# v11 review package — "Who is the player?"

Full source of the `preview/password-challenge` branch (9 commits ahead of `main` at 007d46d). No keys or secrets: the Gemini key lives only in the Vercel proxy environment, and there is no `.env` file.

**What changed since v10.1**
1. Off-topic question filter (`topic.js`) runs before Gemini; off-topic questions get a local Arabic refusal and the proxy also returns `422 {error:"off_topic"}`.
2. New "password challenge" mode (`password.js`): round 1 the user gives one-word hints and the app guesses; round 2 the app gives hints and the user guesses. 30 seconds per hint, a new hint on every wrong guess or timeout, fewest hints wins. Proxy supports `{mode:"guess", hints:[...]}` → `{name}`.
3. Monochrome black/white identity: plain white page, three faint small balls, and the player figure carries the "?" inside it. Icons, manifest and service-worker cache (`malaab-v11`) updated.
4. Play screen: quit button and mode chip in the header, single column on desktop, no overlaps.

**Deploy**
1. Push `preview/password-challenge`, then `main`, to `https://github.com/ezz221mo/who-is-the-player`.
2. GitHub Pages builds from `main` → `https://ezz221mo.github.io/who-is-the-player/`.
3. Redeploy the Vercel proxy project `who-is-the-player-gemini` (root directory `proxy`, env var `GEMINI_API_KEY`). Without the redeploy the new guess mode and the off-topic filter will not work in production.
4. Tests: `node topic.test.js`, `node password.test.js`, `node parse.test.js`, `node proxy/ask.test.js`.
