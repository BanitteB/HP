// The share button in every header, and the link box in the room. In a room it shares the room, otherwise the website.
{
const $=i=>document.getElementById(i),site='https://banitteb.github.io/HP/luzis-gameworld/';
const url=()=>Room.code?site+'#'+Room.code:site;
const text=()=>Room.code?_`Come and play ${LZ.nameOf(LZ.GAMES[Room.data.g])} with us! Room ${Room.code}:`:_('Come and play! Luzi’s Gameworld:');
window.Share={site,
  box:()=>`<a class="url" href="${url()}" target="_blank" rel="noopener">${url().slice(8)}</a><button class="btn" data-share="copy">${_('Copy the link')}</button><a class="btn wa" href="https://wa.me/?text=${encodeURIComponent(text()+' '+url())}" target="_blank" rel="noopener">${_('Share by WhatsApp')}</a>${navigator.share?`<button class="btn" data-share="more">${_('Share another way')}</button>`:''}`,
  open(){$('shareT').textContent=Room.code?_('Invite to this room'):_('Share the games');$('shareP').textContent=Room.code?_`Whoever opens this link joins your room ${Room.code}.`:_('This link opens Luzi’s Gameworld with all games.');$('shareB').innerHTML=Share.box();$('shareD').showModal()}};
document.addEventListener('click',e=>{
  if(e.target.closest('.share'))return Share.open();
  const b=e.target.closest('[data-share]');if(!b)return;
  if(b.dataset.share==='more')return void navigator.share({title:'Luzis Gameworld',text:text(),url:url()}).catch(()=>{});
  const old=_('Copy the link');
  navigator.clipboard.writeText(url()).then(()=>{b.textContent=_('Copied!');setTimeout(()=>b.textContent=old,2000)},()=>{const r=document.createRange();r.selectNodeContents(b.parentNode.querySelector('.url'));const s=getSelection();s.removeAllRanges();s.addRange(r)});
});
$('shareX').onclick=()=>$('shareD').close();
// help and wishes: the message goes into Bettina's own list, or out by WhatsApp
const where=()=>{const v=i=>!$(i).hidden,g=v('game')?'luziBoo':v('party')?$('pname').textContent:v('online')?$('oname').textContent+(Room.code?' ('+Room.code+')':''):v('express')?'Luzi Express':'Start';return `${g} · ${luziLang.get()} · ${innerWidth}×${innerHeight} · ${navigator.userAgent.replace(/^Mozilla\/5\.0 /,'').slice(0,120)}`};
let sending=false;
document.addEventListener('click',e=>{if(!e.target.closest('[data-msg]'))return;if($('rulesD').open)$('rulesD').close();$('msgF').hidden=false;$('msgOK').hidden=true;$('msgE').textContent='';if(!$('msgN').value)try{$('msgN').value=localStorage.getItem('luzi-me')||''}catch{}$('msgD').showModal()});
$('msgX').onclick=()=>$('msgD').close();
$('msgF').onsubmit=async e=>{e.preventDefault();if(sending)return;const t=$('msgT').value.trim();if(t.length<2){$('msgE').textContent=_('Please write a message first.');return $('msgT').focus()}
  sending=true;$('msgS').disabled=true;$('msgE').textContent='';
  try{const r=await Room.msg($('msgN').value.trim(),t,where());if(!r.ok)throw 0;$('msgT').value='';$('msgF').hidden=true;$('msgOK').hidden=false}catch{$('msgE').textContent=_('That did not work. Please try again or use WhatsApp.')}
  sending=false;$('msgS').disabled=false};
$('msgW').onclick=()=>{const t=$('msgT').value.trim();if(t.length<2){$('msgE').textContent=_('Please write a message first.');return $('msgT').focus()}window.open('https://wa.me/?text='+encodeURIComponent('Luzis Gameworld: '+t),'_blank','noopener')};
}
