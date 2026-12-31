"use strict";
/* بروكسي Gemini للعبة «مين اللاعب؟» — Vercel Function منفصلة عن اللعبة.
 *
 * المفتاح في متغير بيئة الخادم فقط:
 *   GEMINI_API_KEY   (إلزامي — لا يوضع في كود اللعبة ولا في Git أبدًا)
 *   GEMINI_MODEL     (اختياري، الافتراضي gemini-2.5-flash-lite)
 *   ALLOWED_ORIGIN   (اختياري، الافتراضي https://ezz221mo.github.io)
 *
 * العقد:
 *   POST {question, kind, target} -> {answer: "أيوة" | "لا"} فقط
 *   POST {mode:"guess", hints:[..], previousGuesses:[..]} -> {name} فقط،
 *        وممنوع تكرار أي اسم في previousGuesses (تخمينات غلط سابقة)
 * أي رد آخر من النموذج يُرفض، فلا شرح ولا تسريب لبيانات الهدف في الرد.
 * السؤال اللي بره اللعبة (مش عن اللاعب/الفريق/المنتخب/الدولة) بيترفض هنا
 * كمان بـ422 {error:"off_topic"}، مش بس في اللعبة نفسها.
 */
var ALLOWED_ORIGIN_DEFAULT = "https://ezz221mo.github.io";
var KINDS = { player: 1, team: 1, nation: 1 };
var KIND_AR = { player: "لاعب", team: "فريق", nation: "منتخب" };
var UPSTREAM_TIMEOUT_MS = 2500;

/* حد معدل بسيط لكل نسخة خادم (best-effort): ٣٠ طلبًا/دقيقة لكل IP */
var hits = {};
function rateLimited(ip) {
  var now = Date.now();
  var list = (hits[ip] || []).filter(function (t) { return now - t < 60000; });
  list.push(now);
  hits[ip] = list;
  return list.length > 30;
}
function parseAnswer(raw) {
  var s = String(raw == null ? "" : raw).trim().replace(/[.!؟?]/g, "");
  if (["أيوة", "ايوه", "أيوه", "نعم", "yes", "true"].indexOf(s) >= 0) return "أيوة";
  if (["لا", "لأ", "no", "false"].indexOf(s) >= 0) return "لا";
  return null;
}
var OFF_TOPIC = "OFF_TOPIC";
function buildPrompt(kind, target, question) {
  return "الهدف السري (" + KIND_AR[kind] + ") بياناته JSON:\n" +
    JSON.stringify(target) +
    "\nسؤال اللاعب: " + question +
    "\nالقواعد: السؤال لازم يكون عن الهدف نفسه أو فريقه أو منتخبه أو بلده أو مسيرته الكروية. " +
    "لو السؤال بره اللعبة أو بره الكورة (أكل، مشروبات، موسيقى، سياسة، رياضة تانية، تفضيلات شخصية مالهاش علاقة بالكورة) " +
    "رد بـ" + OFF_TOPIC + " بس. غير كده أجب بناءً على البيانات، وبكلمة واحدة فقط: أيوة أو لا. ممنوع أي شرح.";
}
/* تطبيع اسم للمقارنة: همزات/تاء مربوطة/ياء/تشكيل + إزالة «ال» */
function nameKey(name) {
  return String(name == null ? "" : name)
    .replace(/[\u064B-\u0652\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه")
    .replace(/ؤ/g, "و").replace(/ئ/g, "ي")
    .toLowerCase().replace(/[^\u0621-\u064Aa-z0-9]+/g, " ").trim()
    .split(" ").filter(Boolean)
    .map(function (w) { return w.length > 3 && w.indexOf("ال") === 0 ? w.slice(2) : w; })
    .join(" ");
}
var NAME_ALIASES = {"مو صلاح":"محمد صلاح","صلاح":"محمد صلاح","mohamed salah":"محمد صلاح","mo salah":"محمد صلاح","salah":"محمد صلاح"};
function canonicalName(name) {
  var k = nameKey(name);
  return nameKey(NAME_ALIASES[k] || name);
}
function isRepeat(name, previous) {
  var k = canonicalName(name); if (!k) return true;
  return (previous || []).some(function (n) {
    var pk = canonicalName(n);
    return pk === k || pk.split(" ").every(function(w){ return k.split(" ").indexOf(w)>=0; }) ||
      k.split(" ").every(function(w){ return pk.split(" ").indexOf(w)>=0; });
  });
}
function buildGuessPrompt(hints, previousGuesses) {
  var banned = (previousGuesses || []).filter(Boolean);
  return "كلمات واحدة بتوصف لاعب كرة قدم (ممكن توصف اللاعب أو فريقه أو منتخبه أو بلده):\n" +
    hints.map(function(h,i){ return (i+1)+". "+h; }).join("\n") +
    (banned.length
      ? "\nتخمينات سابقة غلط، ممنوع تكرار أي اسم منها بأي كتابة: " + banned.join("، ") + "."
      : "") +
    "\nكل الهينتس اللي فوق شروط إلزامية معًا، مش اختيارات: ممنوع تخمّن لاعب يناقض أي هينت واحد منها، خصوصًا القارة والجنسية والفريق والدوري والمركز والشكل. " +
    "راجع كل هينت واحد واحد على اللاعب اللي هتخمّنه قبل ما ترد، ولو هينت واحد بس مش منطبق اختار لاعب غيره. " +
    "معاني ثابتة: «محلي» يعني مصري أو بيلعب في مصر في الدوري المصري، وممنوع معاه لاعب أجنبي بيلعب بره مصر. " +
    "«كيرلي» أو «مجعد» يعني شعر مجعّد، وممنوع معاه لاعب أصلع أو أقرع. «أسمر» يعني بشرة سمراء أو داكنة. " +
    "خمّن لاعب كرة قدم واحد بس مختلف ينطبق عليه كل الكلام. رد باسم اللاعب الكامل فقط، بالعربي أو الإنجليزي، من غير أي شرح أو ترقيم.";
}
async function askGemini(apiKey, model, kind, target, question, fetchImpl) {
  var controller = new AbortController();
  var timer = setTimeout(function () { controller.abort(); }, UPSTREAM_TIMEOUT_MS);
  try {
    var res = await fetchImpl(
      "https://generativelanguage.googleapis.com/v1beta/models/" +
        encodeURIComponent(model) + ":generateContent",
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: "أنت حكم لعبة تخمين. ردك دائمًا كلمة واحدة فقط: أيوة أو لا." }] },
          contents: [{ role: "user", parts: [{ text: buildPrompt(kind, target, question) }] }],
          generationConfig: { temperature: 0, maxOutputTokens: 8 }
        }),
        signal: controller.signal
      }
    );
    if (!res.ok) throw new Error("upstream " + res.status);
    var data = await res.json();
    var text = (((data.candidates || [])[0] || {}).content || {}).parts;
    text = (text && text[0] && text[0].text) || "";
    if (String(text).trim().toUpperCase().indexOf(OFF_TOPIC) >= 0) return OFF_TOPIC;
    return parseAnswer(text);
  } finally {
    clearTimeout(timer);
  }
}
function readBody(req) {
  if (req.body && typeof req.body === "object") return Promise.resolve(req.body);
  return new Promise(function (resolve, reject) {
    var chunks = [], size = 0;
    req.on("data", function (c) {
      size += c.length;
      if (size > 16384) { reject(new Error("too large")); req.destroy(); return; }
      chunks.push(c);
    });
    req.on("end", function () {
      try { resolve(JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}")); }
      catch (e) { reject(e); }
    });
    req.on("error", reject);
  });
}
async function guessPlayer(apiKey, model, hints, fetchImpl, previousGuesses) {
  var controller = new AbortController();
  var timer = setTimeout(function () { controller.abort(); }, 3500);
  try {
    var res = await fetchImpl(
      "https://generativelanguage.googleapis.com/v1beta/models/" +
        encodeURIComponent(model) + ":generateContent",
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: "أنت لاعب في لعبة تخمين لاعبين. ردك اسم لاعب واحد فقط، من غير أي كلام تاني." }] },
          contents: [{ role: "user", parts: [{ text: buildGuessPrompt(hints, previousGuesses) }] }],
          generationConfig: { temperature: 0.4, maxOutputTokens: 24 }
        }),
        signal: controller.signal
      }
    );
    if (!res.ok) throw new Error("upstream " + res.status);
    var data = await res.json();
    var parts = (((data.candidates || [])[0] || {}).content || {}).parts;
    var name = String((parts && parts[0] && parts[0].text) || "")
      .replace(/[\r\n]+/g, " ").replace(/^["'«»\s]+|["'«»\s.]+$/g, "").trim();
    if (!name || name.length > 60) return null;
    return name;
  } finally {
    clearTimeout(timer);
  }
}
async function handler(req, res) {
  var origin = process.env.ALLOWED_ORIGIN || ALLOWED_ORIGIN_DEFAULT;
  res.setHeader("Access-Control-Allow-Origin", origin);
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Vary", "Origin");
  if (req.method === "OPTIONS") { res.statusCode = 204; res.end(); return; }
  function send(code, obj) {
    res.statusCode = code;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.end(JSON.stringify(obj));
  }
  if (req.method !== "POST") return send(405, { error: "method_not_allowed" });
  var ip = (req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "unknown";
  if (rateLimited(ip)) return send(429, { error: "rate_limited" });
  var apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return send(503, { error: "not_configured" });
  var body;
  try { body = await readBody(req); }
  catch (e) { return send(400, { error: "bad_json" }); }
  var model = process.env.GEMINI_MODEL || "gemini-2.5-flash-lite";
  if (body.mode === "guess") {
    var hints = Array.isArray(body.hints) ? body.hints.slice(0, 50).map(function (h) {
      return String(h == null ? "" : h).slice(0, 40);
    }).filter(Boolean) : [];
    if (!hints.length) return send(400, { error: "bad_request" });
    var previousGuesses = Array.isArray(body.previousGuesses)
      ? body.previousGuesses.slice(0, 100).map(function (n) {
          return String(n == null ? "" : n).replace(/\s+/g, " ").trim().slice(0, 60);
        }).filter(Boolean)
      : [];
    try {
      var banned = previousGuesses.slice(), guess = null;
      for (var attempt = 0; attempt < 3; attempt++) {
        guess = await guessPlayer(apiKey, model, hints, fetch, banned);
        if (guess && !isRepeat(guess, banned)) break;
        if (guess) banned.push(guess);
        guess = null;
      }
      if (!guess) return send(502, { error: "invalid_answer" });
      return send(200, { name: guess });
    } catch (e) {
      return send(502, { error: "upstream_failed" });
    }
  }
  var question = String(body.question || "").trim();
  var kind = body.kind;
  var target = body.target;
  if (!question || question.length > 300 || !KINDS[kind] ||
      !target || typeof target !== "object" || Array.isArray(target) ||
      JSON.stringify(target).length > 4096) {
    return send(400, { error: "bad_request" });
  }
  try {
    var answer = await askGemini(apiKey, model, kind, target, question, fetch);
    if (answer === OFF_TOPIC) return send(422, { error: "off_topic" });
    if (!answer) return send(502, { error: "invalid_answer" });
    return send(200, { answer: answer });
  } catch (e) {
    return send(502, { error: "upstream_failed" });
  }
}
module.exports = handler;
module.exports._test = {
  parseAnswer: parseAnswer, buildPrompt: buildPrompt, buildGuessPrompt: buildGuessPrompt,
  askGemini: askGemini, guessPlayer: guessPlayer, OFF_TOPIC: OFF_TOPIC,
  nameKey: nameKey, isRepeat: isRepeat
};
