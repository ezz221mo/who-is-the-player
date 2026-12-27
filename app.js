(function(){
  "use strict";
  var CH_ROUNDS=7, TIME=30;
  var AR="٠١٢٣٤٥٦٧٨٩";
  function arn(n){return String(n).split("").map(function(d){return AR[+d]||d;}).join("");}
  function $(id){return document.getElementById(id);}
  var el={ans:$("ans"),askInput:$("askInput"),askErr:$("askErr"),askForm:$("askForm"),
    guesses:$("guesses"),roundNum:$("roundNum"),endRound:$("endRound"),quitBtn:$("quitBtn"),
    modal:$("modal"),card:$("card"),timer:$("timer"),start:$("start"),howto:$("howto"),
    stage:$("stage"),toast:$("toast"),modeLabel:$("modeLabel"),
    scorePill:$("scorePill"),candsPill:$("candsPill"),summary:$("summary"),
    dailyBox:$("dailyBox"),catGrid:$("catGrid"),statsBox:$("statsBox"),streakTag:$("streakTag"),
    shirtHint:$("shirtHint"),qmark:$("qmark"),lastAnswer:$("lastAnswer"),pass:$("pass")};

  // merge appearance into players
  var PLAYERS=(window.PLAYERS||[]).map(function(p){
    var a=(window.APPEARANCE||{})[p.id]||["قمحية","أسود",0,180];
    var o={}; for(var k in p) o[k]=p[k];
    o.skin=a[0]; o.hair=a[1]; o.beard=!!a[2]; o.height=a[3];
    return o;
  });
  var CATS={
    player:{name:"لاعب",pool:PLAYERS,guess:"خمّن اللاعب",secret:"اللاعب السري كان",
      desc:"٢٠٠ لاعب من الدوري المصري والسعودي والدوريات الخمسة الكبرى. اسأل عن الجنسية والنادي والمركز والمظهر والعمر ورقم القميص.",
      placeholder:"اكتب سؤالك… هل هو أسمر وبيلعب في الدوري السعودي؟",
      icon:'<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="7.5" r="3.6"/><path d="M5 20.5c.8-3.6 3.4-5.5 7-5.5s6.2 1.9 7 5.5"/><path d="m9.6 15.4 2.4 2.4 2.4-2.4"/></svg>'},
    team:{name:"فريق",pool:window.TEAMS||[],guess:"خمّن الفريق",secret:"الفريق السري كان",
      desc:"كل فرق الدوري المصري والسعودي والدوريات الخمسة الكبرى. اسأل عن الدوري ولون القميص وسنة التأسيس والملعب والبطولات.",
      placeholder:"اكتب سؤالك… هل قميصه أحمر واتأسس قبل ١٩٥٠؟",
      icon:'<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21.5s7.5-3.2 7.5-9.5V5.2L12 2.5 4.5 5.2V12c0 6.3 7.5 9.5 7.5 9.5z"/><path d="M12 6.2v12.4M6.2 9.4h11.6"/></svg>'},
    nation:{name:"منتخب",pool:window.NATIONS||[],guess:"خمّن المنتخب",secret:"المنتخب السري كان",
      desc:"منتخبات عربية وعالمية. اسأل: منتخب عربي؟ كسب كأس العالم؟ علمه فيه نجمة أو هلال؟ تأهل لآخر مونديال؟",
      placeholder:"اكتب سؤالك… هل هو منتخب عربي وكسب بطولة قارته؟",
      icon:'<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 21.5v-18"/><path d="M5 4c3.8-1.9 7.6 1.9 14 0v9.5c-6.4 1.9-10.2-1.9-14 0"/><circle cx="12" cy="8.8" r="1.7"/></svg>'}
  };
  var COLOR_HEX={"أحمر":"#c0392b","أزرق":"#2456a6","أبيض":"#e8e8e8","أسود":"#1c1c22","أخضر":"#1e7d4f",
    "أصفر":"#e6c229","برتقالي":"#e07b24","بنفسجي":"#6c3fa0","سماوي":"#5aa7d6","وردي":"#e58bb1",
    "ذهبي":"#c9a227","عنابي":"#6e1423","رمادي":"#8a8f98","بني":"#6b4a2f"};

  // ---------- storage ----------
  var LS="malaab-v7";
  function loadStore(){
    try{ return JSON.parse(localStorage.getItem(LS))||{}; }catch(e){ return {}; }
  }
  function saveStore(s){ try{ localStorage.setItem(LS,JSON.stringify(s)); }catch(e){} }
  function todayKey(d){
    d=d||new Date();
    return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
  }
  function dailyPlayer(dateKey){
    var seed=0; for(var i=0;i<dateKey.length;i++) seed=(seed*31+dateKey.charCodeAt(i))>>>0;
    return PLAYERS[seed%PLAYERS.length];
  }
  function streakOf(store){
    var daily=store.daily||{}, streak=0, d=new Date();
    if(!daily[todayKey(d)]||!daily[todayKey(d)].win) d.setDate(d.getDate()-1);
    while(true){
      var r=daily[todayKey(d)];
      if(r&&r.win){ streak++; d.setDate(d.getDate()-1); } else break;
    }
    return streak;
  }

  var st=null, tick=null, toastT=null, lastIds={};

  function show(e,on){ e.hidden=!on; }
  function toast(msg){
    el.toast.textContent=msg; el.toast.hidden=false;
    if(toastT) clearTimeout(toastT);
    toastT=setTimeout(function(){ el.toast.hidden=true; },2200);
  }
  function esc(s){ return String(s).replace(/[&<>"']/g,function(c){
    return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }

  // ---------- home ----------
  function renderHome(){
    var store=loadStore(), tk=todayKey(), done=(store.daily||{})[tk];
    var streak=streakOf(store);
    el.streakTag.hidden=!streak;
    el.streakTag.textContent=streak?("سلسلة "+arn(streak)+" يوم"):"";
    var next=new Date(); next.setHours(24,0,0,0);
    var hrs=Math.max(0,Math.round((next-Date.now())/36e5));
    el.dailyBox.innerHTML='<h3><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>لاعب اليوم</h3><p>'+
      (done?("خلصت لاعب النهارده — "+(done.win?"عرفته":"ما عرفتوش")+" في "+arn(done.qs)+" أسئلة ونتيجتك "+arn(done.score)+" نقطة. اللاعب الجاي بعد حوالي "+arn(hrs)+" ساعة.")
           :"نفس اللاعب لكل الناس النهارده، ٧ جولات و٣ تخمينات. نتيجتك بتتحسب في السلسلة.")+"</p>"+
      '<div class="daily-actions">'+
      (done?'<button type="button" class="btn" id="dailyShare">شارك النتيجة</button>'
           :'<button type="button" class="btn" id="dailyPlay">العب لاعب اليوم</button>')+
      '<button type="button" class="btn ghost" id="archiveBtn">أرشيف الأيام اللي فاتت</button></div>';
    var dp=$("dailyPlay"); if(dp) dp.onclick=function(){ startGame("player","challenge",{daily:tk}); };
    var ds=$("dailyShare"); if(ds) ds.onclick=function(){ shareText(dailyShareText(tk,done)); };
    $("archiveBtn").onclick=archiveModal;
    el.catGrid.innerHTML="";
    Object.keys(CATS).forEach(function(kind){
      var c=CATS[kind];
      var card=document.createElement("div"); card.className="cat-card";
      card.innerHTML="<h3><span class=\"cat-icon\">"+c.icon+"</span>مين ال"+c.name+"؟</h3><p>"+esc(c.desc)+"</p>"+
        '<div class="cat-actions">'+
        '<button type="button" class="btn wide" data-m="free">بلا حدود</button>'+
        '<button type="button" class="btn ghost wide" data-m="challenge">خمن لو تقدر (٧ جولات)</button></div>';
      card.querySelectorAll("button").forEach(function(b){
        b.onclick=function(){ startGame(kind,b.getAttribute("data-m"),{}); };
      });
      el.catGrid.appendChild(card);
    });
    var passCard=document.createElement("div"); passCard.className="cat-card pass-card";
    passCard.innerHTML="<h3><span class=\"cat-icon\">"+
      '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="10.5" width="16" height="10.5" rx="3"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/><path d="M12 15v2.5"/></svg>'+
      "</span>تحدي كلمة السر</h3><p>الذكاء يدّيك كلمة واحدة وإنت تخمّن، وكل ٣٠ ثانية كلمة جديدة لحد ما تجيبه. وبعدها إنت اللي تدّي كلمة وهو يخمّن. اللي يجيبها بعدد كلمات أقل يكسب.</p>"+
      '<div class="cat-actions"><button type="button" class="btn wide" id="passStart">ابدأ التحدي</button></div>';
    el.catGrid.appendChild(passCard);
    $("passStart").onclick=function(){
      if(!window.PasswordChallenge) return;
      show(el.start,false); show(el.stage,false); show(el.howto,false);
      el.modeLabel.textContent="تحدي كلمة السر";
      window.PasswordChallenge.start({onExit:toModes});
    };
    var s=store.stats||{games:0,wins:0};
    el.statsBox.innerHTML=s.games?
      ("لعبك: <b>"+arn(s.games)+"</b> جولة · كسبت <b>"+arn(s.wins)+"</b> ("+arn(Math.round(s.wins*100/s.games))+"٪)"+
       (streak?" · سلسلة أيام: <b>"+arn(streak)+"</b>":"")):
      "اسأل سؤال نعم/لا كل جولة، وخمّن الاسم قبل ما التخمينات تخلص.";
  }
  function archiveModal(){
    var store=loadStore(), rows="", d=new Date();
    for(var i=1;i<=14;i++){
      d.setDate(d.getDate()-1);
      var k=todayKey(d), r=(store.daily||{})[k];
      rows+='<button type="button" class="btn ghost wide" data-k="'+k+'">'+esc(k)+
        (r?(" — "+(r.win?"عرفته":"ما عرفتوش")+" · "+arn(r.score)+" نقطة"):" — ما اتلعبش")+"</button>";
    }
    openModal("<h2>أرشيف لاعب اليوم</h2><p>اللعب في الأرشيف ما بيأثرش على السلسلة.</p>"+
      '<div class="archive-list">'+rows+'</div>'+
      '<div class="actions"><button type="button" class="btn ghost wide" id="archBack">رجوع</button></div>');
    el.card.querySelectorAll("[data-k]").forEach(function(b){
      b.onclick=function(){ closeModal(); startGame("player","challenge",{archive:b.getAttribute("data-k")}); };
    });
    $("archBack").onclick=closeModal;
  }

  // ---------- game ----------
  function startGame(kind,mode,opts){
    opts=opts||{};
    var pool=CATS[kind].pool, secret;
    if(opts.daily||opts.archive) secret=dailyPlayer(opts.daily||opts.archive);
    else{
      var rest=pool.filter(function(p){return p.id!==lastIds[kind];});
      secret=rest[Math.floor(Math.random()*rest.length)];
      lastIds[kind]=secret.id;
    }
    st={kind:kind,mode:mode,secret:secret,pool:pool.slice(),asked:false,log:[],
        round:1,guesses:3,over:false,left:TIME,score:1000,qs:0,wrong:0,
        askedKeys:{},daily:opts.daily||null,archive:opts.archive||null,hintShown:false};
    show(el.start,false); show(el.howto,false); show(el.stage,true); show(el.quitBtn,true);
    el.modeLabel.textContent=(opts.daily?"لاعب اليوم":opts.archive?"أرشيف "+opts.archive:
      (mode==="free"?"بلا حدود":"خمن لو تقدر"));
    el.askInput.placeholder=CATS[kind].placeholder;
    el.shirtHint.hidden=true; el.qmark.hidden=false;
    startRound();
  }
  function autoGrow(){
    var t=el.askInput;
    t.style.height="auto";
    t.style.height=Math.min(t.scrollHeight,132)+"px";
  }
  function startRound(){
    st.left=TIME; st.asked=false;
    el.askInput.value=""; autoGrow();
    el.askErr.hidden=true;
    render(); startTimer();
    el.askInput.focus();
  }
  function startTimer(){
    stopTimer(); paintTimer();
    tick=setInterval(function(){
      if(!st||st.over){ stopTimer(); return; }
      st.left--; paintTimer();
      if(st.left<=0){ stopTimer(); onTimeout(); }
    },1000);
  }
  function stopTimer(){ if(tick){ clearInterval(tick); tick=null; } }
  function paintTimer(){
    el.timer.textContent=arn(Math.max(0,st.left));
    el.timer.className="timer"+(st.left<=10?" warn":"");
  }
  function onTimeout(){
    if(st.over) return;
    closeModal();
    st.log.push({div:"خلص الوقت — الجولة "+arn(st.round)+" ضاعت"});
    toast("خلص الوقت، الجولة ضاعت");
    if(st.mode==="challenge"&&st.round>=CH_ROUNDS){ lose("خلصت الـ٧ جولات"); return; }
    st.round++; st.log.push({div:"الجولة "+arn(st.round)});
    startRound();
  }
  function candidates(){
    return st.pool.filter(function(p){
      return st.log.every(function(it){
        if(!it.test) return true;
        return it.test(p)===it.yes;
      });
    });
  }
  function render(){
    el.roundNum.textContent=arn(st.round);
    el.scorePill.innerHTML="النقاط <b>"+arn(Math.max(0,st.score))+"</b>";
    var cands=candidates();
    el.candsPill.innerHTML="الاحتمالات <b>"+arn(cands.length)+"</b> من "+arn(st.pool.length);
    el.guesses.innerHTML="";
    var dots=st.mode==="free"?3:CH_ROUNDS;
    for(var i=0;i<dots;i++){
      var d=document.createElement("span");
      var used=st.mode==="free"?(i<3-st.guesses):(i<st.round-1);
      d.className="dot"+(used?" used":"");
      el.guesses.appendChild(d);
    }
    var known=[];
    st.log.forEach(function(it){ if(it.yes&&it.labels) it.labels.forEach(function(l){
      if(known.indexOf(l)<0) known.push(l); }); });
    el.summary.hidden=!known.length;
    el.summary.innerHTML=known.map(function(l){return '<span class="tag">'+esc(l)+"</span>";}).join("");
    el.ans.innerHTML="";
    var items=st.log.filter(function(it){return it.q||it.div;}).slice().reverse();
    var lastQ=null;
    for(var li=st.log.length-1;li>=0;li--){ if(st.log[li].q){ lastQ=st.log[li]; break; } }
    if(lastQ){
      el.lastAnswer.hidden=false;
      el.lastAnswer.className="last-answer"+(lastQ.yes?" yes":" no");
      el.lastAnswer.innerHTML='<span class="la-a">'+(lastQ.yes?"أيوه ✓":"لأ ✗")+'</span><span class="la-q">'+esc(lastQ.q)+"</span>";
    } else el.lastAnswer.hidden=true;
    if(!items.length){ var e=document.createElement("p"); e.className="empty"; e.textContent="لسه مفيش حاجة"; el.ans.appendChild(e); }
    items.forEach(function(it){
      if(it.div){ var dv=document.createElement("p"); dv.className="divider"; dv.textContent=it.div; el.ans.appendChild(dv); return; }
      var box=document.createElement("div"); box.className="item"+(it.yes?"":" no");
      box.innerHTML='<p class="a">'+(it.yes?"أيوه":"لأ")+'</p><p class="q">'+esc(it.q)+"</p>"+
        (it.labels?'<p class="labels">'+it.labels.map(function(l){return "<span>"+esc(l)+"</span>";}).join("")+"</p>":"");
      el.ans.appendChild(box);
    });
    el.ans.scrollTop=0;
  }
  function offTopic(){
    el.askErr.hidden=false;
    el.askErr.textContent="السؤال ده بره اللعبة — مالوش علاقة باللاعب ولا بفريقه ولا بمنتخبه ولا ببلده. "+
      "اسأل سؤال في الكورة زي: «هل هو من مصر؟» أو «هل بيلعب في الدوري الإنجليزي؟».";
  }
  function notUnderstood(reason){
    el.askErr.hidden=false;
    el.askErr.textContent=reason==="negation"?
      "النفي مع أكثر من صفة ملخبط — اسأل عن صفة واحدة بالنفي، أو من غير نفي.":
      "مش فاهم السؤال ده لسه — جرّب صياغة تانية زي: "+{
        player:"«هل هو من مصر؟» أو «هل بيلعب في الدوري السعودي؟» أو «هل هو مهاجم؟»",
        team:"«هل قميصه أحمر؟» أو «هل اتأسس قبل ١٩٥٠؟» أو «هل بيلعب في الدوري المصري؟»",
        nation:"«هل هو منتخب عربي؟» أو «هل كسب كأس العالم؟» أو «هل في علمه نجمة؟»"
      }[st.kind];
  }
  function acceptQuestion(raw,key,yes,labels,test){
    st.askedKeys[key]=1;
    el.askErr.hidden=true;
    stopTimer();
    st.asked=true; st.qs++;
    st.score=Math.max(0,st.score-70);
    st.log.push({q:raw,a:yes?"أيوه":"لأ",yes:yes,labels:labels,test:test});
    el.askInput.value=""; autoGrow();
    render();
    setTimeout(roundModal,300);
  }
  function submitQuestion(e){
    if(e) e.preventDefault();
    if(!st||st.over||st.asking) return;
    var raw=el.askInput.value.trim();
    if(!raw) return;
    /* فلتر الموضوع: السؤال اللي بره اللعبة (أكل، مشروبات، سياسة، رياضة تانية…)
       يترفض هنا قبل أي اتصال بالذكاء، من غير ما يستهلك الجولة. */
    var topic=window.Topic?window.Topic.check(raw):{ok:true};
    if(!topic.ok){ offTopic(); return; }
    var r=window.Parse.parse(raw,st.kind);
    if(r.ok){
      if(st.askedKeys[r.key]){
        el.askErr.hidden=false;
        el.askErr.textContent="سألت نفس السؤال ده قبل كده — جرّب سؤال جديد.";
        return;
      }
      acceptQuestion(raw,r.key,r.test(st.secret),r.labels,r.test);
      return;
    }
    /* مش موجود في القاعدة المحلية: مسار Gemini عبر البروكسي فقط،
       ويرجع «أيوة/لا» من غير شرح. المؤقّت يقف أثناء التحقق القصير
       (مهلة ٣ ثوانٍ)، والفشل يرجع لرسالة عدم فهم من غير ضياع الجولة. */
    var key="GEMINI:"+window.Parse.norm(raw);
    if(st.askedKeys[key]){
      el.askErr.hidden=false;
      el.askErr.textContent="سألت نفس السؤال ده قبل كده — جرّب سؤال جديد.";
      return;
    }
    if(!window.GeminiFallback){ notUnderstood(r.reason); return; }
    st.asking=true;
    el.askInput.disabled=true;
    stopTimer();
    el.askErr.hidden=false;
    el.askErr.textContent="ثانية واحدة… بنتحقق من السؤال";
    var game=st;
    window.GeminiFallback.ask({question:raw,kind:st.kind,target:st.secret})
      .then(function(answer){
        if(st!==game||st.over) return;
        st.asking=false; el.askInput.disabled=false;
        acceptQuestion(raw,key,answer==="أيوة",[],null);
      })
      .catch(function(err){
        if(st!==game||st.over) return;
        st.asking=false; el.askInput.disabled=false;
        if(err&&err.code==="off_topic"){ offTopic(); if(st.left>0) startTimer(); el.askInput.focus(); return; }
        notUnderstood(r.reason);
        if(st.left>0) startTimer();
        el.askInput.focus();
      });
  }
  function closeModal(){ el.modal.hidden=true; }
  function openModal(html){
    el.card.innerHTML=html; el.modal.hidden=false;
    var f=el.card.querySelector("input,button");
    if(f) f.focus();
  }
  function roundModal(){
    if(st.over) return;
    var last=st.mode==="challenge"&&st.round>=CH_ROUNDS;
    var cands=candidates().length;
    var lastQ=null;
    for(var li=st.log.length-1;li>=0;li--){ if(st.log[li].q){ lastQ=st.log[li]; break; } }
    openModal((lastQ?'<div class="modal-answer'+(lastQ.yes?" yes":" no")+'"><span class="la-a">'+(lastQ.yes?"أيوه ✓":"لأ ✗")+'</span><span class="la-q">'+esc(lastQ.q)+"</span></div>":"")+
      "<h2>الجولة "+arn(st.round)+" خلصت</h2><p>"+
      (last?"دي آخر جولة — لازم تخمّن دلوقتي.":"الاحتمالات بقت "+arn(cands)+". تكمل جولة كمان ولا تخمّن دلوقتي؟")+"</p>"+
      '<div class="actions">'+
      '<button type="button" class="btn wide" id="doGuess">'+esc(CATS[st.kind].guess)+"</button>"+
      (last?"":'<button type="button" class="btn ghost wide" id="doNext">ابدأ الجولة '+arn(st.round+1)+"</button>")+
      "</div>");
    $("doGuess").onclick=guessModal;
    var dn=$("doNext"); if(dn) dn.onclick=advance;
  }
  function advance(){
    if(st.over) return;
    closeModal();
    if(st.mode==="challenge"&&st.round>=CH_ROUNDS){ lose("خلصت الـ٧ جولات"); return; }
    st.round++;
    st.log.push({div:"الجولة "+arn(st.round)});
    startRound();
  }
  function guessModal(err){
    var note=st.mode==="challenge"&&st.round>=CH_ROUNDS?
      "آخر جولة — عندك محاولة واحدة":"فاضلك "+arn(st.guesses)+" تخمينات من ٣";
    openModal("<h2>"+esc(CATS[st.kind].guess)+"</h2><p>"+note+"</p>"+
      '<form class="guessbar" id="gForm"><input id="gInput" type="text" placeholder="اكتب الاسم" autocomplete="off" enterkeyhint="go">'+
      '<button class="btn" type="submit">تأكيد</button></form>'+
      (err?'<p class="err">'+esc(err)+"</p>":"")+
      '<div class="actions"><button type="button" class="btn ghost wide" id="backBtn">رجوع</button></div>');
    var inp=$("gInput"); inp.focus();
    $("gForm").onsubmit=function(e){
      e.preventDefault();
      var v=inp.value.trim(); if(!v) return;
      var r=window.PlayerMatch.match(v,st.pool);
      if(!r.ok&&r.reason==="ambiguous"){ guessModal("الاسم ده ملتبس بين أكثر من واحد — اكتب الاسم كامل."); return; }
      if(r.ok&&r.player.id===st.secret.id){ win(); return; }
      st.wrong++;
      st.score=Math.max(0,st.score-150);
      if(st.mode==="challenge"&&st.round>=CH_ROUNDS){ lose("مش هو الاسم"); return; }
      st.guesses--; render();
      if(st.guesses<=0){ lose("خلصت التخمينات"); return; }
      guessModal("مش هو الاسم — فاضلك "+arn(st.guesses));
    };
    $("backBtn").onclick=roundModal;
  }
  function facts(){
    var s=st.secret;
    if(st.kind==="player")
      return esc(s.nat)+" · "+esc(s.club)+" · "+esc(s.league)+" · "+esc(s.pos)+
        " · "+arn(s.age)+" سنة · رقم "+arn(s.shirt)+(s.retired?" · معتزل":"");
    if(st.kind==="team")
      return esc(s.league)+" · "+esc(s.city)+" · اتأسس "+arn(s.founded)+
        " · "+esc(s.stadium)+" ("+arn(s.capacity)+")"+
        (s.nickname?" · «"+esc(s.nickname)+"»":"");
    return esc(s.confed)+(s.arab?" · منتخب عربي":"")+
      (s.wcTitles?" · كأس العالم ×"+arn(s.wcTitles):"")+
      (s.confedTitles?" · بطولة القارة ×"+arn(s.confedTitles):"")+
      (s.nickname?" · «"+esc(s.nickname)+"»":"");
  }
  function revealShirt(){
    if(st.kind!=="team") return;
    var cols=st.secret.colors||[];
    var c1=COLOR_HEX[cols[0]]||"#333", c2=COLOR_HEX[cols[1]]||c1;
    el.shirtHint.hidden=false; el.qmark.hidden=true;
    el.shirtHint.style.background=/مخطط/.test(st.secret.pattern)?
      "repeating-linear-gradient(90deg,"+c1+" 0 16px,"+c2+" 16px 32px)":
      "linear-gradient(160deg,"+c1+","+c2+")";
    el.shirtHint.textContent="؟";
  }
  function dailyShareText(dateKey,r){
    var store=loadStore(), streak=streakOf(store);
    var squares="";
    for(var i=0;i<7;i++) squares+=i<r.qs?(r.win&&i===r.qs-1?"🟩":"🟨"):"⬛";
    return "مين اللاعب؟ — لاعب اليوم "+dateKey+"\n"+squares+"\n"+
      (r.win?("عرفته في "+arn(r.qs)+" أسئلة"):"ما عرفتوش")+
      " · "+arn(r.score)+" نقطة"+(streak?" · سلسلة "+arn(streak)+" يوم":"")+
      "\nhttps://ezz221mo.github.io/who-is-the-player/";
  }
  function shareText(txt){
    if(navigator.share){ navigator.share({text:txt}).catch(function(){}); return; }
    if(navigator.clipboard&&navigator.clipboard.writeText){
      navigator.clipboard.writeText(txt).then(function(){ toast("اتنسخت النتيجة — الصقها في أي مكان"); },
        function(){ window.open("https://wa.me/?text="+encodeURIComponent(txt),"_blank"); });
    }else window.open("https://wa.me/?text="+encodeURIComponent(txt),"_blank");
  }
  function finish(winGame,reason){
    st.over=true; stopTimer(); revealShirt(); render();
    var store=loadStore();
    store.stats=store.stats||{games:0,wins:0};
    if(!st.archive){ store.stats.games++; if(winGame) store.stats.wins++; }
    var result={win:winGame,qs:st.qs,score:Math.max(0,st.score),wrong:st.wrong};
    if(st.daily){ store.daily=store.daily||{}; store.daily[st.daily]=result; }
    saveStore(store);
    var shareHtml="";
    if(st.daily){
      shareHtml='<div class="share-preview">'+esc(dailyShareText(st.daily,result))+"</div>"+
        '<div class="actions"><button type="button" class="btn wide" id="shareBtn">شارك النتيجة من غير حرق</button></div>';
    }
    openModal("<h2>"+esc(reason)+"</h2><p>"+esc(CATS[st.kind].secret)+":</p>"+
      '<div class="name">'+esc(st.secret.ar)+"<span>"+esc(st.secret.en)+"</span></div>"+
      '<p class="facts">'+facts()+"</p>"+
      '<p class="facts">نقاطك: '+arn(result.score)+" · أسئلة: "+arn(st.qs)+
      " · تخمينات غلط: "+arn(st.wrong)+"</p>"+shareHtml+
      '<div class="actions">'+
      (st.daily?"":'<button type="button" class="btn wide" id="again">جولة جديدة</button>')+
      '<button type="button" class="btn ghost wide" id="modes">القائمة الرئيسية</button></div>');
    var sb=$("shareBtn"); if(sb) sb.onclick=function(){ shareText(dailyShareText(st.daily,result)); };
    var ag=$("again"); if(ag) ag.onclick=function(){ startGame(st.kind,st.mode,{}); };
    $("modes").onclick=toModes;
  }
  function win(){ finish(true,"عرفته!"); }
  function lose(reason){ finish(false,reason); }
  function toModes(){
    st=null; stopTimer(); closeModal();
    show(el.stage,false); show(el.howto,false); show(el.pass,false); show(el.start,true);
    show(el.quitBtn,false);
    el.modeLabel.textContent="";
    renderHome();
  }
  el.askForm.onsubmit=submitQuestion;
  el.askInput.addEventListener("input",autoGrow);
  el.askInput.addEventListener("keydown",function(e){
    if(e.key==="Enter"&&!e.shiftKey){ e.preventDefault(); submitQuestion(); }
  });
  el.endRound.onclick=function(){
    if(!st||st.over) return;
    if(!st.asked){ toast("لازم تسأل سؤال الأول"); el.askInput.focus(); return; }
    stopTimer(); roundModal();
  };
  el.quitBtn.onclick=function(){ toModes(); };
  document.addEventListener("keydown",function(e){
    if(e.key==="Escape"&&!el.modal.hidden&&st&&!st.over) closeModal();
  });
  toModes();
  if("serviceWorker" in navigator && location.protocol==="https:"){
    window.addEventListener("load",function(){
      navigator.serviceWorker.getRegistrations().then(function(rs){
        rs.forEach(function(r){
          var u=(r.active&&r.active.scriptURL)||(r.installing&&r.installing.scriptURL)||"";
          if(u.indexOf("sw.js?v=11")<0) r.unregister();
        });
        return navigator.serviceWorker.register("sw.js?v=11",{updateViaCache:"none"});
      }).catch(function(){});
    });
  }
})();
