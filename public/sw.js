// Cantine OFY - service worker : l'application s'ouvre même sans connexion
const V='cantine-v54';
const BASE=['/','/index.html','/manifest2.webmanifest','/icon3-192.png','/icon3-512.png','/icon3-maskable-512.png','/avis.jpg','/qrcode.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>Promise.all(BASE.map(u=>fetch(u,{cache:'no-store'}).then(r=>{if(r.ok)return c.put(u,r)}).catch(()=>{})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V&&k.startsWith('cantine-')).map(async k=>{
  // garder une copie des anciennes pages au cas où la nouvelle n'a pas pu être téléchargée
  const o=await caches.open(k),n=await caches.open(V);for(const rq of await o.keys()){if(!(await n.match(rq))){const m=await o.match(rq);if(m)await n.put(rq,m)}}return caches.delete(k)}))).then(()=>self.clients.claim()))});
const delai=(p,ms)=>new Promise((ok,ko)=>{const t=setTimeout(()=>ko(new Error('lent')),ms);p.then(r=>{clearTimeout(t);ok(r)},e=>{clearTimeout(t);ko(e)})});
const garde=(rq,res)=>{if(res&&res.ok){const cp=res.clone();caches.open(V).then(c=>c.put(rq,cp)).catch(()=>{})}return res};
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin)return;
  if(u.pathname.startsWith('/api/')||u.pathname==='/verifier'||u.pathname==='/version.json'||u.pathname==='/reparer.html')return;
  const page=r.mode==='navigate'||u.pathname==='/'||u.pathname.endsWith('.html');
  if(page){
    // page : réseau si rapide (4 s), sinon la copie gardée sur le téléphone
    const cle='/index.html',net=fetch(r,{cache:'no-store'}).then(res=>{if(res&&res.ok){const cp=res.clone();caches.open(V).then(c=>c.put(cle,cp)).catch(()=>{})}return res});
    // réseau lent : on montre la copie du téléphone, mais on finit quand même de télécharger la nouvelle page pour la prochaine ouverture
    e.waitUntil(net.then(()=>{},()=>{}));
    e.respondWith(delai(net,4000).catch(async()=>{const m=await caches.match(cle)||await caches.match('/',{ignoreSearch:true});if(m)return m;return net}));
    return}
  // images, icônes, scripts : copie du téléphone d'abord, mise à jour en arrière-plan
  e.respondWith(caches.match(r,{ignoreSearch:true}).then(m=>{const net=fetch(r).then(res=>garde(r,res));if(m){net.catch(()=>{});return m}return net}))});
