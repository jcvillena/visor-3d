'use strict';
// La posa sw.js a cada pàgina privada: passa la clau del mòbil al programa que baixa els fitxers. Si la clau es treu, la porta es torna a tancar.
{const passa=()=>{let k='';try{k=localStorage.getItem('pendents.clau')||''}catch(e){}const o=indexedDB.open('porta',1);o.onupgradeneeded=()=>o.result.createObjectStore('k');
 o.onsuccess=()=>{const d=o.result,t=d.transaction('k','readwrite');t.objectStore('k').put(k,'clau');t.oncomplete=()=>d.close()}};
try{sessionStorage.removeItem('porta-n')}catch(e){}
passa();document.addEventListener('visibilitychange',()=>{if(document.hidden)passa()});addEventListener('pagehide',passa)}
