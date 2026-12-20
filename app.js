(function(){
  var P=window.PLAYERS, Q=window.QUESTIONS, M=window.PlayerMatch;
  var PER_ROUND=10, GUESSES=3;
  var el={qs:document.getElementById("qs"),ans:document.getElementById("ans"),
    guesses:document.getElementById("guesses"),roundNum:document.getElementById("roundNum"),
    endRound:document.getElementById("endRound"),modal:document.getElementById("modal"),
    card:document.getElementById("card")};
  var AR="٠١٢٣٤٥٦٧٨٩";
  function arn(n){return String(n).split("").map(function(d){return AR[+d]||d;}).join("");}
  var TESTS={};
  Q.forEach(function(q){ if(!q._f) q._f=new Function("p","return ("+q.t+");"); TESTS[q.id]=q._f; });
  var st=null, lastId=0;

  function shuffle(a,seed){
    var x=seed;
    for(var i=a.length-1;i>0;i--){ x=(x*1103515245+12345)&0x7fffffff; var j=x%(i+1); var t=a[i]; a[i]=a[j]; a[j]=t; }
    return a;
  }
  function newGame(){
    var pool=P.filter(function(p){return p.id!==lastId;});
    var player=pool[Math.floor(Math.random()*pool.length)];
    lastId=player.id;
    st={player:player,cands:P.slice(),asked:{},log:[],round:1,guesses:GUESSES,over:false,roundQs:[],askedRound:0,seed:1+Math.floor(Math.random()*99999)};
    el.modal.hidden=true;
    startRound();
  }
  function answerOf(q,p){ return q._f(p)?"أيوه":"لأ"; }
  function determined(q){
    var v=TESTS[q.id](st.cands[0]);
    for(var i=1;i<st.cands.length;i++) if(TESTS[q.id](st.cands[i])!==v) return false;
    return true;
  }
  function available(){
    return Q.filter(function(q){ return !st.asked[q.id] && st.cands.length>1 && !determined(q); });
  }
  function startRound(){
    var pool=available();
    if(st.round===1){ var simple=pool.filter(function(q){return !q.lvl;}); if(simple.length>=PER_ROUND) pool=simple; }
    var n=st.cands.length;
    var scored=pool.map(function(q){
      var y=0, f=TESTS[q.id];
      for(var i=0;i<n;i++) if(f(st.cands[i])) y++;
      return {q:q, s:Math.abs(0.5 - y/n)};
    }).sort(function(a,b){ return a.s-b.s; });
    function fam(q){
      var m=q.t.match(/p\.(nat|cont|league|club|pos|age|retired|shirt|ballon)/);
      return m?m[1]:"x";
    }
    var picks=[], used={};
    for(var i=0;i<scored.length && picks.length<PER_ROUND;i++){
      var q=scored[i].q, f=fam(q);
      if((used[f]||0)>=2) continue;
      used[f]=(used[f]||0)+1; picks.push(q);
    }
    shuffle(picks,st.seed+st.round*7919);
    st.roundQs=picks;
    render();
  }
  function render(){
    el.roundNum.textContent=arn(st.round);
    el.guesses.innerHTML="";
    for(var i=0;i<GUESSES;i++){
      var d=document.createElement("span");
      d.className="dot"+(i<GUESSES-st.guesses?" used":"");
      el.guesses.appendChild(d);
    }
    el.qs.innerHTML="";
    if(!st.roundQs.length){
      var p=document.createElement("p"); p.className="empty"; p.textContent="مفيش أسئلة جديدة"; el.qs.appendChild(p);
    }
    st.roundQs.forEach(function(q){
      var b=document.createElement("button");
      b.type="button"; b.className="qbtn"; b.textContent=q.q;
      b.addEventListener("click",function(){ ask(q); });
      el.qs.appendChild(b);
    });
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
  function ask(q){
    if(st.over||st.asked[q.id]) return;
    var yes=TESTS[q.id](st.player);
    st.asked[q.id]=true;
    st.log.push({q:q.q,a:yes?"أيوه":"لأ"});
    st.cands=st.cands.filter(function(p){ return TESTS[q.id](p)===yes; });
    st.roundQs=st.roundQs.filter(function(x){ return x.id!==q.id; });
    st.askedRound++;
    render();
    if(st.askedRound>=PER_ROUND || !st.roundQs.length || available().length===0) setTimeout(roundModal,320);
  }
  function closeModal(){ el.modal.hidden=true; }
  function openModal(html){ el.card.innerHTML=html; el.modal.hidden=false; }

  function roundModal(){
    if(st.over) return;
    var next=st.round+1;
    openModal(
      '<h2>خلصت أسئلة الجولة '+arn(st.round)+'</h2>'+
      '<p>تبدأ الجولة '+arn(next)+'؟ ولا تخمن اللاعب دلوقتي؟</p>'+
      '<div class="actions">'+
      '<button type="button" class="btn wide" id="doGuess">خمّن اللاعب</button>'+
      '<button type="button" class="btn ghost wide" id="doNext">ابدأ الجولة '+arn(next)+'</button>'+
      '</div>');
    document.getElementById("doGuess").onclick=function(){ guessModal(); };
    document.getElementById("doNext").onclick=function(){ nextRound(); };
  }
  function nextRound(){
    closeModal();
    if(st.over) return;
    st.round++; st.askedRound=0;
    st.log.push({div:"الجولة "+arn(st.round)});
    startRound();
  }
  function guessModal(err){
    openModal(
      '<h2>خمّن اللاعب</h2>'+
      '<p>فاضلك '+arn(st.guesses)+' تخمينات</p>'+
      '<form class="guessbar" id="gForm"><input id="gInput" type="text" placeholder="اكتب الاسم" autocomplete="off" enterkeyhint="go"><button class="btn" type="submit">تأكيد</button></form>'+
      (err?'<p class="err">'+err+'</p>':'')+
      '<div class="actions"><button type="button" class="btn ghost wide" id="backBtn">رجوع للأسئلة</button></div>');
    var inp=document.getElementById("gInput");
    inp.focus();
    document.getElementById("gForm").onsubmit=function(e){
      e.preventDefault();
      var v=inp.value.trim();
      if(!v) return;
      var r=M.match(v,P);
      if(r.ok && r.player.id===st.player.id){ win(); return; }
      st.guesses--;
      render();
      if(st.guesses<=0){ lose(); return; }
      guessModal("مش هو الاسم");
    };
    document.getElementById("backBtn").onclick=function(){ if(st.roundQs.length){ closeModal(); } else { roundModal(); } };
  }
  function win(){
    st.over=true;
    openModal('<h2>عرفته!</h2><p>اللاعب السري كان:</p><div class="name">'+st.player.ar+'<span>'+st.player.en+'</span></div>'+
      '<div class="actions"><button type="button" class="btn wide" id="again">جولة جديدة</button></div>');
    document.getElementById("again").onclick=function(){ newGame(); };
  }
  function lose(){
    st.over=true;
    openModal('<h2>خلصت الـ٣ تخمينات</h2><p>اللاعب السري كان:</p><div class="name">'+st.player.ar+'<span>'+st.player.en+'</span></div>'+
      '<div class="actions"><button type="button" class="btn wide" id="again">جولة جديدة</button></div>');
    document.getElementById("again").onclick=function(){ newGame(); };
  }
  el.endRound.onclick=function(){ roundModal(); };
  newGame();
  if("serviceWorker" in navigator && location.protocol==="https:"){
    window.addEventListener("load",function(){ navigator.serviceWorker.register("sw.js").catch(function(){}); });
  }
})();
