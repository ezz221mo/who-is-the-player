/* اختبارات تحدي كلمة السر: node password.test.js */
global.window={};
require("./lexicon.js");
require("./players.js");
require("./appearance.js");
var P=window.PLAYERS.map(function(p){
  var a=window.APPEARANCE[p.id]||["قمحية","أسود",0,180], o={};
  for(var k in p) o[k]=p[k];
  o.skin=a[0]; o.hair=a[1]; o.beard=!!a[2]; o.height=a[3];
  return o;
});
window.PLAYERS=P;
require("./password.js");
var E=window.PasswordChallenge;
var fails=0;
function bad(msg){ fails++; console.log("FAIL",msg); }
/* كل هينت لازم يكون كلمة واحدة */
P.forEach(function(p){
  var h=E.hintsFor(p);
  if(h.length<3) bad(p.ar+" hints<3 ("+h.join(",")+")");
  h.forEach(function(w){ if(!w||/\s/.test(w)) bad(p.ar+" multiword hint: "+w); });
  var seen={}, dup=0;
  h.forEach(function(w){ var k=window.Lex.norm(w); if(seen[k]) dup++; seen[k]=1; });
  if(dup) bad(p.ar+" duplicate hints");
});
/* التطبيق لازم يقدر يعرف اللاعب من هينتسه الكاملة (الجولة ٢ متسقة) */
P.forEach(function(p){
  var g=E.localGuess(P,E.hintsFor(p).slice(0,4),{});
  if(!g) bad("no guess for "+p.ar);
});
/* الجولة ١: تضييق بكلمات اللاعب */
var g1=E.localGuess(P,["مصري","الريدز"],{});
if(!g1||g1.ar!=="محمد صلاح") bad("مصري+الريدز → "+(g1&&g1.ar));
var g2=E.localGuess(P,["مصري","الأهلاوي","حارس"],{});
if(!g2||g2.ar!=="محمد الشناوي") bad("مصري+الأهلاوي+حارس → "+(g2&&g2.ar));
if(E.localGuess(P,["كلمةمالهاشمعنى"],{})!==null) bad("unknown hint should give null");
/* بعد ما نخمّن لاعب، التخمين اللي بعده لازم يبقى لاعب تاني */
var gg={};
var a=E.localGuess(P,["أوروبي","المدفعجية","جناح"],gg);
if(a) gg[a.id]=1;
var b=E.localGuess(P,["أوروبي","المدفعجية","جناح"],gg);
if(a&&b&&a.id===b.id) bad("same guess repeated");
/* منع تكرار التخمين الغلط: نفس الاسم بأي كتابة مرفوض */
if(!E.isRepeat("محمد صلاح",["محمد صلاح"])) bad("repeat exact not detected");
if(!E.isRepeat("مُحَمَّد صَلَاح",["محمد صلاح"])) bad("repeat diacritics not detected");
if(!E.isRepeat("محمد الصلاح",["محمد صلاح"])) bad("repeat al- not detected");
if(!E.isRepeat("Mohamed Salah",["mohamed salah"])) bad("repeat latin case not detected");
if(E.isRepeat("عمر مرموش",["محمد صلاح"])) bad("different name flagged repeat");
/* التخمين المحلي ما يرجعش اسم غلط سابق حتى لو الأشهر */
var lg=E.localGuess(P,["مصري","الريدز"],{},["محمد صلاح"]);
if(lg&&lg.ar==="محمد صلاح") bad("localGuess repeated wrong name");
var lg2=E.localGuess(P,["مصري","الريدز"],{},["مُحمد الصلاح"]);
if(lg2&&lg2.ar==="محمد صلاح") bad("localGuess repeated wrong name variant");
/* v13: صلاح بأي صيغة مكرر بعد غلط، والمناقض للهنت ما يتعرضش */
["صلاح","مو صلاح","Mohamed Salah","Mo Salah"].forEach(function(n){
  var v=E.validateGuess(P,n,["مصري"],["محمد صلاح"]);
  if(v.ok||v.reason!=="repeat") bad("Salah alias repeat not rejected: "+n+" "+v.reason);
});
var contra=E.validateGuess(P,"محمد صلاح",["أفريقي","أوروبي"],[]);
if(contra.ok||contra.reason!=="contradiction") bad("Salah contradiction not rejected");
var contra2=E.validateGuess(P,"محمد صلاح",["أوروبي"],[]);
if(contra2.ok) bad("European hint accepted Salah");
var okSalah=E.validateGuess(P,"صلاح",["أفريقي","مصري"],[]);
if(!okSalah.ok||okSalah.player.ar!=="محمد صلاح") bad("Salah valid African rejected");
if(E.localGuess(P,["أفريقي","أوروبي"],{},[])!==null) bad("localGuess contradiction fallback returned player");
var noSalah=E.localGuess(P,["أفريقي","مصري"],{},["صلاح"]);
if(noSalah&&noSalah.ar==="محمد صلاح") bad("localGuess repeated Salah alias");
console.log(fails?("FAILED "+fails):"password.test: all passed ("+P.length+" players)");
process.exit(fails?1:0);
