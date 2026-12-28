// Saves records in this browser, with your own cover photos in IndexedDB. Each account has its own copy here, plus a list of changes still to sync.
{
const BASE='vinylsphere-records',OWN='vinylsphere-owner',subs=new Set(),photos={};
let owner=localStorage.getItem(OWN)||'',poke=()=>{};
const key=(o=owner)=>o?BASE+':'+o:BASE,mkey=(o=owner)=>'vinylsphere-sync:'+o;
const idb=()=>new Promise((ok,no)=>{const q=indexedDB.open('vinylsphere',1);q.onupgradeneeded=()=>q.result.createObjectStore('photos');q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)});
const run=async(mode,f)=>{const d=await idb();return new Promise((ok,no)=>{const t=d.transaction('photos',mode),r=f(t.objectStore('photos'));t.oncomplete=()=>ok(r?.result);t.onerror=t.onabort=()=>no(t.error)})};
const read=(o=owner)=>JSON.parse(localStorage.getItem(key(o))||'{}');
const write=v=>localStorage.setItem(key(),JSON.stringify(v));
// at: how far this device has synced. ed: when each record was last edited. out: records to send. up, rm: photos to send or remove.
const meta=()=>({at:'',ed:{},out:{},up:{},rm:{},...JSON.parse(localStorage.getItem(mkey())||'{}')});
const saveMeta=m=>localStorage.setItem(mkey(),JSON.stringify(m));
const stamp=()=>Date.now()+Math.random();
const emit=()=>{const o=read(),s={metadata:{fromCache:false},docs:Object.entries(o).map(([id,v])=>({id,data:()=>v}))};subs.forEach(f=>f(s))};
const change=(id,f,quiet)=>{const o=read();f(o);
 if(owner){const m=meta();if(!quiet||!m.ed[id])m.ed[id]=Math.max(Date.now(),(m.ed[id]||0)+1);m.out[id]=stamp();saveMeta(m)}
 write(o);if(!quiet)emit();if(owner)poke()};
addEventListener('storage',e=>{if(e.key==OWN)location.reload();else if(e.key==key())emit()});
const ready=(async()=>{try{const [k,v]=await Promise.all([run('readonly',s=>s.getAllKeys()),run('readonly',s=>s.getAll())]);k.forEach((x,i)=>photos[x]=URL.createObjectURL(v[i]))}catch{}})();
window.photoURL=id=>photos[id]||'';
const keepPhoto=async(id,b)=>{await run('readwrite',s=>s.put(b,id));photos[id]=URL.createObjectURL(b)};
const dropPhoto=async id=>{await run('readwrite',s=>s.delete(id));if(photos[id])URL.revokeObjectURL(photos[id]);delete photos[id]};
const dbDoc=p=>{const id=p.split('/')[1];return{set:async(v,o)=>change(id,x=>{x[id]=v},o?.quiet),delete:async()=>change(id,x=>{delete x[id]})}};
const api={
 db:{collection:()=>({onSnapshot:(f,no)=>{subs.add(f);ready.then(emit).catch(no)}}),doc:dbDoc},
 assets:{upload:async b=>{const id='p-'+crypto.randomUUID();await keepPhoto(id,b);if(owner){const m=meta();m.up[id]=1;saveMeta(m);poke()}return{id}},
  delete:async id=>{await dropPhoto(id);if(owner){const m=meta();delete m.up[id];m.rm[id]=1;saveMeta(m);poke()}}},
 downloads:{save:async({filename,data})=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'text/csv'}));a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),9000)}}};
window.claude={use:async n=>api[n]||null};
const norm=s=>String(s??'').normalize('NFKD').toLowerCase().replace(/&/g,'and').replace(/[^\p{L}\p{N}]/gu,'');
window.shelf={ready,read,meta,saveMeta,emit,keepPhoto,
 get owner(){return owner},
 onChange(f){poke=f},
 setOwner(o){owner=o;o?localStorage.setItem(OWN,o):localStorage.removeItem(OWN);emit()},
 photo:id=>run('readonly',s=>s.get(id)),
 // Takes rows from the account. A record with an unsent change here keeps it.
 apply(rows){const o=read(),m=meta();let n=0;for(const r of rows){if(r.updated_at>m.at)m.at=r.updated_at;if(m.out[r.id])continue;m.ed[r.id]=r.edited;const was=JSON.stringify(o[r.id]);if(r.deleted)delete o[r.id];else o[r.id]=r.data;if(was!==JSON.stringify(o[r.id]))n++}write(o);saveMeta(m);if(n)emit()},
 // Moves the list made before signing in into the account. An album already there gains any details it was missing.
 adopt(){const g=read(''),ids=Object.keys(g);if(!owner||!ids.length)return 0;const o=read(),m=meta(),free={};
  for(const[id,r]of Object.entries(o))(free[norm(r.title)+'|'+norm(r.artist)]??=[]).push(id);
  for(const id of ids){const r=g[id],twin=free[norm(r.title)+'|'+norm(r.artist)]?.shift(),to=twin||id;
   if(twin){const t={...o[twin]};for(const k in r)if(t[k]==null||t[k]==='')t[k]=r[k];if(r.status=='own')t.status='own';o[twin]=t}else o[id]=r;
   if(/^p-/.test(o[to].cover)&&photos[o[to].cover])m.up[o[to].cover]=1;
   m.ed[to]=Math.max(Date.now(),(m.ed[to]||0)+1);m.out[to]=stamp()}
  localStorage.setItem('vinylsphere-before-account',JSON.stringify(g));saveMeta(m);write(o);localStorage.removeItem(BASE);emit();return ids.length},
 async clear(){const o=read();for(const r of Object.values(o))if(photos[r.cover])await dropPhoto(r.cover).catch(()=>{});localStorage.removeItem(key());localStorage.removeItem(mkey());this.setOwner('')}};
navigator.storage?.persist?.();
if('serviceWorker' in navigator&&location.protocol=='https:')navigator.serviceWorker.register('sw.js');
}
