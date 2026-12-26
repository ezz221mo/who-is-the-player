(function(){
  "use strict";
  /* فهم أسئلة نعم/لا بالعربية (فصحى وعامية مصرية) لثلاثة أوضاع: لاعب/فريق/منتخب.
     طبقة مفاهيم: كل خاصية لها مرادفات وصياغات كثيرة (has)، وفوقها تصحيح أخطاء
     إملائية مقيد (fixTypos): كلمة طويلة تُصحَّح فقط لو فيه مرشح وحيد على بُعد
     تعديل واحد من قاموس كلمات المفاهيم، فالمعنى ما يتغيّرش بصمت عند الالتباس. */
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
  var NUMWORDS={"واحد":1,"واحده":1,"اتنين":2,"اثنين":2,"تلات":3,"تلاته":3,"ثلاثه":3,"اربع":4,"اربعه":4,"خمس":5,"خمسه":5,"سته":6,"سبع":7,"سبعه":7,"تمانيه":8,"ثمانيه":8,"تسع":9,"تسعه":9,"عشر":10,"عشره":10,
    "حداشر":11,"اتناشر":12,"تلتاشر":13,"اربعتاشر":14,"خمستاشر":15,"ستاشر":16,"سبعتاشر":17,"تمنتاشر":18,"تسعتاشر":19,
    "عشرين":20,"تلاتين":30,"ثلاثين":30,"اربعين":40,"خمسين":50,"ستين":60,"سبعين":70,"تمانين":80,"ثمانين":80,"تسعين":90,"ميه":100,"مائه":100,"ميتين":200,"مائتين":200};
  function wordsToNums(q){
    return q.split(" ").map(function(w){ var b=w.replace(/^ال/,"");
      if(NUMWORDS[w]!=null) return String(NUMWORDS[w]);
      if(NUMWORDS[b]!=null&&w!==b) return String(NUMWORDS[b]);
      if(w.charAt(0)==="و"&&NUMWORDS[w.slice(1)]!=null) return "و"+NUMWORDS[w.slice(1)];
      return w; }).join(" ");
  }
  function lev(a,b){ /* مسافة تحرير مع تبديل حرفين متجاورين بتكلفة ١ */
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
        if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])
          cur[j]=Math.min(cur[j],prev[j-1]); /* تقريب كافٍ لعتبة <=١ */
      }
      prev=cur.slice();
    }
    return prev[n];
  }
  /* مرادفات وألقاب إضافية فوق entities.js: أندية بألقابها، دوريات بأسمائها
     الشائعة، مراكز بمرادفات عامية، جنسيات وقارات بصياغات بديلة. */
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
    {t:"nat",v:"اليمن",n:["اليمن","يمني","yemen","yemeni"]},
    {t:"nat",v:"موريتانيا",n:["موريتانيا","موريتاني","mauritania"]},
    {t:"nat",v:"الصومال",n:["الصومال","صومالي","somalia","somali"]},
    {t:"nat",v:"الولايات المتحدة",n:["امريكا","الولايات المتحدة الامريكية"]},
    {t:"nat",v:"هولندا",n:["هولاندا"]},
    {t:"nat",v:"كوريا الجنوبية",n:["كوريا"]},
    {t:"nat",v:"ساحل العاج",n:["كوت ديفوار"]},
    {t:"nat",v:"التشيك",n:["تشيكيا"]},
    {t:"pos",v:"مهاجم",n:["هجوم","مهاجم صريح","راس حربه","راس الحربه","هداف","قناص","سترايكر","فرود","سنتر فرود","مهاجم تاني"]},
    {t:"pos",v:"حارس مرمى",n:["جول كيبر","حارس المرمى","goal keeper","كيبر","جون"]},
    {t:"pos",v:"وسط",n:["خط وسط","خط الوسط","لاعب وسط","ارتكاز","محور","نص ملعب","نص الملعب","وسط ملعب","لاعب ارتكاز","ديفندر","نص"]},
    {t:"pos",v:"مدافع",n:["قلب دفاع","سنتر باك","دفاع","مدافع صريح","ليبرو"]},
    {t:"pos",v:"ظهير",n:["باك يمين","باك شمال","ظهير ايمن","ظهير ايسر","باك ايمن","باك ايسر","باك"]},
    {t:"pos",v:"جناح",n:["وينج","وينجر","جناح ايمن","جناح ايسر","وينجر ايمن","وينجر ايسر"]},
    {t:"pos",v:"صانع ألعاب",n:["صانع لعب","بلاي ميكر","بلايميكر"]},
    {t:"club",v:"الأهلي",n:["اهلاوي","أهلاوي","نادي القرن","المارد الاحمر"]},
    {t:"club",v:"الزمالك",n:["زملكاوي","القلعه البيضا","الفارس الابيض"]},
    {t:"club",v:"الهلال",n:["هلالي","الزعيم"]},
    {t:"club",v:"النصر",n:["نصراوي","العالمي"]},
    {t:"club",v:"الاتحاد",n:["اتحادي","العميد"]},
    {t:"club",v:"ريال مدريد",n:["الملكي","الريال","الميرينجي","الميرنغي","لوس بلانكوس"]},
    {t:"club",v:"برشلونة",n:["البرسا","البارسا","برسا","البلوغرانا","البلوجرانا","الكتلان"]},
    {t:"club",v:"بايرن ميونخ",n:["البايرن","بايرن","البافاري"]},
    {t:"club",v:"مانشستر سيتي",n:["السيتي","السيتيزنز"]},
    {t:"club",v:"مانشستر يونايتد",n:["اليونايتد","المان يونايتد","الشياطين الحمر"]},
    {t:"club",v:"ليفربول",n:["الريدز","الليفر"]},
    {t:"club",v:"تشيلسي",n:["البلوز"]},
    {t:"club",v:"أرسنال",n:["الجانرز","الجنرز","المدفعجية"]},
    {t:"club",v:"يوفنتوس",n:["اليوفي","السيدة العجوز","البيانكونيري"]},
    {t:"club",v:"ميلان",n:["الروسونيري","الميلان","ايه سي ميلان"]},
    {t:"club",v:"إنتر ميلان",n:["النيراتزوري","الانتر","إنتر"]},
    {t:"club",v:"باريس سان جيرمان",n:["بي اس جي","الباريسي","باريسي"]},
    {t:"club",v:"أتلتيكو مدريد",n:["الروخيبلانكوس","الاتلتيكو","اتلتيكو"]},
    {t:"club",v:"توتنهام",n:["السبيرز","توتنهام هوتسبير"]},
    {t:"club",v:"نيوكاسل",n:["الماكبايز","نيوكاسل يونايتد"]},
    {t:"club",v:"بوروسيا دورتموند",n:["دورتموند","بوروسيا","اسود الفيستفال"]},
    {t:"club",v:"نابولي",n:["البارثينوبي"]},
    {t:"club",v:"روما",n:["الجيالوروسي"]},
    {t:"club",v:"فيورنتينا",n:["الفيولا"]},
    {t:"club",v:"مارسيليا",n:["الاولمبي"]},
    {t:"club",v:"أستون فيلا",n:["الفيلانز"]},
    {t:"club",v:"برايتون",n:["النوارس"]},
    {t:"club",v:"إيفرتون",n:["التوفيز"]},
    {t:"club",v:"نانت",n:["الكناري"]},
    {t:"club",v:"أتلتيك بلباو",n:["بلباو","اسود الباسك"]},
    {t:"league",v:"الدوري السعودي",n:["روشن","دوري روشن السعودي","الدوري السعودي للمحترفين"]},
    {t:"league",v:"الدوري المصري",n:["دوري نايل"]},
    {t:"league",v:"الدوري الإنجليزي",n:["البريميرليج","البريمييرليج","بريميرليج","البريمير ليج","بريمير ليج","الدوري الانجليزي الممتاز"]},
    {t:"league",v:"الدوري الإسباني",n:["لا ليجا","لاليجا","ليجا","لا ليغا","الليغا"]},
    {t:"league",v:"الدوري الإيطالي",n:["كالتشيو","سيريا ا","سيريا","سيري ا"]},
    {t:"league",v:"الدوري الألماني",n:["بوندسليجا","البوندسليغا","بوندسليغا"]},
    {t:"league",v:"الدوري الفرنسي",n:["ليج ان","الليج ان","ليج 1","الليج 1"]},
    {t:"cont",v:"أفريقيا",n:["افريقي","أفريقي","القارة السمراء","قارة افريقيا"]},
    {t:"cont",v:"آسيا",n:["اسيوي","آسيوي","القارة الصفراء","قارة اسيا"]},
    {t:"cont",v:"أوروبا",n:["اوروبي","أوروبي","قارة اوروبا"]},
    {t:"cont",v:"أمريكا الجنوبية",n:["لاتيني","امريكا اللاتينيه","قارة امريكا الجنوبية"]},
    {t:"cont",v:"أمريكا الشمالية",n:["شمال امريكا","قارة امريكا الشمالية"]},
    {t:"cont",v:"أوقيانوسيا",n:["اوقيانوسي"]}
  ];
  var ENT=null;
  function entities(){
    if(ENT) return ENT;
    ENT=(window.ENTITIES||[]).concat(EXTRA).map(function(e){
      return {t:e.t,v:e.v,names:e.n.map(norm).filter(function(x){return x.length>=3;})};
    });
    return ENT;
  }
  /* ظهور عبارة بحدود كلمات، مع قبول حرف جر/عطف ملتصق قبلها (بليفربول،
     والريال، بالكرة) ولاحقة نسبة/ضمير بعدها (مصريين، قميصه، علمها). */
  function occurrences(q,nm){
    var out=[],i=q.indexOf(nm);
    while(i>=0){
      var j=i+nm.length;
      var beforeOk=i===0||/\s/.test(q[i-1])||
        (/[وفبلك]/.test(q[i-1])&&(i-1===0||/\s/.test(q[i-2])));
      var afterOk=j>=q.length||/\s/.test(q[j])||
        /^(يه|ين|تها|تهم|تنا|ته|ها|هم|نا|ي|ه|ك)(\s|$)/.test(q.slice(j));
      if(beforeOk&&afterOk) out.push({start:i,end:j});
      i=q.indexOf(nm,i+1);
    }
    return out;
  }
  /* طبقة المفاهيم: هل أي صياغة من صياغات المفهوم موجودة في السؤال؟ */
  function has(q,phrases){
    for(var i=0;i<phrases.length;i++){
      var p=norm(phrases[i]);
      if(!p) continue;
      /* الصياغة بـ«ال» وبدونها على أول كلمة: عاصمة/العاصمة، ملعب/الملعب */
      var variants=[p];
      if(p.indexOf("ال")===0) variants.push(p.slice(2));
      else variants.push("ال"+p);
      for(var v=0;v<variants.length;v++)
        if(variants[v].length>=3&&occurrences(q,variants[v]).length) return true;
    }
    return false;
  }
  /* قاموس كلمات المفاهيم الطويلة لتصحيح الأخطاء الإملائية الشائعة:
     الدهبيه←الذهبيه، العالام←العالم، المونديل←المونديال، الذهبيا←الذهبيه.
     التصحيح فقط عند مرشح وحيد بمسافة <=١، والكلمات المعروفة (كيانات أو
     كلمات صحيحة قريبة الشكل مثل الدولي/الاعتدال) لا تُمسّ. */
  var KEYWORDS=["الذهبيه","ذهبيه","الكره","المونديال","مونديال","العالم","البطوله","بطوله",
    "الاعتزال","معتزل","مهاجم","مدافع","سترايكر","وينجر","البريميرليج","الكالتشيو","كالتشيو",
    "البوندسليجا","بوندسليجا","تشامبيونز","القميص","قميصه","الملعب","ملعبه","العاصمه","عاصمه",
    "التاسيس","تاسيس","البشره","بشرته","افريقيا","اوروبا","امريكا","خليجي","الكونكاكاف","اليورو",
    "الكوبا","النجمه","الهلال","المقلم","المخطط","نصفين","اكمام","ابطال","قارته"];
  var KEYSET={},KNOWN=null,DICT=null;
  KEYWORDS.forEach(function(k){KEYSET[k]=1;});
  function bank(){ return window.QUESTION_BANK||[]; }
  function knownWords(){
    if(KNOWN) return KNOWN;
    KNOWN={"الدولي":1,"الاعتدال":1,"العالمي":1};
    entities().forEach(function(e){
      e.names.forEach(function(nm){
        nm.split(" ").forEach(function(w){KNOWN[w]=1;});
      });
    });
    bank().forEach(function(m){
      m.texts.forEach(function(t){
        norm(t).split(" ").forEach(function(w){ if(w) KNOWN[w]=1; });
      });
    });
    /* أسماء ومدن وملاعب البيانات وكلمات أسئلة شائعة: صحيحة، لا تُصحَّح أبدًا
       (القاهرة ليست القارة، ومولود ليست موجود) */
    ["مولود","مواليد","مدينة","جمهور","جمهوره","نشيد","نشيده","بيحب","يحب","صحيح",
     "نهائي","نصف","ربع","وصل","شارك","تأهل","اتأهل","لعب","سنة","عام","مرات","مرة",
     "لندني","قاهري","اسكندراني","جداوي","أهلاوي","زملكاوي","هلالي","نصراوي","اتحادي"]
      .forEach(function(w){ KNOWN[norm(w)]=1; });
    [window.PLAYERS,window.TEAMS,window.NATIONS].forEach(function(list){
      (list||[]).forEach(function(x){
        [x.ar,x.en,x.city,x.stadium,x.nickname].forEach(function(v){
          if(v) norm(v).split(" ").forEach(function(w){ if(w) KNOWN[w]=1; });
        });
      });
    });
    return KNOWN;
  }
  function dictWords(){
    if(DICT) return DICT;
    var set={};
    KEYWORDS.forEach(function(k){set[k]=1;});
    Object.keys(knownWords()).forEach(function(w){ if(w.length>=4) set[w]=1; });
    DICT=Object.keys(set);
    return DICT;
  }
  /* تصحيح حرف أو حرفين: الكلمات الطويلة (٧+) تتحمل تعديلين، والأقصر تعديلًا
     واحدًا، وبشرط مرشح وحيد عند أقل مسافة — التعادل يعني لا تصحيح،
     فلا يتغير المعنى بصمت. الكلمات المعروفة الصحيحة لا تُمسّ أبدًا. */
  function correctWord(w){
    var limit=w.length>=7?2:1,best=9,cands=[];
    dictWords().forEach(function(k){
      if(Math.abs(k.length-w.length)>limit) return;
      var d=lev(w,k);
      if(d<best){ best=d; cands=[k]; }
      else if(d===best) cands.push(k);
    });
    return (best<=limit&&cands.length===1)?cands[0]:w;
  }
  function fixTypos(q){
    var known=knownWords();
    return q.split(" ").map(function(w){
      if(w.length<5||known[w]||KEYSET[w]||/^\d+$/.test(w)) return w;
      var fixed=correctWord(w);
      if(fixed!==w) return fixed;
      var m=w.match(/^(وال|بال|فال|كال|لل|و|ف|ب|ل|ك)(.+)$/);
      if(m&&m[2].length>=5&&!known[m[2]]&&!KEYSET[m[2]]){
        var c2=correctWord(m[2]);
        if(c2!==m[2]) return m[1]+c2;
      }
      return w;
    }).join(" ");
  }
  function prep(text){ return fixTypos(wordsToNums(norm(text))); }
  /* أفعال الفوز بتصريفاتها العامية والفصحى */
  var WIN=["فاز","كسب","حقق","احرز","توج","خد","اخد","اخذ","رفع","حصل على","نال","ظفر",
    "كسبان","فايز","متوج","بطل","ابطال","معاه","عنده","كسبش","فازش","خدش","اخدش"];
  function hasWin(q){ return has(q,WIN); }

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
    var taken=[],best={all:{}};
    hits.forEach(function(h){
      for(var i=0;i<taken.length;i++){
        if(h.start<taken[i].end && h.end>taken[i].start) return;
      }
      taken.push(h);
      if(!best[h.t]) best[h.t]=h;
      if(!best.all[h.t]) best.all[h.t]=[];
      if(!best.all[h.t].some(function(x){return x.v===h.v;})) best.all[h.t].push(h);
    });
    var chars=q.split("");
    taken.forEach(function(h){ for(var i=h.start;i<h.end;i++) chars[i]=" "; });
    var rest=chars.join("").replace(/\s+/g," ").trim();
    var words=rest?rest.split(" "):[];
    types.forEach(function(t){
      if(best[t]) return;
      var scored=[];
      var known=knownWords();
      entities().forEach(function(e){
        if(e.t!==t) return;
        var bd=9,bl=0;
        e.names.forEach(function(nm){
          if(nm.indexOf(" ")>=0||nm.length<5) return;
          words.forEach(function(w){
            if(w.length<5||KEYSET[w]||known[w]) return; /* كلمات معروفة ليست أسماء مشوّهة */
            var d=lev(w,nm);
            if(d<bd){ bd=d; bl=nm.length; }
          });
        });
        var limit=bl>=7?2:1;
        if(bd<=limit) scored.push({v:e.v,d:bd});
      });
      scored.sort(function(a,b){return a.d-b.d;});
      /* أفضل مرشح وحيد فقط: التعادل بين كيانين يعني لا تخمين */
      if(scored.length&&(!scored[1]||scored[1].d>scored[0].d)){
        best[t]={t:t,v:scored[0].v,fuzzy:true}; best.all[t]=[best[t]];
      }
    });
    return best;
  }
  var NEG=/(^|\s)(مش|مو|ليس|ليست|غير|مفيش|ماهوش|لم|لن|لا)(\s|$)/;
  function finish(conds,q){
    if(!conds.length) return {ok:false};
    /* عبارات نفيها داخلي في الشرط نفسه أو ليست نفيًا أصلًا */
    var qn=q.replace(/لا ليجا|لا ليغا|من غير|بدون|بلا |لا يزال|لا زال|ما اعتزلش|ماعتزلش|معندوش|ما عندوش|مفيش شعر|مفيش لحيه|مفيش دقن/g," ");
    var isOr=/(^|\s)(او|ولا|ام)(\s|$)/.test(qn) && conds.length>1;
    var neg=NEG.test(qn)||/(^|\s)ما\s+\S+ش(\s|$)/.test(qn)||
      /(^|\s)ما\S{3,}ش(\s|$)/.test(qn)||/(^|\s)(عمره|عمرها) ما(\s|$)/.test(qn);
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
  function cmpIn(s){
    if(/على الاقل|فما فوق|او اكتر|او اكثر/.test(s)) return ">=";
    if(/على الاكثر|فما تحت|او اقل/.test(s)) return "<=";
    if(/اقل|اصغر|اقصر|تحت|دون|under|less|below/.test(s)) return "<";
    if(/اكبر|اطول|فوق|اكثر|اكتر|عدي|عدا|تخطي|فاق|ازيد|over|more|above/.test(s)) return ">";
    return "=";
  }
  function cmp(q){ return cmpIn(q); }
  function cmpMatch(q,m){ /* المقارنة داخل العبارة أو قبلها مباشرة، حتى لا تختلط في المركّب */
    var op=cmpIn(m[0]);
    if(op!=="=") return op;
    var idx=q.indexOf(m[0]);
    var seg=q.slice(Math.max(0,idx-16),idx);
    var cut=seg.search(/\d[^\d]*$/);
    if(cut>=0) seg=seg.slice(cut+1);
    return cmpIn(seg);
  }
  function applyCmp(op,a,b){
    return op==="<"?a<b:op===">"?a>b:op===">="?a>=b:op==="<="?a<=b:a===b;
  }
  function pusher(conds){
    return function(label,fn){
      if(conds.some(function(c){return c.label===label;})) return;
      conds.push({label:label,fn:fn});
    };
  }

  /* ---------- قاعدة الأسئلة المحلية (question-bank.js) ---------- */
  var BANK_INDEX=null;
  function bankKey(q){ return q.replace(/^هل\s+/,""); }
  function bankIndex(){
    if(BANK_INDEX) return BANK_INDEX;
    BANK_INDEX={exact:{},byKind:{player:[],team:[],nation:[]}};
    bank().forEach(function(m){
      m.texts.forEach(function(t){
        var key=bankKey(prep(t));
        BANK_INDEX.exact[m.kind+"|"+key]=m;
        if(BANK_INDEX.byKind[m.kind]) BANK_INDEX.byKind[m.kind].push({m:m,key:key});
      });
    });
    return BANK_INDEX;
  }
  function specTest(spec){
    return function(p){
      var v=p[spec.f];
      switch(spec.op){
        case "eq": return v===spec.v;
        case "in": return spec.vs.indexOf(v)>=0;
        case "has": return (v||[]).indexOf(spec.v)>=0;
        case "cmp": return applyCmp(spec.cmp,v,spec.v);
        case "range": return v>=spec.lo&&v<=spec.hi;
        case "mod": return v%spec.mod===spec.v;
        case "prefix": return String(v||"").indexOf(spec.v)===0;
        case "lenCmp": return applyCmp(spec.cmp,(v||[]).length,spec.v);
        case "all": return spec.parts.every(function(part){return specTest(part)(p);});
      }
      return false;
    };
  }
  function bankResult(m,source){
    var test=specTest(m.spec);
    return {ok:true,labels:[m.label],conds:[{label:m.label,fn:test}],or:false,
      key:"AND:"+m.label,test:test,source:source||"bank"};
  }
  function bankExact(text,kind){
    var q=bankKey(prep(text));
    var m=bankIndex().exact[kind+"|"+q];
    return m?bankResult(m,"bank"):null;
  }
  /* مطابقة تقريبية مع القاعدة عند فشل القواعد: نفس عدد الكلمات، أرقام مطابقة
     تمامًا، وكل كلمة على بُعد تعديل (أو تعديلين للطويلة) وبمجموع <=٣،
     وبشرط معنى وحيد عند أقل مسافة — وإلا يبقى السؤال غير مفهوم محليًا. */
  function bankFuzzy(text,kind){
    var q=bankKey(prep(text)),words=q.split(" ");
    var best=99,bestMeanings={};
    (bankIndex().byKind[kind]||[]).forEach(function(e){
      var tw=e.key.split(" ");
      if(tw.length!==words.length) return;
      var total=0;
      for(var i=0;i<words.length;i++){
        if(words[i]===tw[i]) continue;
        if(/\d/.test(words[i])||/\d/.test(tw[i])){ total=99; break; }
        var limit=Math.max(words[i].length,tw[i].length)>=7?2:
                  Math.max(words[i].length,tw[i].length)>=4?1:0;
        var d=lev(words[i],tw[i]);
        if(d>limit){ total=99; break; }
        total+=d;
        if(total>3) break;
      }
      if(total===0||total>3) return;
      if(total<best){ best=total; bestMeanings={}; bestMeanings[e.m.label]=e.m; }
      else if(total===best) bestMeanings[e.m.label]=e.m;
    });
    var labels=Object.keys(bestMeanings);
    return labels.length===1?bankResult(bestMeanings[labels[0]],"bank-fuzzy"):null;
  }
  function bankStats(){
    var stats={player:0,team:0,nation:0,total:0,meanings:0};
    bank().forEach(function(m){
      stats[m.kind]+=m.texts.length; stats.total+=m.texts.length; stats.meanings++;
    });
    return stats;
  }

  function parsePlayer(text){
    var q=prep(text);
    if(!q||q.length<3) return {ok:false};
    var conds=[],push=pusher(conds);
    /* الكرة الذهبية بأي صياغة: فاز/كسب/خد/معاه + الكرة الذهبية/بالون دور */
    if(has(q,["الكرة الذهبية","كرة ذهبية","الذهبية","ذهبية","بالون دور","ballon dor","ballon",
        "افضل لاعب في العالم","احسن لاعب في العالم","جائزة افضل لاعب في العالم"]))
      push("الكرة الذهبية",function(p){return p.ballon===1;});
    if(has(q,["معتزل","اعتزل","الاعتزال","اعلن اعتزاله","بطل كورة","بطل لعب","بطل يلعب",
        "ساب الكورة","خلص كورة","مبطل","retired"]))
      push("معتزل",function(p){return p.retired===true;});
    else if(has(q,["لسه بيلعب","لسا بيلعب","بيلعب حاليا","حاليا بيلعب","لا يزال يلعب","لسه مكمل",
        "ما اعتزلش","ماعتزلش","لسه في الملاعب","بيلعب لحد دلوقتي","لاعب نشط","still play"]))
      push("لسه بيلعب",function(p){return p.retired===false;});
    /* المظهر — «القارة السمراء/الصفراء» ليست لون بشرة */
    var qSkin=q.replace(/القاره (السمرا|الصفرا)/g," ");
    if(has(qSkin,["بشرته داكنة","بشرة داكنة","اسود البشرة","بشرته سودا","لون بشرته اسود"]))
      push("البشرة: داكنة",function(p){return p.skin==="داكنة";});
    else if(has(qSkin,["اسمر","سمرا","بشرته غامقة","لون بشرته غامق","بشرة غامقة","لونه غامق",
        "غامق البشرة","بشرته سمرا","لون بشرته اسمر"]))
      push("البشرة: سمراء/داكنة",function(p){return p.skin==="سمراء"||p.skin==="داكنة";});
    else if(has(qSkin,["قمحي","بشرته قمحية","بشرة قمحية","لونه قمحي","خمري","بشرته خمرية"]))
      push("البشرة: قمحية",function(p){return p.skin==="قمحية";});
    else if(has(qSkin,["بشرته فاتحة","بشرة فاتحة","ابيض البشرة","لونه ابيض","بشرته بيضا",
        "بشرته بيضة","ابيضاني"]))
      push("البشرة: فاتحة",function(p){return p.skin==="فاتحة";});
    if(has(q,["اصلع","صلعة","اقرع","من غير شعر","مفيش شعر","شعره واقع","راسه صلعا"]))
      push("الشعر: أصلع",function(p){return p.hair==="أصلع";});
    else if(has(q,["اشقر","شقرا","شعره اشقر","شعره اصفر","شعر اشقر","شعره دهبي","شعره ذهبي"]))
      push("الشعر: أشقر",function(p){return p.hair==="أشقر";});
    else if(has(q,["شعره احمر","احمر الشعر","شعر احمر"]))
      push("الشعر: أحمر",function(p){return p.hair==="أحمر";});
    else if(has(q,["شعره ابيض","شعره رمادي","شايب","شعره شايب","شعر ابيض","شعر رمادي"]))
      push("الشعر: رمادي",function(p){return p.hair==="رمادي";});
    else if(has(q,["شعره اسود","اسود الشعر","شعر اسود"]))
      push("الشعر: أسود",function(p){return p.hair==="أسود";});
    else if(has(q,["شعره بني","بني الشعر","شعر بني"]))
      push("الشعر: بني",function(p){return p.hair==="بني";});
    if(has(q,["من غير لحية","من غير دقن","بدون لحية","بدون دقن","بلا لحية","حليق",
        "معندوش لحية","معندوش دقن","ما عندوش لحية","ما عندوش دقن","مفيش لحية","مفيش دقن"]))
      push("من غير لحية",function(p){return !p.beard;});
    else if(has(q,["لحية","دقن","ملتحي","بدقن","بلحية","لحيته","دقنه","مربي دقن","مربي لحية"]))
      push("عنده لحية",function(p){return !!p.beard;});
    /* الطول — «شعره طويل/دقنه طويلة» ليست طول قامة */
    var qH=q.replace(/(شعره|شعر|دقنه|لحيته)\s+(طويله|طويل|قصيره|قصير)/g," ");
    var mH=q.match(/(?:طوله|طول|height)[^\d]{0,14}(\d{3})/)||q.match(/(\d{3})\s*(?:سم|cm)/);
    var hVal=null;
    if(mH) hVal=parseInt(mH[1],10);
    else{
      var mM=q.match(/(?:طوله|طول)\s*متر\s*و?\s*(\d{2})/)||q.match(/(?:طوله|طول)\s*1\s+(\d{2})/);
      if(mM){ mH=mM; hVal=100+parseInt(mM[1],10); }
    }
    if(hVal!=null){
      var opH=cmpMatch(q,mH);
      push("الطول "+opH+" "+hVal+" سم",(function(h,op){return function(p){return applyCmp(op,p.height,h);};})(hVal,opH));
    } else if(has(qH,["طويل القامة","فارع الطول","عملاق","طوله كبير","طويل"]))
      push("طويل (١٨٦ سم فأكثر)",function(p){return p.height>=186;});
    else if(has(qH,["قصير القامة","قصير"]))
      push("قصير (١٧٢ سم فأقل)",function(p){return p.height<=172;});
    else if(has(qH,["متوسط الطول","طوله متوسط"]))
      push("متوسط الطول (١٧٣–١٨٥ سم)",function(p){return p.height>=173&&p.height<=185;});
    /* رقم القميص */
    var mNum=q.match(/(?:رقم|قميص|شيرت|تيشيرت|فانله|number|shirt)[^\d]{0,12}(\d{1,2})/)||
             q.match(/(\d{1,2})[^\d]{0,6}(?:رقم|قميص|شيرت)/)||
             q.match(/(?:لابس|يرتدي)\s+(\d{1,2})(?!\d)/);
    if(mNum){
      var n=parseInt(mNum[1],10),op2=cmpMatch(q,mNum);
      push("رقم القميص "+op2+" "+n,(function(n,op){return function(p){return applyCmp(op,p.shirt,n);};})(n,op2));
    } else if(has(q,["رقمه فردي","رقم فردي"]))
      push("رقم قميصه فردي",function(p){return p.shirt%2===1;});
    else if(has(q,["رقمه زوجي","رقم زوجي"]))
      push("رقم قميصه زوجي",function(p){return p.shirt%2===0;});
    else if(has(q,["رقمه صغير","رقم صغير"]))
      push("رقم قميصه صغير (١١ فأقل)",function(p){return p.shirt<=11;});
    else if(has(q,["رقمه كبير","رقم كبير"]))
      push("رقم قميصه كبير (٢٠ فأكثر)",function(p){return p.shirt>=20;});
    /* العمر: عقود، سنة ميلاد، أرقام، صياغات عامية */
    var decades={"العشرينات":20,"التلاتينات":30,"الثلاثينات":30,"الاربعينات":40,"الخمسينات":50,"الستينات":60};
    var decFound=false;
    Object.keys(decades).forEach(function(d){
      var idx=q.indexOf(d);
      if(idx<0) return;
      decFound=true;
      var base=decades[d],before=q.slice(Math.max(0,idx-16),idx);
      var lo=base,hi=base+9,lab="العمر في "+d;
      if(/اول|اوايل|بدايه/.test(before)){ hi=base+4; lab="العمر في أول "+d; }
      else if(/اواخر|اخر|نهايه/.test(before)){ lo=base+5; lab="العمر في أواخر "+d; }
      else if(/منتصف|نص/.test(before)){ lo=base+4; hi=base+6; lab="العمر في منتصف "+d; }
      push(lab+" ("+lo+"–"+hi+")",(function(lo,hi){return function(p){return p.age>=lo&&p.age<=hi;};})(lo,hi));
    });
    if(!decFound){
      var decAdj=[["عشريني",20],["عشرينيه",20],["تلاتيني",30],["ثلاثيني",30],["اربعيني",40]];
      for(var di=0;di<decAdj.length;di++){
        if(has(q,[decAdj[di][0]])){
          var db=decAdj[di][1];
          push("العمر في "+(db===20?"العشرينات":db===30?"التلاتينات":"الأربعينات")+" ("+db+"–"+(db+9)+")",
            (function(db){return function(p){return p.age>=db&&p.age<=db+9;};})(db));
          decFound=true; break;
        }
      }
    }
    var mBorn=q.match(/(?:مولود|مواليد|اتولد)\s*(?:سنه\s*)?(\d{4})/);
    var mAge=q.match(/(?:عمره|عمر|سنه|سن|age)[^\d]{0,12}(\d{1,2})/)||
             q.match(/عنده\s+(\d{1,2})\s+سنه/)||
             q.match(/(\d{1,2})[^\d]{0,6}(?:سنه|سنوات|years|عام)/);
    if(mBorn){
      var by=parseInt(mBorn[1],10),approx=2026-by;
      push("مولود سنة "+by+" (عمره حوالي "+approx+")",
        (function(a){return function(p){return Math.abs(p.age-a)<=1;};})(approx));
    } else if(mAge){
      var a=parseInt(mAge[1],10),op3=cmpMatch(q,mAge);
      push("العمر "+op3+" "+a,(function(a,op){return function(p){return applyCmp(op,p.age,a);};})(a,op3));
    } else if(!decFound){
      var mBare=q.match(/(?:اكبر|اصغر|فوق|تحت|عدي|عدا|تخطي|فاق)\s+(?:من\s+)?(\d{1,2})(?!\d)/);
      if(mBare&&!mNum&&parseInt(mBare[1],10)>=15&&!/رقم|قميص|طول/.test(q)){
        var ba=parseInt(mBare[1],10),bop=cmpMatch(q,mBare);
        push("العمر "+bop+" "+ba,(function(a,op){return function(p){return applyCmp(op,p.age,a);};})(ba,bop));
      } else if(has(q,["كبير في السن","كبر في السن","عجوز","سنه كبير","عمره كبير"]))
        push("كبير في السن (٣٨ فأكثر)",function(p){return p.age>=38;});
      else if(has(q,["صغير في السن","صغير السن","سنه صغير","عمره صغير","لسه صغير","ناشئ","شاب صغير"]))
        push("صغير في السن (٢٣ فأقل)",function(p){return p.age<=23;});
    }
    var best=matchEntities(q,["club","league","nat","cont","pos"]);
    [["club","النادي: ","club"],["league","الدوري: ","league"],["nat","الجنسية: ","nat"],
     ["cont","القارة: ","cont"],["pos","المركز: ","pos"]].forEach(function(spec){
      (best.all[spec[0]]||[]).forEach(function(h){
        var v=h.v,field=spec[2];
        push(spec[1]+v,function(p){return p[field]===v;});
      });
    });
    return finish(conds,q);
  }

  var COLORS=["أحمر","أزرق","أبيض","أسود","أخضر","أصفر","برتقالي","بنفسجي","سماوي","وردي","ذهبي","عنابي","رمادي","بني"];
  var COLOR_VAR={"أحمر":["حمرا"],"أزرق":["زرقا"],"أبيض":["بيضا"],"أسود":["سودا"],
    "أخضر":["خضرا"],"أصفر":["صفرا"],"بنفسجي":["موف"],"وردي":["بينك","بمبي"],
    "ذهبي":["دهبي","ذهبية","دهبية"],"رمادي":["رصاصي"],"سماوي":["سماوية"],"عنابي":["عنابية"]};
  function colorConds(q,push,field,labelPrefix){
    COLORS.forEach(function(c){
      var variants=[c].concat(COLOR_VAR[c]||[]);
      if(has(q,variants))
        push(labelPrefix+c,(function(c){return function(p){return (p[field]||[]).indexOf(c)>=0;};})(c));
    });
  }
  function parseTeam(text){
    var q=prep(text);
    if(!q||q.length<3) return {ok:false};
    var conds=[],push=pusher(conds);
    var best=matchEntities(q,["league"]);
    (best.all.league||[]).forEach(function(h){
      var lv=h.v;push("الدوري: "+lv,function(p){return p.league===lv;});
    });
    /* البلد يُفحص خارج عبارة الدوري حتى لا يولّد «الدوري السعودي» بلدًا،
       لكن «فريق سعودي في الدوري المصري» يظل مركّبًا صحيحًا */
    var qNoLeague=q;
    if(best.league&&best.league.start!=null){
      var ch=q.split("");
      for(var ci=best.league.start;ci<best.league.end;ci++) ch[ci]=" ";
      qNoLeague=ch.join("");
    }
    var countries={"مصر":"مصر","مصري":"مصر","السعوديه":"السعودية","سعودي":"السعودية","انجلترا":"إنجلترا","انجليزي":"إنجلترا",
      "اسبانيا":"إسبانيا","اسباني":"إسبانيا","ايطاليا":"إيطاليا","ايطالي":"إيطاليا","المانيا":"ألمانيا","الماني":"ألمانيا",
      "فرنسا":"فرنسا","فرنساوي":"فرنسا","فرنسي":"فرنسا","موناكو":"موناكو"};
    var countryVal=null;
    Object.keys(countries).forEach(function(k){
      if(occurrences(qNoLeague,k).length){
        var cv=countries[k]; countryVal=cv;
        push("البلد: "+cv,(function(cv){return function(p){return p.country===cv;};})(cv));
      }
    });
    /* المدينة من بيانات الفرق نفسها، وبصياغة صريحة فقط (من/في/مدينة + اسمها)
       حتى لا تلتبس أسماء مثل «الخبر» أو «الرس» بمعانٍ أخرى */
    var cities=[];
    (window.TEAMS||[]).forEach(function(t){ if(cities.indexOf(t.city)<0) cities.push(t.city); });
    cities.sort(function(x,y){return y.length-x.length;});
    cities.forEach(function(city){
      if(city===countryVal) return;
      if(has(q,["من "+city,"في "+city,"مدينة "+city,"مقر "+city,"مقره "+city]))
        push("المدينة: "+city,(function(city){return function(p){return p.city===city;};})(city));
    });
    var demonyms={"لندني":"لندن","قاهري":"القاهرة","اسكندراني":"الإسكندرية","جداوي":"جدة"};
    Object.keys(demonyms).forEach(function(d){
      if(has(q,[d])){
        var dv=demonyms[d];
        push("المدينة: "+dv,(function(dv){return function(p){return p.city===dv;};})(dv));
      }
    });
    colorConds(q,push,"colors","لون القميص: ");
    /* نقشة القميص: كل نوع مستقل حتى تعمل «مخطط أو سادة» */
    var patSpecific=false;
    if(has(q,["مخطط عمودي","خطوط عمودية","خطوط راسية","مقلم عمودي"])){
      patSpecific=true;
      push("القميص مخطط عمودي",function(p){return p.pattern==="مخطط عمودي";});
    }
    if(has(q,["مخطط افقي","خطوط افقية","خطوط عرضية","مقلم افقي"])){
      patSpecific=true;
      push("القميص مخطط أفقي",function(p){return p.pattern==="مخطط أفقي";});
    }
    if(!patSpecific&&has(q,["مخطط","مقلم","خطوط","فيه خطوط","عليه خطوط"]))
      push("القميص مخطط",function(p){return /^مخطط/.test(p.pattern);});
    if(has(q,["نصفين","نصين","مقسوم نصين","نص ونص","نصف ونصف"]))
      push("القميص نصفين",function(p){return p.pattern==="نصفين";});
    if(has(q,["اكمام مختلفة","كم مختلف","اكمامه مختلفة","اكمام لون تاني","كم لون تاني"]))
      push("أكمام القميص مختلفة",function(p){return p.pattern==="أكمام مختلفة";});
    if(has(q,["سادة","لون واحد","لون 1","من غير خطوط","موحد اللون"]))
      push("القميص سادة",function(p){return p.pattern==="سادة";});
    /* التأسيس والعمر */
    var mF=q.match(/(?:اتاسس|تاسس|انشي|founded|تاسيسه)[^\d]{0,14}(\d{4})/)||
           q.match(/(?:قبل|بعد|اقدم من|احدث من|اجدد من)\s*(?:سنه\s*|عام\s*)?(\d{4})/);
    var mAgeT=q.match(/(?:اكتر|اكثر|فوق|اقل|تحت)\s+من\s+(\d{1,3})\s+سنه/)||
              q.match(/(?:عمره|عمر النادي|بقاله)[^\d]{0,12}(\d{1,3})(?:\s+سنه)?/);
    if(mF){
      var y=parseInt(mF[1],10);
      if(/قبل|اقدم/.test(q)) push("اتأسس قبل "+y,function(p){return p.founded<y;});
      else if(/بعد|احدث|اجدد/.test(q)) push("اتأسس بعد "+y,function(p){return p.founded>y;});
      else push("اتأسس سنة "+y,function(p){return p.founded===y;});
    } else if(mAgeT&&/سنه|عمر|بقاله/.test(q)){
      var yrs=parseInt(mAgeT[1],10),cut=2026-yrs;
      if(/اقل|تحت/.test(mAgeT[0]))
        push("عمره أقل من "+yrs+" سنة (اتأسس بعد "+cut+")",function(p){return p.founded>cut;});
      else if(/اكتر|اكثر|فوق/.test(mAgeT[0]))
        push("عمره أكتر من "+yrs+" سنة (اتأسس قبل "+cut+")",function(p){return p.founded<cut;});
      else
        push("عمره حوالي "+yrs+" سنة",function(p){return Math.abs(p.founded-cut)<=1;});
    } else if(has(q,["القرن التاسع 10","القرن 19","القرن ال19"]))
      push("اتأسس في القرن الـ١٩ (قبل ١٩٠٠)",function(p){return p.founded<1900;});
    else if(has(q,["القرن 20","القرن ال20"]))
      push("اتأسس في القرن الـ٢٠ (١٩٠٠–١٩٩٩)",function(p){return p.founded>=1900&&p.founded<=1999;});
    else if(has(q,["القرن 21","القرن ال21","القرن الحادي و20"]))
      push("اتأسس في القرن الـ٢١ (٢٠٠٠ فأحدث)",function(p){return p.founded>=2000;});
    else if(has(q,["قديم اوي","قديم جدا","عريق جدا"]))
      push("فريق قديم أوي (قبل ١٩٢٠)",function(p){return p.founded<1920;});
    else if(has(q,["قديم","عريق","تاريخي","من زمان"]))
      push("فريق قديم (قبل ١٩٥٠)",function(p){return p.founded<1950;});
    else if(has(q,["جديد","حديث","لسه جديد","اتاسس قريب","نادي حديث"]))
      push("فريق جديد (٢٠٠٠ فأحدث)",function(p){return p.founded>=2000;});
    /* الملعب والسعة */
    var mFull=q.match(/(?:ملعب|استاد|سعه|سعته|بيستوعب|بيشيل|جمهور|متفرج)[^\d]{0,16}(\d{4,6})/);
    var mK=q.match(/(\d{1,3})\s*الف/)||q.match(/(?:ملعب|استاد|سعه)[^\d]{0,16}(\d{2,3})(?!\d)/);
    if(mFull){
      var capF=parseInt(mFull[1],10),opF=cmpMatch(q,mFull);
      push("سعة الملعب "+opF+" "+capF,(function(c,op){return function(p){return applyCmp(op,p.capacity,c);};})(capF,opF));
    } else if(mK&&/ملعب|استاد|سعه|بيستوعب|بيشيل|جمهور|متفرج|الف/.test(q)){
      var cap=parseInt(mK[1],10)*1000,opC=cmpMatch(q,mK);
      if(opC==="=") opC=">";
      push("سعة الملعب "+opC+" "+cap,(function(c,op){return function(p){return applyCmp(op,p.capacity,c);};})(cap,opC));
    } else if(has(q,["ملعب كبير","ملعبه كبير","استاد كبير","ملعب ضخم","ملعبه ضخم","استاد ضخم","ملعب عملاق","ملعبه عملاق","سعته كبيرة","سعته ضخمة"]))
      push("ملعب كبير (٦٠ ألف فأكثر)",function(p){return p.capacity>=60000;});
    else if(has(q,["ملعب صغير","ملعبه صغير","استاد صغير","سعته صغيرة"]))
      push("ملعب صغير (٢٠ ألف فأقل)",function(p){return p.capacity<=20000;});
    else if(has(q,["ملعب متوسط","ملعبه متوسط","استاد متوسط"]))
      push("ملعب متوسط (٢٠–٦٠ ألف)",function(p){return p.capacity>20000&&p.capacity<60000;});
    if(has(q,["بره العاصمة","خارج العاصمة"]))
      push("بره العاصمة",function(p){return !p.capital;});
    else if(has(q,["عاصمة"]))
      push("من العاصمة",function(p){return !!p.capital;});
    /* البطولات */
    if(has(q,["دوري ابطال","دوري الابطال","تشامبيونز","الشامبيونز ليج","ابطال اوروبا","ابطال افريقيا",
        "ابطال اسيا","بطولة قارية","لقب قاري","كاس قارية","بطل افريقيا","بطل اوروبا","بطل اسيا",
        "كسب افريقيا","خد افريقيا"]))
      push("فاز بدوري أبطال قارته",function(p){return !!p.continental;});
    var titlesPushed=false;
    var mTit=q.match(/(?:اكتر|اكثر|فوق)\s+من\s+(\d{1,2})\s*(?:لقب|القاب|بطوله|بطولات)/)||
             q.match(/(\d{1,2})\s*(?:لقب|القاب)\s*(?:دوري)?/);
    if(mTit){
      var tn=parseInt(mTit[1],10),top=/اكتر|اكثر|فوق/.test(mTit[0])?">":"=";
      push("ألقاب الدوري "+top+" "+tn,(function(tn,top){return function(p){return applyCmp(top,p.leagueTitles,tn);};})(tn,top));
      titlesPushed=true;
    } else if(has(q,["القاب كتير","القاب كثيرة","بطولات كتير","نادي بطولات","عنده القاب كتير"])){
      push("ألقاب دوري كتيرة (١٠ فأكثر)",function(p){return p.leagueTitles>=10;});
      titlesPushed=true;
    } else if(has(q,["كسب الدوري","فاز بالدوري","خد الدوري","اخد الدوري","توج بالدوري","حقق الدوري",
        "احرز الدوري","بطل الدوري","لقب دوري","القاب دوري","بطولة دوري","كسبان الدوري","فايز بالدوري",
        "متوج بالدوري","عنده دوري","معاه دوري","كسبش الدوري","فازش بالدوري","خدش الدوري"])){
      push("فاز بالدوري قبل كده",function(p){return p.leagueTitles>0;});
      titlesPushed=true;
    }
    /* «كسب البريميرليج/الليجا» = فاز بذلك الدوري، لا مجرد يلعب فيه */
    if(!titlesPushed&&best.league&&best.league.start!=null&&hasWin(q)){
      var beforeLeague=q.slice(0,best.league.start);
      if(hasWin(beforeLeague))
        push("فاز بالدوري قبل كده",function(p){return p.leagueTitles>0;});
    }
    return finish(conds,q);
  }

  function parseNation(text){
    var q=prep(text);
    if(!q||q.length<3) return {ok:false};
    var conds=[],push=pusher(conds);
    if(has(q,["عربي","عربية","لغته عربية","بيتكلم عربي","دولة عربية","من الدول العربية","منتخب عربي"]))
      push("منتخب عربي",function(p){return !!p.arab;});
    var GULF=["السعودية","قطر","الإمارات","الكويت","عُمان","البحرين"];
    if(has(q,["خليجي","خليجية","من الخليج","دولة خليجية"]))
      push("منتخب خليجي",function(p){return GULF.indexOf(p.ar)>=0;});
    var NORTH=["مصر","المغرب","الجزائر","تونس","ليبيا","موريتانيا"];
    if(has(q,["شمال افريقيا","شمال افريقي"]))
      push("من شمال أفريقيا",function(p){return NORTH.indexOf(p.ar)>=0;});
    var MAGHREB=["المغرب","الجزائر","تونس","ليبيا","موريتانيا"];
    if(has(q,["مغاربي","المغرب العربي","من المغرب العربي"]))
      push("منتخب مغاربي",function(p){return MAGHREB.indexOf(p.ar)>=0;});
    /* القارة تُفحص خارج عبارات البطولات حتى لا تولّد «أمم أفريقيا» شرطين */
    var qConf=q.replace(/امم افريقيا|كاس افريقيا|بطوله افريقيا|امم اسيا|كاس اسيا|بطوله اسيا|امم اوروبا|بطوله اوروبا|كاس اوروبا|كاس اوقيانوسيا|بطوله اوقيانوسيا|شمال افريقيا/g," ");
    var confs=[["أفريقيا",["افريقيا","افريقي","القارة السمراء"]],
      ["آسيا",["اسيا","اسيوي","القارة الصفراء"]],
      ["أوروبا",["اوروبا","اوروبي"]],
      ["أمريكا الجنوبية",["امريكا الجنوبية","لاتيني","امريكا اللاتينيه"]],
      ["أمريكا الشمالية",["امريكا الشمالية","شمال امريكا"]],
      ["أوقيانوسيا",["اوقيانوسيا","اوقيانوسي"]]];
    confs.forEach(function(c){
      if(has(qConf,c[1]))
        push("القارة: "+c[0],(function(cv){return function(p){return p.confed===cv;};})(c[0]));
    });
    /* كأس العالم: فوز أو تأهل/مشاركة، بأي فعل وصياغة */
    var wcConcept=has(q,["كاس العالم","كأس العالم","المونديال","مونديال","بطولة العالم","كاس الدنيا","world cup"]);
    var wcWinPhrase=has(q,["بطل العالم","ابطال العالم","بطل المونديال"]);
    var stage=/نهايي|نصف النهايي|ربع النهايي|دور ال/.test(q);
    if((wcConcept||wcWinPhrase)&&!stage){
      var qualify=has(q,["تاهل","اتاهل","تاهلش","شارك","شاركش","لعب في","لعب","وصل","حضر","كان موجود","موجود في",
        "كان في","اخر مونديال","اخر كاس عالم","مونديال قطر","2022","اخر نسخة","النسخة الاخيرة"]);
      var win=wcWinPhrase||hasWin(q);
      if(qualify&&has(q,["تاهل","اتاهل","شارك","وصل","حضر","كان موجود","موجود في","كان في",
          "اخر مونديال","اخر كاس عالم","مونديال قطر","2022","اخر نسخة","النسخة الاخيرة"])||
         (qualify&&!win))
        push("تأهل لمونديال ٢٠٢٢",function(p){return !!p.lastWC;});
      if(win||!qualify){
        var mCnt=q.match(/(?:اكتر|اكثر|فوق)\s+من\s+(\d{1,2})\s*(?:مره|مرات)/)||
                 q.match(/(\d{1,2})\s+مرات/)||q.match(/مره\s+(1)(?!\d)/);
        if(/اكتر من مرتين|اكثر من مرتين/.test(q))
          push("فاز بكأس العالم > 2 مرات",function(p){return p.wcTitles>2;});
        else if(/اكتر من مره|اكثر من مره/.test(q))
          push("فاز بكأس العالم > 1 مرات",function(p){return p.wcTitles>1;});
        else if(has(q,["مرتين"]))
          push("فاز بكأس العالم مرتين",function(p){return p.wcTitles===2;});
        else if(mCnt){
          var wn=parseInt(mCnt[1],10),wop=/اكتر|اكثر|فوق/.test(mCnt[0])?">":"=";
          push("فاز بكأس العالم "+wop+" "+wn+" مرات",
            (function(wn,wop){return function(p){return applyCmp(wop,p.wcTitles,wn);};})(wn,wop));
        } else
          push("فاز بكأس العالم",function(p){return p.wcTitles>0;});
      }
    }
    /* بطولات قارية — الكأس الذهبية هنا بطولة الكونكاكاف، لا الكرة الذهبية */
    var specific=false;
    function tourney(phrases,confed,label){
      if(has(q,phrases)){
        specific=true;
        push(label,function(p){return p.confed===confed&&p.confedTitles>0;});
      }
    }
    tourney(["امم افريقيا","كاس افريقيا","بطولة افريقيا","كسب الكان","فاز بالكان","خد الكان",
      "بطولة الكان","كاس الكان"],"أفريقيا","فاز بأمم أفريقيا");
    tourney(["كاس اسيا","امم اسيا","بطولة اسيا","كاس الامم الاسيوية"],"آسيا","فاز بكأس آسيا");
    tourney(["يورو","اليورو","امم اوروبا","بطولة اوروبا","كاس اوروبا"],"أوروبا","فاز باليورو");
    tourney(["كوبا امريكا","كوبا"],"أمريكا الجنوبية","فاز بكوبا أمريكا");
    tourney(["الكاس الذهبية","كاس ذهبية","الذهبية","الجولد كاب","gold cup","بطولة الكونكاكاف",
      "كاس الكونكاكاف"],"أمريكا الشمالية","فاز بالكأس الذهبية (كونكاكاف)");
    tourney(["كاس اوقيانوسيا","بطولة اوقيانوسيا","امم اوقيانوسيا"],"أوقيانوسيا","فاز بكأس أوقيانوسيا");
    if(!specific&&has(q,["بطولة قارته","بطولة القارة","لقب قاري","بطل قارته","بطولة قارية","متوج قاريا"]))
      push("فاز ببطولة قارته",function(p){return p.confedTitles>0;});
    /* العلم */
    if(has(q,["علم","علمه","علمها","راية","رايته","رايتها"])) colorConds(q,push,"flagColors","لون في العلم: ");
    if(has(q,["نجمة","نجوم"]))
      push("في علمه نجمة",function(p){return !!p.flagStar;});
    if(has(q,["هلال"]))
      push("في علمه هلال",function(p){return !!p.flagCrescent;});
    return finish(conds,q);
  }

  function parse(text,kind){
    kind=kind||"player";
    var exact=bankExact(text,kind);
    if(exact) return exact;
    var r=kind==="team"?parseTeam(text):kind==="nation"?parseNation(text):parsePlayer(text);
    if(r.ok) return r;
    var fuzzy=bankFuzzy(text,kind);
    return fuzzy||r;
  }
  var api={parse:parse,norm:norm,bankStats:bankStats};
  if(typeof module!=="undefined"&&module.exports) module.exports=api;
  if(typeof window!=="undefined") window.Parse=api;
})();
