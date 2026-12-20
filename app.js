(function(){
  var P=window.PLAYERS, Q=window.QUESTIONS, QID=window.QUESTIONS_BY_ID, M=window.PlayerMatch;
  var GUESSES=3, ROUNDS=3, PER_ROUND=10;
  var el={
    guesses:document.getElementById("guesses"),
    questions:document.getElementById("questions"),
    log:document.getElementById("log"),
    roundNum:document.getElementById("roundNum"),
    hint:document.getElementById("qsHint"),
    form:document.getElementById("guessForm"),
    input:document.getElementById("guessInput"),
    msg:document.getElementById("msg"),
    nextRound:document.getElementById("nextRound"),
    modal:document.getElementById("modal"),
    cardEmoji:document.getElementById("cardEmoji"),
    cardTitle:document.getElementById("cardTitle"),
    cardText:document.getElementById("cardText"),
    cardName:document.getElementById("cardName"),
    newGame:document.getElementById("newGame")
  };
  var ICONS={
    win:'<svg viewBox="0 0 24 24" width="42" height="42" fill="none" stroke="#c9a86a" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4h10v5a5 5 0 0 1-10 0V4z"/><path d="M7 5H4v2a3 3 0 0 0 3 3"/><path d="M17 5h3v2a3 3 0 0 1-3 3"/><path d="M12 14v4"/><path d="M9 21h6M10 18h4"/></svg>',
    lose:'<svg viewBox="0 0 24 24" width="42" height="42" fill="none" stroke="#e2725b" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/></svg>'
  };
  var AR=["٠","١","٢","٣","٤","٥","٦","٧","٨","٩"];
  function arNum(n){ return String(n).split("").map(function(d){ return AR[+d]||d; }).join(""); }
  var state=null, lastId=0;

  function pick(exclude){
    var pool=P.filter(function(p){return p.id!==exclude;});
    return pool[Math.floor(Math.random()*pool.length)];
  }
  function closure(id){
    var q=QID[id]; if(!q||!q.implies) return;
    q.implies.forEach(function(c){ if(!state.known[c]){ state.known[c]=true; closure(c); } });
  }
  function available(){
    return Q.filter(function(q){ return !state.asked[q.id] && !state.known[q.id]; });
  }
  function roundList(){ return available().slice(0,PER_ROUND); }

  function newGame(){
    state={player:pick(lastId), guesses:GUESSES, asked:{}, known:{}, log:[], round:1, over:false};
    lastId=state.player.id;
    el.modal.hidden=true;
    el.input.value="";
    setMsg("","");
    render();
  }

  function setMsg(text,kind){
    el.msg.textContent=text||"";
    el.msg.className="msg"+(kind?" "+kind:"");
  }

  function renderGuesses(){
    el.guesses.innerHTML="";
    for(var i=0;i<GUESSES;i++){
      var d=document.createElement("span");
      d.className="dot"+(i<GUESSES-state.guesses?" used":"");
      el.guesses.appendChild(d);
    }
  }

  function renderQuestions(){
    var list=roundList();
    el.questions.innerHTML="";
    list.forEach(function(q){
      var b=document.createElement("button");
      b.type="button"; b.className="qbtn"; b.textContent=q.label;
      b.addEventListener("click",function(){ ask(q.id); });
      el.questions.appendChild(b);
    });
    el.hint.hidden = list.length>0 || available().length>0;
    el.roundNum.textContent=arNum(state.round);
  }

  function renderLog(){
    el.log.innerHTML="";
    if(!state.log.length){
      var p=document.createElement("p");
      p.className="log-empty"; p.textContent="لسه مفيش حاجة. دوس على سؤال من اليمين.";
      el.log.appendChild(p); return;
    }
    state.log.forEach(function(entry){
      if(entry.type==="divider"){
        var d=document.createElement("div");
        d.className="divider"; d.textContent=entry.text;
        el.log.appendChild(d); return;
      }
      var box=document.createElement("div");
      box.className="item";
      var q=document.createElement("p"); q.className="q"; q.textContent=entry.q;
      var a=document.createElement("p"); a.className="a"; a.textContent=entry.a;
      box.appendChild(q); box.appendChild(a); el.log.appendChild(box);
    });
    el.log.scrollTop=el.log.scrollHeight;
  }

  function renderRound(){
    if(state.round>=ROUNDS||state.over){ el.nextRound.hidden=true; return; }
    el.nextRound.hidden=false;
    el.nextRound.textContent = state.round===1 ? "ابدأ الجولة التانية" : "ابدأ الجولة التالتة";
  }

  function render(){ renderGuesses(); renderQuestions(); renderLog(); renderRound(); }

  function ask(id){
    if(state.over) return;
    var q=QID[id]; if(!q||state.asked[id]||state.known[id]) return;
    state.asked[id]=true;
    state.log.push({type:"item", q:q.label, a:q.ask(state.player)});
    closure(id);
    render();
  }

  function nextRound(){
    if(state.over||state.round>=ROUNDS) return;
    state.round++;
    state.log.push({type:"divider", text:"الجولة "+arNum(state.round)});
    setMsg("","");
    render();
  }

  function showModal(win,player,note){
    el.cardEmoji.innerHTML=win?ICONS.win:ICONS.lose;
    el.cardTitle.textContent=win?"عرفته!":"خسرت الجولة";
    el.cardText.textContent=win?(note||"اللاعب السري كان:"):"خلصت الـ٣ تخمينات. اللاعب السري كان:";
    el.cardName.innerHTML="";
    el.cardName.appendChild(document.createTextNode(player.ar));
    var s=document.createElement("span"); s.textContent=player.en; el.cardName.appendChild(s);
    el.modal.hidden=false;
    state.over=true; renderRound();
  }

  function win(res){
    var note="";
    if(res.kind==="typo") note="قريبة أوي — الاسم الصح:";
    if(res.kind==="word") note="صح، ده لقبه — الاسم الكامل:";
    showModal(true,state.player,note||"اللاعب السري كان:");
    setMsg("كسبت! اللاعب كان "+state.player.ar,"good");
  }

  function lose(){
    showModal(false,state.player);
    setMsg("خسرت — اللاعب كان "+state.player.ar,"bad");
    renderGuesses();
  }

  el.form.addEventListener("submit",function(e){
    e.preventDefault();
    var raw=el.input.value.trim();
    if(state.over||!raw) return;
    var res=M.match(raw,P);
    if(res.reason==="ambiguous"){
      setMsg("الاسم ده ينطبق على أكتر من لاعب — اكتب الاسم بالكامل.","bad");
      return;
    }
    if(res.ok&&res.player.id===state.player.id){ win(res); return; }
    state.guesses--;
    el.input.value="";
    renderGuesses();
    if(state.guesses<=0){ lose(); return; }
    var left=state.guesses===1?"تخمين واحد":arNum(state.guesses)+" تخمينات";
    if(res.ok) setMsg("غلط — "+res.player.ar+" مش اللاعب السري. فاضلك "+left+".","bad");
    else setMsg("مش لاقي الاسم ده في القائمة. فاضلك "+left+".","bad");
  });

  el.nextRound.addEventListener("click",nextRound);
  el.newGame.addEventListener("click",newGame);

  newGame();

  if("serviceWorker" in navigator && location.protocol==="https:"){
    window.addEventListener("load",function(){
      navigator.serviceWorker.register("sw.js").catch(function(){});
    });
  }
})();
