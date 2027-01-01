/* تحدي كلمة السر (Password Challenge) — جولتين:
   الجولة ١ (دور اللاعب): اللاعب يحط لاعب في دماغه ويدي هينت كلمة واحدة، والتطبيق يخمّن.
             ٣٠ ثانية لكل هينت، ولو غلط أو الوقت عدى ياخد هينت تاني.
   الجولة ٢ (دور التطبيق): التطبيق يحط لاعب مشهور في دماغه ويدي هينت كلمة واحدة، واللاعب يخمّن.
             ٣٠ ثانية لكل هينت، ولو غلط أو الوقت عدى ياخد هينت تاني، لحد ما يجيبه.
   اللي يجيبها بعدد هينتات أقل هو الفايز.
   الهينت كلمة واحدة بس، وبيوصف اللاعب أو فريقه أو منتخبه أو بلده. */
(function(){
  "use strict";
  var AR="٠١٢٣٤٥٦٧٨٩";
  var TIME=30;
  var MAX_HINTS=20; /* حد التلميحات في الجولة: ٢٠، والجولة ما تنتهيش قبلها */
  function arn(n){ return String(n).split("").map(function(d){ return AR[+d]||d; }).join(""); }
  function $(id){ return document.getElementById(id); }
  function esc(s){ return String(s==null?"":s).replace(/[&<>"']/g,function(c){
    return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }

  var L=window.Lex||{};
  var NAT_ADJ=L.NAT_ADJ||{}, CONT_ADJ=L.CONT_ADJ||{}, LEAGUE_ADJ=L.LEAGUE_ADJ||{},
      CLUB_HINT=L.CLUB_HINT||{}, POS_HINT=L.POS_HINT||{}, SKIN_HINT=L.SKIN_HINT||{},
      norm=L.norm||function(s){ return String(s||"").trim(); };

  var HAIR_HINT={"أسود":"أسود","بني":"بني","أشقر":"أشقر","أحمر":"أحمر","أصلع":"أصلع","رمادي":"رمادي"};

  /* شعر كيرلي/مجعّد — صفة شكل معروفة للاعبين دول، و«كيرلي» هينت
     لازم يطابقها التخمين، فالأصلع/الأقرع ما يطلعش مع هينت كيرلي. */
  var CURLY={"محمد صلاح":1,"فينيسيوس جونيور":1,"لامين يامال":1,"نيكو ويليامز":1};
  function isCurly(p){ return !!CURLY[p.ar]; }
  /* «محلي» في لعبة مصرية يعني مصري أو بيلعب في مصر (الدوري المصري)،
     مش لاعب أجنبي بره مصر. */
  function isLocal(p){ return p.nat==="مصر"||p.league==="الدوري المصري"; }

  /* نجومية اللاعب — بتحدد مين التطبيق يختاره ومين يخمّنه الأول */
  var TIER={"ريال مدريد":5,"برشلونة":5,"مانشستر سيتي":5,"ليفربول":5,"مانشستر يونايتد":5,
    "بايرن ميونخ":5,"ميلان":4,"يوفنتوس":4,"إنتر ميلان":4,"باريس سان جيرمان":4,
    "أرسنال":4,"تشيلسي":4,"الأهلي":4,"الهلال":3,"النصر":3,"الاتحاد":3,"الزمالك":3,
    "أتلتيكو مدريد":3,"روما":3,"نابولي":3,"توتنهام":2,"نيوكاسل":2,"بيراميدز":2};
  function fame(p){ return (p.ballon||0)*10+(TIER[p.club]||1)+(p.retired?0:1); }

  /* سلسلة هينتس اللاعب من العام للخاص — كلها كلمة واحدة */
  function hintsFor(p){
    var out=[], seen={};
    function add(w){
      if(w===undefined||w===null) return;
      w=String(w).trim();
      if(!w||w.indexOf(" ")>0) return;
      var k=norm(w);
      if(seen[k]) return;
      seen[k]=1; out.push(w);
    }
    add(CONT_ADJ[p.cont]);
    add(NAT_ADJ[p.nat]);
    add(LEAGUE_ADJ[p.league]);
    add(CLUB_HINT[p.club]||p.club);
    add(POS_HINT[p.pos]);
    add(SKIN_HINT[p.skin]);
    add(HAIR_HINT[p.hair]);
    if(p.beard) add("ملتحي");
    if(p.retired) add("معتزل"); else add("حالي");
    if(p.ballon) add("ذهبي");
    if(p.height>=188) add("طويل"); else if(p.height<178) add("قصير"); else add("متوسط");
    add(arn(p.shirt));
    add(p.club);
    if(isLocal(p)) add("محلي");
    if(isCurly(p)) add("كيرلي");
    if(p.skin==="سمراء"||p.skin==="داكنة") add("أسمر");
    /* هينتس إضافية في الآخر عشان سلسلة الجولة ٢ توصل لحد ٢٠ */
    if(p.age) add(arn(p.age));
    if(p.height) add(arn(p.height));
    var first=String(p.ar||"").trim().charAt(0);
    if(first) add(first);
    add(arn(String(p.ar||"").replace(/\s+/g,"").length));
    return out.slice(0,MAX_HINTS);
  }

  /* كلمات اللاعب بعد التطبيع — بيها التطبيق يفهم هينتس اللاعب في الجولة ٢ */
  function tokenSet(p){
    var t={};
    hintsFor(p).forEach(function(h){ t[norm(h)]=1; });
    t[norm(p.nat)]=1; if(NAT_ADJ[p.nat]) t[norm(NAT_ADJ[p.nat])]=1;
    t[norm(p.cont)]=1; if(CONT_ADJ[p.cont]) t[norm(CONT_ADJ[p.cont])]=1;
    t[norm(p.league)]=1; if(LEAGUE_ADJ[p.league]) t[norm(LEAGUE_ADJ[p.league])]=1;
    t[norm(p.pos)]=1; if(POS_HINT[p.pos]) t[norm(POS_HINT[p.pos])]=1;
    t[norm(p.club)]=1; if(CLUB_HINT[p.club]) t[norm(CLUB_HINT[p.club])]=1;
    if(SKIN_HINT[p.skin]) t[norm(SKIN_HINT[p.skin])]=1;
    if(HAIR_HINT[p.hair]) t[norm(HAIR_HINT[p.hair])]=1;
    if(p.retired){ t[norm("اعتزل")]=1; t[norm("معتزل")]=1; } else t[norm("حالي")]=1;
    if(p.ballon) t[norm("الكره الذهبيه")]=1;
    if(p.beard){ t[norm("لحيه")]=1; t[norm("دقن")]=1; t[norm("ملتحي")]=1; }
    /* مرادفات ومعاني هينتس اللاعب — كلها شروط إلزامية مع بعض:
       «محلي» = مصري/بيلعب في مصر، «كيرلي/مجعد» = شعر مجعّد (مش أصلع)،
       «أسمر» = بشرة سمراء أو داكنة، «أقرع» = أصلع. */
    if(isLocal(p)){ t[norm("محلي")]=1; t[norm("محلية")]=1; }
    if(isCurly(p)){ t[norm("كيرلي")]=1; t[norm("مجعد")]=1; }
    if(p.skin==="سمراء"||p.skin==="داكنة"){ t[norm("أسمر")]=1; t[norm("سمراء")]=1; }
    if(p.skin==="داكنة") t[norm("داكن")]=1;
    if(p.hair==="أصلع"){ t[norm("أصلع")]=1; t[norm("أقرع")]=1; }
    if(p.height>=188) t[norm("طويل")]=1;
    else if(p.height&&p.height<178) t[norm("قصير")]=1;
    else if(p.height) t[norm("متوسط")]=1;
    return t;
  }

  /* تخمين محلي: نضيّق اللاعبين بالكلمات اللي اتقالت، وبعدين نختار الأشهر
     اللي لسه ما خمناهوش. لو مفيش حد مطابق بنرجع null. */
  /* تطبيع اسم للمقارنة: عربي موحّد + إزالة «ال» من كل كلمة + مسافات */
  function nameKey(name){
    return norm(name).split(" ").filter(Boolean).map(function(w){
      return w.length>3&&w.indexOf("ال")===0?w.slice(2):w;
    }).join(" ");
  }
  function isRepeat(name,previous){
    var k=nameKey(name); if(!k) return true;
    return (previous||[]).some(function(n){ return nameKey(n)===k; });
  }

  var NAME_ALIASES={"مو صلاح":"محمد صلاح","صلاح":"محمد صلاح","mohamed salah":"محمد صلاح","mo salah":"محمد صلاح","salah":"محمد صلاح"};
  function findPlayerByName(pool,name){
    var raw=norm(name), alias=NAME_ALIASES[raw]||NAME_ALIASES[nameKey(name)];
    var key=nameKey(alias||name); if(!key) return null;
    var exact=(pool||[]).filter(function(p){ return nameKey(p.ar)===key||nameKey(p.en)===key; });
    if(exact.length===1) return exact[0];
    var kt=key.split(" ");
    var partial=(pool||[]).filter(function(p){
      return [p.ar,p.en].some(function(n){
        var nt=nameKey(n).split(" ");
        return kt.every(function(w){ return nt.indexOf(w)>=0; }) ||
               nt.every(function(w){ return kt.indexOf(w)>=0; });
      });
    });
    return partial.length===1?partial[0]:null;
  }
  function knownHintTokens(pool,hints){
    var sets=(pool||[]).map(function(p){ return tokenSet(p); }), out=[];
    (hints||[]).forEach(function(h){
      norm(h).split(" ").filter(Boolean).forEach(function(w){
        if(sets.some(function(t){ return !!t[w]; })&&out.indexOf(w)<0) out.push(w);
      });
    });
    return out;
  }
  function validateGuess(pool,name,hints,previousNames){
    var p=findPlayerByName(pool,name);
    if(!p) return {ok:false,reason:"unknown",player:null};
    var banned=(previousNames||[]).map(function(n){ return findPlayerByName(pool,n); }).filter(Boolean);
    if(isRepeat(name,previousNames)||isRepeat(p.ar,previousNames)||isRepeat(p.en,previousNames)||
       banned.some(function(x){ return x.id===p.id; }))
      return {ok:false,reason:"repeat",player:p};
    var t=tokenSet(p), known=knownHintTokens(pool,hints);
    if(!known.every(function(h){ return !!t[h]; }))
      return {ok:false,reason:"contradiction",player:p};
    return {ok:true,reason:"ok",player:p};
  }

  /* تخمين بعد كل تلميح دايمًا: المطابق لكل التلميحات المتراكمة الأول،
     ولو مفيش مطابق تمامًا فأقرب لاعب مطابق لأكبر عدد منها (وبعده الأشهر).
     عمرنا ما نرجع فاضي طالما فيه لاعب لسه ما اتخمنش — ممنوع «معرفتش»
     من غير تخمين والجولة شغالة. */
  function localGuess(pool,hints,guessed,previousNames){
    var hs=(hints||[]).map(norm).filter(Boolean);
    if(!hs.length||!pool||!pool.length) return null;
    var known=knownHintTokens(pool,hints);
    var bannedIds=(previousNames||[]).map(function(n){ return findPlayerByName(pool,n); })
      .filter(Boolean).map(function(p){ return p.id; });
    var cand=pool.map(function(p){
      var t=tokenSet(p), score=0;
      known.forEach(function(h){ if(t[h]) score++; });
      return {p:p,score:score};
    }).filter(function(x){
      return !(guessed&&guessed[x.p.id])&&bannedIds.indexOf(x.p.id)<0&&
        !isRepeat(x.p.ar,previousNames)&&!isRepeat(x.p.en,previousNames);
    });
    if(!cand.length) return null;
    cand.sort(function(a,b){
      return b.score-a.score||fame(b.p)-fame(a.p)||a.p.id-b.p.id;
    });
    return cand[0].p;
  }

  /* اللاعبين + بيانات المظهر (نفس دمج app.js) */
  var POOL=null;
  function pool(){
    if(POOL) return POOL;
    POOL=(window.PLAYERS||[]).map(function(p){
      var a=(window.APPEARANCE||{})[p.id]||[], o={};
      for(var k in p) o[k]=p[k];
      if(a.length){ o.skin=a[0]; o.hair=a[1]; o.beard=!!a[2]; o.height=a[3]; }
      return o;
    });
    return POOL;
  }

  var el={}, st=null, tick=null, token=0, onExitFn=null;

  function cacheEls(){
    if(el.pass) return;
    el={pass:$("pass"),title:$("passTitle"),sub:$("passSub"),rounds:$("passRounds"),
      timer:$("passTimer"),hints:$("passHints"),body:$("passBody"),quit:$("passQuit"),
      start:$("start"),stage:$("stage")};
    el.quit.onclick=function(){ exit(); };
  }
  function show(e,on){ if(e) e.hidden=!on; }
  function stopTimer(){ if(tick){ clearInterval(tick); tick=null; } }
  function paintTimer(){
    if(!el.timer) return;
    el.timer.hidden=false;
    el.timer.textContent=arn(Math.max(0,st.left));
    el.timer.className="timer"+(st.left<=10?" warn":"");
  }
  function runTimer(){
    stopTimer();
    st.left=TIME; paintTimer();
    tick=setInterval(function(){
      if(!st){ stopTimer(); return; }
      st.left--; paintTimer();
      if(st.left<=0){ stopTimer(); onTimeout(); }
    },1000);
  }
  function hideTimer(){ stopTimer(); if(el.timer) el.timer.hidden=true; }

  function exit(){
    stopTimer(); token++; st=null;
    show(el.pass,false);
    if(typeof onExitFn==="function") onExitFn();
  }

  function start(opts){
    cacheEls();
    opts=opts||{};
    onExitFn=opts.onExit||null;
    st={phase:"user-hint",round:1,left:TIME,note:"",
        hints:[],guess:null,r1Hints:0,r1Got:false,guessed:{},wrongGuesses:[],
        secret:null,chain:[],idx:0,r2Hints:0,r2Got:false};
    show(el.start,false); show(el.stage,false); show(el.pass,true);
    var q=$("quitBtn"); if(q) q.hidden=true;
    el.title.textContent="تحدي كلمة السر";
    hideTimer(); render();
  }

  function renderRounds(){
    el.rounds.innerHTML=
      '<span class="pr'+(st.round===1?" on":"")+(st.round===1&&st.r1Got?" done":"")+'">الجولة ١ · إنت تدّي والذكاء يخمّن</span>'+
      '<span class="pr'+(st.round===2?" on":"")+(st.round===2&&st.r2Got?" done":"")+'">الجولة ٢ · الذكاء يدّيك وإنت تخمّن</span>';
  }
  function renderHints(){
    var list=st.round===1?(st.hints||[]):(st.chain||[]).slice(0,st.idx+1);
    if(!list.length){ el.hints.hidden=true; el.hints.innerHTML=""; return; }
    el.hints.hidden=false;
    el.hints.innerHTML=list.map(function(h){ return '<span class="tag">'+esc(h)+"</span>"; }).join("");
  }

  function render(){
    renderRounds();
    renderHints();
    el.sub.textContent=st.phase==="done"?"":(st.round===1
      ?"إنت اللي بتدّي الكلمة، والذكاء عنده ٣٠ ثانية يخمّن"
      :"الذكاء بيدّيك كلمة واحدة كل مرة، و٣٠ ثانية لكل كلمة");

    /* ---------- الجولة ١: اللاعب يدّي، التطبيق يخمّن ---------- */
    if(st.phase==="user-hint"){
      el.body.innerHTML=
        '<div class="pass-card center">'+
        '<p class="pass-note">فكّر في لاعب أي حد في الدنيا — أي فريق وأي دوري وأي بلد — واكتب كلمة واحدة بس تدل عليه.</p>'+
        (st.note?'<p class="pass-flash">'+esc(st.note)+"</p>":"")+
        '<form class="pass-form" id="pForm"><input id="pInput" type="text" placeholder="كلمة واحدة… زي: أسمر" autocomplete="off" enterkeyhint="send">'+
        '<button class="btn" type="submit">ابعت</button></form>'+
        '<p class="askerr" id="pErr" hidden></p>'+
        '<p class="pass-hintline">الكلمة ممكن توصف اللاعب أو فريقه أو منتخبه أو بلده — والمهم كلمة واحدة. '+
        'دي الكلمة رقم '+arn(st.hints.length+1)+' من '+arn(MAX_HINTS)+'، والجولة مكملة لحد ما الذكاء يجيبه.</p>'+
        '</div>'+
        (st.hints.length?'<div class="actions"><button type="button" class="btn ghost wide" id="pGiveUp">أنهي الجولة دي بنفسي — الجولة التانية</button></div>':"");
      $("pForm").onsubmit=function(e){ e.preventDefault(); submitHint(); };
      var gi=$("pGiveUp");
      if(gi) gi.onclick=function(){ stopTimer(); st.r1Got=false; st.r1Hints=st.hints.length; endRound1(); };
      var inp=$("pInput"); if(inp) inp.focus();
      return;
    }
    if(st.phase==="think"){
      el.body.innerHTML='<div class="pass-card center"><p class="pass-note">الذكاء بيفكر…</p><div class="dots-anim"><i></i><i></i><i></i></div></div>';
      return;
    }
    if(st.phase==="verdict"){
      el.body.innerHTML=
        '<div class="pass-card center guess-card">'+
        '<p class="pass-note">تخمين الذكاء</p>'+
        '<div class="name">'+esc(st.guess&&st.guess.name||"?")+"</div>"+
        (st.guess&&st.guess.sub?'<p class="facts">'+esc(st.guess.sub)+"</p>":"")+
        '<div class="actions"><button type="button" class="btn wide" id="pYes">صح ✓ عرفه</button>'+
        '<button type="button" class="btn ghost wide" id="pNo">غلط ✗ كلمة تانية</button></div></div>';
      $("pYes").onclick=function(){ stopTimer(); st.r1Got=true; st.r1Hints=st.hints.length; endRound1(); };
      $("pNo").onclick=function(){ stopTimer(); rememberWrong(); st.guess=null;
        if(st.hints.length>=MAX_HINTS){ st.r1Got=false; st.r1Hints=st.hints.length; endRound1(); return; }
        st.note="غلط — هات كلمة تانية"; st.phase="user-hint"; render(); };
      return;
    }
    if(st.phase==="round1-done"){
      hideTimer();
      el.body.innerHTML='<div class="pass-card center"><h3>'+
        (st.r1Got?"الذكاء عرفها في "+arn(st.r1Hints)+" كلمة":"الذكاء ماوصلش للاعب")+"</h3>"+
        '<p class="pass-note">دلوقتي دورك: الذكاء هو اللي هيدّيك كلمة واحدة وإنت تخمّن.</p>'+
        '<div class="actions"><button type="button" class="btn wide" id="pNext">الجولة ٢</button></div></div>';
      $("pNext").onclick=startRound2;
      return;
    }

    /* ---------- الجولة ٢: التطبيق يدّي، اللاعب يخمّن ---------- */
    if(st.phase==="app-hint"){
      el.body.innerHTML=
        '<div class="pass-card center">'+
        '<p class="pass-note">كلمة الذكاء رقم '+arn(st.idx+1)+"</p>"+
        '<div class="big-hint">'+esc(st.chain[st.idx]||"")+"</div>"+
        (st.note?'<p class="pass-flash">'+esc(st.note)+"</p>":"")+
        '<form class="pass-form" id="gForm"><input id="gInput" type="text" placeholder="اسم اللاعب" autocomplete="off" enterkeyhint="go">'+
        '<button class="btn" type="submit">تأكيد</button></form>'+
        '<p class="askerr" id="gErr" hidden></p>'+
        '</div>';
      $("gForm").onsubmit=function(e){ e.preventDefault(); submitR2Guess(); };
      var gi2=$("gInput"); if(gi2) gi2.focus();
      return;
    }

    if(st.phase==="done"){
      hideTimer();
      var line;
      if(st.r1Got&&st.r2Got){
        if(st.r2Hints<st.r1Hints) line="إنت كسبت — عرفتها في "+arn(st.r2Hints)+" كلمة والذكاء في "+arn(st.r1Hints)+".";
        else if(st.r1Hints<st.r2Hints) line="الذكاء كسب — عرفها في "+arn(st.r1Hints)+" كلمة وإنت في "+arn(st.r2Hints)+".";
        else line="تعادل — الاتنين عرفوها في "+arn(st.r1Hints)+" كلمة.";
      } else if(st.r1Got) line="الذكاء كسب — عرفها وإنت ماوصلتش.";
      else if(st.r2Got) line="إنت كسبت — عرفتها والذكاء ماوصلش.";
      else line="محدش عرفها.";
      el.body.innerHTML=
        '<div class="pass-card center"><h3>خلصت الجولتين</h3>'+
        '<p class="pass-note">'+esc(line)+"</p>"+
        '<p class="facts">الجولة ١ (إنت تدّي): '+(st.r1Got?arn(st.r1Hints)+" كلمة":"الذكاء ماوصلش")+
        "<br>الجولة ٢ (الذكاء يدّي): "+(st.r2Got?arn(st.r2Hints)+" كلمة":"ماوصلتش")+"</p>"+
        '<div class="actions"><button type="button" class="btn wide" id="pAgain">جولة جديدة</button>'+
        '<button type="button" class="btn ghost wide" id="pHome">القائمة الرئيسية</button></div></div>';
      $("pAgain").onclick=function(){ start({onExit:onExitFn}); };
      $("pHome").onclick=exit;
      return;
    }
  }

  function setErr(id,msg){
    var e=$(id);
    if(!e) return;
    e.hidden=false; e.textContent=msg;
  }

  /* ---------- الجولة ١ ---------- */
  function endRound1(){ st.round=1; st.phase="round1-done"; hideTimer(); render(); }

  function submitHint(){
    var inp=$("pInput"); if(!inp) return;
    var raw=inp.value.trim(); if(!raw) return;
    if(raw.split(/\s+/).length>1){
      setErr("pErr","كلمة واحدة بس — «الليجا» أيوة، «الدوري الإسباني» لأ.");
      return;
    }
    if(st.hints.length>=MAX_HINTS){ setErr("pErr","وصلت لحد "+arn(MAX_HINTS)+" كلمة في الجولة دي."); return; }
    var key=norm(raw);
    if(st.hints.some(function(h){ return norm(h)===key; })){
      setErr("pErr","الكلمة دي قلتها قبل كده — هات كلمة تانية."); return;
    }
    st.hints.push(raw);
    st.note=""; inp.value="";
    st.phase="think"; render(); runTimer();
    var myToken=++token, hints=st.hints.slice(), started=Date.now();
    aiGuess(hints).then(function(g){
      if(myToken!==token||!st) return;
      var wait=Math.max(0,700-(Date.now()-started));
      setTimeout(function(){
        if(myToken!==token||!st||st.phase!=="think") return;
        if(!g){
          stopTimer();
          if(st.hints.length>=MAX_HINTS){ st.r1Got=false; st.r1Hints=st.hints.length; endRound1(); return; }
          st.phase="user-hint";
          st.note="الذكاء ماوصلش لحاجة من الكلمات دي — هات كلمة تانية، الجولة لسه مكملة";
          render(); return;
        }
        st.guess=g; st.phase="verdict"; render();
      },wait);
    });
  }
  function rememberWrong(){
    if(!st||!st.guess||!st.guess.name) return;
    var p=st.guess.player||findPlayerByName(pool(),st.guess.name);
    if(p) st.guessed[p.id]=1;
    if(!isRepeat(st.guess.name,st.wrongGuesses)) st.wrongGuesses.push(st.guess.name);
    if(p&&!isRepeat(p.ar,st.wrongGuesses)) st.wrongGuesses.push(p.ar);
  }
  /* تخمين جديد فقط: نبعت الغلط السابق للبروكسي، ولو رجع اسم مكرر
     (بأي كتابة) نرفضه ونطلب مختلفًا، وبعد محاولتين نختار بديلًا محليًا.
     التخمين المكرر عمره ما يتعرض على اللاعب. */
  function aiGuess(hints){
    var previous=(st.wrongGuesses||[]).slice();
    var g=window.GeminiFallback;
    if(!(g&&typeof g.guessName==="function"))
      return Promise.resolve(localPack(hints,previous));
    function attempt(rejected,left){
      var banned=previous.concat(rejected);
      return g.guessName({hints:hints.slice(),previousGuesses:banned.slice()}).then(function(name){
        var v=name?validateGuess(pool(),name,hints,banned):{ok:false};
        if(v.ok) return {name:v.player.ar,sub:v.player.en,player:v.player};
        if(left>0) return attempt(rejected.concat(name?[name]:[]),left-1);
        return localPack(hints,banned.concat(name?[name]:[]));
      },function(){ return localPack(hints,banned); });
    }
    return attempt([],1);
  }
  function localPack(hints,previous){
    var p=localGuess(pool(),hints,st.guessed,previous||st.wrongGuesses);
    if(!p) return null;
    st.guessed[p.id]=1;
    return {name:p.ar,sub:p.en,player:p};
  }

  /* ---------- الجولة ٢ ---------- */
  function startRound2(){
    var pl=pool();
    var p=pl[Math.floor(Math.random()*pl.length)];
    st.secret=p; st.chain=hintsFor(p).slice(0,MAX_HINTS); st.idx=0; st.r2Hints=1; st.r2Got=false;
    st.round=2; st.phase="app-hint"; st.note="";
    render(); runTimer();
  }
  function nextAppHint(afterTimeout){
    st.idx++;
    st.r2Hints=st.idx+1;
    if(st.idx>=st.chain.length){
      st.r2Got=false; st.phase="done"; hideTimer(); render(); return;
    }
    st.note=afterTimeout?"الوقت عدى — كلمة تانية":"مش هو — كلمة تانية";
    render(); runTimer();
  }
  function submitR2Guess(){
    var inp=$("gInput"); if(!inp) return;
    var v=inp.value.trim(); if(!v) return;
    var r=window.PlayerMatch&&window.PlayerMatch.match(v,[st.secret]);
    if(r&&r.ok&&r.player&&r.player.id===st.secret.id){
      stopTimer(); st.r2Got=true; st.r2Hints=st.idx+1; st.phase="done"; render(); return;
    }
    if(r&&!r.ok&&r.reason==="ambiguous"){ setErr("gErr","الاسم ملتبس — اكتبه كامل."); return; }
    nextAppHint(false);
  }

  function onTimeout(){
    if(!st) return;
    if(st.phase==="app-hint"){ nextAppHint(true); return; }
    if(st.phase==="think"||st.phase==="verdict"){
      token++;
      if(st.phase==="verdict") rememberWrong();
      st.guess=null;
      if(st.hints.length>=MAX_HINTS){ st.r1Got=false; st.r1Hints=st.hints.length; endRound1(); return; }
      st.phase="user-hint";
      st.note="الوقت عدى — هات كلمة تانية";
      render();
    }
  }

  window.PasswordChallenge={start:start,hintsFor:hintsFor,tokenSet:tokenSet,localGuess:localGuess,fame:fame,pool:pool,nameKey:nameKey,isRepeat:isRepeat,findPlayerByName:findPlayerByName,validateGuess:validateGuess,knownHintTokens:knownHintTokens,MAX_HINTS:MAX_HINTS,isLocal:isLocal,isCurly:isCurly};
  if(typeof module!=="undefined"&&module.exports)
    module.exports={hintsFor:hintsFor,tokenSet:tokenSet,localGuess:localGuess,fame:fame,nameKey:nameKey,isRepeat:isRepeat,findPlayerByName:findPlayerByName,validateGuess:validateGuess,knownHintTokens:knownHintTokens,MAX_HINTS:MAX_HINTS,isLocal:isLocal,isCurly:isCurly};
})();
