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
  var ENT=(window.ENTITIES||[]).map(function(e){
    return {t:e.t,v:e.v,names:e.n.map(norm).filter(Boolean)};
  });
  function hasWord(hay,needle){
    if(!needle) return false;
    var i=hay.indexOf(needle);
    while(i>=0){
      var before=i===0?" ":hay[i-1], after=(i+needle.length>=hay.length)?" ":hay[i+needle.length];
      if(/[\s]/.test(before)&&/[\s]/.test(after)) return true;
      i=hay.indexOf(needle,i+1);
    }
    return false;
  }
  function parse(text){
    var q=norm(text);
    if(!q||q.length<3) return {ok:false};
    var tests=[], labels=[];
    function push(fn,label){ tests.push(fn); labels.push(label); }
    // ballon
    if(/الكره الذهبيه|كره ذهبيه|ballon|best player|افضل لاعب/.test(q)) push(function(p){return p.ballon===1;},"الكرة الذهبية");
    // retired
    if(/معتزل|اعتزل|retired|اعتزل اللعب/.test(q)) push(function(p){return p.retired===true;},"معتزل");
    else if(/لسه بيلعب|لسا بيلعب|still play|لسه بيلعب|بيلعب حاليا|لا يزال يلعب/.test(q)) push(function(p){return p.retired===false;},"لسه بيلعب");
    // number / age comparisons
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
    var mAge=q.match(/(?:عمر|عمره|سن|age)[^\d]{0,12}(\d{1,2})/)||q.match(/(\d{1,2})[^\d]{0,6}(?:سنه|سنة|سنوات|years)/);
    if(mAge){
      var a=parseInt(mAge[1],10);
      if(/اقل|اصغر|تحت|under|less|below/.test(q)) push(function(p){return p.age<a;},"العمر < "+a);
      else if(/اكبر|فوق|اكثر|over|more|above/.test(q)) push(function(p){return p.age>a;},"العمر > "+a);
      else push(function(p){return p.age===a;},"العمر = "+a);
    }
    // entities: longest name match wins per type
    var best={};
    ENT.forEach(function(e){
      e.names.forEach(function(nm){
        if(nm.length<3) return;
        if(!hasWord(q,nm)) return;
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
