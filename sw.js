'use strict';
// La porta del web privat. A GitHub Pages només hi ha aquests pocs fitxers; tot el visor és al repositori privat i aquí es baixa amb la clau de qui entra.
// Cada fitxer es demana per la seva signatura (blob de git) i queda desat al mòbil: d'una versió nova només es baixa el que canvia.
const API='https://api.github.com/repos/',WEB='jcvillena/casserres-3d',TEXTOS='jcvillena/casserres-3d-textos',BRANCA='main';
const ARREL=new URL('./',self.location).href,MAG='porta-3d',LIMIT=5000,MUT=25000;
// fitxers d'aquesta carpeta pública: no surten mai del repositori privat (el manifest i les icones els llegeix el sistema, sense clau)
const MEUS=/^(sw\.js|porta\.js|clau\.js|app\.webmanifest|icona-(192|512|mask-512|apple-180)\.png)$/;
const TIPUS={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',mjs:'text/javascript; charset=utf-8',json:'application/json',jpg:'image/jpeg',png:'image/png',svg:'image/svg+xml',css:'text/css',mp3:'audio/mpeg',wasm:'application/wasm',txt:'text/plain; charset=utf-8',webmanifest:'application/manifest+json'};
const tipus=f=>TIPUS[f.split('.').pop()]||'application/octet-stream',cau=()=>caches.open(MAG),text=async r=>r?r.text():'';
class Clau extends Error{}
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));

// ---------- la clau: la pàgina la copia de localStorage (que aquí no es pot llegir) a indexedDB
const clau=()=>new Promise(fi=>{const o=indexedDB.open('porta',1);o.onupgradeneeded=()=>o.result.createObjectStore('k');o.onerror=()=>fi('');
 o.onsuccess=()=>{const q=o.result.transaction('k').objectStore('k').get('clau');q.onsuccess=()=>{o.result.close();fi(q.result||'')};q.onerror=()=>{o.result.close();fi('')}}});
const crida=async(cami,accept,senyal)=>{const k=await clau();if(!k)throw new Clau;
 const r=await fetch(API+cami,{headers:{Accept:accept,Authorization:'Bearer '+k,'X-GitHub-Api-Version':'2022-11-28'},signal:senyal});if(r.ok)return r;
 if(r.status===401||r.status===404||r.status===403&&r.headers.get('x-ratelimit-remaining')!=='0'&&!r.headers.get('retry-after'))throw new Clau(String(r.status));throw Error('GitHub '+r.status)};

// ---------- la llista de fitxers de cada versió: {camí: signatura}
const arbres=new Map;let mirat=0,mirant=null;
const arbre=async s=>{if(!s)return null;if(!arbres.has(s)){const r=await(await cau()).match(ARREL+'?arbre='+s);if(!r)return null;arbres.set(s,await r.json())}return arbres.get(s)};
const nota=async(n,v)=>{const m=await cau(),u=ARREL+'?nota='+n;if(v===undefined)return text(await m.match(u));await m.put(u,new Response(v))};
// demana a GitHub quina és l'última versió i en torna la signatura
const mira=()=>mirant||=(async()=>{try{const t=AbortSignal.timeout(LIMIT*3),s=(await(await crida(`${WEB}/commits/${BRANCA}`,'application/vnd.github.sha',t)).text()).trim();
  if(!/^[0-9a-f]{40}$/.test(s))throw Error('resposta estranya');
  if(!await arbre(s)){const j=await(await crida(`${WEB}/git/trees/${s}?recursive=1`,'application/vnd.github+json',t)).json();if(j.truncated||!Array.isArray(j.tree))throw Error('llista incompleta');
   const L=Object.fromEntries(j.tree.filter(x=>x.type==='blob').map(x=>[x.path,x.sha]));await(await cau()).put(ARREL+'?arbre='+s,new Response(JSON.stringify(L)));arbres.set(s,L)}
  await nota('darrera',s);mirat=Date.now();return s}finally{mirant=null}})();
const espera=(p,ms)=>{let t;return Promise.race([p,new Promise((_,n)=>{t=setTimeout(()=>n(Error('temps')),ms)})]).finally(()=>clearTimeout(t))};
// cada pàgina oberta es queda amb la versió amb què s'ha obert
const obertes=new Map,fixa=async(id,s)=>{if(!id)return;obertes.set(id,s);await nota('p-'+id,s)};
const versio=async id=>obertes.get(id)||id&&await nota('p-'+id)||await nota('darrera')||await mira();

// ---------- un fitxer: del mòbil o de GitHub. La baixada segueix encara que la pàgina es cansi d'esperar, i així el proper intent ja la troba feta
const baixant=new Map;
async function cos(sha,passa){const u=ARREL+'?blob='+sha,m=await cau(),c=await m.match(u)||passa&&await m.match(u+'&passa');if(c)return{c};
 if(!baixant.has(sha)){const D={};baixant.set(sha,D);D.p=(async()=>{const a=new AbortController;let t;const viu=()=>{clearTimeout(t);t=setTimeout(()=>a.abort(),MUT)};viu();
   const r=await crida(`${WEB}/git/blobs/${sha}`,'application/vnd.github.raw+json',a.signal),[x,y]=r.body.getReader?r.body.tee():[];D.viu=x;
   D.tot=(async()=>{const l=y.getReader(),T=[];for(;;){const{done,value}=await l.read();if(done)break;viu();T.push(value)}clearTimeout(t);const b=new Blob(T);
     try{await m.put(u+(passa?'&passa':''),new Response(b))}catch(e){}return b})();D.tot.finally(()=>{clearTimeout(t);baixant.delete(sha)}).catch(()=>{})})();D.p.catch(()=>baixant.delete(sha))}
 return{D:baixant.get(sha)}}
async function fitxer(e,f,sha){const q=e.request,ra=/^bytes=(\d+)-(\d*)$/.exec(q.headers.get('range')||''),h={'content-type':tipus(f)};
 // el que visor.js ja desa pel seu compte (?s=) i les veus només es guarden de passada
 const{c,D}=await cos(sha,/[?&]s=/.test(q.url)||/\.mp3$/.test(f));if(D)await D.p;
 if(D)e.waitUntil(D.tot.catch(()=>{}));
 if(D&&!ra&&D.viu){const v=D.viu;D.viu=null;return new Response(v,{headers:h})}
 const b=c?await c.blob():await D.tot;if(!ra)return new Response(b,{headers:h});
 const i=+ra[1],j=Math.min(ra[2]?+ra[2]:b.size-1,b.size-1);if(i>j)return new Response(null,{status:416,headers:{'content-range':`bytes */${b.size}`}});
 return new Response(b.slice(i,j+1),{status:206,headers:{...h,'accept-ranges':'bytes','content-range':`bytes ${i}-${j}/${b.size}`,'content-length':String(j-i+1)}})}

const cami=u=>decodeURIComponent(u.split(/[?#]/)[0].slice(ARREL.length)),falta=()=>new Response('No hi és',{status:404,headers:{'content-type':'text/plain; charset=utf-8'}});
const porta=()=>fetch(ARREL,{cache:'no-cache'});
async function pagina(e){if(new URL(e.request.url).searchParams.has('prova')||!await clau())return porta();
 let s;try{const p=mira();e.waitUntil(p.catch(()=>{}));s=await espera(p,await nota('sencera')?LIMIT:LIMIT*4)}catch(x){if(x instanceof Clau)return porta();s=await nota('sencera')||await nota('darrera');if(!await arbre(s))return porta()}
 const L=await arbre(s);let f=cami(e.request.url);if(!f||f.endsWith('/'))f+='index.html';else if(L[f+'/index.html'])return Response.redirect(ARREL+f+'/'+new URL(e.request.url).search,302);
 if(!L[f])return falta();await fixa(e.resultingClientId,s);
 let r;try{r=await fitxer(e,f,L[f])}catch(x){if(x instanceof Clau)return porta();
  // la versió nova no es pot baixar: s'obre l'última que va quedar sencera
  const v=await nota('sencera'),A=await arbre(v);if(!A?.[f])return porta();await fixa(e.resultingClientId,v);r=await fitxer(e,f,A[f])}
 if(!/\.html$/.test(f))return r;return new Response((await r.text()).replace('</head>',`<script src="${ARREL}clau.js"></script></head>`),{headers:{'content-type':TIPUS.html}})}
async function peca(e,f){
 if(/(^|\/)versio\.txt$/.test(f)){if(Date.now()-mirat>10000)try{await mira()}catch(x){if(!(x instanceof Clau))return Response.error()}const L=await arbre(await nota('darrera'));return L?.[f]?fitxer(e,f,L[f]):falta()}
 const L=await arbre(await versio(e.clientId));return L?.[f]?fitxer(e,f,L[f]):falta()}
// els textos i les fotos que es posen amb «Edita» són en un altre repositori: es demanen amb la clau i, si encara és públic i la clau no hi arriba, com sempre
async function textos(q,f){try{const r=await crida(`${TEXTOS}/contents/${f.split('/').map(x=>encodeURIComponent(decodeURIComponent(x))).join('/')}?ref=${BRANCA}`,'application/vnd.github.raw+json',q.signal);return new Response(r.body,{headers:{'content-type':tipus(f)}})}catch(e){return fetch(q)}}
const CRU=`https://raw.githubusercontent.com/${TEXTOS}/${BRANCA}/`;
self.addEventListener('fetch',e=>{const q=e.request,u=q.url;if(q.method!=='GET')return;
 if(u.startsWith(CRU))return e.respondWith(textos(q,u.split(/[?#]/)[0].slice(CRU.length)));
 if(u.startsWith(API+TEXTOS)&&!q.headers.has('authorization'))return e.respondWith((async()=>{const k=await clau();if(!k)return fetch(q);const h=new Headers(q.headers);h.set('Authorization','Bearer '+k);const r=await fetch(u,{headers:h,cache:q.cache});return r.status===401||r.status===403?fetch(q):r})());
 if(!u.startsWith(ARREL))return;if(q.mode==='navigate')return e.respondWith(pagina(e));
 const f=cami(u);if(!MEUS.test(f))e.respondWith(peca(e,f).catch(()=>Response.error()))});

// el poble ja és obert (instala.js): aquesta versió és sencera i es treu el que ja no és de cap versió vigent
self.addEventListener('message',e=>{if(e.data?.desa)e.waitUntil(neteja(e.source?.id).catch(()=>{}))});
async function neteja(id){const s=await versio(id);if(!await arbre(s))return;await nota('sencera',s);
 const m=await cau(),D=await nota('darrera'),vius=new Set((await self.clients.matchAll()).map(c=>c.id)),V=new Set([s,D]);for(const c of vius)V.add(await nota('p-'+c));
 const bons=new Set;for(const v of V)for(const b of Object.values(await arbre(v)||{}))bons.add(b);
 for(const q of await m.keys()){const p=new URL(q.url).searchParams,b=p.get('blob'),a=p.get('arbre'),n=p.get('nota');
  if(b&&(p.has('passa')||!bons.has(b))||a&&!V.has(a)||n?.startsWith('p-')&&!vius.has(n.slice(2)))await m.delete(q)}}
