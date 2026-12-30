// Parts used both on one phone and in a room: the word board and the drawing pad.
{
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
// ---------- Luzi Codes. key: a = Team Lu, b = Team Zi, n = nobody, x = Boo ----------
const left=(c,k)=>c.k.filter((x,i)=>x===k&&!c.o[i]).length;
const big=w=>Math.max(...w.split(/[ -]/).map(x=>x.length));  // English words do not break, so long ones are set smaller
const Codes=window.Codes={
  make(words,co){const s=co?0:Math.random()<.5?0:1,A='ab'[s],Z='ab'[1-s];
    return{w:shuffle([...new Set(words)]).slice(0,25),k:shuffle([...Array(9).fill(A),...Array(8).fill(Z),...Array(7).fill('n'),'x']),o:Array(25).fill(0),turn:s,left:null,clue:null,co,over:null}},
  left,name:(w,l)=>typeof w==='number'?LZ.word(w,l):w,
  clue(c,n,w){if(c.left!=null||c.over!=null)return false;c.left=n+1;c.g=0;c.clue=[w||'',n]},
  check(c){if(!left(c,'a'))c.over=0;else if(!left(c,'b'))c.over=1},
  end(c){if(c.left==null||c.over!=null)return false;c.left=null;c.clue=null;
    if(c.co){const b=shuffle(c.k.map((k,i)=>k==='b'&&!c.o[i]?i:-1).filter(i=>i>=0));c.zo=b.slice(0,c.fast?2:1);c.zo.forEach(i=>c.o[i]=1);Codes.check(c)}else c.turn=1-c.turn},
  // a team has to try at least one word before it may stop
  pass:c=>c.g?Codes.end(c):false,
  // a clue is one word and must not be, contain or be part of a word that still lies open on the table; returns the word in the way
  clash(c,w,lang){const a=w.toLowerCase();return c.w.map(x=>Codes.name(x,lang)).find((x,i)=>{if(c.o[i])return false;const b=x.toLowerCase(),[s,l]=a.length<b.length?[a,b]:[b,a];
    return a===b||(s.length>3?l.includes(s):s.length===3&&(l.startsWith(s)||l.endsWith(s)))})},
  tap(c,i){if(c.left==null||c.over!=null||c.o[i])return false;c.o[i]=1;c.g=(c.g||0)+1;const k=c.k[i];
    if(k==='x'){c.over=1-c.turn;c.boo=true;return}
    Codes.check(c);if(c.over!=null)return;
    if(k==='ab'[c.turn]){if(!--c.left)Codes.end(c)}else Codes.end(c)},
  // key = true shows all colours, tap = true makes the words buttons that work
  view(c,key,tap,esc){return `<div class="codes">${c.w.map((n,i)=>{const w=Codes.name(n),o=c.o[i],s=o||key||c.over!=null;return `<button ${tap&&!o?`data-a="tap" data-v="${i}"`:'disabled'} class="${s?'k'+c.k[i]:''} ${o?'open':''} ${w.length>8?'long':''}"${luziLang.get()==='en'&&big(w)>7?` style="font-size:min(${(108/big(w)).toFixed(1)}px,13px)"`:''}>${o&&c.k[i]==='x'?_('Boo!'):esc(w)}</button>`}).join('')}</div>`},
  // the words Luzi knows clues for, in one language; German words are found by their position in the English lists
  solo(lang){
    const E=[...Object.values(LUZI.words).flat(),...LUZI.codes],D=[...Object.values(LUZI_DE.words).flat(),...LUZI_DE.codes],tr=w=>{const i=E.indexOf(w);return i<0?null:lang==='de'?D[i]:w};
    return Codes.known??={},Codes.known[lang]??=LUZI_CLUES.map(c=>({c:c[lang],w:c.w.map(tr).filter(Boolean)}))},
  pool:lang=>[...new Set(Codes.solo(lang).flatMap(c=>c.w))],
  // a board made for one player: your nine words come in groups that share a clue, and the other words stay out of those groups
  board(lang,fast){
    const Q=Codes.solo(lang),all=Codes.pool(lang);let mine,bar;
    for(let t=0;t<200;t++){mine=[];bar=new Set;
      for(const q of shuffle(Q.slice())){if(mine.length>=9)break;const f=shuffle(q.w.filter(w=>!mine.includes(w)&&!bar.has(w))),n=Math.min(f.length,9-mine.length,2+Math.floor(Math.random()*3));
        if(n<2&&9-mine.length>1)continue;if(q.w.some(w=>mine.includes(w)))continue;mine.push(...f.slice(0,n));q.w.forEach(w=>{if(!mine.includes(w))bar.add(w)})}
      if(mine.length===9)break}
    // the Boo never shares a clue with your words, and each of your words has at least one allowed clue
    const danger=new Set(Q.filter(q=>q.w.some(w=>mine.includes(w))).flatMap(q=>q.w)),rest=shuffle(all.filter(w=>!mine.includes(w)&&!bar.has(w))),boo=rest.find(w=>!danger.has(w));
    if(mine.length<9||!boo)return Codes.board(lang,fast);
    const w=shuffle([...mine,boo,...rest.filter(x=>x!==boo).slice(0,15)]),k=shuffle([...Array(8).fill('b'),...Array(7).fill('n')]);
    const c={w,k:w.map(x=>mine.includes(x)?'a':x===boo?'x':k.pop()),o:Array(25).fill(0),turn:0,left:null,clue:null,co:true,fast,over:null};
    return w.length===25&&mine.every(m=>Q.some(q=>q.w.includes(m)&&Codes.legal(c,q.c)))?c:Codes.board(lang,fast)},
  // Luzi picks a clue that fits as many of your words as possible and nothing dangerous
  // It is always a real word about the meaning. An earlier clue may come again when words from it are left.
  auto(c,lang){
    const shut=c.w.map((w,i)=>({w,i,k:c.k[i]})).filter(x=>!c.o[x.i]);let best=null;c.used||=[];
    for(const q of Codes.solo(lang)){
      if(!Codes.legal(c,q.c))continue;
      const on=shut.filter(x=>q.w.includes(x.w)),mine=on.filter(x=>x.k==='a');if(!mine.length||on.some(x=>x.k==='x'))continue;
      const again=c.used.some(u=>u[0]===q.c)?12:0,seen=mine.filter(x=>c.used.some(u=>u[2].includes(x.i))).length,bad=on.length-mine.length;
      const v=Math.min(mine.length,4)*10-bad*9-seen*4-again-(q.w.length>6?1:0)+Math.random()*3;if(!best||v>best.v)best={v,c:q.c,n:mine.length,m:mine.map(x=>x.i)}}
    c.used.push([best.c,best.n,best.m]);Codes.clue(c,best.n,best.c)},
  // stricter for Luzi herself: not even the same beginning as an open word, like Feuerwerk and Feuerwehrmann
  legal:(c,w)=>!Codes.clash(c,w)&&!c.w.some((x,i)=>!c.o[i]&&x.slice(0,4).toLowerCase()===w.slice(0,4).toLowerCase()),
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
