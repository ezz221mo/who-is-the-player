(function(){
  var P=window.PLAYERS, M=window.PlayerMatch;
  var CH_ROUNDS=7, TIME=30;
  var el={ans:document.getElementById("ans"),askInput:document.getElementById("askInput"),
    askErr:document.getElementById("askErr"),askForm:document.getElementById("askForm"),
    guesses:document.getElementById("guesses"),roundNum:document.getElementById("roundNum"),
    endRound:document.getElementById("endRound"),modal:document.getElementById("modal"),
    card:document.getElementById("card"),timer:document.getElementById("timer"),
    start:document.getElementById("start"),howto:document.getElementById("howto"),
    stage:document.getElementById("stage"),toast:document.getElementById("toast"),
    modeLabel:document.getElementById("modeLabel")};
  var AR="٠١٢٣٤٥٦٧٨٩";
  function arn(n){return String(n).split("").map(function(d){return AR[+d]||d;}).join("");}
  
  var st=null, lastId=0, tick=null, toastT=null;

  function shuffle(a,seed){var x=seed;for(var i=a.length-1;i>0;i--){x=(x*1103515245+12345)&0x7fffffff;var j=x%(i+1);var t=a[i];a[i]=a[j];a[j]=t;}return a;}
  function show(el_,on){ el_.hidden=!on; }

  function startGame(mode){
    var pool=P.filter(function(p){return p.id!==lastId;});
    var player=pool[Math.floor(Math.random()*pool.length)];
    lastId=player.id;
    st={mode:mode,player:player,cands:P.slice(),asked:false,log:[],round:1,
        guesses:3,over:false,
        left:TIME};
    show(el.start,false); show(el.howto,false); show(el.stage,true);
    el.modeLabel.textContent = mode==="free" ? "بلا حدود" : "خمن لو تقدر";
    startRound();
  }

  function startRound(){
    st.left=TIME; st.asked=false;
    el.askInput.value="";
    el.askErr.hidden=true;
    render(); startTimer();
    el.askInput.focus();
  }
  function startTimer(){
    stopTimer();
    paintTimer();
    tick=setInterval(function(){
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
    if(!st.asked){ toast("لازم تسأل سؤال قبل ما الجولة تخلص"); return; }
    toast("خلص الوقت");
    closeModal();
    advance();
  }
  function toast(msg){
    el.toast.textContent=msg; el.toast.hidden=false;
    if(toastT) clearTimeout(toastT);
    toastT=setTimeout(function(){ el.toast.hidden=true; },1800);
  }
  function render(){
    el.roundNum.textContent=arn(st.round);
    el.guesses.innerHTML="";
    var dots = st.mode==="free" ? 3 : CH_ROUNDS;
    for(var i=0;i<dots;i++){
      var d=document.createElement("span");
      var used = st.mode==="free" ? (i<3-st.guesses) : (i<st.round-1);
      d.className="dot"+(used?" used":"");
      el.guesses.appendChild(d);
    }
    el.ans.innerHTML="";
    if(!st.log.length){ var e=document.createElement("p"); e.className="empty"; e.textContent="لسه مفيش حاجة"; el.ans.appendChild(e); }
    st.log.forEach(function(it){
      if(it.div){ var dv=document.createElement("p"); dv.className="empty"; dv.textContent=it.div; el.ans.appendChild(dv); return; }
      var box=document.createElement("div"); box.className="item";
      var a=document.createElement("p"); a.className="a"; a.textContent=it.a;
      var qq=document.createElement("p"); qq.className="q"; qq.textContent=it.q;
      box.appendChild(a); box.appendChild(qq); el.ans.appendChild(box);
    });
    el.ans.scrollTop=el.ans.scrollHeight;
  }
  function submitQuestion(e){
    if(e) e.preventDefault();
    if(!st||st.over) return;
    var raw=el.askInput.value.trim();
    if(!raw) return;
    var r=window.Parse.parse(raw);
    if(!r.ok){ el.askErr.hidden=false; return; }
    el.askErr.hidden=true;
    stopTimer();
    st.asked=true;
    var yes=r.test(st.player);
    st.log.push({q:raw,a:yes?"أيوه":"لأ"});
    el.askInput.value="";
    render();
    setTimeout(roundModal,260);
  }
  function closeModal(){ el.modal.hidden=true; }
  function openModal(html){ el.card.innerHTML=html; el.modal.hidden=false; }

  function roundModal(){
    if(st.over) return;
    if(!st.asked){
      openModal('<h2>لازم تسأل سؤال</h2><p>مينفعش تعدّي للجولة اللي بعدها ولا تخمّن قبل ما تسأل سؤال فعلي.</p>'+
        '<div class="actions"><button type="button" class="btn wide" id="askBack">اسأل سؤال</button></div>');
      document.getElementById("askBack").onclick=function(){ closeModal(); startTimer(); el.askInput.focus(); };
      return;
    }
    var last = st.mode==="challenge" && st.round>=CH_ROUNDS;
    openModal('<h2>الجولة '+arn(st.round)+' خلصت</h2>'+
      '<p>'+(last?'دي آخر جولة — لازم تخمن اللاعب دلوقتي.':'تبدأ الجولة '+arn(st.round+1)+'؟ ولا تخمن اللاعب دلوقتي؟')+'</p>'+
      '<div class="actions">'+
      '<button type="button" class="btn wide" id="doGuess">خمّن اللاعب</button>'+
      (last?'':'<button type="button" class="btn ghost wide" id="doNext">ابدأ الجولة '+arn(st.round+1)+'</button>')+
      '</div>');
    document.getElementById("doGuess").onclick=function(){ stopTimer(); guessModal(); };
    var dn=document.getElementById("doNext"); if(dn) dn.onclick=function(){ advance(); };
  }
  function advance(){
    if(st.over) return;
    if(!st.asked){ closeModal(); toast("لازم تسأل سؤال الأول"); startTimer(); return; }
    closeModal();
    if(st.mode==="challenge" && st.round>=CH_ROUNDS){ lose("خلصت الـ٧ جولات"); return; }
    st.round++;
    st.log.push({div:"الجولة "+arn(st.round)});
    startRound();
  }
  function guessModal(err){
    var note = st.mode==="free" ? "فاضلك "+arn(st.guesses)+" تخمينات" : (st.round>=CH_ROUNDS ? "آخر جولة — عندك محاولة واحدة" : "فاضلك "+arn(st.guesses)+" تخمينات من ٣");
    openModal('<h2>خمّن اللاعب</h2><p>'+note+'</p>'+
      '<form class="guessbar" id="gForm"><input id="gInput" type="text" placeholder="اكتب الاسم" autocomplete="off" enterkeyhint="go"><button class="btn" type="submit">تأكيد</button></form>'+
      (err?'<p class="err">'+err+'</p>':'')+
      '<div class="actions"><button type="button" class="btn ghost wide" id="backBtn">رجوع</button></div>');
    var inp=document.getElementById("gInput"); inp.focus();
    document.getElementById("gForm").onsubmit=function(e){
      e.preventDefault();
      var v=inp.value.trim(); if(!v) return;
      stopTimer();
      var r=M.match(v,P);
      if(r.ok&&r.player.id===st.player.id){ win(); return; }
      if(st.mode==="challenge"){
        if(st.round>=CH_ROUNDS){ lose("مش هو الاسم"); return; }
        st.guesses--; render();
        if(st.guesses<=0){ lose("خلصت التخمينات"); return; }
        guessModal("مش هو الاسم");
        return;
      }
      st.guesses--; render();
      if(st.guesses<=0){ lose("مش هو الاسم"); return; }
      guessModal("مش هو الاسم");
    };
    document.getElementById("backBtn").onclick=function(){ stopTimer(); roundModal(); };
  }
  function win(){
    st.over=true; stopTimer();
    openModal('<h2>عرفته!</h2><p>اللاعب السري كان:</p><div class="name">'+st.player.ar+'<span>'+st.player.en+'</span></div>'+
      '<div class="actions"><button type="button" class="btn wide" id="again">جولة جديدة</button><button type="button" class="btn ghost wide" id="modes">تغيير المود</button></div>');
    document.getElementById("again").onclick=function(){ startGame(st.mode); };
    document.getElementById("modes").onclick=function(){ toModes(); };
  }
  function lose(reason){
    st.over=true; stopTimer();
    openModal('<h2>'+reason+'</h2><p>اللاعب السري كان:</p><div class="name">'+st.player.ar+'<span>'+st.player.en+'</span></div>'+
      '<div class="actions"><button type="button" class="btn wide" id="again">جولة جديدة</button><button type="button" class="btn ghost wide" id="modes">تغيير المود</button></div>');
    document.getElementById("again").onclick=function(){ startGame(st.mode); };
    document.getElementById("modes").onclick=function(){ toModes(); };
  }
  function toModes(){
    st=null; stopTimer(); closeModal();
    show(el.stage,false); show(el.howto,false); show(el.start,true);
  }
  el.askForm.onsubmit=submitQuestion;
  el.endRound.onclick=function(){
    if(!st||st.over) return;
    if(!st.asked){ toast("لازم تسأل سؤال الأول"); el.askInput.focus(); return; }
    stopTimer(); roundModal();
  };
  document.getElementById("modeFree").onclick=function(){ startGame("free"); };
  document.getElementById("modeCh").onclick=function(){ show(el.start,false); show(el.howto,true); };
  document.getElementById("howtoBack").onclick=function(){ show(el.howto,false); show(el.start,true); };
  document.getElementById("howtoStart").onclick=function(){ startGame("challenge"); };
  toModes();
  if("serviceWorker" in navigator && location.protocol==="https:"){
    navigator.serviceWorker.addEventListener("message",function(e){
      if(e.data&&e.data.type==="reload"&&!sessionStorage.getItem("sw_reloaded")){
        sessionStorage.setItem("sw_reloaded","1");
        location.reload();
      }
    });
    window.addEventListener("load",function(){
      navigator.serviceWorker.getRegistrations().then(function(rs){
        var stale=rs.filter(function(r){
          var u=(r.active&&r.active.scriptURL)||(r.installing&&r.installing.scriptURL)||"";
          return u.indexOf("sw.js?v=6")<0;
        });
        stale.forEach(function(r){ r.unregister(); });
        return navigator.serviceWorker.register("sw.js?v=6",{updateViaCache:"none"}).then(function(){
          if(stale.length && !sessionStorage.getItem("sw_reset")){
            sessionStorage.setItem("sw_reset","1");
            setTimeout(function(){ location.reload(); },300);
          }
        });
      }).catch(function(){});
    });
  }
})();
