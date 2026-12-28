// اختبارات مسار Gemini الوهمي — node gemini.test.js (من غير شبكة ولا مفتاح)
global.window = {};
const fs = require("fs");
const Gemini = require("./gemini.js");
let fail = 0, total = 0;
function check(desc, cond) {
  total++;
  if (!cond) { fail++; console.log("FAIL:", desc); }
}
async function main() {
  const secret = { ar: "محمد صلاح", en: "Mohamed Salah", nat: "مصر", cont: "أفريقيا",
    club: "ليفربول", league: "الدوري الإنجليزي", pos: "جناح", age: 34,
    retired: false, shirt: 11, ballon: 0, skin: "قمحية", hair: "أسود",
    beard: true, height: 175, internalNote: "لا يرسل" };
  let sent = null;
  const okFetch = async (url, opts) => {
    sent = { url, body: JSON.parse(opts.body) };
    return { ok: true, json: async () => ({ answer: "أيوة" }) };
  };
  const a = await Gemini.ask({ question: "هل جمهوره بيحبه؟", kind: "player",
    target: secret, endpoint: "https://proxy.example/api/ask", fetchImpl: okFetch });
  check("يرجع أيوة فقط", a === "أيوة");
  check("يبعت السؤال والنوع", sent.body.question === "هل جمهوره بيحبه؟" && sent.body.kind === "player");
  check("يبعت بيانات الهدف اللازمة فقط", sent.body.target.ar === "محمد صلاح" && !("internalNote" in sent.body.target));
  check("لا مفتاح في الطلب", !JSON.stringify(sent).match(/api[_-]?key|GEMINI_API_KEY/i));

  const noFetch = async () => ({ ok: true, json: async () => ({ answer: "لا" }) });
  check("يرجع لا فقط", await Gemini.ask({ question: "سؤال؟", kind: "team",
    target: { ar: "الأهلي" }, endpoint: "https://proxy.example/api/ask", fetchImpl: noFetch }) === "لا");

  const explainFetch = async () => ({ ok: true, json: async () => ({ answer: "أيوة لأنه مصري" }) });
  let code = "";
  try { await Gemini.ask({ question: "سؤال؟", kind: "player", target: secret,
    endpoint: "https://proxy.example/api/ask", fetchImpl: explainFetch }); }
  catch (e) { code = e.code; }
  check("رد فيه شرح يُرفض", code === "invalid_answer");

  code = "";
  try { await Gemini.ask({ question: "سؤال؟", kind: "player", target: secret }); }
  catch (e) { code = e.code; }
  check("من غير بروكسي مضبوط يفشل بأمان", code === "not_configured");

  const slowFetch = () => new Promise(() => {});
  code = "";
  const t0 = Date.now();
  try { await Gemini.ask({ question: "سؤال؟", kind: "player", target: secret,
    endpoint: "https://proxy.example/api/ask", fetchImpl: slowFetch, timeoutMs: 50 }); }
  catch (e) { code = e.code; }
  check("مهلة تفشل بأمان", code === "timeout" && Date.now() - t0 < 1000);
  check("المهلة الافتراضية 3 ثوانٍ", Gemini.TIMEOUT_MS === 3000);

  // لا تسريب مفتاح في كود العميل
  for (const f of ["app.js", "parse.js", "gemini.js", "config.js", "question-bank.js", "index.html"]) {
    const src = fs.readFileSync(__dirname + "/" + f, "utf8");
    check("لا مفتاح في " + f, !/AIza[0-9A-Za-z_-]{10,}/.test(src) && !/GEMINI_API_KEY\s*[:=]\s*["'][^"']+["']/.test(src));
  }
  check("config رابط بروكسي فقط بلا مفتاح", /geminiProxyUrl:\s*"https:\/\/who-is-the-player-gemini\.vercel\.app\/api\/ask"/.test(fs.readFileSync(__dirname + "/config.js", "utf8")));


  // guessName يبعت التخمينات الغلط السابقة للبروكسي
  let guessSent = null;
  const guessFetch = async (url, opts) => {
    guessSent = JSON.parse(opts.body);
    return { ok: true, json: async () => ({ name: "عمر مرموش" }) };
  };
  const gn = await Gemini.guessName({ hints: ["مصري"], previousGuesses: ["محمد صلاح"],
    endpoint: "https://proxy.example/api/ask", fetchImpl: guessFetch });
  check("guessName يرجع الاسم الجديد", gn === "عمر مرموش");
  check("guessName يبعت previousGuesses", JSON.stringify(guessSent.previousGuesses) === JSON.stringify(["محمد صلاح"]));
  const manyHints=Array.from({length:30},(_,i)=>"هنت"+i);
  const manyPrev=Array.from({length:40},(_,i)=>"غلط"+i);
  await Gemini.guessName({hints:manyHints,previousGuesses:manyPrev,endpoint:"https://proxy.example/api/ask",fetchImpl:guessFetch});
  check("guessName يبعت كل الهنتات", JSON.stringify(guessSent.hints)===JSON.stringify(manyHints));
  check("guessName يبعت كل الغلط السابق", JSON.stringify(guessSent.previousGuesses)===JSON.stringify(manyPrev));
  console.log((total - fail) + "/" + total + " passed");
  process.exit(fail ? 1 : 0);
}
main();
