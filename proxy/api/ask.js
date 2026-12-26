"use strict";
/* بروكسي Gemini للعبة «مين اللاعب؟» — Vercel Function منفصلة عن اللعبة.
 *
 * المفتاح في متغير بيئة الخادم فقط:
 *   GEMINI_API_KEY   (إلزامي — لا يوضع في كود اللعبة ولا في Git أبدًا)
 *   GEMINI_MODEL     (اختياري، الافتراضي gemini-2.5-flash-lite)
 *   ALLOWED_ORIGIN   (اختياري، الافتراضي https://ezz221mo.github.io)
 *
 * العقد: POST {question, kind, target} -> {answer: "أيوة" | "لا"} فقط.
 * أي رد آخر من النموذج يُرفض، فلا شرح ولا تسريب لبيانات الهدف في الرد.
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
function buildPrompt(kind, target, question) {
  return "الهدف السري (" + KIND_AR[kind] + ") بياناته JSON:\n" +
    JSON.stringify(target) +
    "\nسؤال اللاعب: " + question +
    "\nأجب بناءً على البيانات فقط، وبكلمة واحدة فقط: أيوة أو لا. ممنوع أي شرح.";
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
  var question = String(body.question || "").trim();
  var kind = body.kind;
  var target = body.target;
  if (!question || question.length > 300 || !KINDS[kind] ||
      !target || typeof target !== "object" || Array.isArray(target) ||
      JSON.stringify(target).length > 4096) {
    return send(400, { error: "bad_request" });
  }
  try {
    var answer = await askGemini(
      apiKey, process.env.GEMINI_MODEL || "gemini-2.5-flash-lite",
      kind, target, question, fetch
    );
    if (!answer) return send(502, { error: "invalid_answer" });
    return send(200, { answer: answer });
  } catch (e) {
    return send(502, { error: "upstream_failed" });
  }
}
module.exports = handler;
module.exports._test = { parseAnswer: parseAnswer, buildPrompt: buildPrompt, askGemini: askGemini };
