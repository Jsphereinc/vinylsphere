// Accounts and syncing through Supabase. This key is made to be public: the database only shows each signed-in person their own records.
{
const URL_='https://wxdjjnqrzzbkpjzyipkh.supabase.co',PUB='sb_publishable_kmsRfdrwABmflrVTIYvBFA_3wj4Bu31';
const LIB='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.121.0/dist/umd/supabase.js',SRI='sha384-8iyj9fdzaHyaEbnrpV+/XO7DfQDpyCLUCXjvf8ZUSCdo2V6Tl2aFEkgp+PKsaN+p';
const $=i=>document.getElementById(i),S=window.shelf,HOME=location.origin+location.pathname;
let sb=null,user=null,busy=false,again=false,timer,leaving=false;window.eye={get on(){return!!user},async identify(image){const{data,error}=await sb.functions.invoke('identify-cover',{body:{image}});if(error)throw Object.assign(Error('cover'),{status:error.context?.status||0});return data}};
document.head.insertAdjacentHTML('beforeend','<style>#hb{display:flex;flex-wrap:wrap;gap:8px}header #ab{background:none;color:#fff;border-color:#fff}#acct form{grid-template-columns:minmax(0,1fr)}#am{font-weight:600}#acct small{color:var(--dim);font-size:14px}#acct p{overflow-wrap:anywhere}</style>');
$('spin').insertAdjacentHTML('beforebegin','<div id="hb"></div>');$('hb').append($('spin'));$('hb').insertAdjacentHTML('beforeend','<button id="ab">Sign in</button>');
document.body.insertAdjacentHTML('beforeend',`<dialog id="acct" aria-labelledby="at"><h2 id="at">Sign in</h2>
<form id="af"><p>Keep your records in your account and see them on any device.</p>
<label>Email<input id="ae" type="email" autocomplete="username" required></label>
<label>Password<input id="ap" type="password" autocomplete="current-password" minlength="8"></label>
<div class="row"><button class="go" id="ai">Sign in</button><button type="button" id="ac">Create account</button></div>
<div class="row"><button type="button" id="al">Email me a sign-in link</button></div>
<small>Your account stores your email, records and cover photos so they can sync. Deleting your account removes them.</small></form>
<form id="ag" hidden><p>Signed in as <b id="au"></b></p><p id="as"></p>
<div class="row"><button type="button" class="go" id="an">Sync now</button><button type="button" id="ao">Sign out</button></div>
<label>New password<input id="aw" type="password" autocomplete="new-password" minlength="8"></label>
<div class="row"><button id="ax">Change password</button><button type="button" id="ad" style="margin-left:auto">Delete account</button></div></form>
<p id="am" role="status" style="margin-top:14px"></p><div class="row" style="margin-top:14px"><button id="ak">Close</button></div></dialog>`);
const say=t=>{$('am').textContent=t},state=t=>{$('as').textContent=t};
const why=e=>({invalid_credentials:'That email and password do not match. Try again, or get a sign-in link by email.',email_not_confirmed:'Confirm your email first. The link is in the message we sent you.',email_address_not_authorized:'New accounts are not open to everyone yet.',over_email_send_rate_limit:'Too many emails were sent in the last hour. Try again later.',same_password:'That is already your password.',weak_password:'Choose a longer or less common password.',user_already_exists:'That email already has an account. Sign in instead.'}[e?.code]||(navigator.onLine?e?.message||'Something went wrong. Try again.':'You are offline. Connect and try again.'));
const show=()=>{const on=!!user;$('ab').textContent=on?'Account':'Sign in';$('at').textContent=on?'Your account':'Sign in';$('af').hidden=on;$('ag').hidden=!on;$('au').textContent=user?.email||'';dispatchEvent(new Event('cloud'))};
const lib=()=>window.supabase?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement('script');s.src=LIB;s.integrity=SRI;s.crossOrigin='anonymous';s.onload=ok;s.onerror=()=>{s.remove();no(Error('offline'))};document.head.append(s)});
let boot;const start=()=>boot??=(async()=>{const hash=new URLSearchParams(location.hash.slice(1));await lib();sb=supabase.createClient(URL_,PUB);
 sb.auth.onAuthStateChange((ev,s)=>setTimeout(()=>enter(s?.user||null),0));
 if(hash.get('error_description')){history.replaceState(null,'',HOME);say('That link has expired or was already used. Sign in with your password, or get a new link.');$('acct').showModal()}
})().catch(e=>{boot=null;throw e});
async function enter(u){const was=user?.id;user=u;show();if(!u||leaving||was==u.id)return;await S.ready;if(S.owner!=u.id)S.setOwner(u.id);say('');$('ap').value='';sync()}

const soon=()=>{clearTimeout(timer);timer=setTimeout(sync,1500)};
const must=r=>{if(r.error)throw r.error;return r.data};
async function sync(){if(!user)return;if(busy){again=true;return}busy=true;again=false;const uid=user.id,mine=()=>user?.id==uid&&S.owner==uid;state('Syncing…');let big=0;
 try{const box=sb.storage.from('photos');
  const send=async()=>{
   for(const id of Object.keys(S.meta().up)){const b=await S.photo(id);if(b)must(await box.upload(uid+'/'+id,b,{contentType:'image/jpeg',upsert:true}));if(!mine())return;const m=S.meta();delete m.up[id];S.saveMeta(m)}
   const rm=Object.keys(S.meta().rm);if(rm.length){must(await box.remove(rm.map(i=>uid+'/'+i)));if(!mine())return;const m=S.meta();rm.forEach(i=>delete m.rm[i]);S.saveMeta(m)}
   for(;;){const m=S.meta(),o=S.read(),ids=Object.keys(m.out).slice(0,200);if(!ids.length)return;
    const rows=ids.map(id=>({user_id:uid,id,data:o[id]||{},edited:m.ed[id]||Date.now(),deleted:!o[id]})),put=r=>sb.from('records').upsert(r,{onConflict:'user_id,id'});
    let r=await put(rows);if(r.error?.code=='23514')for(const x of rows){r=await put([x]);if(r.error?.code=='23514'){big++;r={}}must(r)}must(r);if(!mine())return;
    const n=S.meta();for(const id of ids)if(n.out[id]===m.out[id])delete n.out[id];S.saveMeta(n)}};
  const get=async()=>{const at=S.meta().at,from=at?new Date(Date.parse(at)-15000).toISOString():'1970-01-01T00:00:00Z';
   for(let i=0;;i+=500){const d=must(await sb.from('records').select('id,data,edited,deleted,updated_at').gte('updated_at',from).order('updated_at').order('id').range(i,i+499));if(!mine())return;S.apply(d);if(d.length<500)return}};
  await send();if(!mine())return;await get();if(!mine())return;
  const moved=S.adopt();if(moved){await send();if(!mine())return;await get()}if(!mine())return;
  let miss=0;for(const r of Object.values(S.read()))if(/^p-[\w-]+$/.test(r.cover)&&!photoURL(r.cover)){const f=await box.download(uid+'/'+r.cover);if(f.error)miss++;else await S.keepPhoto(r.cover,f.data);if(!mine())return;if(!f.error)S.emit()}
  const n=Object.keys(S.read()).length;state(big?`${big} ${big==1?'record is':'records are'} too long to sync. Shorten the notes and save again.`:`${n} ${n==1?'record':'records'} synced at ${new Date().toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})}.`);
  if(moved)say(`${moved} ${moved==1?'record':'records'} moved from this device into your account.`)
 }catch{state('Not synced yet. Your changes are safe on this device and will sync when the connection is back.');clearTimeout(timer);timer=setTimeout(sync,30000)}
 finally{busy=false;if(again)soon()}}
S.onChange(soon);
addEventListener('online',()=>start().then(sync).catch(()=>{}));
document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()});
setInterval(()=>{if(!document.hidden)sync()},60000);

const act=f=>async e=>{e?.preventDefault?.();const b=[...$('acct').querySelectorAll('button')];b.forEach(x=>x.disabled=true);say('One moment…');try{await start();await f()}catch(x){say(why(x))}b.forEach(x=>x.disabled=false)};
const cred=()=>{const email=$('ae').value.trim(),password=$('ap').value;if(!$('ae').reportValidity())throw{message:'Enter your email.'};if(password.length<8)throw{message:'Enter a password of at least 8 characters.'};return{email,password}};
$('af').onsubmit=act(async()=>{must(await sb.auth.signInWithPassword(cred()));say('')});
$('ac').onclick=act(async()=>{const d=must(await sb.auth.signUp({...cred(),options:{emailRedirectTo:HOME}}));say(d.session?'':'Check your email and tap the link to confirm, then sign in here. If you already have an account, just sign in.')});
$('al').onclick=act(async()=>{if(!$('ae').reportValidity())throw{message:'Enter your email.'};must(await sb.auth.signInWithOtp({email:$('ae').value.trim(),options:{emailRedirectTo:HOME}}));say('Check your email for the link. It opens in your browser.')});
$('ag').onsubmit=act(async()=>{const p=$('aw').value;if(p.length<8)throw{message:'Enter a new password of at least 8 characters.'};must(await sb.auth.updateUser({password:p}));$('aw').value='';say('Password changed.')});
$('an').onclick=()=>{say('');sync()};
let sure='';const ask=(k,t)=>{if(sure==k)return true;sure=k;say(t);return false};
$('ao').onclick=act(async()=>{const left=()=>{const m=S.meta();return Object.keys(m.out).length+Object.keys(m.up).length};if(left()){clearTimeout(timer);await sync();for(let i=0;busy&&i<40;i++)await new Promise(r=>setTimeout(r,250))}
 if(left()&&!ask('out','Some changes have not synced and signing out would lose them. Tap Sign out again to do it anyway.'))return;
 leaving=true;try{await sb.auth.signOut({scope:'local'});user=null;await S.clear();sure='';show();say('Signed out. Your records are safe in your account.')}finally{leaving=false}});
$('ad').onclick=act(async()=>{if(!ask('del','This permanently deletes your account, records and photos everywhere. Export a CSV first if you want a copy. Tap Delete account again to confirm.'))return;
 leaving=true;try{must(await sb.functions.invoke('delete-account',{method:'POST'}));await sb.auth.signOut({scope:'local'});user=null;await S.clear();localStorage.removeItem('vinylsphere-before-account');sure='';show();say('Your account was deleted.')}finally{leaving=false}});
$('ab').onclick=()=>{sure='';say('');show();$('acct').showModal();start().catch(()=>say('You are offline. Connect to sign in.'))};
$('ak').onclick=()=>$('acct').close();

// Discogs lookups go through the server for signed-in people, so nobody needs a token of their own.
let off=false;
window.cloud={get discogs(){return!!user&&!off},async lookup(body){const{data,error}=await sb.functions.invoke('discogs',{body});if(!error)return data;const s=error.context?.status;if(s==503)off=true;throw Object.assign(Error('Discogs'),{status:s||0})}};
start().catch(()=>{});
}
