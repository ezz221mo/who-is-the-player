(function(){
  var AR_DIAC=/[\u064B-\u0652\u0670\u0640]/g;
  function norm(s){
    if(!s) return "";
    s=String(s).toLowerCase().trim();
    s=s.replace(AR_DIAC,"");
    s=s.replace(/[\u0623\u0625\u0622\u0671]/g,"\u0627");
    s=s.replace(/\u0649/g,"\u064A").replace(/\u0629/g,"\u0647").replace(/\u0624/g,"\u0648").replace(/\u0626/g,"\u064A");
    s=s.replace(/[\u2019'\u2018`\u00B4]/g,"").replace(/[\-_.]/g," ");
    s=s.replace(/[^\u0621-\u064Aa-z0-9\s]/g," ");
    s=s.replace(/\s+/g," ").trim();
    return s;
  }
  function lev(a,b){
    a=a.replace(/\s/g,"");b=b.replace(/\s/g,"");
    var n=a.length,m=b.length,i,j,prev=[],cur=[];
    if(!n) return m; if(!m) return n;
    for(j=0;j<=m;j++)prev[j]=j;
    for(i=1;i<=n;i++){
      cur[0]=i;
      for(j=1;j<=m;j++){
        var cost=a[i-1]===b[j-1]?0:1;
        cur[j]=Math.min(prev[j]+1,cur[j-1]+1,prev[j-1]+cost);
      }
      var t=prev;prev=cur;cur=t;
    }
    return prev[m];
  }
  function allowed(name){
    var L=name.replace(/\s/g,"").length;
    return L<=5?1:2;
  }
  function candidates(p){ return [p.ar,p.en].map(norm).filter(Boolean); }
  function words(p){
    var out=[];
    candidates(p).forEach(function(c){ c.split(" ").forEach(function(w){ if(w.length>=4) out.push(w); }); });
    return out;
  }
  function match(guess, players){
    var g=norm(guess);
    if(!g) return {ok:false,reason:"empty"};
    var exact=players.filter(function(p){return candidates(p).indexOf(g)>=0;});
    if(exact.length===1) return {ok:true,player:exact[0],distance:0,kind:"exact"};
    if(exact.length>1) return {ok:false,reason:"ambiguous"};

    var wordExact=players.filter(function(p){return words(p).indexOf(g)>=0;});
    if(wordExact.length===1) return {ok:true,player:wordExact[0],distance:0,kind:"word"};
    if(wordExact.length>1) return {ok:false,reason:"ambiguous"};

    var bestFull=null, bestWord=null;
    players.forEach(function(p){
      candidates(p).forEach(function(c){
        var d=lev(g,c);
        if(!bestFull||d<bestFull.d) bestFull={p:p,d:d,name:c};
      });
      words(p).forEach(function(w){
        var d=lev(g,w);
        if(!bestWord||d<bestWord.d) bestWord={p:p,d:d,word:w};
      });
    });
    function uniqueWinner(hit){
      var d=hit.d;
      return !players.some(function(p){
        if(p.id===hit.p.id) return false;
        return candidates(p).some(function(c){return lev(g,c)<=d;}) || words(p).some(function(w){return lev(g,w)<=d;});
      });
    }
    if(bestWord && bestWord.d>0 && bestWord.d<=allowed(bestWord.word) && uniqueWinner(bestWord))
      return {ok:true,player:bestWord.p,distance:bestWord.d,kind:"typo"};
    if(bestFull && bestFull.d<=allowed(bestFull.name) && uniqueWinner(bestFull))
      return {ok:true,player:bestFull.p,distance:bestFull.d,kind:"typo"};
    return {ok:false,reason:"wrong"};
  }
  var api={norm:norm,lev:lev,allowed:allowed,match:match};
  if(typeof module!=="undefined"&&module.exports) module.exports=api;
  if(typeof window!=="undefined") window.PlayerMatch=api;
})();
