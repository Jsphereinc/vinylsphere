// Finds album covers: MusicBrainz matches the album, the Cover Art Archive serves the image.
{
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const norm=s=>s.normalize('NFKD').toLowerCase().replace(/&/g,'and').replace(/[^\p{L}\p{N}]/gu,'');
const phrase=s=>'"'+s.replace(/["\\]/g,' ').trim()+'"';
const url=id=>`https://coverartarchive.org/release-group/${id}/front-500`;
const loads=id=>new Promise(ok=>{const i=new Image(),t=setTimeout(()=>ok(false),20000);i.onload=()=>{clearTimeout(t);ok(true)};i.onerror=()=>{clearTimeout(t);ok(false)};i.src=url(id)});
let last=0;
async function ask(q){
 for(let n=0;n<4;n++){
  const w=last+1200-Date.now();if(w>0)await wait(w);last=Date.now(); // MusicBrainz allows about one request a second
  const r=await fetch('https://musicbrainz.org/ws/2/release-group?fmt=json&limit=15&query='+encodeURIComponent(q));
  if(r.status==503){await wait(5000*(n+1));continue}
  if(!r.ok)throw Error(r.status);return (await r.json())['release-groups']||[]}
 throw Error('busy')}
function rank(list,titles){const t=titles.map(norm);
 return list.map(g=>{const n=norm(g.title||''),sec=g['secondary-types']||[];if(!n)return null;
  const s=t.includes(n)?100:t.some(x=>x.length>4&&(n.startsWith(x)||x.startsWith(n)&&n.length>4))?55:0;if(!s)return null;
  return{id:g.id,s:s+(g['primary-type']=='Album'?40:g['primary-type']=='EP'?10:0)-(sec.some(x=>/live|remix|interview|demo/i.test(x))?25:0)-(sec.includes('Compilation')?5:0)+(+g.score||0)/20}})
 .filter(Boolean).sort((a,b)=>b.s-a.s).map(x=>x.id)}
async function candidates(title,artist){
 const short=title.replace(/\s*[([][^)\]]*[)\]]\s*$/,'').trim()||title,first=artist.split(/\s+(?:&|and|feat\.?|with)\s+/i)[0].trim()||artist,T=[title,short];
 const tries=[`releasegroup:${phrase(title)} AND artist:${phrase(artist)} AND primarytype:album`,`releasegroup:${phrase(short)} AND artist:${phrase(first)}`,`releasegroup:(${norm(short)==short.toLowerCase()?short:short.replace(/[^\p{L}\p{N} ]/gu,' ').trim()||phrase(short)}) AND artist:${phrase(first)}`];
 for(const q of [...new Set(tries)]){const l=rank(await ask(q),T);if(l.length)return[...new Set(l)].slice(0,6)}
 return[]}
window.covers={url,loads,candidates,valid:id=>typeof id=='string'&&/^[0-9a-f-]{36}$/i.test(id),
 async find(title,artist){const c=await candidates(title,artist);for(const id of c)if(await loads(id))return{id,all:c};
  if(!navigator.onLine)throw Error('offline');return{id:'',all:c}}};
}
