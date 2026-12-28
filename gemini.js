(function(){
  "use strict";
  /* مسار Gemini الاحتياطي: يُستدعى فقط لو السؤال مش مفهوم محليًا.
     اللعبة static، فالمفتاح لا يوضع هنا أبدًا؛ الطلب يروح لبروكسي سيرفرلس
     (proxy/api/ask.js) يمسك المفتاح في env ويرجع «أيوة» أو «لا» فقط.
     مهلة ٣ ثوانٍ كحد أقصى، وأي فشل يرجع خطأ واضحًا فتظهر رسالة عدم فهم
     من غير ما تضيع الجولة. */
  var TIMEOUT_MS=3000;
  var FIELDS={
    player:["ar","en","nat","cont","club","league","pos","age","retired","shirt","ballon","skin","hair","beard","height"],
    team:["ar","en","league","country","city","capital","founded","colors","pattern","stadium","capacity","leagueTitles","continental","nickname"],
    nation:["ar","en","confed","arab","wcTitles","confedTitles","lastWC","flagColors","flagStar","flagCrescent","nickname"]
  };
  function targetFacts(kind,secret){
    var out={},fields=FIELDS[kind]||FIELDS.player;
    fields.forEach(function(f){ if(secret[f]!==undefined) out[f]=secret[f]; });
    return out;
  }
  function parseAnswer(raw){
    if(raw===true) return "أيوة";
    if(raw===false) return "لا";
    var s=String(raw==null?"":raw).trim().replace(/[.!؟?]/g,"");
    if(["أيوة","ايوه","أيوه","نعم","yes","true"].indexOf(s)>=0) return "أيوة";
    if(["لا","لأ","no","false"].indexOf(s)>=0) return "لا";
    return null;
  }
  function endpoint(opts){
    if(opts&&opts.endpoint) return opts.endpoint;
    var cfg=(typeof window!=="undefined"&&window.GAME_CONFIG)||{};
    return cfg.geminiProxyUrl||"";
  }
  function ask(opts){
    opts=opts||{};
    var url=endpoint(opts);
    if(!url){
      var e=new Error("gemini proxy not configured"); e.code="not_configured";
      return Promise.reject(e);
    }
    var fetchImpl=opts.fetchImpl||(typeof fetch!=="undefined"?fetch:null);
    if(!fetchImpl){
      var e2=new Error("fetch unavailable"); e2.code="unavailable";
      return Promise.reject(e2);
    }
    var timeoutMs=opts.timeoutMs||TIMEOUT_MS;
    var controller=(typeof AbortController!=="undefined")?new AbortController():null;
    var timer=null;
    var timeout=new Promise(function(_,reject){
      timer=setTimeout(function(){
        if(controller) controller.abort();
        var e=new Error("gemini timeout"); e.code="timeout"; reject(e);
      },timeoutMs);
    });
    var request=fetchImpl(url,{
      method:"POST",
      headers:{"Content-Type":"application/json"},
      body:JSON.stringify({
        question:String(opts.question||"").slice(0,300),
        kind:opts.kind,
        target:targetFacts(opts.kind,opts.target||{})
      }),
      signal:controller?controller.signal:undefined
    }).then(function(res){
      if(res.status===422){
        var e0=new Error("off topic"); e0.code="off_topic"; throw e0;
      }
      if(!res.ok){
        var e=new Error("gemini proxy "+res.status); e.code="proxy_error"; throw e;
      }
      return res.json();
    }).then(function(data){
      var answer=parseAnswer(data&&data.answer);
      if(!answer){
        var e=new Error("gemini answer invalid"); e.code="invalid_answer"; throw e;
      }
      return answer;
    });
    return Promise.race([request,timeout]).then(function(answer){
      clearTimeout(timer); return answer;
    },function(err){
      clearTimeout(timer); throw err;
    });
  }
  /* تخمين اسم لاعب من هينتس كلمة واحدة — لمود «تحدي كلمة السر» (الجولة ١).
     نفس البروكسي، ويرجع {name} بس. أي فشل يرجّع خطأ والتخمين المحلي بيكمّل. */
  function guessName(opts){
    opts=opts||{};
    var url=endpoint(opts);
    var fetchImpl=opts.fetchImpl||(typeof fetch!=="undefined"?fetch:null);
    if(!url||!fetchImpl){
      var e=new Error("gemini proxy not configured"); e.code="not_configured";
      return Promise.reject(e);
    }
    var hints=(opts.hints||[]).slice(0,50).map(function(h){ return String(h).slice(0,40); });
    var previousGuesses=(opts.previousGuesses||[]).slice(0,100)
      .map(function(n){ return String(n).replace(/\s+/g," ").trim().slice(0,60); }).filter(Boolean);
    if(!hints.length){
      var e2=new Error("no hints"); e2.code="bad_request";
      return Promise.reject(e2);
    }
    var controller=(typeof AbortController!=="undefined")?new AbortController():null;
    var timer=null;
    var timeout=new Promise(function(_,reject){
      timer=setTimeout(function(){
        if(controller) controller.abort();
        var e=new Error("gemini timeout"); e.code="timeout"; reject(e);
      },opts.timeoutMs||12000);
    });
    var request=fetchImpl(url,{
      method:"POST",
      headers:{"Content-Type":"application/json"},
      body:JSON.stringify({mode:"guess",hints:hints,previousGuesses:previousGuesses}),
      signal:controller?controller.signal:undefined
    }).then(function(res){
      if(!res.ok){ var e=new Error("gemini proxy "+res.status); e.code="proxy_error"; throw e; }
      return res.json();
    }).then(function(data){
      var name=data&&data.name?String(data.name).replace(/\s+/g," ").trim().slice(0,60):"";
      if(!name){ var e=new Error("no name"); e.code="invalid_answer"; throw e; }
      return name;
    });
    return Promise.race([request,timeout]).then(function(name){
      clearTimeout(timer); return name;
    },function(err){ clearTimeout(timer); throw err; });
  }
  var api={ask:ask,parseAnswer:parseAnswer,targetFacts:targetFacts,guessName:guessName,TIMEOUT_MS:TIMEOUT_MS};
  if(typeof module!=="undefined"&&module.exports) module.exports=api;
  if(typeof window!=="undefined") window.GeminiFallback=api;
})();
