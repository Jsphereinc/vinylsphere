// Saves records in this browser (localStorage) and your own cover photos in IndexedDB.
{
const KEY='vinylsphere-records',subs=new Set(),photos={};
const idb=()=>new Promise((ok,no)=>{const q=indexedDB.open('vinylsphere',1);q.onupgradeneeded=()=>q.result.createObjectStore('photos');q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)});
const run=async(mode,f)=>{const d=await idb();return new Promise((ok,no)=>{const t=d.transaction('photos',mode),r=f(t.objectStore('photos'));t.oncomplete=()=>ok(r?.result);t.onerror=t.onabort=()=>no(t.error)})};
const read=()=>{const s=localStorage.getItem(KEY);if(s)return JSON.parse(s);const o={};for(const {id,...r} of window.STARTER||[])o[id]=r;localStorage.setItem(KEY,JSON.stringify(o));return o};
const emit=()=>{const o=read(),s={metadata:{fromCache:false},docs:Object.entries(o).map(([id,v])=>({id,data:()=>v}))};subs.forEach(f=>f(s))};
const change=(f,quiet)=>{const o=read();f(o);localStorage.setItem(KEY,JSON.stringify(o));if(!quiet)emit()};
addEventListener('storage',e=>e.key==KEY&&emit());
const ready=(async()=>{try{const [k,v]=await Promise.all([run('readonly',s=>s.getAllKeys()),run('readonly',s=>s.getAll())]);k.forEach((x,i)=>photos[x]=URL.createObjectURL(v[i]))}catch{}})();
window.photoURL=id=>photos[id]||'';
const api={
 db:{collection:()=>({onSnapshot:(f,no)=>{subs.add(f);ready.then(emit).catch(no)}}),doc:p=>{const id=p.split('/')[1];return{set:async(v,o)=>change(x=>{x[id]=v},o?.quiet),delete:async()=>change(x=>{delete x[id]})}}},
 assets:{upload:async b=>{const id='p-'+crypto.randomUUID();await run('readwrite',s=>s.put(b,id));photos[id]=URL.createObjectURL(b);return{id}},delete:async id=>{await run('readwrite',s=>s.delete(id))}},
 downloads:{save:async({filename,data})=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'text/csv'}));a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),9000)}}};
window.claude={use:async n=>api[n]||null};
navigator.storage?.persist?.();
if('serviceWorker' in navigator&&location.protocol=='https:')navigator.serviceWorker.register('sw.js');
}
