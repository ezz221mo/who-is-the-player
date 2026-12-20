(function(){
  var P=window.PLAYERS, Q=window.QUESTIONS, M=window.PlayerMatch;
  var PER_ROUND=10, CH_ROUNDS=7, TIME=30;
  var el={qs:document.getElementById("qs"),ans:document.getElementById("ans"),
    guesses:document.getElementById("guesses"),roundNum:document.getElementById("roundNum"),
    endRound:document.getElementById("endRound"),modal:document.getElementById("modal"),
    card:document.getElementById("card"),timer:document.getElementById("timer"),
    start:document.getElementById("start"),howto:document.getElementById("howto"),
    stage:document.getElementById("stage"),toast:document.getElementById("toast"),
    modeLabel:document.getElementById("modeLabel")};
  var AR="٠١٢٣٤٥٦٧٨٩";
  function arn(n){return String(n).split("").map(function(d){return AR[+d]||d;}).join("");}
  var TESTS=Q.map(function(q){return new Function("p","return ("+q.t+");");});
  var st=null, lastId=0, tick=null, toastT=null;

  function shuffle(a,seed){var x=seed;for(var i=a.length-1;i>0;i--){x=(x*1103515245+12345)&0x7fffffff;var j=x%(i+1);var t=a[i];a[i]=a[j];a[j]=t;}return a;}
  function show(el_,on){ el_.hidden=!on; }

  function startGame(mode){
    var pool=P.filter(function(p){return p.id!==lastId;});
    var player=pool[Math.floor(Math.random()*pool.length)];
    lastId=player.id;
    st={mode:mode,player:player,cands:P.slice(),asked:{},log:[],round:1,
        guesses:3,over:false,roundQs:[],seed:1+Math.floor(Math.random()*99999),
        left:TIME};
    show(el.start,false); show(el.howto,false); show(el.stage,true);
    el.modeLabel.textContent = mode==="free" ? "بلا حدود" : "خمن لو تقدر";
    startRound();
  }

  function available(){
    var out=[];
    for(var i=0;i<Q.length;i++){
      var q=Q[i]; if(st.asked[q.id]) continue;
      if(st.cands.length<2) continue;
      var f=TESTS[i], v=f(st.cands[0]), det=true;
      for(var j=1;j<st.cands.length;j++){ if(f(st.cands[j])!==v){ det=false; break; } }
      if(!det) out.push({q:q,i:i});
    }
    return out;
  }
  function startRound(){
    var pool=available();
    if(!pool.length){ forceGuess(); return; }
    var n=st.cands.length;
    var scored=pool.map(function(x){
      var y=0,f=TESTS[x.i];
      for(var k=0;k<n;k++) if(f(st.cands[k])) y++;
      return {x:x, s:Math.abs(0.5-y/n), lv:(x.q.lvl||0)};
    }).sort(function(a,b){ if(a.lv!==b.lv) return a.lv-b.lv; return a.s-b.s; });
    var picks=[],used={};
    function fam(q){var m=q.t.match(/p\.(nat|cont|league|club|pos|retired|ballon)/);return m?m[1]:"x";}
    for(var i=0;i<scored.length&&picks.length<PER_ROUND;i++){
      var q=scored[i].x.q, f=fam(q);
      if((used[f]||0)>=3) continue;
      used[f]=(used[f]||0)+1; picks.push(scored[i].x);
    }
    shuffle(picks,st.seed+st.round*7919);
    st.roundQs=picks; st.left=TIME;
    render(); startTimer();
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
    el.qs.innerHTML="";
    st.roundQs.forEach(function(x){
      var b=document.createElement("button");
      b.type="button"; b.className="qbtn"; b.textContent=x.q.q;
      b.addEventListener("click",function(){ ask(x); });
      el.qs.appendChild(b);
    });
    if(!st.roundQs.length){ var p=document.createElement("p"); p.className="empty"; p.textContent="مفيش أسئلة"; el.qs.appendChild(p); }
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
  function ask(x){
    if(st.over||st.asked[x.q.id]) return;
    var yes=TESTS[x.i](st.player);
    st.asked[x.q.id]=true;
    st.log.push({q:x.q.q,a:yes?"أيوه":"لأ"});
    st.cands=st.cands.filter(function(p){ return TESTS[x.i](p)===yes; });
    st.roundQs=[];
    render();
    setTimeout(roundModal,260);
  }
  function closeModal(){ el.modal.hidden=true; }
  function openModal(html){ el.card.innerHTML=html; el.modal.hidden=false; }

  function roundModal(){
    if(st.over) return;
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
    closeModal();
    if(st.over) return;
    if(st.mode==="challenge" && st.round>=CH_ROUNDS){ lose("خلصت الـ٧ جولات"); return; }
    st.round++;
    st.log.push({div:"الجولة "+arn(st.round)});
    startRound();
  }
  function forceGuess(){
    stopTimer();
    openModal('<h2>مفيش أسئلة تانية</h2><p>لازم تخمن اللاعب دلوقتي.</p>'+
      '<div class="actions"><button type="button" class="btn wide" id="fg">خمّن اللاعب</button></div>');
    document.getElementById("fg").onclick=function(){ guessModal(); };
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
  el.endRound.onclick=function(){ if(!st||st.over) return; stopTimer(); roundModal(); };
  document.getElementById("modeFree").onclick=function(){ startGame("free"); };
  document.getElementById("modeCh").onclick=function(){ show(el.start,false); show(el.howto,true); };
  document.getElementById("howtoBack").onclick=function(){ show(el.howto,false); show(el.start,true); };
  document.getElementById("howtoStart").onclick=function(){ startGame("challenge"); };
  toModes();
  if("serviceWorker" in navigator && location.protocol==="https:"){
    window.addEventListener("load",function(){ navigator.serviceWorker.register("sw.js").catch(function(){}); });
  }
})();
