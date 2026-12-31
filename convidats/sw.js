'use strict';
// Desxifra al mòbil els fitxers de la còpia per a convidats. Al web i a la memòria del navegador només hi ha els fitxers xifrats.
// A cada entrada torna a mirar «llista»: si ja no hi és o la contrasenya ha canviat, esborra el que hi havia desat i torna a la porta.
const ARREL=new URL('./',self.location).href,MAG='convidats-3d',PORTA=/^(|index\.html|sw\.js|porta\.js|llista|d\/.*)$/;
const TIPUS={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',json:'application/json',jpg:'image/jpeg',png:'image/png',svg:'image/svg+xml',css:'text/css',mp3:'audio/mpeg',mp4:'video/mp4',txt:'text/plain; charset=utf-8',glb:'model/gltf-binary',woff2:'font/woff2'};
const cau=()=>caches.open(MAG),bd=(mode,fa)=>new Promise((fi,mal)=>{const o=indexedDB.open('convidats',1);o.onupgradeneeded=()=>o.result.createObjectStore('k');o.onerror=()=>mal(o.error);o.onsuccess=()=>{const d=o.result,x=d.transaction('k',mode),r=fa(x.objectStore('k'));x.oncomplete=()=>{d.close();fi(r.result)};x.onerror=()=>mal(x.error)}});
const clau=()=>bd('readonly',s=>s.get('clau')),obre=(k,b)=>crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12)},k,b.slice(12));
self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
let L=null;const llegeix=async(k,b)=>JSON.parse(new TextDecoder().decode(await obre(k,b)));
async function tanca(){L=null;await bd('readwrite',s=>s.delete('clau'));await caches.delete(MAG);for(const n of await caches.keys()){const m=await caches.open(n);for(const q of await m.keys())if(q.url.startsWith(ARREL))await m.delete(q)}}
class Fora extends Error{}
// xarxa=true: a l'entrada; si no hi ha connexió val l'última llista desada
async function llista(xarxa){if(L&&!xarxa)return L;const k=await clau();if(!k)throw new Fora;const m=await cau(),u=ARREL+'llista';let r=null;
 if(xarxa)try{r=await fetch(u,{cache:'no-store',signal:AbortSignal.timeout(8000)})}catch(e){}
 if(r?.status===404){await tanca();throw new Fora}
 if(r?.ok){const b=await r.arrayBuffer();try{L=await llegeix(k,b)}catch(e){await tanca();throw new Fora}await m.put(u,new Response(b));
  const bons=new Set(Object.values(L).map(n=>ARREL+'d/'+n));for(const q of await m.keys())if(q.url!==u&&!bons.has(q.url))await m.delete(q);return L}
 const c=await m.match(u);if(!c){if(xarxa)throw Error('xarxa');return llista(true)}return L=await llegeix(k,await c.arrayBuffer())}
const baixant=new Map,xifrat=n=>{if(!baixant.has(n))baixant.set(n,(async()=>{const m=await cau(),u=ARREL+'d/'+n,c=await m.match(u);if(c)return c.arrayBuffer();const r=await fetch(u);if(!r.ok)throw Error(r.status);const b=await r.arrayBuffer();try{await m.put(u,new Response(b))}catch(e){}return b})().finally(()=>baixant.delete(n)));return baixant.get(n)};
async function serveix(e,f,entrada){const l=await llista(entrada);if(!f||f.endsWith('/'))f+='index.html';if(!l[f]){if(l[f+'/index.html'])return Response.redirect(ARREL+f+'/',302);return new Response('No hi és',{status:404})}
 const b=await obre(await clau(),await xifrat(l[f])),h={'content-type':TIPUS[f.split('.').pop()]||'application/octet-stream','accept-ranges':'bytes','x-robots-tag':'noindex'},ra=/^bytes=(\d+)-(\d*)$/.exec(e.request.headers.get('range')||'');
 if(!ra)return new Response(b,{headers:h});const n=b.byteLength,i=+ra[1],j=Math.min(ra[2]?+ra[2]:n-1,n-1);if(i>j)return new Response(null,{status:416,headers:{'content-range':`bytes */${n}`}});
 return new Response(b.slice(i,j+1),{status:206,headers:{...h,'content-range':`bytes ${i}-${j}/${n}`,'content-length':String(j-i+1)}})}
self.addEventListener('fetch',e=>{const q=e.request;if(q.method!=='GET'||!q.url.startsWith(ARREL))return;const f=decodeURIComponent(q.url.split(/[?#]/)[0].slice(ARREL.length));if(PORTA.test(f))return;
 const nav=q.mode==='navigate';e.respondWith(serveix(e,f,nav).catch(x=>nav?Response.redirect(ARREL,302):Response.error()))});
