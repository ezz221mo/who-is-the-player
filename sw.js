var CACHE="malaab-v12";
var ASSETS=["./","./index.html","./style.css?v=12","./app.js?v=12","./players.js?v=12",
"./appearance.js?v=12","./teams.js?v=12","./nations.js?v=12","./entities.js?v=12",
"./question-bank.js?v=12","./lexicon.js?v=12","./topic.js?v=12","./password.js?v=12","./parse.js?v=12","./config.js?v=12","./gemini.js?v=12","./match.js?v=12","./bg.svg","./favicon.svg","./ball.svg","./ball-pattern.svg",
"./manifest.json","./apple-touch-icon.png","./icon-192.png","./icon-512.png"];
self.addEventListener("install",function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){
    return Promise.all(ASSETS.map(function(u){return c.add(u).catch(function(){});}));
  }).then(function(){return self.skipWaiting();}));
});
self.addEventListener("activate",function(e){
  e.waitUntil(caches.keys().then(function(keys){
    return Promise.all(keys.filter(function(k){return k!==CACHE;}).map(function(k){return caches.delete(k);}));
  }).then(function(){return self.clients.claim();}));
});
self.addEventListener("fetch",function(e){
  var req=e.request;
  if(req.method!=="GET") return;
  var url=new URL(req.url);
  if(url.origin!==location.origin) return;
  if(req.mode==="navigate"||req.destination==="document"){
    e.respondWith(fetch(req,{cache:"no-store"}).catch(function(){
      return caches.match("./index.html").then(function(r){return r||caches.match("./");});
    }));
    return;
  }
  e.respondWith(caches.match(req).then(function(hit){
    var net=fetch(req).then(function(res){
      var copy=res.clone();
      caches.open(CACHE).then(function(c){c.put(req,copy);}).catch(function(){});
      return res;
    }).catch(function(){ return hit; });
    return hit||net;
  }));
});
