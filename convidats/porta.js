'use strict';
// Porta de la còpia per a convidats. Tot el contingut de d/ és xifrat (AES-GCM): sense la contrasenya, que va dins del QR darrere de «#» i no arriba mai al servidor, no es pot llegir.
const BASE=new URL('./',location.href).href.split('#')[0],q=i=>document.getElementById(i);
const TX={ca:{o:'Obrint…',f:'Escriu la contrasenya que t\'han donat.',m:'Aquesta contrasenya ja no serveix. Demana\'n una de nova a qui t\'ha convidat.',x:'No hi ha connexió. Torna-ho a provar.',n:'Aquest navegador no pot obrir el poble. Prova-ho amb Chrome o Safari, sense finestra privada.',c:'Contrasenya',b:'Entra'},
 es:{o:'Abriendo…',f:'Escribe la contraseña que te han dado.',m:'Esta contraseña ya no sirve. Pide una nueva a quien te invitó.',x:'No hay conexión. Vuelve a intentarlo.',n:'Este navegador no puede abrir el pueblo. Prueba con Chrome o Safari, sin ventana privada.',c:'Contraseña',b:'Entrar'}};
const L=/^es/i.test(navigator.language)?'es':'ca',t=TX[L];document.documentElement.lang=L;q('e').textContent=t.o;q('c').previousSibling.textContent=t.c;q('f').querySelector('button').textContent=t.b;
const demana=x=>{q('f').hidden=false;q('e').textContent=x};
const bd=(mode,fa)=>new Promise((fi,mal)=>{const o=indexedDB.open('convidats',1);o.onupgradeneeded=()=>o.result.createObjectStore('k');o.onerror=()=>mal(o.error);o.onsuccess=()=>{const d=o.result,x=d.transaction('k',mode),r=fa(x.objectStore('k'));x.oncomplete=()=>{d.close();fi(r.result)};x.onerror=()=>mal(x.error)}});
const deriva=async c=>{const m=await crypto.subtle.importKey('raw',new TextEncoder().encode(c),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:new TextEncoder().encode('casserres-convidats-v1'),iterations:300000},m,{name:'AES-GCM',length:256},false,['decrypt'])};
const obre=async k=>{let b;try{const r=await fetch(BASE+'llista',{cache:'no-store'});if(r.status===404)return demana(t.m);if(!r.ok)throw 0;b=await r.arrayBuffer()}catch(e){
  // sense connexió: si ja hi havia entrat, el que té desat al mòbil s'obre igualment
  if(await bd('readonly',s=>s.get('clau')).catch(()=>null)===undefined||!navigator.serviceWorker?.controller)return demana(t.x);return location.replace(BASE+'casserres/')}
 try{await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12)},k,b.slice(12))}catch(e){await bd('readwrite',s=>s.delete('clau')).catch(()=>{});return demana(t.m)}
 try{await bd('readwrite',s=>s.put(k,'clau'));await navigator.serviceWorker.register(BASE+'sw.js',{scope:BASE,updateViaCache:'none'});
  const r=await new Promise((fi,mal)=>{setTimeout(mal,15000);navigator.serviceWorker.getRegistration(BASE).then(async g=>{const w=g.active||g.waiting||g.installing;if(w.state==='activated')return fi();w.addEventListener('statechange',()=>w.state==='activated'&&fi())})})}catch(e){return demana(t.n)}
 location.replace(BASE+'casserres/')};
const entra=async c=>{q('f').hidden=true;q('e').textContent=t.o;if(!window.crypto?.subtle||!navigator.serviceWorker||!window.indexedDB)return demana(t.n);await obre(await deriva(c.toLowerCase().replace(/[^a-z0-9]/g,'')))};
q('f').onsubmit=v=>{v.preventDefault();if(q('c').value.trim())entra(q('c').value)};
const comenca=async()=>{const h=decodeURIComponent(location.hash.slice(1));if(h){history.replaceState(null,'',BASE);return entra(h)}
 let k=null;try{k=await bd('readonly',s=>s.get('clau'))}catch(e){}k?obre(k):demana(t.f)};
addEventListener('hashchange',()=>location.hash.length>1&&comenca());comenca();
