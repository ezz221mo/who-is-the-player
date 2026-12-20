var CACHE="malaab-v6";
var ASSETS=["./style.css?v=6","./app.js?v=6","./players.js?v=6","./entities.js?v=6","./parse.js?v=6","./match.js?v=6","./bg.svg","./icon-48.png","./icon-96.png","./icon-144.png","./icon-152.png","./favicon.svg","./manifest.json","./apple-touch-icon.png","./icon-192.png","./icon-512.png"];
self.addEventListener("install",function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){return c.addAll(ASSETS).catch(function(){});}).then(function(){return self.skipWaiting();}));
});
self.addEventListener("activate",function(e){
  e.waitUntil(caches.keys().then(function(keys){
    return Promise.all(keys.filter(function(k){return k!==CACHE;}).map(function(k){return caches.delete(k);}));
  }).then(function(){return self.clients.claim();}).then(function(){
    return self.clients.matchAll({type:"window"}).then(function(list){
      list.forEach(function(c){ c.postMessage({type:"reload"}); });
    });
  }));
});
self.addEventListener("fetch",function(e){
  var req=e.request;
  if(req.method!=="GET") return;
  var url=new URL(req.url);
  if(url.origin!==location.origin) return;
  if(req.mode==="navigate"||req.destination==="document"){
    e.respondWith(fetch(req,{cache:"no-store"}).catch(function(){ return caches.match("./"); }));
    return;
  }
  e.respondWith(caches.match(req).then(function(hit){
    if(hit) return hit;
    return fetch(req).then(function(res){
      var copy=res.clone();
      caches.open(CACHE).then(function(c){c.put(req,copy);}).catch(function(){});
      return res;
    });
  }));
});
