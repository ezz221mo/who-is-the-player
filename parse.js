(function(){
  "use strict";
  var ARD=/[\u064B-\u0652\u0670\u0640]/g;
  function norm(s){
    if(!s) return "";
    s=String(s).toLowerCase().trim();
    s=s.replace(ARD,"");
    s=s.replace(/[\u0623\u0625\u0622\u0671]/g,"\u0627").replace(/\u0649/g,"\u064A")
       .replace(/\u0629/g,"\u0647").replace(/\u0624/g,"\u0648").replace(/\u0626/g,"\u064A");
    s=s.replace(/[\u2019'\u2018`\u00B4]/g,"").replace(/[-_.،,؟?!:؛;()"]/g," ");
    s=s.replace(/[\u0660-\u0669]/g,function(d){return String(d.charCodeAt(0)-0x0660);});
    s=s.replace(/[\u06F0-\u06F9]/g,function(d){return String(d.charCodeAt(0)-0x06F0);});
    s=s.replace(/[^\u0621-\u064Aa-z0-9\s]/g," ");
    return s.replace(/\s+/g," ").trim();
  }
  var NUMWORDS={"واحد":1,"واحده":1,"اتنين":2,"اثنين":2,"تلاته":3,"ثلاثه":3,"اربعه":4,"خمسه":5,"سته":6,"سبعه":7,"تمانيه":8,"ثمانيه":8,"تسعه":9,"عشره":10,
    "حداشر":11,"اتناشر":12,"تلتاشر":13,"اربعتاشر":14,"خمستاشر":15,"ستاشر":16,"سبعتاشر":17,"تمنتاشر":18,"تسعتاشر":19,
    "عشرين":20,"تلاتين":30,"ثلاثين":30,"اربعين":40,"خمسين":50,"ستين":60,"سبعين":70,"تمانين":80,"ثمانين":80,"تسعين":90,"ميه":100,"مائه":100};
  function wordsToNums(q){
    return q.split(" ").map(function(w){ var b=w.replace(/^ال/,""); return NUMWORDS[w]!=null?String(NUMWORDS[w]):(NUMWORDS[b]!=null&&w!==b?String(NUMWORDS[b]):w); }).join(" ");
  }
  function lev(a,b){
    if(a===b) return 0;
    var m=a.length,n=b.length;
    if(Math.abs(m-n)>2) return 9;
    var prev=[],cur=[],i,j;
    for(j=0;j<=n;j++) prev[j]=j;
    for(i=1;i<=m;i++){
      cur[0]=i;
      for(j=1;j<=n;j++){
        var cost=a[i-1]===b[j-1]?0:1;
        cur[j]=Math.min(prev[j]+1,cur[j-1]+1,prev[j-1]+cost);
      }
      prev=cur.slice();
    }
    return prev[n];
  }
  var EXTRA=[
    {t:"nat",v:"السعودية",n:["المملكة العربية السعودية","السعودية","سعودي","saudi","saudi arabia"]},
    {t:"nat",v:"قطر",n:["قطر","قطري","qatar","qatari"]},
    {t:"nat",v:"الإمارات",n:["الإمارات","إماراتي","uae","emirati"]},
    {t:"nat",v:"الكويت",n:["الكويت","كويتي","kuwait","kuwaiti"]},
    {t:"nat",v:"العراق",n:["العراق","عراقي","iraq","iraqi"]},
    {t:"nat",v:"الأردن",n:["الأردن","أردني","jordan","jordanian"]},
    {t:"nat",v:"الجزائر",n:["الجزائر","الجزاير","جزائري","algeria","algerian"]},
    {t:"nat",v:"ليبيا",n:["ليبيا","ليبي","libya","libyan"]},
    {t:"nat",v:"السودان",n:["السودان","سوداني","sudan","sudanese"]},
    {t:"nat",v:"سوريا",n:["سوريا","سوري","syria","syrian"]},
    {t:"nat",v:"لبنان",n:["لبنان","لبناني","lebanon","lebanese"]},
    {t:"nat",v:"فلسطين",n:["فلسطين","فلسطيني","palestine","palestinian"]},
    {t:"nat",v:"عمان",n:["عمان","عماني","oman","omani"]},
    {t:"nat",v:"البحرين",n:["البحرين","بحريني","bahrain","bahraini"]},
    {t:"pos",v:"مهاجم",n:["هجوم","مهاجم صريح","راس حربه","هداف","قناص"]},
    {t:"pos",v:"حارس مرمى",n:["جول كيبر","حارس المرمى","goal keeper"]},
    {t:"pos",v:"وسط",n:["خط وسط","لاعب وسط","ارتكاز","محور"]},
    {t:"pos",v:"مدافع",n:["قلب دفاع","سنتر باك","دفاع"]},
    {t:"pos",v:"ظهير",n:["باك يمين","باك شمال","ظهير ايمن","ظهير ايسر"]},
    {t:"pos",v:"جناح",n:["وينج","جناح ايمن","جناح ايسر"]},
    {t:"pos",v:"صانع ألعاب",n:["صانع لعب","بلاي ميكر"]},
    {t:"club",v:"الأهلي",n:["اهلاوي","أهلاوي"]},
    {t:"club",v:"الزمالك",n:["زملكاوي"]},
    {t:"club",v:"الهلال",n:["هلالي"]},
    {t:"club",v:"النصر",n:["نصراوي"]},
    {t:"club",v:"الاتحاد",n:["اتحادي"]},
    {t:"league",v:"الدوري السعودي",n:["روشن","دوري روشن السعودي"]},
    {t:"league",v:"الدوري المصري",n:["دوري نايل"]},
    {t:"league",v:"الدوري الإنجليزي",n:["البريميرليج","البريمييرليج"]},
    {t:"cont",v:"أفريقيا",n:["افريقي","أفريقي"]},
    {t:"cont",v:"آسيا",n:["اسيوي","آسيوي"]},
    {t:"cont",v:"أوروبا",n:["اوروبي","أوروبي"]},
    {t:"cont",v:"أمريكا الجنوبية",n:["لاتيني","امريكا اللاتينيه"]}
  ];
  var ENT=null;
  function entities(){
    if(ENT) return ENT;
    ENT=(window.ENTITIES||[]).concat(EXTRA).map(function(e){
      return {t:e.t,v:e.v,names:e.n.map(norm).filter(function(x){return x.length>=3;})};
    });
    return ENT;
  }
  function occurrences(q,nm){
    var out=[],i=q.indexOf(nm);
    while(i>=0){
      var before=i===0?" ":q[i-1], after=(i+nm.length>=q.length)?" ":q[i+nm.length];
      if(/\s/.test(before)&&/\s/.test(after)) out.push({start:i,end:i+nm.length});
      i=q.indexOf(nm,i+1);
    }
    return out;
  }
  function matchEntities(q,types){
    var hits=[];
    entities().forEach(function(e){
      if(types.indexOf(e.t)<0) return;
      e.names.forEach(function(nm){
        occurrences(q,nm).forEach(function(o){
          hits.push({t:e.t,v:e.v,nm:nm,start:o.start,end:o.end,len:nm.length});
        });
      });
    });
    hits.sort(function(a,b){ return b.len-a.len || a.start-b.start; });
    var taken=[],best={};
    hits.forEach(function(h){
      for(var i=0;i<taken.length;i++){
        if(h.start<taken[i].end && h.end>taken[i].start) return;
      }
      taken.push(h);
      if(!best[h.t]) best[h.t]=h;
    });
    var chars=q.split("");
    taken.forEach(function(h){ for(var i=h.start;i<h.end;i++) chars[i]=" "; });
    var rest=chars.join("").replace(/\s+/g," ").trim();
    var words=rest?rest.split(" "):[];
    types.forEach(function(t){
      if(best[t]) return;
      var scored=[];
      entities().forEach(function(e){
        if(e.t!==t) return;
        var bd=9;
        e.names.forEach(function(nm){
          if(nm.indexOf(" ")>=0||nm.length<5) return;
          words.forEach(function(w){
            if(w.length<5) return;
            var d=lev(w,nm);
            if(d<bd) bd=d;
          });
        });
        if(bd<=1) scored.push({v:e.v,d:bd});
      });
      scored.sort(function(a,b){return a.d-b.d;});
      if(scored.length===1) best[t]={t:t,v:scored[0].v,fuzzy:true};
    });
    return best;
  }
  var NEG=/(^|\s)(مش|مو|ليس|ليست|غير|مفيش|ماهوش)(\s|$)/;
  function finish(conds,q){
    if(!conds.length) return {ok:false};
    var isOr=/(^|\s)(او|ولا)(\s|$)/.test(q) && conds.length>1;
    var neg=NEG.test(q);
    if(neg && conds.length>1 && !isOr) return {ok:false,reason:"negation"};
    if(neg && conds.length===1){
      var c=conds[0];
      conds=[{label:"مش "+c.label,fn:function(p){return !c.fn(p);}}];
    }
    var labels=conds.map(function(c){return c.label;});
    return {ok:true,labels:labels,conds:conds,or:isOr,
      key:(isOr?"OR:":"AND:")+labels.slice().sort().join("|"),
      test:function(p){
        if(isOr) return conds.some(function(c){return c.fn(p);});
        return conds.every(function(c){return c.fn(p);});
      }};
  }
  function cmp(q){
    if(/اقل|اصغر|تحت|under|less|below/.test(q)) return "<";
    if(/اكبر|فوق|اكثر|اكتر|over|more|above|ازيد/.test(q)) return ">";
    return "=";
  }
  function applyCmp(op,a,b){ return op==="<"?a<b:op===">"?a>b:a===b; }

  function parsePlayer(text){
    var q=wordsToNums(norm(text));
    if(!q||q.length<3) return {ok:false};
    var conds=[];
    function push(label,fn){ conds.push({label:label,fn:fn}); }
    if(/الكره الذهبيه|كره ذهبيه|بالون دور|ballon|افضل لاعب في العالم/.test(q))
      push("الكرة الذهبية",function(p){return p.ballon===1;});
    if(/معتزل|اعتزل|retired/.test(q)) push("معتزل",function(p){return p.retired===true;});
    else if(/لسه بيلعب|لسا بيلعب|بيلعب حاليا|لا يزال يلعب|still play/.test(q))
      push("لسه بيلعب",function(p){return p.retired===false;});
    if(/اسمر|سمرا|بشرته غامقه|لون بشرته غامق|بشره غامقه|لونه غامق/.test(q))
      push("البشرة: سمراء/داكنة",function(p){return p.skin==="سمراء"||p.skin==="داكنة";});
    else if(/بشرته داكنه|بشره داكنه|اسود البشره/.test(q))
      push("البشرة: داكنة",function(p){return p.skin==="داكنة";});
    else if(/قمحي|بشرته قمحيه|بشره قمحيه/.test(q))
      push("البشرة: قمحية",function(p){return p.skin==="قمحية";});
    else if(/بشرته فاتحه|بشره فاتحه|ابيض البشره|لونه ابيض/.test(q))
      push("البشرة: فاتحة",function(p){return p.skin==="فاتحة";});
    if(/اصلع|صلع|من غير شعر|شعره واقع/.test(q))
      push("الشعر: أصلع",function(p){return p.hair==="أصلع";});
    else if(/اشقر|شعره اشقر|شعره اصفر/.test(q))
      push("الشعر: أشقر",function(p){return p.hair==="أشقر";});
    else if(/شعره احمر|احمر الشعر/.test(q))
      push("الشعر: أحمر",function(p){return p.hair==="أحمر";});
    else if(/شعره ابيض|شعره رمادي|شايب/.test(q))
      push("الشعر: رمادي",function(p){return p.hair==="رمادي";});
    else if(/شعره اسود|اسود الشعر/.test(q))
      push("الشعر: أسود",function(p){return p.hair==="أسود";});
    else if(/شعره بني|بني الشعر/.test(q))
      push("الشعر: بني",function(p){return p.hair==="بني";});
    if(/من غير لحيه|من غير دقن|بدون لحيه|حليق/.test(q))
      push("من غير لحية",function(p){return !p.beard;});
    else if(/لحيه|دقن|ملتحي|بدقن|بلحيه/.test(q))
      push("عنده لحية",function(p){return !!p.beard;});
    var mH=q.match(/(?:طوله|طول|height)[^\d]{0,14}(\d{3})/)||q.match(/(\d{3})\s*(?:سم|cm)/);
    if(mH){
      var h=parseInt(mH[1],10),op=cmp(q);
      push("الطول "+op+" "+h+" سم",(function(h,op){return function(p){return applyCmp(op,p.height,h);};})(h,op));
    } else if(/(^|\s)طويل(\s|$)|طويل القامه/.test(q))
      push("طويل (١٨٦ سم فأكثر)",function(p){return p.height>=186;});
    else if(/(^|\s)قصير(\s|$)|قصير القامه/.test(q))
      push("قصير (١٧٢ سم فأقل)",function(p){return p.height<=172;});
    var mNum=q.match(/(?:رقم|قميص|شيرت|number|shirt)[^\d]{0,12}(\d{1,2})/)||q.match(/(\d{1,2})[^\d]{0,6}(?:رقم|قميص|شيرت)/);
    if(mNum){
      var n=parseInt(mNum[1],10),op2=cmp(q);
      push("رقم القميص "+op2+" "+n,(function(n,op){return function(p){return applyCmp(op,p.shirt,n);};})(n,op2));
    }
    var mAge=q.match(/(?:عمره|عمر|سنه|سن|age)[^\d]{0,12}(\d{1,2})/)||q.match(/(\d{1,2})[^\d]{0,6}(?:سنه|سنوات|years)/);
    if(mAge){
      var a=parseInt(mAge[1],10),op3=cmp(q);
      push("العمر "+op3+" "+a,(function(a,op){return function(p){return applyCmp(op,p.age,a);};})(a,op3));
    }
    var best=matchEntities(q,["club","league","nat","cont","pos"]);
    if(best.club){var cv=best.club.v;push("النادي: "+cv,function(p){return p.club===cv;});}
    if(best.league){var lv=best.league.v;push("الدوري: "+lv,function(p){return p.league===lv;});}
    if(best.nat){var nv=best.nat.v;push("الجنسية: "+nv,function(p){return p.nat===nv;});}
    if(best.cont){var ov=best.cont.v;push("القارة: "+ov,function(p){return p.cont===ov;});}
    if(best.pos){var pv=best.pos.v;push("المركز: "+pv,function(p){return p.pos===pv;});}
    return finish(conds,q);
  }

  var COLORS=["أحمر","أزرق","أبيض","أسود","أخضر","أصفر","برتقالي","بنفسجي","سماوي","وردي","ذهبي","عنابي","رمادي","بني"];
  function colorConds(q,push,field,labelPrefix){
    COLORS.forEach(function(c){
      var variants=[norm(c)];
      if(c==="أحمر")variants.push("حمرا");
      if(c==="أزرق")variants.push("زرقا");
      if(c==="أبيض")variants.push("بيضا");
      if(c==="أسود")variants.push("سودا");
      if(c==="أخضر")variants.push("خضرا");
      if(c==="أصفر")variants.push("صفرا");
      var hit=variants.some(function(v){return occurrences(q,v).length>0;});
      if(hit) push(labelPrefix+c,(function(c){return function(p){return (p[field]||[]).indexOf(c)>=0;};})(c));
    });
  }
  function parseTeam(text){
    var q=wordsToNums(norm(text));
    if(!q||q.length<3) return {ok:false};
    var conds=[];
    function push(label,fn){ conds.push({label:label,fn:fn}); }
    var best=matchEntities(q,["league"]);
    if(best.league){var lv=best.league.v;push("الدوري: "+lv,function(p){return p.league===lv;});}
    var countries={"مصر":"مصر","مصري":"مصر","السعوديه":"السعودية","سعودي":"السعودية","انجلترا":"إنجلترا","انجليزي":"إنجلترا",
      "اسبانيا":"إسبانيا","اسباني":"إسبانيا","ايطاليا":"إيطاليا","ايطالي":"إيطاليا","المانيا":"ألمانيا","الماني":"ألمانيا","فرنسا":"فرنسا","فرنساوي":"فرنسا","فرنسي":"فرنسا"};
    if(!best.league){
      Object.keys(countries).forEach(function(k){
        if(occurrences(q,k).length){
          var cv=countries[k];
          if(!conds.some(function(c){return c.label==="البلد: "+cv;}))
            push("البلد: "+cv,function(p){return p.country===cv;});
        }
      });
    }
    colorConds(q,push,"colors","لون القميص: ");
    if(/مخطط/.test(q)) push("القميص مخطط",function(p){return /^مخطط/.test(p.pattern);});
    else if(/ساده/.test(q)) push("القميص سادة",function(p){return p.pattern==="سادة";});
    var mF=q.match(/(?:اتاسس|تاسس|founded)[^\d]{0,14}(\d{4})/)||q.match(/(?:قبل|بعد)\s*(\d{4})/);
    if(mF){
      var y=parseInt(mF[1],10);
      if(/قبل/.test(q)) push("اتأسس قبل "+y,function(p){return p.founded<y;});
      else if(/بعد/.test(q)) push("اتأسس بعد "+y,function(p){return p.founded>y;});
      else push("اتأسس سنة "+y,function(p){return p.founded===y;});
    } else if(/قديم|عريق/.test(q)) push("فريق قديم (قبل ١٩٥٠)",function(p){return p.founded<1950;});
    var mC=q.match(/ملعب[^\d]{0,16}(\d{2,3})/)||q.match(/(\d{2,3})\s*الف/);
    if(mC&&/ملعب|سعه|الف/.test(q)){
      var cap=parseInt(mC[1],10)*1000;
      if(/اقل|اصغر|تحت/.test(q)) push("سعة الملعب < "+cap,function(p){return p.capacity<cap;});
      else push("سعة الملعب > "+cap,function(p){return p.capacity>cap;});
    }
    if(/عاصمه/.test(q)) push("من العاصمة",function(p){return !!p.capital;});
    if(/دوري ابطال|ابطال اوروبا|ابطال افريقيا|ابطال اسيا|بطوله قاريه|لقب قاري/.test(q))
      push("فاز بدوري أبطال قارته",function(p){return !!p.continental;});
    if(/كسب الدوري|فاز بالدوري|خد الدوري|بطل الدوري|لقب دوري/.test(q))
      push("فاز بالدوري قبل كده",function(p){return p.leagueTitles>0;});
    return finish(conds,q);
  }

  function parseNation(text){
    var q=wordsToNums(norm(text));
    if(!q||q.length<3) return {ok:false};
    var conds=[];
    function push(label,fn){ conds.push({label:label,fn:fn}); }
    if(/عربي|عربيه|لغته عربيه|بيتكلم عربي/.test(q)) push("منتخب عربي",function(p){return !!p.arab;});
    var confs={"افريقيا":"أفريقيا","افريقي":"أفريقيا","اسيا":"آسيا","اسيوي":"آسيا","اوروبا":"أوروبا","اوروبي":"أوروبا",
      "امريكا الجنوبيه":"أمريكا الجنوبية","لاتيني":"أمريكا الجنوبية","امريكا الشماليه":"أمريكا الشمالية","اوقيانوسيا":"أوقيانوسيا"};
    Object.keys(confs).forEach(function(k){
      if(occurrences(q,k).length){
        var cv=confs[k];
        if(!conds.some(function(c){return c.label==="القارة: "+cv;}))
          push("القارة: "+cv,function(p){return p.confed===cv;});
      }
    });
    if(/كاس العالم|مونديال/.test(q)){
      if(/اخر|2022|تاهل|اتاهل|شارك/.test(q)) push("تأهل لمونديال ٢٠٢٢",function(p){return !!p.lastWC;});
      else push("فاز بكأس العالم",function(p){return p.wcTitles>0;});
    }
    if(/امم افريقيا|بطوله افريقيا|كاس افريقيا/.test(q))
      push("فاز بأمم أفريقيا",function(p){return p.confed==="أفريقيا"&&p.confedTitles>0;});
    else if(/امم اسيا|كاس اسيا/.test(q))
      push("فاز بكأس آسيا",function(p){return p.confed==="آسيا"&&p.confedTitles>0;});
    else if(/يورو|امم اوروبا|بطوله اوروبا/.test(q))
      push("فاز باليورو",function(p){return p.confed==="أوروبا"&&p.confedTitles>0;});
    else if(/كوبا/.test(q))
      push("فاز بكوبا أمريكا",function(p){return p.confed==="أمريكا الجنوبية"&&p.confedTitles>0;});
    else if(/بطوله قارته|بطوله القاره|لقب قاري/.test(q))
      push("فاز ببطولة قارته",function(p){return p.confedTitles>0;});
    if(/علم/.test(q)) colorConds(q,push,"flagColors","لون في العلم: ");
    if(/نجمه/.test(q)) push("في علمه نجمة",function(p){return !!p.flagStar;});
    if(/هلال/.test(q)) push("في علمه هلال",function(p){return !!p.flagCrescent;});
    return finish(conds,q);
  }

  function parse(text,kind){
    if(kind==="team") return parseTeam(text);
    if(kind==="nation") return parseNation(text);
    return parsePlayer(text);
  }
  var api={parse:parse,norm:norm};
  if(typeof module!=="undefined"&&module.exports) module.exports=api;
  if(typeof window!=="undefined") window.Parse=api;
})();
