'use strict';
// Sense una clau que GitHub accepti aquí no hi ha res: el visor és en un repositori privat.
const BASE=document.currentScript.src.replace(/[^/]*$/,''),API='https://api.github.com/repos/jcvillena/',K='pendents.clau',q=i=>document.getElementById(i),PARAMS=new URLSearchParams(location.search),PROVA=PARAMS.has('comprova');
const llegeix=()=>{try{return localStorage.getItem(K)||''}catch{return''}};
const passa=k=>new Promise((fi,mal)=>{const o=indexedDB.open('porta',1);o.onupgradeneeded=()=>o.result.createObjectStore('k');o.onerror=()=>mal(o.error);o.onsuccess=()=>{const d=o.result,t=d.transaction('k','readwrite');t.objectStore('k').put(k,'clau');t.oncomplete=()=>{d.close();fi()};t.onerror=()=>mal(t.error)}});
const gh1=(cami,k,o={})=>fetch(API+cami,{cache:'no-store',...o,signal:AbortSignal.timeout(20000),headers:{Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28',Authorization:'Bearer '+k}});
// els repositoris es van dir «casserres-3d…» fins al 30/12/2026: si amb el nom nou no hi són, es prova amb el d'abans
const gh=async(cami,k,o)=>{const r=await gh1(cami,k,o);if(r.status!==404)return r;const s=await gh1(cami.replace(/^pobles/,'casserres'),k,o);return s.status===404?r:s};
const demana=t=>{q('form').hidden=false;q('b').disabled=false;q('e').textContent=t||''};
const obre=async k=>{q('e').textContent='Obrint…';
 // qui és l'amo no ho decideix aquesta pàgina sinó GitHub: els pendents són privats, i una clau d'una altra persona no hi entra
 for(const r of['pobles-3d-pendents','pobles-3d']){let x;try{x=await gh(r,k)}catch{return demana('No hi ha connexió. Torna-ho a provar.')}
  if(!x.ok)return demana(x.status===401?'Aquesta clau no serveix o ha caducat.':x.status===404||x.status===403&&x.headers.get('x-ratelimit-remaining')!=='0'?`A la clau li falta el repositori «${r}».`:'GitHub no respon bé. Torna-ho a provar d\'aquí a una estona.')}
 try{localStorage.setItem(K,k)}catch{}
 if(!navigator.serviceWorker)return demana('Aquest navegador no pot obrir el visor. Prova-ho amb Chrome, sense finestra d\'incògnit.');
 try{await passa(k);await navigator.serviceWorker.register(BASE+'sw.js',{scope:BASE,updateViaCache:'none'});const r=await navigator.serviceWorker.ready;
  if(r.active.state!=='activated')await new Promise(f=>r.active.addEventListener('statechange',f,{once:true}))}catch{return demana('No s\'ha pogut preparar el visor. Torna-ho a provar.')}
 let n=0;try{n=+sessionStorage.getItem('porta-n')||0;sessionStorage.setItem('porta-n',n+1)}catch{}
 if(n>2){try{sessionStorage.removeItem('porta-n')}catch{}return demana('La clau és bona, però el visor no s\'obre. Tanca la pestanya i torna-ho a provar.')}
 location.reload()};
// ?comprova : diu si la clau arriba a cada repositori. Crea un tros de text solt, que no queda enlloc, perquè mentre un repositori és públic llegir-lo no demostra res
const comprova=async k=>{q('form').hidden=true;const l=q('l');l.hidden=false;let tot=true;
 for(const[r,n]of[['pobles-3d','El visor'],['pobles-3d-pendents','Els pendents i el panell'],['pobles-3d-textos','Els textos i les fotos']]){const li=document.createElement('li');li.textContent=n+': mirant…';l.append(li);let t;
  try{const x=await gh(r+'/git/blobs',k,{method:'POST',body:JSON.stringify({content:'prova',encoding:'utf-8'})});t=x.ok?'✓ la clau hi arriba':x.status===401?'✗ la clau no serveix':`✗ falta «${r}» a la clau`;tot&&=x.ok}catch{t='sense connexió';tot=false}li.textContent=n+': '+t}
 q('e').textContent=tot?'La clau arriba a tot arreu.':'A la clau li falta alguna cosa.';const a=document.createElement('a');a.href=BASE;a.textContent='Obre el visor';q('l').after(a)};
q('form').onsubmit=v=>{v.preventDefault();const k=q('c').value.trim();if(!/^github_pat_\w{20,}$/.test(k))return demana('Això no sembla la clau: ha de començar per «github_pat_».');q('b').disabled=true;try{sessionStorage.removeItem('porta-n')}catch{}
 if(PROVA){try{localStorage.setItem(K,k)}catch{}return comprova(k)}obre(k)};
// ?prova era la comprovació d'abans de tancar el web: el navegador pot recordar l'adreça
if(PARAMS.has('prova'))location.replace(BASE);
else{const k=llegeix();if(!k)demana();else if(PROVA)comprova(k);else obre(k)}
