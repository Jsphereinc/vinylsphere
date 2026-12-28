// Scan a barcode or snap a cover, see the record, and add it to the shelf or wantlist.
{
const $=i=>document.getElementById(i),F=window.finder,API='https://wxdjjnqrzzbkpjzyipkh.supabase.co/functions/v1/';
const CDN='https://cdn.jsdelivr.net/npm/zxing-wasm@3.1.9/dist/',JS='sha384-4bgR7L4gLLFj4JAqkIitb1UdvY6YljSWi2e40joYsNNWINRFTKQuWvMBMVIeFOgh',WASM='sha384-e1dVFHrX4R8BrSuqYyKC65taezRJ6znlrUR+y30+08/evqUQM6lF441rMNJmrBbu';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
let stream=null,turn=0,seen='',busy=false,list=[],now=null;
document.head.insertAdjacentHTML('beforeend','<style>#sg{display:flex;gap:8px;margin-left:auto}#add{margin-left:0}@media(max-width:600px){#sg{flex:1 1 100%}#sg button{flex:1}}#sd h2:focus{outline:none}#sv{position:relative;background:#0c2b2b;border-radius:14px;overflow:hidden;margin:14px 0;aspect-ratio:4/3}#sv video{width:100%;height:100%;object-fit:cover;display:block}#sv::after{content:"";position:absolute;inset:12% 16%;border:3px solid #ffb5c5;border-radius:12px;pointer-events:none}#st{font-weight:600;margin:12px 0;overflow-wrap:anywhere}#sk{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;margin-top:14px;align-items:end}#sk label{display:grid;gap:4px;font-weight:600;font-size:14px}#sd small{display:block;color:var(--dim);font-size:14px;margin-top:12px}#sr{display:grid;gap:8px}#sr:not(:empty){margin-top:16px}#sg2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:6px}#sg2 button{padding-inline:8px}#sg2 [data-b]{grid-column:1/-1}#sr .pk{display:grid;grid-template-columns:56px minmax(0,1fr);gap:12px;text-align:left;justify-content:stretch;border-radius:10px;border-color:var(--line);padding:8px;font-weight:400}#sr .pk img,#sr .pk i{width:56px;height:56px;border-radius:4px;object-fit:cover;background:var(--line)}#sr b{display:block;overflow-wrap:anywhere}#sr .pk span{font-size:14px;color:var(--dim)}#sr .pk b{font-size:16px;color:var(--ink)}#so{display:grid;grid-template-columns:120px minmax(0,1fr);gap:16px;align-items:start}#so>img,#so>i{width:120px;height:120px;border-radius:4px;object-fit:cover;background:var(--line)}#so h3{font:700 20px/1.2 Figtree,sans-serif;overflow-wrap:anywhere}#sr dl{display:grid;grid-template-columns:auto minmax(0,1fr);gap:4px 14px;margin:6px 0}#sr dt{color:var(--dim)}#sr dd{margin:0;overflow-wrap:anywhere}#sr ol{margin:6px 0;padding-left:1.6em}#sr a{color:inherit}#sr em{font-style:normal;font-weight:700}#sf{position:absolute;width:1px;height:1px;opacity:0;padding:0;min-height:0}#sf:focus-visible+label{outline:3px solid #ff5638;outline-offset:2px}</style>');
$('add').insertAdjacentHTML('beforebegin','<div id="sg"><button id="sc">Scan</button></div>');$('sg').append($('add'));
document.body.insertAdjacentHTML('beforeend',`<dialog id="sd" aria-labelledby="sh"><h2 id="sh" tabindex="-1">Scan a record</h2>
<div id="si"><div id="sv" hidden><video id="sm" playsinline muted autoplay></video></div>
<p id="st" role="status"></p>
<div class="row"><button class="go" id="ss" hidden>Snap the cover</button><input id="sf" type="file" accept="image/*"><label class="btn" for="sf">Choose a photo</label></div>
<form id="sk"><label>Or type the barcode<input id="sb" inputmode="numeric" autocomplete="off" maxlength="20"></label><button>Look up</button></form>
<small>Cover photos are sent to Claude to name the album and are not saved. Barcodes are read on your device.</small></div>
<div id="sr"></div><div class="row" style="margin-top:16px"><button id="sn" hidden>Scan another</button><button id="sx">Close</button></div></dialog>`);
const say=t=>{$('st').textContent=t};

// Barcode reader, loaded the first time it is needed.
let reader;const zx=()=>reader??=(async()=>{const wasm=fetch(CDN+'reader/zxing_reader.wasm',{integrity:WASM}).then(r=>{if(!r.ok)throw Error();return r.arrayBuffer()});
 await new Promise((ok,no)=>{const s=document.createElement('script');s.src=CDN+'iife/reader/index.js';s.integrity=JS;s.crossOrigin='anonymous';s.onload=ok;s.onerror=()=>{s.remove();no(Error())};document.head.append(s)});
 await ZXingWASM.prepareZXingModule({overrides:{wasmBinary:await wasm},fireImmediately:true});return ZXingWASM})().catch(e=>{reader=null;throw e});
const read=async(src,w,h)=>{const z=await zx(),c=document.createElement('canvas'),k=Math.min(1,1600/Math.max(w,h));c.width=w*k;c.height=h*k;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(src,0,0,c.width,c.height);
 const r=await z.readBarcodes(x.getImageData(0,0,c.width,c.height),{formats:['EAN13','UPCA','EAN8','UPCE'],tryHarder:true,maxNumberOfSymbols:1});return r[0]?.isValid?r[0].text.replace(/\D/g,''):''};

async function camera(){const me=++turn;stop();seen='';$('si').hidden=false;$('sr').innerHTML='';$('sn').hidden=true;$('sv').hidden=$('ss').hidden=true;say('Starting the camera…');
 if(!navigator.mediaDevices?.getUserMedia){say('This browser cannot open the camera here. Choose a photo or type the barcode.');return}
 try{const s=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:'environment',width:{ideal:1920},height:{ideal:1080}}});
  if(me!=turn||!$('sd').open){s.getTracks().forEach(t=>t.stop());return}
  stream=s;$('sm').srcObject=s;$('sv').hidden=$('ss').hidden=false;await $('sm').play().catch(()=>{});say('Point at the barcode, or fill the frame with the cover and tap Snap the cover.');watch(me)
 }catch(e){if(me==turn)say(e.name=='NotAllowedError'?'Camera access is off for this site. Allow it in your browser settings, or choose a photo.':'No camera could be opened. Choose a photo or type the barcode.')}}
function stop(){stream?.getTracks().forEach(t=>t.stop());stream=null;$('sm').srcObject=null}
async function watch(me){const v=$('sm');while(me==turn&&stream){if(!busy&&v.videoWidth)try{const c=await read(v,v.videoWidth,v.videoHeight);if(me!=turn||busy)return;if(c&&c==seen){navigator.vibrate?.(60);barcode(c);return}seen=c}catch{if(me==turn)say('The barcode reader did not load. Snap the cover or type the barcode.');return}
 await new Promise(r=>setTimeout(r,180))}}

// Lookups. Each gives a list of records with the same fields.
const blank={title:'',artist:'',label:'',cat:'',year:'',format:'',genre:'',img:'',md5:'',tracks:[],price:'',link:'',released:''};
const single=l=>l.filter(x=>x.record_type!='single').map(x=>({...blank,title:x.title,artist:x.artist?.name||'',img:x.cover_big||x.cover_medium,md5:x.md5_image,dz:x.id}));
const press=l=>l.map(x=>{const[a,...t]=x.title.split(' - ');return{...blank,title:t.join(' - ')||a,artist:t.length?a.replace(/ \(\d+\)/g,''):'',label:x.label?.[0]||'',cat:x.catno||'',year:String(x.year||''),format:[(x.format||[]).filter(f=>f!='Vinyl').join(', '),x.country].filter(Boolean).join(', '),img:x.thumb,dc:x.id}});
async function details(r){
 if(r.dc){const d=await F.discogs('releases/'+r.dc,{release:String(r.dc)}),f=d.formats?.[0]||{},l=d.labels?.[0]||{},g=d.genres?.[0];
  return{...r,dc:0,title:d.title,artist:F.artistName(d.artists),label:(l.name||'').replace(/ \(\d+\)$/,''),cat:l.catno=='none'?'':l.catno||'',year:String(d.year||''),format:[(+f.qty>1?f.qty+'×':'')+(f.descriptions||[f.name]).join(', '),f.text,d.country].filter(Boolean).join(', '),genre:F.genre(g)||'',
   price:d.num_for_sale?`${d.num_for_sale} for sale${d.lowest_price?' from $'+Number(d.lowest_price).toFixed(2):''}`:'None for sale right now',link:/^https:\/\/www\.discogs\.com\//.test(d.uri||'')?d.uri:'https://www.discogs.com/release/'+r.dc,tracks:(d.tracklist||[]).filter(t=>t.type_!='heading').map(t=>[t.position,t.title].filter(Boolean).join(' ')),want:1}}
 if(!r.dz){const c=(await albums(r.artist,r.title).catch(()=>[])).find(x=>F.same(x,r));if(!c)return r;r={...r,img:c.img,md5:c.md5,dz:c.dz}}
 const d=await F.deezer('album/'+r.dz+'?x=1');if(d.error)return{...r,dz:0};
 return{...r,dz:0,label:r.label||d.label||'',genre:r.genre||F.genre(d.genres?.data?.[0]?.name)||'',released:d.release_date||'',tracks:(d.tracks?.data||[]).map(t=>t.title)}}
async function albums(artist,title){const q=s=>s.replace(/["*]/g,' ').trim();for(const s of[`artist:"${q(artist)}" album:"${q(title)}"`,q(artist+' '+title)]){const l=single((await F.deezer('search/album?limit=8&q='+encodeURIComponent(s))).data||[]);if(l.length)return l}return[]}
const discogs=async(k,v)=>{if(!F.pro())return[];try{return press((await F.discogs('database/search?type=release&format=Vinyl&per_page=25&'+k+'='+encodeURIComponent(v),{q:v})).results||[])}catch{return[]}};
const get=async code=>{for(let i=0;i<2;i++){const r=await fetch(API+'barcode?code='+code).catch(()=>null);if(r?.ok)return(await r.json()).results;await new Promise(k=>setTimeout(k,1500))}throw Error('source')};

async function barcode(code){const me=begin(`Looking up ${code}…`);let failed=false;
 try{const bare=code.replace(/^0+/,''),both=[...new Set([bare.padStart(12,'0'),bare.padStart(13,'0')])];let l=[];
  for(const c of both){l=await discogs('barcode',c);if(l.length||me!=turn)break}
  if(!l.length&&me==turn)try{const m=await get(code),v=m.filter(x=>x.vinyl);l=(v.length?v:m).map(x=>({...blank,title:x.title,artist:x.artist,label:x.label,cat:x.cat,year:x.year,format:[x.format,x.country=='XE'?'Europe':x.country=='XW'?'Worldwide':x.country,x.note].filter(Boolean).join(', ')}));
   if(l.length){const a=(await albums(l[0].artist,l[0].title).catch(()=>[])).find(x=>F.same(x,l[0]));if(a)l=l.map(x=>F.same(x,l[0])?{...x,img:a.img,md5:a.md5,dz:a.dz}:x)}}catch{failed=true}
  for(const c of both)if(!l.length&&me==turn){const d=await F.deezer('album/upc:'+c+'?x=1').catch(()=>null);if(d?.id)l=single([{...d,artist:d.artist}])}
  if(me!=turn)return;
  if(l.length)return results(l,'Same barcode, more than one pressing. Pick the one that matches yours.');
  back(failed?'The barcode service is busy. Wait a moment and try again, or snap the cover.':`No record found for ${code}. Snap the cover instead.`)
 }catch{if(me==turn)back('The lookup did not go through. Check your connection and try again.')}}

async function cover(src,w,h){const me=begin('Looking at the photo…');
 try{const code=await read(src,w,h).catch(()=>'');if(me!=turn)return;if(code)return barcode(code);
  if(!window.eye?.on){back('Sign in to name covers from a photo. Barcodes work without an account.');return}
  say('Naming the album…');const c=document.createElement('canvas'),k=Math.min(1,1100/Math.max(w,h));c.width=w*k;c.height=h*k;c.getContext('2d').drawImage(src,0,0,c.width,c.height);
  const a=(await eye.identify(c.toDataURL('image/jpeg',.85).split(',')[1])).albums;if(me!=turn)return;
  if(!a.length){back('That cover was not recognized. Fill the frame, avoid glare, and try again.');return}
  let l=await discogs('q',a[0].artist+' '+a[0].title);l=l.filter(x=>F.same(x,a[0]));
  if(l.length&&me==turn)return results(l,'Pick the pressing that matches yours.');
  for(const x of a){const f=(await albums(x.artist,x.title).catch(()=>[])).filter(y=>F.same(y,x));l.push(f[0]||{...blank,...x})}
  if(me==turn)results(l,'More than one album looks close. Pick yours.')
 }catch(e){if(me==turn)back(e.status==503?'Naming covers is not switched on yet. Scan the barcode instead.':e.status==429?'That is the limit for cover photos today. Barcodes still work.':'The photo could not be checked. Check your connection and try again.')}}

function begin(t){busy=true;const me=++turn;stop();$('sv').hidden=$('ss').hidden=true;say(t);return me}
function back(t){busy=false;camera().then(()=>say(t))}
function done(){busy=false;$('si').hidden=true;$('sn').hidden=false;$('sr').scrollIntoView?.({block:'nearest'})}
const pic=u=>/^https:\/\//.test(u||'')?`<img src="${esc(u)}" alt="">`:'<i></i>';
const mine=r=>F.mine(r.title,r.artist);
function results(l,t){list=l;now=null;if(l.length==1)return pick(0);done();
 $('sr').innerHTML=`<p>${esc(t)}</p>`+l.map((r,i)=>`<button class="pk" data-p="${i}">${pic(r.img)}<span><b>${esc(r.title)}</b>${esc(r.artist)}${[r.year,r.label,r.cat,r.format].some(Boolean)?'<br>'+esc([r.year,r.label,r.cat,r.format].filter(Boolean).join(', ')):''}</span></button>`).join('')+(l.some(r=>r.dc)?'<p><a href="https://www.discogs.com" target="_blank" rel="noopener">Data provided by Discogs.</a></p>':'')}
async function pick(i){const me=++turn;done();$('sr').innerHTML='<p role="status">Getting the details…</p>';let r=list[i];try{r=await details(r)}catch{}if(me!=turn)return;now=r;card()}
function card(){const r=now,m=mine(r),own=m?.[1].status=='own',rows=[['Label',r.label],['Catalog number',r.cat],['Pressing year',r.year],['Released',r.year?'':r.released],['Format',r.format],['Genre',r.genre],['Discogs',r.price]].filter(x=>x[1]);
 $('sr').innerHTML=`<div id="so">${pic(r.img)}<div><h3 tabindex="-1">${esc(r.title)}</h3><p>${esc(r.artist)}</p>${m?`<em>${own?'Already on your shelf':'On your wantlist'}</em>`:''}</div></div>
<dl>${rows.map(([a,b])=>`<dt>${a}</dt><dd>${esc(b)}</dd>`).join('')}</dl>${r.link?`<p><a href="${esc(r.link)}" target="_blank" rel="noopener">Data provided by Discogs.</a></p>`:''}${r.tracks.length?`<details><summary>${r.tracks.length} tracks</summary><ol>${r.tracks.map(t=>`<li>${esc(t)}</li>`).join('')}</ol></details>`:''}
<div id="sg2"><button class="go" data-a="own">${own?'Add another copy':'Add to my shelf'}</button>${m?'':'<button data-a="want">Add to wantlist</button>'}${list.length>1?'<button data-b>Other matches</button>':''}</div>`}
async function add(status){const r=now,m=mine(r),cut=(s,n)=>String(s||'').slice(0,n),f={title:cut(r.title,200),artist:cut(r.artist,200),genre:cut(r.genre,40),label:cut(r.label,100),cat:cut(r.cat,60),year:/^\d{4}$/.test(r.year)?r.year:'',format:cut(r.format,80)};
 const move=m&&m[1].status=='want'&&status=='own',id=move?m[0]:crypto.randomUUID(),v=move?{...m[1],status,got:Date.now()}:{...f,status,added:Date.now(),media:'',sleeve:'',paid:null,value:null,notes:'',cover:''};
 if(move)for(const k in f)if(f[k]&&!['title','artist'].includes(k))v[k]=f[k];
 if(/^[0-9a-f]{32}$/.test(r.md5)&&!v.mb){v.mb='dz:'+r.md5;v.mbs=[v.mb];delete v.mbx}
 const db=await claude.use('db');await db.doc('records/'+id).set(v);
 $('sr').innerHTML=`<div id="so">${pic(r.img)}<div><h3>${esc(r.title)}</h3><p>${esc(r.artist)}</p><em role="status">${status=='own'?move?'Moved to your shelf':'Added to your shelf':'Added to your wantlist'}</em></div></div>`;$('sn').focus()}

$('sc').onclick=()=>{$('sd').showModal();$('sh').focus();busy=false;camera();zx().catch(()=>{})};
$('sd').addEventListener('close',()=>{turn++;busy=false;stop()});
document.addEventListener('visibilitychange',()=>{if(!$('sd').open||$('si').hidden||busy)return;if(document.hidden){turn++;stop()}else camera()});
$('sx').onclick=()=>$('sd').close();
$('sn').onclick=()=>{busy=false;camera()};
$('ss').onclick=()=>{const v=$('sm');if(!v.videoWidth)return;const c=document.createElement('canvas');c.width=v.videoWidth;c.height=v.videoHeight;c.getContext('2d').drawImage(v,0,0);cover(c,c.width,c.height)};
$('sf').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;const u=URL.createObjectURL(f),i=new Image();i.src=u;try{await i.decode();await cover(i,i.naturalWidth,i.naturalHeight)}catch{say('That photo could not be opened. Try a JPEG or PNG.')}URL.revokeObjectURL(u)};
$('sk').onsubmit=e=>{e.preventDefault();const c=$('sb').value.replace(/\D/g,'');if(c.length<8||c.length>14){say('Enter the 12 or 13 digits under the barcode.');return}$('sb').blur();barcode(c)};
$('sr').onclick=async e=>{const p=e.target.closest('[data-p]'),a=e.target.closest('[data-a]');if(p)pick(+p.dataset.p);if(e.target.closest('[data-b]'))results(list,'Pick the one that matches yours.');if(a){a.disabled=true;try{await add(a.dataset.a)}catch{a.disabled=false;a.insertAdjacentHTML('afterend','<p role="alert">That did not save. Try again.</p>')}}};
}
