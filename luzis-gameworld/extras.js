// Parts used both on one phone and in a room: the word board and the drawing pad.
{
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
// ---------- Luzi Codes. key: a = Team Lu, b = Team Zi, n = nobody, x = Boo ----------
const left=(c,k)=>c.k.filter((x,i)=>x===k&&!c.o[i]).length;
const Codes=window.Codes={
  make(words,co){const s=co?0:Math.random()<.5?0:1,A='ab'[s],Z='ab'[1-s];
    return{w:shuffle([...new Set(words)]).slice(0,25),k:shuffle([...Array(9).fill(A),...Array(8).fill(Z),...Array(7).fill('n'),'x']),o:Array(25).fill(0),turn:s,left:null,clue:null,co,over:null}},
  left,
  clue(c,n,w){if(c.left!=null||c.over!=null)return false;c.left=n+1;c.clue=[w||'',n]},
  check(c){if(!left(c,'a'))c.over=0;else if(!left(c,'b'))c.over=1},
  end(c){if(c.left==null||c.over!=null)return false;c.left=null;c.clue=null;
    if(c.co){const b=shuffle(c.k.map((k,i)=>k==='b'&&!c.o[i]?i:-1).filter(i=>i>=0));if(b.length)c.o[b[0]]=1;Codes.check(c)}else c.turn=1-c.turn},
  tap(c,i){if(c.left==null||c.over!=null||c.o[i])return false;c.o[i]=1;const k=c.k[i];
    if(k==='x'){c.over=1-c.turn;c.boo=true;return}
    Codes.check(c);if(c.over!=null)return;
    if(k==='ab'[c.turn]){if(!--c.left)Codes.end(c)}else Codes.end(c)},
  // key = true shows all colours, tap = true makes the words buttons that work
  view(c,key,tap,esc){return `<div class="codes">${c.w.map((w,i)=>{const o=c.o[i],s=o||key||c.over!=null;return `<button ${tap&&!o?`data-a="tap" data-v="${i}"`:'disabled'} class="${s?'k'+c.k[i]:''} ${o?'open':''} ${w.length>8?'long':''}">${o&&c.k[i]==='x'?_('Boo!'):esc(w)}</button>`}).join('')}</div>`},
  score(c,names){return `<p class="cs"><span class="ka">${names[0]}: ${left(c,'a')}</span> <span class="kb">${names[1]}: ${left(c,'b')}</span></p>`},
  numbers:()=>`<div class="vals">${[1,2,3,4,5,6,7,8,9].map(n=>`<button class="btn" data-a="clue" data-v="${n}">${n}</button>`).join('')}</div>`
};
// ---------- drawing pad; ink is a list of [colour, width, x1, y1, x2, y2 …] on a 1000 x 1000 sheet ----------
const COLS=['#34102a','#d8344f','#ff9a3d','#ffd36e','#3fae72','#3f8fe0','#8d3a6b','#8b4a2b','#ffffff'];
const box=document.createElement('div');box.className='pad';
box.innerHTML=`<canvas width="800" height="800"></canvas><div class="tools">${COLS.map(c=>`<button data-c="${c}" style="background:${c}" aria-label="${c}"></button>`).join('')}<button class="btn" data-t2="w"></button><button class="btn" data-t2="undo"></button><button class="btn" data-t2="clear"></button></div>`;
const cv=box.firstChild,x=cv.getContext('2d');let col=COLS[0],wide=10,cur=null,cb={},ink=[],can=false,live={};
function stroke(s,from=2){
  x.strokeStyle=x.fillStyle=s[0];x.lineWidth=s[1]*.8;x.lineCap=x.lineJoin='round';x.beginPath();
  const k=Math.max(2,from-2);x.moveTo(s[k]*.8,s[k+1]*.8);
  if(s.length<=4){x.arc(s[2]*.8,s[3]*.8,s[1]*.4,0,7);x.fill();return}
  for(let i=k+2;i<s.length;i+=2)x.lineTo(s[i]*.8,s[i+1]*.8);x.stroke();
}
const paint=()=>{x.fillStyle='#fff';x.fillRect(0,0,800,800);ink.forEach(s=>stroke(s));Object.values(live).forEach(s=>stroke(s))};
const pt=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)/r.width*1000,(e.clientY-r.top)/r.height*1000].map(n=>Math.max(0,Math.min(1000,Math.round(n))))};
let sent=0,id='';
cv.onpointerdown=e=>{if(!can||cur)return;e.preventDefault();try{cv.setPointerCapture(e.pointerId)}catch{}cur=[col,wide,...pt(e)];Pad.busy=true;sent=0;id=Math.random().toString(36).slice(2,7);stroke(cur)};
cv.onpointermove=e=>{if(!cur)return;const[a,b]=pt(e),n=cur.length;if(Math.hypot(a-cur[n-2],b-cur[n-1])<7||n>900)return;cur.push(a,b);stroke(cur,n);if(cb.live&&Date.now()-sent>70){sent=Date.now();cb.live({id,s:cur})}};
cv.onpointerup=cv.onpointercancel=()=>{if(!cur)return;const s=cur;cur=null;Pad.busy=false;ink.push(s);cb.stroke?.(s)};
box.lastChild.onclick=e=>{const b=e.target.closest('button');if(!b)return;e.stopPropagation();if(b.dataset.c)col=b.dataset.c;const t=b.dataset.t2;if(t==='w')wide=wide===10?26:wide===26?60:10;if(t==='undo'&&ink.length)cb.undo?.();if(t==='clear')cb.clear?.();mark()};
const mark=()=>{box.querySelectorAll('[data-c]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.c===col));const q=t=>box.querySelector(`[data-t2=${t}]`);q('w').innerHTML=`<i style="width:${wide/3+3}px;height:${wide/3+3}px"></i>`;q('w').ariaLabel=_('Pen size');q('undo').textContent=_('Undo');q('clear').textContent=_('Clear')};
const Pad=window.Pad={busy:false,
  mount(el,list,draws,on={}){ink=list;can=draws;cb=on;live={};if(el&&box.parentNode!==el)el.replaceChildren(box);cv.style.touchAction=draws?'none':'auto';box.lastChild.hidden=!draws;mark();if(!cur)paint()},
  live(p){if(can||!Array.isArray(p?.s))return;live[p.id]=p.s;paint()},
  still:(ink,w=220)=>{const c=document.createElement('canvas');c.width=c.height=w;return c}
};
}
