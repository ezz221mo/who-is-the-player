// اختبارات البروكسي بمحاكاة Gemini — node proxy/ask.test.js (من غير شبكة)
const handler = require("./api/ask.js");
let fail = 0, total = 0;
function check(desc, cond) {
  total++;
  if (!cond) { fail++; console.log("FAIL:", desc); }
}
function mockRes() {
  return { statusCode: 0, headers: {}, body: "",
    setHeader(k, v) { this.headers[k] = v; },
    end(b) { this.body = b || ""; } };
}
async function call(body, env) {
  const oldEnv = { ...process.env };
  Object.assign(process.env, env);
  if (!env.GEMINI_API_KEY) delete process.env.GEMINI_API_KEY;
  const req = { method: "POST", headers: { "x-forwarded-for": "203.0.113.9" }, body };
  const res = mockRes();
  await handler(req, res);
  process.env = oldEnv;
  return res;
}
async function main() {
  // من غير مفتاح في env: 503 ولا تسريب
  let res = await call({ question: "هل هو مصري؟", kind: "player", target: { ar: "محمد صلاح" } }, {});
  check("من غير GEMINI_API_KEY يرجع 503", res.statusCode === 503);

  // محاكاة Gemini: المفتاح التجريبي يروح في هيدر الخادم فقط، والرد أيوة فقط
  let upstream = null;
  global.fetch = async (url, opts) => {
    upstream = { url, headers: opts.headers, body: JSON.parse(opts.body) };
    return { ok: true, json: async () => ({
      candidates: [{ content: { parts: [{ text: "أيوة" }] } }] }) };
  };
  res = await call({ question: "هل جمهوره بيحبه؟", kind: "player",
    target: { ar: "محمد صلاح", nat: "مصر" } }, { GEMINI_API_KEY: "test-only-not-a-real-key" });
  check("رد ناجح 200", res.statusCode === 200);
  check("الرد أيوة فقط", JSON.parse(res.body).answer === "أيوة" && Object.keys(JSON.parse(res.body)).length === 1);
  check("المفتاح في هيدر الخادم فقط", upstream.headers["x-goog-api-key"] === "test-only-not-a-real-key");
  check("المفتاح لا يظهر في الرد", !res.body.includes("test-only"));
  check("توكنز قليلة", upstream.body.generationConfig.maxOutputTokens <= 8);
  check("CORS مقيد لأصل اللعبة", res.headers["Access-Control-Allow-Origin"] === "https://ezz221mo.github.io");

  // رد نموذج فيه شرح يُرفض
  global.fetch = async () => ({ ok: true, json: async () => ({
    candidates: [{ content: { parts: [{ text: "أيوة، لأنه مصري" }] } }] }) });
  res = await call({ question: "سؤال؟", kind: "player", target: { ar: "س" } },
    { GEMINI_API_KEY: "test-only-not-a-real-key" });
  check("شرح النموذج يُرفض 502", res.statusCode === 502);

  // مدخلات غلط
  res = await call({ question: "", kind: "player", target: {} },
    { GEMINI_API_KEY: "test-only-not-a-real-key" });
  check("سؤال فارغ 400", res.statusCode === 400);


  // منع تكرار التخمين الغلط في البروكسي: النموذج يكرر صلاح بكتابة مختلفة ثم يجيب مرموش
  const replies = ["مُحمد الصلاح", "عمر مرموش"];
  const prompts = [];
  global.fetch = async (url, opts) => {
    prompts.push(JSON.parse(opts.body).contents[0].parts[0].text);
    return { ok: true, json: async () => ({
      candidates: [{ content: { parts: [{ text: replies.shift() }] } }] }) };
  };
  res = await call({ mode: "guess", hints: ["مصري"], previousGuesses: ["محمد صلاح"] },
    { GEMINI_API_KEY: "test-only-not-a-real-key" });
  check("بروكسي يرفض المكرر ويرجع الجديد", res.statusCode === 200 && JSON.parse(res.body).name === "عمر مرموش");
  check("البرومبت فيه قائمة الغلط السابق", prompts[0].includes("محمد صلاح") && prompts[0].includes("ممنوع تكرار"));
  check("إعادة الطلب ضافت المرفوض للقائمة", prompts.length === 2 && prompts[1].includes("مُحمد الصلاح"));

  // لو النموذج أصر على التكرار: 502 ولا اسم مكرر يطلع
  global.fetch = async () => ({ ok: true, json: async () => ({
    candidates: [{ content: { parts: [{ text: "محمد صلاح" }] } }] }) });
  res = await call({ mode: "guess", hints: ["مصري"], previousGuesses: ["محمد صلاح"] },
    { GEMINI_API_KEY: "test-only-not-a-real-key" });
  check("إصرار التكرار يرجع 502 بلا اسم", res.statusCode === 502 && !res.body.includes("صلاح"));
  // صلاح بصيغة مختصرة مكرر، وكل الهنتات في البرومبت
  const replies2=["صلاح","عمر مرموش"]; const prompts2=[];
  global.fetch=async(url,opts)=>{prompts2.push(JSON.parse(opts.body).contents[0].parts[0].text);return{ok:true,json:async()=>({candidates:[{content:{parts:[{text:replies2.shift()}]}}]})};};
  res=await call({mode:"guess",hints:["أفريقي","مصري","جناح"],previousGuesses:["محمد صلاح"]},{GEMINI_API_KEY:"test-only-not-a-real-key"});
  check("بروكسي يرفض صلاح المختصر",res.statusCode===200&&JSON.parse(res.body).name==="عمر مرموش");
  check("البرومبت فيه كل الهنتات إلزامية",prompts2[0].includes("أفريقي")&&prompts2[0].includes("مصري")&&prompts2[0].includes("جناح")&&prompts2[0].includes("شروط إلزامية"));
  check("البرومبت بيعرّف محلي وكيرلي",prompts2[0].includes("«محلي» يعني مصري")&&prompts2[0].includes("«كيرلي»"));
  console.log((total - fail) + "/" + total + " passed");
  process.exit(fail ? 1 : 0);
}
main();
