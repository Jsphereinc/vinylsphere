// Album search and covers. Deezer needs no account; Discogs adds exact pressings once a token is saved on this device.
{
const $=i=>document.getElementById(i),TK='vinylsphere-discogs',RK='vinylsphere-records';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const load=k=>{try{return localStorage.getItem(k)||''}catch{return''}};
const norm=s=>String(s).normalize('NFKD').toLowerCase().replace(/&/g,'and').replace(/[^\p{L}\p{N}]/gu,'');
const words=s=>String(s).normalize('NFKD').toLowerCase().replace(/[̀-ͯ]/g,'').split(/[^\p{L}\p{N}]+/u).filter(w=>w&&!['the','and','feat','with'].includes(w));
const strip=s=>s.replace(/\s*[([][^)\]]*[)\]]\s*$/,'').trim()||s;
const key=(t,a)=>norm(t)+'|'+norm(a),hint={};
// Covers found by the old source are looked up again.
try{if(load('vinylsphere-source')!='2'){const o=JSON.parse(load(RK)||'null');if(o){for(const r of Object.values(o)){delete r.mb;delete r.mbs;delete r.mbx}localStorage.setItem(RK,JSON.stringify(o))}localStorage.setItem('vinylsphere-source','2')}}catch{}

// Deezer answers as a script, so it runs in a sealed frame that cannot read this page or its storage.
const box=document.createElement('iframe'),jobs={};let n=0;
box.setAttribute('sandbox','allow-scripts');box.style.display='none';
box.srcdoc='<script>onmessage=e=>{const n=e.data.n,s=document.createElement("script");window["cb"+n]=d=>{parent.postMessage({n,d},"*");s.remove()};s.onerror=()=>parent.postMessage({n},"*");s.src=e.data.u+"&output=jsonp&callback=cb"+n;document.documentElement.append(s)}<\/script>';
const up=new Promise(r=>box.onload=r);document.body.append(box);
addEventListener('message',e=>{if(e.source!=box.contentWindow)return;const j=jobs[e.data?.n];if(j)j(e.data.d)});
async function deezer(path){await up;const i=++n;return new Promise((ok,no)=>{const t=setTimeout(()=>jobs[i](),15000);jobs[i]=d=>{clearTimeout(t);delete jobs[i];!d||d.error&&d.error.code!=800?no(Error('deezer')):ok(d)};box.contentWindow.postMessage({n:i,u:'https://api.deezer.com/'+path},'*')})}

const pro=()=>!!load(TK)||!!window.cloud?.discogs;window.finder={deezer:p=>deezer(p),discogs:(p,a)=>discogs(p,a),pro:()=>pro(),genre:g=>G[g]||g,artistName:l=>artistName(l),same:(a,b)=>norm(strip(a.title))==norm(strip(b.title))&&sameArtist(b.artist,a.artist),mine:(t,a)=>Object.entries(shelf.read()).find(([,r])=>norm(strip(r.title))==norm(strip(t))&&sameArtist(r.artist,a))};
async function discogs(path,ask){if(ask&&!load(TK)&&window.cloud?.discogs)try{return await cloud.lookup(ask)}catch(e){throw Error(e.status==429?'Discogs is busy. Wait a minute and try again.':e.status==404?'Discogs has no release with that number.':e.status==503?'none':'Discogs is not answering right now.')}
 const tk=load(TK),u='https://api.discogs.com/'+path;let r;
 try{r=await fetch(u,tk?{headers:{Authorization:'Discogs token='+tk}}:{})}catch(e){if(!tk)throw e;r=await fetch(u+(u.includes('?')?'&':'?')+'token='+encodeURIComponent(tk))}
 if(r.status==401)throw Error(tk?'Discogs did not accept your token. Check it in Stats.':'Connect Discogs in Stats to look up release numbers.');
 if(r.status==429)throw Error('Discogs allows 60 lookups a minute. Wait a moment and try again.');
 if(r.status==404)throw Error('Discogs has no release with that number.');
 if(!r.ok)throw Error('Discogs is not answering right now.');return r.json()}

const sameArtist=(a,b)=>{if(/^various/i.test(a))return true;const x=words(a),y=words(b);return norm(a)==norm(b)||x.length&&y.length&&(x.every(w=>y.includes(w))||y.every(w=>x.includes(w)))};
const url=id=>`https://cdn-images.dzcdn.net/images/cover/${id.slice(3)}/500x500-000000-80-0-0.jpg`;
const valid=id=>typeof id=='string'&&/^dz:[0-9a-f]{32}$/.test(id);
const loads=id=>new Promise(ok=>{const i=new Image(),t=setTimeout(()=>ok(false),15000);i.onload=()=>{clearTimeout(t);ok(true)};i.onerror=()=>{clearTimeout(t);ok(false)};i.src=url(id)});
async function candidates(title,artist){
 const T=norm(title),S=norm(strip(title)),q=s=>s.replace(/["*]/g,' ').trim(),first=artist.split(/\s+(?:&|and|feat\.?|with)\s+/i)[0],va=/^various/i.test(artist);
 const tries=[...new Set([va?q(strip(title)):`artist:"${q(artist)}" album:"${q(strip(title))}"`,va?q(title):`artist:"${q(first)}" album:"${q(strip(title))}"`,va?q(title):q(first+' '+strip(title))])];
 for(const t of tries){const d=await deezer('search/album?limit=25&q='+encodeURIComponent(t));
  const l=(d.data||[]).map((g,i)=>{const N=norm(g.title),M=norm(strip(g.title));if(!sameArtist(artist,g.artist?.name||''))return null;
   const s=N==T?100:M==T||N==S?92:M==S?88:S.length>4&&N.startsWith(S)?60:0;
   return s?{id:'dz:'+g.md5_image,s:s+(g.record_type=='album'?20:0)-(/live|karaoke|tribute|remix/i.test(g.title)&&!/live/i.test(title)?40:0)-i/50}:null}).filter(x=>x&&valid(x.id)).sort((a,b)=>b.s-a.s);
  if(l.length)return[...new Set(l.map(x=>x.id))].slice(0,8)}
 return[]}
window.covers={url,valid,loads,candidates,async find(title,artist){const h=hint[key(title,artist)],c=await candidates(title,artist).catch(e=>{if(h)return[];throw e}),all=[...new Set([h,...c].filter(Boolean))];
 for(const id of all)if(await loads(id))return{id,all};if(!navigator.onLine)throw Error('offline');return{id:'',all}}};

// Search panel at the top of the record window
document.head.insertAdjacentHTML('beforeend','<style>#fa{background:var(--soft);border-radius:14px;padding:14px;margin-top:14px;display:grid;gap:10px}#fa .go2{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px}#fr{display:grid;gap:6px;max-height:46vh;overflow:auto}#fr button{display:grid;grid-template-columns:56px minmax(0,1fr);gap:12px;text-align:left;border-radius:10px;border-color:var(--line);background:var(--bg);padding:8px;align-items:center;justify-content:stretch;font-weight:400;flex:none}#fr img,#fr i{width:56px;height:56px;border-radius:4px;object-fit:cover;background:var(--line)}#fr b{display:block;overflow-wrap:anywhere}#fr span,#fm{font-size:14px;color:var(--dim)}#fr em{font-style:normal;font-weight:600;color:var(--red)}#fm ol{margin:6px 0;padding-left:1.6em}#fa a,#dc a{color:inherit}#dc{max-width:65ch}</style>');
$('dt').insertAdjacentHTML('afterend','<div id="fa"><label for="fq"><b>Find a record</b></label><div class="go2"><input id="fq" type="search" autocomplete="off"><button type="button" class="go" id="fg">Search</button></div><div id="fr"></div><div id="fm" role="status"></div></div>');
document.querySelector('footer').innerHTML='Records are saved on this device, and in your account when you sign in. Covers and album details from <a href="https://www.deezer.com">Deezer</a>. This application uses Discogs’ API but is not affiliated with, sponsored or endorsed by Discogs. ‘Discogs’ is a trademark of Zink Media, LLC. Artwork belongs to its owners.';
$('stats').insertAdjacentHTML('beforeend','<div id="dc"><h2>Connect Discogs</h2><p style="margin:10px 0 14px">Search exact vinyl pressings by album, catalog number or barcode, and see what copies are selling from. Sign in to Discogs, open <a href="https://www.discogs.com/settings/developers" target="_blank" rel="noopener">its developer settings</a>, choose Generate new token, and paste it here. It stays on this device, so never share it.</p><div class="row"><input id="tk" type="password" autocomplete="off" aria-label="Discogs token" placeholder="Paste your token" style="flex:1 1 220px"><button class="go" id="ts">Connect</button><button id="tx" hidden>Disconnect</button></div><p id="tm" role="status" style="margin-top:10px"></p></div>');
const tok=()=>{const t=!!load(TK);$('tx').hidden=!t;$('tk').hidden=$('ts').hidden=t;$('tm').textContent=t?'Discogs is connected on this device.':'';$('fq').placeholder=pro()?'Album, catalog number or barcode':'Album or artist'};
$('ts').onclick=async()=>{const v=$('tk').value.trim();if(!v){$('tm').textContent='Paste your token first.';return}
 try{localStorage.setItem(TK,v);$('tm').textContent='Checking…';await discogs('database/search?type=release&per_page=1&q=rumours');$('tk').value='';tok()}catch(e){localStorage.removeItem(TK);tok();$('tm').textContent=/Discogs/.test(e.message)?e.message.replace(' Check it in Stats.',' Copy it again and retry.'):'Could not reach Discogs. Check your connection.'}};
$('tx').onclick=()=>{localStorage.removeItem(TK);tok()};

const G={'Hip Hop':'Hip hop','Rap/Hip Hop':'Hip hop','Funk / Soul':'Soul / R&B','R&B':'Soul / R&B','Soul & Funk':'Soul / R&B','Films/Games':'Soundtrack','Stage & Screen':'Soundtrack','Electro':'Electronic','Dance':'Electronic','Folk, World, & Country':'Country'};
const have=(t,a)=>{try{const r=Object.values(shelf.read()).find(r=>norm(strip(r.title))==norm(strip(t))&&sameArtist(r.artist,a));return r?r.status=='own'?'On your shelf':'On your wantlist':''}catch{return''}};
const row=(i,img,t,a,line)=>{const h=have(t,a);return`<button type="button" data-i="${i}">${/^https:\/\//.test(img||'')?`<img src="${esc(img)}" alt="" loading="lazy">`:'<i></i>'}<span><b style="color:var(--ink)">${esc(t)}</b>${esc(a)}${line?'<br>'+esc(line):''}${h?`<br><em>${h}</em>`:''}</span></button>`};
const artistName=l=>(l||[]).map(x=>x.name.replace(/ \(\d+\)$/,'')+(x.join&&x.join!=','?' '+x.join+' ':x.join?', ':'')).join('').trim();
const tracks=l=>l.length?`<details><summary>${l.length} tracks</summary><ol>${l.map(t=>`<li>${esc(t)}</li>`).join('')}</ol></details>`:'';
let pickers=[],run=0,auto={};
function fill(o){for(const[k,v]of Object.entries(o)){const e=$(k);if(e&&(v||e.value===auto[k])){e.value=e.maxLength>0?String(v||'').slice(0,e.maxLength):v||'';auto[k]=e.value}}$('fr').innerHTML=''}
async function pickDeezer(id,md5){const a=await deezer('album/'+id+'?x=1'),art=(a.contributors||[]).filter(c=>c.role=='Main').map(c=>c.name).join(' & ')||a.artist.name,g=a.genres?.data?.[0]?.name;
 hint[key(a.title,art)]='dz:'+md5;fill({title:a.title,artist:art,label:a.label,genre:G[g]||g});
 $('fm').innerHTML=`Filled in below. Check it, then tap Save. Released ${esc(a.release_date||'date unknown')}. ${pro()?'':'Connect Discogs in Stats to also fill in the pressing year, catalog number and format. '}${tracks((a.tracks?.data||[]).map(t=>t.title))}`}
async function pickDiscogs(id){const r=await discogs('releases/'+id,{release:String(id)}),f=r.formats?.[0]||{},l=r.labels?.[0]||{},g=r.genres?.[0];
 fill({title:r.title,artist:artistName(r.artists),label:(l.name||'').replace(/ \(\d+\)$/,''),cat:l.catno=='none'?'':l.catno,year:r.year||'',format:[(+f.qty>1?f.qty+'×':'')+(f.descriptions||[f.name]).join(', '),f.text,r.country].filter(Boolean).join(', '),genre:G[g]||g});
 const p=r.num_for_sale?`${esc(r.num_for_sale)} for sale${r.lowest_price?' from $'+Number(r.lowest_price).toFixed(2):''}. `:'None for sale right now. ',u=/^https:\/\/www\.discogs\.com\//.test(r.uri||'')?r.uri:'https://www.discogs.com/release/'+(+id);
 $('fm').innerHTML=`Filled in below. Check it, then tap Save. ${p}<a href="${esc(u)}" target="_blank" rel="noopener">Data provided by Discogs.</a>${tracks((r.tracklist||[]).filter(t=>t.type_!='heading').map(t=>[t.position,t.title].filter(Boolean).join(' ')))}`}
async function search(){const q=$('fq').value.trim(),me=++run;if(!q)return;$('fr').innerHTML='';$('fm').textContent='Searching…';
 try{const rel=/discogs\.com\/.*release\/(\d+)/i.exec(q)||/^\[?r(\d{3,})\]?$/i.exec(q);if(rel){await pickDiscogs(rel[1]);return}
  let h='',foot='';
  if(pro()){const bar=q.replace(/[\s-]/g,''),d=await discogs('database/search?type=release&format=Vinyl&per_page=25&'+(/^\d{11,14}$/.test(bar)?'barcode='+bar:'q='+encodeURIComponent(q)),{q});if(me!=run)return;
   pickers=(d.results||[]).map(x=>()=>pickDiscogs(x.id));
   h=(d.results||[]).map((x,i)=>{const[a,...t]=x.title.split(' - ');return row(i,x.thumb,t.join(' - ')||a,t.length?a.replace(/ \(\d+\)/g,''):'',[x.year,x.country,x.label?.[0],x.catno,(x.format||[]).filter(f=>f!='Vinyl').join(', ')].filter(Boolean).join(', '))}).join('');
   foot=`<a href="https://www.discogs.com/search/?type=release&format_exact=Vinyl&q=${encodeURIComponent(q)}" target="_blank" rel="noopener">Data provided by Discogs.</a>`
  }else{const d=await deezer('search/album?limit=25&q='+encodeURIComponent(q));if(me!=run)return;const l=(d.data||[]).filter(x=>x.record_type!='single');
   pickers=l.map(x=>()=>pickDeezer(x.id,x.md5_image));h=l.map((x,i)=>row(i,x.cover_medium,x.title,x.artist?.name||'',x.nb_tracks?x.nb_tracks+' tracks':'')).join('')}
  $('fr').innerHTML=h;$('fm').innerHTML=h?'Tap the one you want. '+foot:'Nothing found. Check the spelling, or fill in the details below yourself.'
 }catch(e){if(e.message=='none'){tok();return search()}if(me==run)$('fm').textContent=/Discogs/.test(e.message)?e.message:'The search did not go through. Check your connection and try again.'}}
$('fg').onclick=search;$('fq').onkeydown=e=>{if(e.key=='Enter'){e.preventDefault();search()}};
$('fr').onclick=async e=>{const b=e.target.closest('[data-i]');if(!b)return;b.disabled=true;$('fm').textContent='Getting the details…';try{await pickers[b.dataset.i]()}catch(x){b.disabled=false;$('fm').textContent=/Discogs/.test(x.message)?x.message:'Could not get the details. Try again.'}};
new MutationObserver(()=>{if(!$('dlg').open)return;run++;auto={};$('fr').innerHTML='';$('fm').textContent='';$('fq').value=[$('artist').value,strip($('title').value)].filter(Boolean).join(' ')}).observe($('dlg'),{attributes:true,attributeFilter:['open']});
tok();addEventListener('cloud',tok);
}
