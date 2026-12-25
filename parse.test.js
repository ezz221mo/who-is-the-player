// اختبارات فهم الأسئلة — node parse.test.js
global.window = {};
require("./players.js"); require("./appearance.js");
require("./teams.js"); require("./nations.js"); require("./entities.js");
const Parse = require("./parse.js");
const players = window.PLAYERS.map(p => {
  const a = window.APPEARANCE[p.id];
  return { ...p, skin: a[0], hair: a[1], beard: !!a[2], height: a[3] };
});
const byAr = n => players.find(p => p.ar === n);
let fail = 0, total = 0;
function check(desc, cond) {
  total++;
  if (!cond) { fail++; console.log("FAIL:", desc); }
}
function labels(q, kind) { const r = Parse.parse(q, kind); return r.ok ? r.labels.join(" + ") : "NOT-OK"; }
function test(q, kind, entity) { const r = Parse.parse(q, kind); return r.ok && r.test(entity); }

// حالات كانت خاطئة قبل الإصلاح
check("الدوري السعودي لا يولّد جنسية", labels("هل يلعب في الدوري السعودي؟") === "الدوري: الدوري السعودي");
check("رونالدو في الدوري السعودي = أيوه", test("هل يلعب في الدوري السعودي؟", "player", byAr("كريستيانو رونالدو")));
check("دوري روشن لا يولّد كوري", labels("هل بيلعب في دوري روشن؟") === "الدوري: الدوري السعودي");
check("الدوري المصري لا يستبعد معلول", test("هل بيلعب في الدوري المصري؟", "player", byAr("علي معلول")));
check("إسبانيا لا تصبح ألمانيا", labels("هل هو من إسبانيا؟") === "الجنسية: إسبانيا");
check("اليابان لا تصبح الغابون", labels("هل هو من اليابان؟") === "الجنسية: اليابان");
check("هولندا لا تصبح بولندا", labels("هل هو هولندي؟") === "الجنسية: هولندا");
check("أرسنال وحده بلا جنسية إضافية", labels("هل بيلعب في أرسنال؟") === "النادي: أرسنال");
check("المملكة العربية السعودية تُفهم", labels("هل اللاعب من المملكة العربية السعودية؟") === "الجنسية: السعودية");
// مظهر
check("أسمر تُفهم", Parse.parse("هل اللاعب أسمر؟").ok);
check("مبابي أسمر = أيوه", test("هل اللاعب أسمر؟", "player", byAr("كيليان مبابي")));
check("هالاند أسمر = لأ", !test("هل اللاعب أسمر؟", "player", byAr("إيرلينج هالاند")));
check("لون بشرته غامق لا يصبح ليون", labels("هل لون بشرته غامق؟").indexOf("البشرة") === 0);
check("أصلع تُفهم", Parse.parse("هل هو أصلع؟").ok);
check("لحية تُفهم", test("هل عنده لحية؟", "player", byAr("محمد صلاح")));
check("طويل: هالاند أيوه", test("هل هو طويل؟", "player", byAr("إيرلينج هالاند")));
check("قصير: ميسي أيوه", test("هل هو قصير؟", "player", byAr("ليونيل ميسي")));
check("شعر أشقر تُفهم", Parse.parse("هل شعره أشقر؟").ok);
// مركّب ونفي وأو وأرقام بالحروف ومرادفات
check("سؤال مركّب", test("هل هو مصري وبيلعب في ليفربول؟", "player", byAr("محمد صلاح")));
check("مركّب خاطئ جزئيًا = لأ", !test("هل هو مصري وبيلعب في أرسنال؟", "player", byAr("محمد صلاح")));
check("نفي: مش من مصر", !test("هل هو مش من مصر؟", "player", byAr("محمد صلاح")));
check("نفي: مش من مصر لهالاند = أيوه", test("هل هو مش من مصر؟", "player", byAr("إيرلينج هالاند")));
check("أو: مصري أو نرويجي", test("هل هو مصري أو نرويجي؟", "player", byAr("إيرلينج هالاند")));
check("عمر بالحروف", Parse.parse("هل عمره فوق التلاتين؟").ok);
check("رقم بالحروف", labels("هل رقم قميصه عشرة؟") === "رقم القميص = 10");
check("هجوم = مهاجم", labels("هل هو هجوم؟") === "المركز: مهاجم");
check("جول كيبر = حارس", labels("هل هو جول كيبر؟") === "المركز: حارس مرمى");
check("أهلاوي = الأهلي", labels("هل هو أهلاوي؟") === "النادي: الأهلي");
check("بالون دور", labels("هل كسب بالون دور؟") === "الكرة الذهبية");
check("سؤال غير مفهوم", !Parse.parse("هل بيحب المكرونة؟").ok);
// كل الكيانات بصياغة مباشرة تُفهم نظيفًا
let clean = 0, ents = 0;
for (const e of window.ENTITIES) {
  ents++;
  const r = Parse.parse("هل هو " + e.n[0] + "؟");
  if (r.ok && r.labels.length === 1) clean++;
}
check("كيانات نظيفة " + clean + "/" + ents, clean >= ents - 2);
// فريق
const teams = window.TEAMS, ahly = teams.find(t => t.ar === "الأهلي");
check("فريق مصري", test("هل هو فريق مصري؟", "team", ahly));
check("قميص أحمر", test("هل قميصه أحمر؟", "team", ahly));
check("اتأسس قبل ١٩٥٠", test("هل اتأسس قبل 1950؟", "team", ahly));
check("دوري أبطال قارته", test("هل كسب دوري أبطال قارته؟", "team", ahly));
check("من العاصمة", test("هل هو من العاصمة؟", "team", ahly));
check("ملعب فوق ٥٠ ألف", test("هل ملعبه فوق 50 ألف؟", "team", ahly));
check("قميص مخطط يُفهم", Parse.parse("هل قميصه مخطط؟", "team").ok);
// منتخب
const nations = window.NATIONS, egypt = nations.find(n => n.ar === "مصر"),
      brazil = nations.find(n => n.ar === "البرازيل"), saudi = nations.find(n => n.ar === "السعودية");
check("منتخب عربي: مصر", test("هل هو منتخب عربي؟", "nation", egypt));
check("كسب كأس العالم: البرازيل", test("هل كسب كأس العالم؟", "nation", brazil));
check("كسب كأس العالم: مصر لأ", !test("هل كسب كأس العالم؟", "nation", egypt));
check("أمم أفريقيا: مصر", test("هل كسب أمم أفريقيا؟", "nation", egypt));
check("تأهل لآخر مونديال: السعودية", test("هل تأهل لآخر مونديال؟", "nation", saudi));
check("علمه فيه أحمر: مصر", test("هل علمه فيه أحمر؟", "nation", egypt));
check("هلال يُفهم", Parse.parse("هل في علمه هلال؟", "nation").ok);
check("نجمة تُفهم", Parse.parse("هل في علمه نجمة؟", "nation").ok);

console.log((total - fail) + "/" + total + " passed");
process.exit(fail ? 1 : 0);
