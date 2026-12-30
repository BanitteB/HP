// Turns a typed clue or answer into the other language. First the game's own word lists, then Wiktionary for single words, then MyMemory for longer text.
{
const wiki=async(l,page)=>{const r=await fetch(`https://${l}.wiktionary.org/w/api.php?action=parse&prop=wikitext&format=json&formatversion=2&origin=*&page=${encodeURIComponent(page)}`,{signal:AbortSignal.timeout(4000)});return(await r.json()).parse?.wikitext||''};
const low=s=>s.toLowerCase(),up=s=>s[0].toUpperCase()+s.slice(1);
let own=null;
function known(t,from){
  if(!own){own={de:new Map,en:new Map};const E=LZ.words('en'),D=LZ.words('de');const put=(e,d)=>{own.en.has(low(e))||own.en.set(low(e),d);own.de.has(low(d))||own.de.set(low(d),e)};LUZI_CLUES.forEach(c=>put(c.en,c.de));E.forEach((e,i)=>put(e,D[i]))}
  return own[from].get(low(t));
}
async function word(t,from){
  if(from==='de'){for(const p of[...new Set([t,up(t),low(t)])]){const m=(await wiki('de',p)).match(/\{\{Ü\|en\|([^|}\s][^|}]*)/);if(m)return m[1]}return null}
  for(const p of[...new Set([low(t),t,up(t)])]){let w=await wiki('en',p);if(!w)continue;if(!/\{\{t\+?\|de\|/.test(w)&&/translation subpage/.test(w))w=await wiki('en',p+'/translations');const m=w.match(/\{\{t\+?\|de\|([^|}]+)/);if(m)return m[1].replace(/\[\[|\]\]/g,'')}
  return null;
}
async function text(t,from){
  const r=await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(t)}&langpair=${from}|${from==='de'?'en':'de'}`,{signal:AbortSignal.timeout(4000)}),j=await r.json(),x=j.responseData?.translatedText;
  if(+j.responseStatus!==200||!x||/MYMEMORY|INVALID/.test(x))return null;const e=document.createElement('textarea');e.innerHTML=x;return e.value.trim();
}
const memo=new Map;
window.Tr=async(t,from)=>{
  t=t.trim();if(!t)return null;const k=from+t;if(memo.has(k))return memo.get(k);
  let x=known(t,from)||null;
  if(!x&&!/\s/.test(t))x=await word(t,from).catch(()=>null);
  if(!x)x=await text(t,from).catch(()=>null);
  if(x)memo.set(k,x);return x;
};
}
