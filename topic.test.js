/* اختبارات فلتر الأسئلة: node topic.test.js */
global.window={};
require("./lexicon.js");
var T=require("./topic.js");
var fails=0;
function ok(q,expect,why){
  var r=T.check(q);
  if(!!r.ok!==expect){ fails++; console.log("FAIL",q,"→",JSON.stringify(r),why||""); }
}
/* بره اللعبة */
ok("الشاي أحسن ولا القهوة؟",false);
ok("هل اللاعب بيحب القهوة؟",false);
ok("ايه احسن مطعم في اسكندرية؟",false);
ok("هل بيسمع موسيقى؟",false);
ok("هل هو بيلعب تنس؟",false);
ok("مين رئيس مصر؟",false);
ok("هل الطقس حر النهارده؟",false);
ok("هل عربيته مرسيدس؟",false);
/* بتاعة اللعبة */
ok("هل هو مصري؟",true);
ok("هل بيلعب في الدوري الإنجليزي؟",true);
ok("هل اللاعب مخلف تلات أبناء؟",true);
ok("هل كسب كأس العالم؟",true);
ok("هل علمه فيه نجمة؟",true);
ok("هل هو منتخب عربي؟",true);
ok("هل اتأسس قبل ١٩٥٠؟",true);
ok("هل هو معتزل؟",true);
ok("هل هو أسمر؟",true);
ok("هل رقمه ١١؟",true);
ok("هل هو مهاجم؟",true);
ok("هل هو من مصر؟",true);
ok("هل هو مشهور؟",true);
console.log(fails?("FAILED "+fails):"topic.test: all passed");
process.exit(fails?1:0);
