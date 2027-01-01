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
if(!E.localGuess(P,["كلمةمالهاشمعنى"],{})) bad("unknown hint should still guess");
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
var contraGuess=E.localGuess(P,["أفريقي","أوروبي"],{},[]);
if(!contraGuess) bad("contradictory hints should still guess closest");
var noSalah=E.localGuess(P,["أفريقي","مصري"],{},["صلاح"]);
if(noSalah&&noSalah.ar==="محمد صلاح") bad("localGuess repeated Salah alias");

/* v14: حد التلميحات ٢٠، وكل التلميحات المتراكمة شروط مع بعض (أمثلة عز) */
if(E.MAX_HINTS!==20) bad("MAX_HINTS is not 20: "+E.MAX_HINTS);
P.forEach(function(p){ if(E.hintsFor(p).length>20) bad(p.ar+" hint chain over 20"); });
/* مصري + أسمر + كيرلي: شيكابالا أقرع، فممنوع يطلع */
var shika=E.validateGuess(P,"شيكابالا",["مصري","أسمر","كيرلي"],[]);
if(shika.ok||shika.reason!=="contradiction") bad("Shikabala accepted for curly hint: "+shika.reason);
var curlyLocal=E.localGuess(P,["مصري","أسمر","كيرلي"],{},[]);
if(curlyLocal&&curlyLocal.ar==="شيكابالا") bad("localGuess returned Shikabala for curly hint");
/* مفيش مطابق تمامًا للتلاتة، فالتخمين هو الأقرب: كيرلي ومش أصلع */
if(!curlyLocal||!E.isCurly(curlyLocal)) bad("localGuess curly closest not curly: "+(curlyLocal&&curlyLocal.ar));
var salahCurly=E.validateGuess(P,"محمد صلاح",["مصري","كيرلي"],[]);
if(!salahCurly.ok) bad("Salah rejected for مصري+كيرلي");
/* «محلي» يعني مصري/بيلعب في مصر: رونالدو نازاريو والبرازيليين ممنوعين */
var r9=E.validateGuess(P,"رونالدو نازاريو",["محلي"],[]);
if(r9.ok||r9.reason!=="contradiction") bad("Ronaldo Nazario accepted for محلي: "+r9.reason);
var localGuess=E.localGuess(P,["محلي"],{},[]);
if(!localGuess||!E.isLocal(localGuess)) bad("localGuess محلي returned non-local: "+(localGuess&&localGuess.ar));
if(localGuess&&localGuess.nat==="البرازيل") bad("localGuess محلي returned Brazilian");
var maaloul=E.validateGuess(P,"علي معلول",["محلي"],[]);
if(!maaloul.ok) bad("Ali Maaloul (plays in Egypt) rejected for محلي");
/* «أسمر» تشمل البشرة الداكنة كمان */
var saka=E.validateGuess(P,"بوكايو ساكا",["أسمر"],[]);
if(!saka.ok) bad("Saka rejected for أسمر");

/* v14 بأمثلة مختلفة: تراكم التلميحات كلها شروط مع بعض */
function guessMatches(hints){
  var g=E.localGuess(P,hints,{},[]);
  if(!g) return null;
  if(!E.validateGuess(P,g.ar,hints,[]).ok) bad("localGuess contradicts hints "+hints.join("+")+" -> "+g.ar);
  return g;
}
var h1=guessMatches(["أوروبي","أشقر","طويل"]);
if(!h1||h1.ar!=="إيرلينج هالاند") bad("أوروبي+أشقر+طويل -> "+(h1&&h1.ar));
if(E.validateGuess(P,"محمد صلاح",["أوروبي","أشقر","طويل"],[]).ok) bad("Salah accepted for European blond tall");
var h2=guessMatches(["برازيلي","كيرلي"]);
if(!h2||h2.ar!=="فينيسيوس جونيور") bad("برازيلي+كيرلي -> "+(h2&&h2.ar));
if(E.validateGuess(P,"نيمار",["برازيلي","كيرلي"],[]).ok) bad("Neymar accepted for curly hint");
var h3=guessMatches(["إنجليزي","أسمر","جناح"]);
if(!h3||h3.ar!=="بوكايو ساكا") bad("إنجليزي+أسمر+جناح -> "+(h3&&h3.ar));
var h4=guessMatches(["محلي","أهلاوي","تونسي"]);
if(!h4||h4.ar!=="علي معلول") bad("محلي+أهلاوي+تونسي -> "+(h4&&h4.ar));
if(E.validateGuess(P,"تيبو كورتوا",["محلي","حارس"],[]).ok) bad("Courtois accepted for محلي");
var h5=guessMatches(["محلي","حارس"]);
if(!h5||h5.ar!=="محمد الشناوي") bad("محلي+حارس -> "+(h5&&h5.ar));
if(E.validateGuess(P,"كيليان مبابي",["فرنسي","أصلع"],[]).ok) bad("Mbappe accepted for bald hint");
/* أكتر من ٥ تلميحات متراكمة لسه شغالة ومطابقة كلها */
var six=["أوروبي","نرويجي","مهاجم","أشقر","طويل","حالي"];
var h6=guessMatches(six);
if(!h6||h6.ar!=="إيرلينج هالاند") bad("6 cumulative hints -> "+(h6&&h6.ar));
/* v15: تخمين بعد كل تلميح، حتى بعد الخامس وحتى لو مفيش مطابق تمامًا.
   أمثلة مختلفة: سلسلة بتضيق وبعدين بتتناقض، وكل خطوة لازم تخمين
   جديد غير مكرر ومطابق لأكبر عدد ممكن من التلميحات المتراكمة. */
function matchedCount(player,hints){
  var t=E.tokenSet(player), known=E.knownHintTokens(P,hints), n=0;
  known.forEach(function(h){ if(t[h]) n++; });
  return n;
}
var seqHints=["أوروبي","أشقر","طويل","نرويجي","مهاجم","حالي","قصير","محلي","حارس"];
var seqGuessed={}, seqWrong=[], seqSeen={};
seqHints.forEach(function(h,i){
  var hints=seqHints.slice(0,i+1);
  var g=E.localGuess(P,hints,seqGuessed,seqWrong);
  if(!g){ bad("no guess after hint "+(i+1)+" ("+hints.join("+")+")"); return; }
  if(seqSeen[g.id]) bad("guess repeated at hint "+(i+1)+": "+g.ar);
  seqSeen[g.id]=1; seqGuessed[g.id]=1; seqWrong.push(g.ar);
  var best=-1;
  P.forEach(function(p){
    if(p.id!==g.id&&seqWrong.indexOf(p.ar)>=0) return;
    if(p.id!==g.id&&seqSeen[p.id]) return;
    var n=matchedCount(p,hints); if(n>best) best=n;
  });
  if(matchedCount(g,hints)!==best)
    bad("hint "+(i+1)+" guess not closest: "+g.ar+" matched "+matchedCount(g,hints)+" best "+best);
});
/* سلسلة تانية أطول من ٥ بتلميحات كلها قابلة للمطابقة جزئيًا */
var seq2=["إنجليزي","أسمر","جناح","حالي","طويل","أصلع","محلي","معتزل"];
var g2seen={}, g2wrong=[];
seq2.forEach(function(h,i){
  var g=E.localGuess(P,seq2.slice(0,i+1),g2seen,g2wrong);
  if(!g){ bad("seq2 no guess after hint "+(i+1)); return; }
  if(g2seen[g.id]) bad("seq2 guess repeated at hint "+(i+1)+": "+g.ar);
  g2seen[g.id]=1; g2wrong.push(g.ar);
});
console.log(fails?("FAILED "+fails):"password.test: all passed ("+P.length+" players)");
process.exit(fails?1:0);
