(function(){
  var ARD=/[\u064B-\u0652\u0670\u0640]/g;
  function norm(s){
    if(!s) return "";
    s=String(s).toLowerCase().trim();
    s=s.replace(ARD,"");
    s=s.replace(/[\u0623\u0625\u0622\u0671]/g,"\u0627").replace(/\u0649/g,"\u064A")
       .replace(/\u0629/g,"\u0647").replace(/\u0624/g,"\u0648").replace(/\u0626/g,"\u064A");
    s=s.replace(/[\u2019'\u2018`\u00B4]/g,"").replace(/[\-_.،,؟?!]/g," ");
    s=s.replace(/[\u0660-\u0669]/g,function(d){return String(d.charCodeAt(0)-0x0660);});
    s=s.replace(/[\u06F0-\u06F9]/g,function(d){return String(d.charCodeAt(0)-0x06F0);});
    s=s.replace(/[^\u0621-\u064Aa-z0-9\s]/g," ");
    return s.replace(/\s+/g," ").trim();
  }
  // extra names the dataset does not contain: answers are still true ("لأ")
  var EXTRA=[
    {t:"nat",v:"السعودية",n:["السعودية","سعودي","سعوديه","saudi","saudi arabia"]},
    {t:"nat",v:"قطر",n:["قطر","قطري","qatar","qatari"]},
    {t:"nat",v:"الإمارات",n:["الإمارات","الامارات","إماراتي","اماراتي","uae","emirati"]},
    {t:"nat",v:"الكويت",n:["الكويت","كويتي","kuwait","kuwaiti"]},
    {t:"nat",v:"العراق",n:["العراق","عراقي","iraq","iraqi"]},
    {t:"nat",v:"الأردن",n:["الأردن","الاردن","أردني","اردني","jordan","jordanian"]},
    {t:"nat",v:"الجزائر",n:["الجزائر","الجزاير","جزائري","algeria","algerian"]},
    {t:"nat",v:"ليبيا",n:["ليبيا","ليبي","libya","libyan"]},
    {t:"nat",v:"السودان",n:["السودان","سوداني","sudan","sudanese"]},
    {t:"cont",v:"أفريقيا",n:["أفريقيا","افريقيا","أفريقي","افريقي","africa","african"]},
    {t:"cont",v:"آسيا",n:["آسيا","اسيا","آسيوي","اسيوي","asia","asian"]}
  ];
  var ENT=(window.ENTITIES||[]).concat(EXTRA).map(function(e){
    return {t:e.t,v:e.v,names:e.n.map(norm).filter(Boolean)};
  });
  function hasWord(hay,needle){
    if(!needle) return false;
    var i=hay.indexOf(needle);
    while(i>=0){
      var before=i===0?" ":hay[i-1], after=(i+needle.length>=hay.length)?" ":hay[i+needle.length];
      if(/\s/.test(before)&&/\s/.test(after)) return true;
      i=hay.indexOf(needle,i+1);
    }
    return false;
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
  function bare(x){ return x.replace(/^ال/,""); }
  function fuzzyHit(q,words,nm){
    if(nm.indexOf(" ")>=0) return false;
    if(nm.length<4) return false;
    var tol=nm.length>=7?2:1;
    for(var i=0;i<words.length;i++){
      var w=words[i];
      if(bare(w)===bare(nm)) continue;
      if(Math.abs(w.length-nm.length)>tol) continue;
      if(lev(w,nm)<=tol) return true;
    }
    return false;
  }
  function parse(text){
    var q=norm(text);
    if(!q||q.length<3) return {ok:false};
    var words=q.split(" ");
    var tests=[], labels=[];
    function push(fn,label){ tests.push(fn); labels.push(label); }
    if(/الكره الذهبيه|كره ذهبيه|ballon|best player|افضل لاعب|افضل لاعب في العالم/.test(q)) push(function(p){return p.ballon===1;},"الكرة الذهبية");
    if(/معتزل|اعتزل|retired|اعتزل اللعب|اعتزلت/.test(q)) push(function(p){return p.retired===true;},"معتزل");
    else if(/لسه بيلعب|لسا بيلعب|still play|بيلعب حاليا|لا يزال يلعب|لسه بيلعب/.test(q)) push(function(p){return p.retired===false;},"لسه بيلعب");
    var mNum=q.match(/(?:رقم|قميص|شيرت|number|shirt)[^\d]{0,12}(\d{1,2})/);
    if(!mNum) mNum=q.match(/(\d{1,2})[^\d]{0,6}(?:رقم|قميص|شيرت)/);
    if(mNum){
      var n=parseInt(mNum[1],10);
      var less=/اقل|اصغر|تحت|اكبر|فوق|اكثر|يساوي|بالظبط|equal|under|over|less|more|below|above/.test(q);
      if(less){
        if(/اقل|اصغر|تحت|under|less|below/.test(q)) push(function(p){return p.shirt<n;},"رقم القميص < "+n);
        else if(/اكبر|فوق|اكثر|over|more|above/.test(q)) push(function(p){return p.shirt>n;},"رقم القميص > "+n);
        else push(function(p){return p.shirt===n;},"رقم القميص = "+n);
      } else push(function(p){return p.shirt===n;},"رقم القميص = "+n);
    }
    var mAge=q.match(/(?:عمر|عمره|سن|age)[^\d]{0,12}(\d{1,2})/)||q.match(/(\d{1,2})[^\d]{0,6}(?:سنه|سنوات|years)/);
    if(mAge){
      var a=parseInt(mAge[1],10);
      if(/اقل|اصغر|تحت|under|less|below/.test(q)) push(function(p){return p.age<a;},"العمر < "+a);
      else if(/اكبر|فوق|اكثر|over|more|above/.test(q)) push(function(p){return p.age>a;},"العمر > "+a);
      else push(function(p){return p.age===a;},"العمر = "+a);
    }
    var best={};
    ENT.forEach(function(e){
      e.names.forEach(function(nm){
        if(nm.length<3) return;
        var hit=hasWord(q,nm)||fuzzyHit(q,words,nm);
        if(!hit) return;
        var cur=best[e.t];
        if(!cur||nm.length>cur.len) best[e.t]={v:e.v,len:nm.length,nm:nm};
      });
    });
    if(best.club){ var cv=best.club.v; push(function(p){return p.club===cv;},"النادي: "+cv); }
    if(best.league){ var lv=best.league.v; push(function(p){return p.league===lv;},"الدوري: "+lv); }
    if(best.nat){ var nv=best.nat.v; push(function(p){return p.nat===nv;},"الجنسية: "+nv); }
    if(best.cont){ var ov=best.cont.v; push(function(p){return p.cont===ov;},"القارة: "+ov); }
    if(best.pos){ var pv=best.pos.v; push(function(p){return p.pos===pv;},"المركز: "+pv); }
    if(!tests.length) return {ok:false};
    return {ok:true, tests:tests, labels:labels,
      test:function(p){ for(var i=0;i<tests.length;i++){ if(!tests[i](p)) return false; } return true; }};
  }
  window.Parse={parse:parse,norm:norm};
})();
