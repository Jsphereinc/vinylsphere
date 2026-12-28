// Deals: live local-pickup listings from eBay, wantlist matches, and one-tap searches on sites that have no feed.
{
const box=document.getElementById('deals'),API='https://wxdjjnqrzzbkpjzyipkh.supabase.co/functions/v1/deals',KEY='vinylsphere-deals',EVERY=5*60000;
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const money=n=>'$'+Number(n).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
let set={zip:'',radius:25,max:0,seen:0};try{Object.assign(set,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch{}
const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(set))}catch{}};
let on=false,items=new Map(),total=0,at=0,full=0,turn=0,busy=false,state='',only=false,shown=40,since=set.seen;
document.head.insertAdjacentHTML('beforeend',`<style>
#deals{display:grid;gap:28px}#df{display:grid;grid-template-columns:repeat(3,minmax(0,1fr)) auto;gap:10px;align-items:end;margin:14px 0 0}#df label{display:grid;gap:4px;font-weight:600;font-size:14px}#df .err{grid-column:1/-1}
@media(max-width:600px){#df{grid-template-columns:repeat(3,minmax(0,1fr))}#df button{grid-column:1/-1}#dl{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))}#dl .btn{padding-inline:8px;text-align:center}}
#dl{margin-top:12px}#ds{font-weight:600;margin:12px 0}#dg{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:22px 16px}
#dg a{color:inherit;text-decoration:none;display:flex;flex-direction:column;gap:3px}#dg .im{aspect-ratio:1;background:var(--soft);border-radius:4px;overflow:hidden;margin-bottom:6px}#dg img{width:100%;height:100%;object-fit:cover;display:block}
#dg b{font-size:20px;line-height:1.2}#dg h3{font:600 15px/1.3 Figtree,sans-serif;overflow-wrap:anywhere}#dg p{color:var(--dim);font-size:14px;line-height:1.35;overflow-wrap:anywhere}#dg .tag{color:var(--red);font-weight:700}
#deals [aria-pressed=true]{background:var(--ink);color:var(--bg)}#dw{display:grid;margin-top:10px}#dw a{color:inherit;display:flex;justify-content:space-between;gap:12px;align-items:center;min-height:48px;padding:8px 0;border-top:1px solid var(--line);text-decoration:none}#dw span{overflow-wrap:anywhere}#dw i{font-style:normal;color:var(--dim)}#dw em{font-style:normal;font-weight:600;color:var(--red);white-space:nowrap}
#deals .hint{color:var(--dim);margin-top:8px;max-width:65ch}</style>`);
box.innerHTML=`<div><h2>Vinyl near you</h2><form id="df" novalidate><label>ZIP code<input id="dz" inputmode="numeric" maxlength="5" autocomplete="postal-code"></label><label>Within<select id="dr">${[10,25,50,100].map(n=>`<option value="${n}">${n} miles</option>`).join('')}</select></label><label>Price<select id="dm"><option value="0">Any price</option>${[10,15,25,40,75].map(n=>`<option value="${n}">Under $${n}</option>`).join('')}</select></label><button class="go">Find deals</button><p class="err" id="de" role="alert"></p></form></div>
<div id="dn" hidden><h2>Search these sites</h2><div class="row" id="dl"></div><p class="hint">Listing sites open with the newest first. Facebook uses the location set in your Facebook account.</p></div>
<div id="dv" hidden><h2>Live on eBay, local pickup</h2><p id="ds" role="status"></p><div class="row" id="dt"><button id="da">All</button><button id="do">On my wantlist</button><button id="du">Refresh</button></div><div id="dg" style="margin-top:18px"></div><button id="dx" hidden style="margin-top:18px">Show more</button></div>
<div id="dh" hidden><h2>Hunt your wantlist</h2><p class="hint">Tap an album to see copies on eBay you can pick up nearby.</p><div id="dw"></div><button id="dy" hidden style="margin-top:12px">Show all</button></div>`;
$('dz').value=set.zip;$('dr').value=set.radius;$('dm').value=set.max;

const words=s=>' '+String(s??'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/&/g,' and ').replace(/['’]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim()+' ';
const wants=()=>{try{return Object.values(shelf.read()).filter(r=>r.status=='want'&&r.title&&r.artist).map(r=>({r,t:words(String(r.title).replace(/[([].*$/,'')||r.title),a:words(words(r.artist).replace(/^ the /,' '))})).filter(x=>x.t.trim()&&x.a.trim())}catch{return[]}};
// A listing matches when its title names both the artist and the album. A self-titled album has to be named twice.
const match=(l,W)=>{const t=words(l.title);return W.find(({t:b,a})=>b==a?t.split(a.trim()).length>2&&t.includes(a):t.includes(a)&&t.replace(a,' ').includes(b))?.r};
const ebay=q=>'https://www.ebay.com/sch/176985/i.html?'+new URLSearchParams({_nkw:q,LH_LPickup:1,_stpos:set.zip,_sadis:set.radius,_fspt:1,_sop:10,...(set.max?{_udhi:set.max}:{})});
const ago=d=>{const m=(Date.now()-Date.parse(d))/60000;return!(m>=0)?'':m<60?`Listed ${Math.max(1,m|0)} min ago`:m<1440?`Listed ${m/60|0} hr ago`:`Listed ${m/1440|0} day${m>=2880?'s':''} ago`};
const photo=u=>/^https:\/\/i\.ebayimg\.com\//.test(u)?u:'',page=u=>/^https:\/\/www\.ebay\.com\//.test(u)?u:'https://www.ebay.com/';
let all=false;
function links(){const ok=!!set.zip;for(const i of['dn','dv'])$(i).hidden=!ok;if(!ok){$('dh').hidden=true;return}
 const q=encodeURIComponent('vinyl records'),mx=set.max;
 $('dl').innerHTML=[['eBay pickup',ebay('vinyl')],['Facebook Marketplace',`https://www.facebook.com/marketplace/search/?query=${q}&sortBy=creation_time_descend${mx?`&maxPrice=${mx}`:''}`],['Craigslist',`https://www.craigslist.org/search/sss?query=${q}&postal=${set.zip}&search_distance=${set.radius}&sort=date${mx?`&max_price=${mx}`:''}`],['Record stores',`https://www.google.com/maps/search/${encodeURIComponent('record stores near '+set.zip)}`]].map(([n,u])=>`<a class="btn" target="_blank" rel="noopener" href="${esc(u)}">${n}</a>`).join('');
 const w=wants().map(x=>x.r).sort((a,b)=>a.artist.localeCompare(b.artist)||a.title.localeCompare(b.title));
 $('dh').hidden=!w.length;$('dy').hidden=all||w.length<=6;$('dy').textContent=`Show all ${w.length}`;
 $('dw').innerHTML=(all?w:w.slice(0,6)).map(r=>`<a target="_blank" rel="noopener" href="${esc(ebay(r.artist+' '+r.title))}"><span>${esc(r.title)} <i>${esc(r.artist)}</i></span><em>Search</em></a>`).join('')}
const WHY={not_set:'Live listings are not switched on yet. Use the eBay pickup button above for the same search.',not_approved:'eBay has not approved this app for live listings yet. Use the eBay pickup button above for now.',bad_keys:'eBay did not accept the app’s keys. Use the eBay pickup button above for now.',limit:'eBay’s daily limit is used up. Live listings return tomorrow.',off:'Listings could not load. Check your connection and tap Refresh.'};
function draw(){if(!set.zip)return;const W=wants(),L=[...items.values()].map(l=>({l,w:match(l,W)})),hits=L.filter(x=>x.w),list=only?hits:L,live=!!L.length||state=='';
 $('dt').hidden=state=='not_set'||state=='not_approved'||state=='bad_keys';$('da').setAttribute('aria-pressed',!only);$('do').setAttribute('aria-pressed',only);$('do').textContent=`On my wantlist (${hits.length})`;$('du').disabled=busy;
 const tm=at?new Date(at).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}):'';
 $('ds').textContent=state&&!L.length?WHY[state]||WHY.off:busy&&!L.length?'Looking for listings…':state?`Could not refresh. Showing listings from ${tm}.`:!L.length?'No local listings match. Try a wider distance or a higher price.':only&&!hits.length?`Nothing on your wantlist in the ${L.length.toLocaleString()} newest local listings.`:`${total.toLocaleString()} nearby. Updated ${tm}, and again every 5 minutes while this is open.`;
 $('dx').hidden=!live||list.length<=shown;
 $('dg').innerHTML=list.slice(0,shown).map(({l,w})=>{const new_=since&&Date.parse(l.at)>since,cap=+w?.value;return`<a target="_blank" rel="noopener" href="${esc(page(l.url))}"><span class="im">${photo(l.img)?`<img src="${esc(photo(l.img))}" alt="" loading="lazy">`:''}</span>${w?`<p class="tag">${cap&&l.price<=cap?`Under your ${money(cap)} max`:'On your wantlist'}</p>`:new_?'<p class="tag">New</p>':''}<b>${l.price>=0&&l.price!=null?money(l.price):'See price'}</b><h3>${esc(l.title)}</h3><p>${esc([l.miles!=null?`${Math.round(l.miles)} mi away`:l.city,l.cond,l.offer?'takes offers':''].filter(Boolean).join(', '))}</p><p>${esc([l.ship==null?'':l.ship?`${money(l.ship)} shipping`:'Free shipping',l.seller?`Seller ${l.seller}`:''].filter(Boolean).join(', '))}</p><p>${esc(ago(l.at))}</p></a>`}).join('')}
async function get(p){let r;try{r=await fetch(`${API}?`+new URLSearchParams({zip:set.zip,radius:set.radius,max:set.max,page:p}))}catch{throw'off'}const j=await r.json().catch(()=>({}));if(!r.ok)throw j.error||'off';return j}
// Checks the newest 200 every few minutes, and up to 1,000 once an hour so sold listings drop off.
async function load(){if(!set.zip||busy)return;busy=true;const my=++turn,deep=Date.now()-full>36e5;draw();
 try{const a=await get(0);if(my!=turn)return;const n=new Map(a.items.map(i=>[i.id,i]));if(!deep){const last=a.items.length?Math.min(...a.items.map(i=>Date.parse(i.at)||0)):0;for(const[k,v]of items)if(!n.has(k)&&a.total>200&&(Date.parse(v.at)||0)<=last)n.set(k,v)}
  items=n;total=a.total;state='';at=Date.now();since=since||at;draw();set.seen=at;keep();
  if(deep){for(let p=1;p<5&&p*200<a.total;p++){const b=await get(p).catch(()=>null);if(my!=turn)return;if(!b)break;for(const i of b.items)if(!items.has(i.id))items.set(i.id,i)}full=Date.now()}
 }catch(e){if(my!=turn)return;state=typeof e=='string'?e:'off';at=at||0}finally{if(my==turn){busy=false;draw()}}}
let tried=0;const tick=()=>{if(on&&set.zip&&document.visibilityState=='visible'&&Date.now()-tried>=EVERY&&state!='not_set'){tried=Date.now();load()}};
setInterval(tick,30000);document.addEventListener('visibilitychange',tick);
const fresh=()=>{turn++;busy=false;items=new Map();total=at=full=0;state='';shown=40;links();tried=Date.now();load()};
$('df').onsubmit=e=>{e.preventDefault();const z=$('dz').value.trim();$('de').textContent=/^\d{5}$/.test(z)?'':'Enter a 5-digit US ZIP code.';if(!/^\d{5}$/.test(z)){$('dz').focus();return}$('dz').blur();set={...set,zip:z,radius:+$('dr').value,max:+$('dm').value};keep();fresh()};
$('dr').onchange=$('dm').onchange=()=>{if(set.zip)$('df').requestSubmit()};
$('da').onclick=()=>{only=false;shown=40;draw()};$('do').onclick=()=>{only=true;shown=40;draw()};$('du').onclick=()=>{tried=Date.now();load()};$('dx').onclick=()=>{shown+=40;draw()};$('dy').onclick=()=>{all=true;links()};
window.nearby={show(v){const was=on;on=v;if(!v)return;links();if(!was)since=set.seen;draw();if(set.zip&&!was)tick()}};
if(!box.hidden)nearby.show(true);
}
