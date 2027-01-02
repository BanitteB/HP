// Luzi's Ten Phases: collect, lay out your phase, get rid of your cards. Rules first, then the table. Works against the computer and in a room.
{
const COLS='rbgy',shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a},R=n=>[...Array(n).keys()];
// cards: r5 = red five, w = Luzi (wild), s = skip
const num=c=>c.length>1?+c.slice(1):0,pts=c=>c==='w'?25:c==='s'?15:num(c)>9?10:5;
// s = same numbers, r = run, c = one colour
const PH=[[['s',3],['s',3]],[['s',3],['r',4]],[['s',4],['r',4]],[['r',7]],[['r',8]],[['r',9]],[['s',4],['s',4]],[['c',7]],[['s',5],['s',2]],[['s',5],['s',3]]];
function newTen(names,bot,max){
  const n=names.length,S={p:names,bot,max,ph:R(n).map(()=>0),sc:R(n).map(()=>0),lead:Math.floor(Math.random()*n)-1,rnd:0,log:[],tick:0,over:null};
  deal(S);return S;
}
function deal(S){
  const d=['w','w','w','w','w','w','w','w','s','s','s','s'],n=S.p.length;for(const c of COLS)for(let v=1;v<13;v++)d.push(c+v,c+v);shuffle(d);
  S.rnd++;S.lead=(S.lead+1)%n;S.hands=R(n).map(()=>d.splice(0,10));S.laid=R(n).map(()=>null);S.sk=R(n).map(()=>0);
  const i=d.findIndex(c=>c.length>1);S.pile=d.splice(i,1);S.draw=d;S.turn=S.lead;S.step='draw';S.win=null;S.add=null;S.tick++;
}
// the cheapest way to build the parts: fewest wild cards. jok = how many wild cards may be used
function build(cards,parts,jok){
  const nat=cards.filter(c=>c.length>1);let best=null;
  const go=(left,k,out,w)=>{
    if(w>jok||(best&&w>=best.w))return;
    if(k===parts.length){best={w,g:out};return}
    const[t,n]=parts[k];
    if(t==='r')for(let lo=1;lo+n<=13;lo++){const L=left.slice(),c=[];let u=0;for(let v=lo;v<lo+n;v++){const i=L.findIndex(x=>num(x)===v);if(i<0){c.push('w');u++}else c.push(L.splice(i,1)[0])}if(u<n)go(L,k+1,[...out,{t,lo,c}],w+u)}
    else for(const v of t==='s'?R(12).map(x=>x+1):[...COLS]){const own=left.filter(x=>t==='s'?num(x)===v:x[0]===v),m=Math.min(own.length,n);
      // fewer than possible only helps when a later part needs the same card
      for(let j=m;j>=Math.max(1,k<parts.length-1?m-2:m);j--){const L=left.slice(),c=own.slice(0,j);c.forEach(x=>L.splice(L.indexOf(x),1));while(c.length<n)c.push('w');go(L,k+1,[...out,{t,k:v,c}],w+n-j)}}
  };
  go(nat,0,[],0);return best;
}
const wild=h=>h.filter(c=>c==='w').length;
const part=(S,p)=>PH[Math.min(S.ph[p],9)];
const find=(S,p,cards=S.hands[p])=>build(cards,part(S,p),wild(cards));
// does a card fit a group on the table? gives back the group with the card in it
function fit(g,c){
  if(c==='s')return null;
  if(g.t==='r'){const hi=g.lo+g.c.length-1;if(c==='w')return hi<12?{...g,c:[...g.c,c]}:g.lo>1?{...g,lo:g.lo-1,c:[c,...g.c]}:null;return num(c)===hi+1?{...g,c:[...g.c,c]}:num(c)===g.lo-1?{...g,lo:g.lo-1,c:[c,...g.c]}:null}
  return c==='w'||(g.t==='s'?num(c)===g.k:c[0]===g.k)?{...g,c:[...g.c,c]}:null;
}
const spots=(S,c)=>S.laid.flatMap((l,o)=>(l||[]).map((g,i)=>fit(g,c)?[o,i]:null).filter(Boolean));
const log=(S,e)=>{S.log.push(e);S.log=S.log.slice(-3);S.tick++};
const drop=(h,cs)=>{for(const c of cs)h.splice(h.indexOf(c),1)};
function endRound(S,p){
  S.win=p;S.add=S.hands.map(h=>h.reduce((a,c)=>a+pts(c),0));S.add.forEach((x,i)=>S.sc[i]+=x);S.up=S.laid.map(l=>!!l);S.up.forEach((u,i)=>{if(u)S.ph[i]++});
  const f=R(S.p.length).filter(i=>S.ph[i]>=S.max);S.step='round';if(f.length){const m=Math.min(...f.map(i=>S.sc[i]));S.over=f.filter(i=>S.sc[i]===m);S.step='end'}S.tick++;
}
function next(S){const n=S.p.length;for(let g=0;g<2*n;g++){S.turn=(S.turn+1)%n;if(!S.sk[S.turn])break;S.sk[S.turn]=0;log(S,{t:'skip',p:S.turn})}S.step='draw';S.tick++}
const may={
  draw(S,p,pile){
    if(S.step!=='draw'||S.turn!==p)return false;
    if(pile){const c=S.pile[S.pile.length-1];if(!c||c==='s')return false;S.hands[p].push(S.pile.pop());S.got=c;log(S,{t:'take',p,c})}
    else{if(!S.draw.length)S.draw=shuffle(S.pile.splice(0,S.pile.length-1));const c=S.draw.pop();S.got=c||null;if(c)S.hands[p].push(c);log(S,{t:'draw',p})}
    S.step='play';S.tick++;
  },
  lay(S,p,cards){
    if(S.step!=='play'||S.turn!==p||S.laid[p]||cards.includes('s'))return false;
    const b=build(cards,part(S,p),wild(cards));if(!b)return false;
    const g=b.g,rest=cards.slice();for(const x of g)drop(rest,x.c);
    // extra cards are fine as long as they fit what has just been laid out
    for(let more=true;more&&rest.length;){more=false;for(const c of rest){const i=g.findIndex(x=>fit(x,c));if(i>=0){g[i]=fit(g[i],c);drop(rest,[c]);more=true;break}}}
    if(rest.length)return false;
    drop(S.hands[p],cards);S.laid[p]=g;log(S,{t:'lay',p,n:S.ph[p]+1});if(!S.hands[p].length)endRound(S,p);
  },
  hit(S,p,c,o,i){
    if(S.step!=='play'||S.turn!==p||!S.laid[p]||!S.hands[p].includes(c))return false;
    const g=S.laid[o]?.[i],f=g&&fit(g,c);if(!f)return false;S.laid[o][i]=f;drop(S.hands[p],[c]);log(S,{t:'hit',p,o,c});if(!S.hands[p].length)endRound(S,p);
  },
  // to = who has to miss a turn, only for the skip card
  put(S,p,c,to){
    if(S.step!=='play'||S.turn!==p||!S.hands[p].includes(c))return false;
    if(c==='s'&&S.hands[p].length>1){const t=targets(S,p);if(t.length){if(t.length===1)to=t[0];if(!t.includes(to))return false;S.sk[to]=1}}
    drop(S.hands[p],[c]);S.pile.push(c);log(S,{t:'put',p,c,to:c==='s'?to:null});if(!S.hands[p].length)return endRound(S,p);next(S);
  },
  deal(S){if(S.step!=='round')return false;deal(S)}
};
const targets=(S,p)=>R(S.p.length).filter(i=>i!==p&&!S.sk[i]);
// ---------- the computer ----------
const missing=(S,p,h)=>{const b=build(h,part(S,p),99);return Math.max(0,b.w-wild(h))*10+b.w};
function bot(S){
  const p=S.turn,h=S.hands[p];if(!S.bot[p]||!/draw|play/.test(S.step))return false;
  if(S.step==='draw'){const c=S.pile[S.pile.length-1];return may.draw(S,p,c!=='s'&&!!c&&(S.laid[p]?spots(S,c).length>0&&c!=='w'||c==='w':missing(S,p,[...h,c])<missing(S,p,h)))}
  if(!S.laid[p]){const b=find(S,p);if(b)return may.lay(S,p,b.g.flatMap(g=>g.c))}
  else for(const c of h.slice().sort((a,b)=>(a==='w')-(b==='w'))){const s=spots(S,c)[0];if(s)return may.hit(S,p,c,...s)}
  if(h.includes('s')){const t=targets(S,p).sort((a,b)=>!!S.laid[b]-!!S.laid[a]||S.hands[a].length-S.hands[b].length||S.ph[b]-S.ph[a])[0];return may.put(S,p,'s',t)}
  const cand=[...new Set(h)].filter(c=>c!=='w');if(!cand.length)return may.put(S,p,'w');
  const worth=c=>{const r=h.slice();r.splice(r.indexOf(c),1);if(S.laid[p])return -pts(c);const P=part(S,p),near=r.filter(x=>P.some(([t])=>t==='s'&&num(x)===num(c)||t==='c'&&x[0]===c[0]||t==='r'&&x!=='w'&&num(x)!==num(c)&&Math.abs(num(x)-num(c))<3)).length;return missing(S,p,r)*100+near*3-pts(c)/5+(spots(S,c).length?2:0)};
  // give away the card whose loss hurts least
  return may.put(S,p,cand.map(c=>[worth(c)+Math.random(),c]).sort((a,b)=>a[0]-b[0])[0][1]);
}
const waits=S=>/draw|play/.test(S.step)&&!!S.bot[S.turn];

// ---------- the table ----------
const PAINT={r:['#d83a4e','#fff'],b:['#2b6fc4','#fff'],g:['#2f8a50','#fff'],y:['#f2b632','#34102a']};
const SIGN={r:'<circle r="5"/>',b:'<path d="M0-6 6 5H-6z"/>',g:'<path d="M-5-5H5V5H-5z"/>',y:'<path d="M0-7 6 0 0 7-6 0z"/>'};
const T='text-anchor="middle" font-weight="800" font-family="Grandstander,Trebuchet MS,sans-serif"';
const face=c=>`<svg viewBox="0 0 60 84" aria-hidden="true">${c==='w'?`<rect x="1" y="1" width="58" height="82" rx="8" fill="#8d3a6b" stroke="#34102a" stroke-width="2"/><g transform="translate(6 2) scale(.8)">${Luzi.bust(2)}</g><path d="M2 65h56v11a6 6 0 0 1-6 6H8a6 6 0 0 1-6-6z" fill="#fff3e6"/><text x="30" y="79" ${T} font-size="14" fill="#34102a">Joker</text>`
  :c==='s'?`<rect x="1" y="1" width="58" height="82" rx="8" fill="#34102a" stroke="#fff3e6" stroke-width="2"/><circle cx="30" cy="36" r="17" fill="none" stroke="#fff3e6" stroke-width="6"/><path d="M18 24 42 48" stroke="#fff3e6" stroke-width="6"/><text x="30" y="74" ${T} font-size="12" fill="#fff3e6">${_('Skip')}</text>`
  :c==='back'?`<rect x="1" y="1" width="58" height="82" rx="8" fill="#4cc3c9" stroke="#34102a" stroke-width="2"/><g transform="translate(6 12) scale(.8)">${Luzi.bust(0)}</g><rect x="1" y="1" width="58" height="82" rx="8" fill="none" stroke="#34102a" stroke-width="2"/>`
  :`<rect x="1" y="1" width="58" height="82" rx="8" fill="${PAINT[c[0]][0]}" stroke="#34102a" stroke-width="2"/><text x="30" y="52" ${T} font-size="${num(c)>9?37:44}" letter-spacing="-1" fill="${PAINT[c[0]][1]}">${num(c)}</text><g fill="${PAINT[c[0]][1]}"><g transform="translate(11 12)">${SIGN[c[0]]}</g><g transform="translate(49 72)">${SIGN[c[0]]}</g></g>`}</svg>`;
const CN=()=>({r:_('red'),b:_('blue'),g:_('green'),y:_('yellow')});
const say=c=>c==='w'?'Joker':c==='s'?_('Skip'):`${num(c)} ${CN()[c[0]]}`;
const word=([t,n])=>t==='s'?(n===2?_('a pair'):_`${n} of the same number`):t==='r'?_`a run of ${n}`:_`${n} cards of one colour`;
const text=i=>{const[a,b]=PH[i];return b&&a+''===b+''?_`2 times ${word(a)}`:[a,b].filter(Boolean).map(word).join(' + ')};
let ui={sel:[],t:-1,by:'n',msg:'',skip:false,k:''};
const order=(h,by)=>R(h.length).sort((a,b)=>{const k=i=>{const c=h[i];return c==='s'?999:c==='w'?998:by==='n'?num(c)*10+COLS.indexOf(c[0]):COLS.indexOf(c[0])*20+num(c)};return k(a)-k(b)||a-b});
const sel=(S,me)=>ui.sel.map(i=>S.hands[me][i]).filter(Boolean);
function view(S,me,esc){
  if(ui.t!==S.tick){const keep=ui.k===S.rnd+'.'+S.turn+'.'+S.hands[me]?.length;ui={...ui,sel:keep?ui.sel:[],msg:'',skip:false,t:S.tick,k:S.rnd+'.'+S.turn+'.'+S.hands[me]?.length}}
  const n=S.p.length,who=i=>i===me?_('You'):esc(S.p[i]),live=/draw|play/.test(S.step),my=live&&S.turn===me,h=S.hands[me]||[],ss=me<0?[]:sel(S,me);
  const row=R(n).map(i=>`<li class="${live&&S.turn===i?'on':''}"><b>${who(i)}</b><span>${S.ph[i]>=S.max?_('Finished'):_`Phase ${S.ph[i]+1}`}${live&&S.laid[i]?' ✓':''}</span>${live?`<small>${_`${S.hands[i].length} cards`}</small>`:''}<small class="pt">${_`${S.sc[i]} points`}</small></li>`).join('');
  const head=`<ol class="tp" style="--n:${n>4?3:n}">${row}</ol>`;
  if(!live){
    const res=`<ol class="tr">${R(n).map(i=>`<li><b>${who(i)}</b><span>${S.up[i]?_('Phase done'):_('Same phase again')}</span><strong>+${S.add[i]}</strong></li>`).join('')}</ol>`;
    return S.step==='end'?`<h2 class="big">${S.over.length===1&&S.over[0]===me?_('You won!'):_`${S.over.map(i=>who(i)).join(' & ')} won`}</h2><p>${_('All phases done, with the fewest points.')}</p>${head}${res}`
      :`<h2 class="big">${S.win===me?_('You are out of cards!'):_`${who(S.win)} is out of cards`}</h2><p>${_('Cards left in the hand count as points. Fewer is better.')}</p>${res}${head}${me<0?'':`<button class="btn go" data-a="tn">${_('Next round')}</button>`}`;
  }
  const one=ss.length===1?ss[0]:null,sp=my&&S.step==='play'&&S.laid[me]&&one?spots(S,one).map(String):[];
  const lay=S.laid.map((l,o)=>l?`<div class="tg"><small>${who(o)}</small>${l.map((g,i)=>{const ok=sp.includes(o+','+i);return`<button ${ok?'':'disabled'} class="${ok?'fits':''}" data-a="th" data-v="${o}-${i}" aria-label="${esc(S.p[o])}: ${g.c.map(say).join(', ')}">${g.c.map((c,j)=>`<i>${face(c)}${c==='w'&&g.t==='r'?`<u>${g.lo+j}</u>`:''}</i>`).join('')}</button>`}).join('')}</div>`:'').join('');
  const e=S.log[S.log.length-1],L=!e?'':e.t==='skip'?_`${who(e.p)} misses a turn.`:e.t==='take'?_`${who(e.p)}: takes ${say(e.c)} from the discard pile.`:e.t==='draw'?'':e.t==='lay'?_`${who(e.p)}: lays out phase ${e.n}.`:e.t==='hit'?_`${who(e.p)}: adds ${say(e.c)}.`:e.c==='s'&&e.to!=null?_`${who(e.p)}: skip card for ${who(e.to)}.`:_`${who(e.p)}: discards ${say(e.c)}.`;
  const top=S.pile[S.pile.length-1],dr=my&&S.step==='draw';
  const line=ui.msg||(me<0?'':!my?_`${esc(S.p[S.turn])} is thinking.`:dr?_('Your turn. Take a card from one of the two piles.'):ui.skip?_('Who has to miss a turn?'):!ss.length?S.got&&S.log[S.log.length-1]?.t==='draw'?_`You drew: ${say(S.got)}. Tap a card.`:S.laid[me]?_('Tap a card to add or discard it.'):_('Tap one card to discard it, or several for your phase.'):one?sp.length?_('Tap a framed group to add the card, or discard it.'):_('Discard this card?'):S.laid[me]?_('Choose one card at a time.'):_`${ss.length} cards chosen.`);
  const hand=me<0?'':`<div class="th">${order(h,ui.by).map(i=>`<button data-a="tc" data-v="${i}" class="${ui.sel.includes(i)?'up':''}" aria-pressed="${ui.sel.includes(i)}" aria-label="${say(h[i])}">${face(h[i])}</button>`).join('')}</div>`;
  const btn=me<0?'':ui.skip&&my?`<div class="bar">${targets(S,me).map(i=>`<button class="btn go" data-a="tk" data-v="${i}">${esc(S.p[i])}</button>`).join('')}</div>`
    :`<div class="bar">${my&&S.step==='play'&&!S.laid[me]?`<button class="btn ${ss.length>1?'go':''}" data-a="tl" ${ss.length>1?'':'disabled'}>${_('Lay out phase')}</button>`:''}<button class="btn ${one?'go':''}" data-a="tx" ${my&&S.step==='play'&&one?'':'disabled'}>${_('Discard')}</button>${S.laid[me]?'':`<button class="btn" data-a="ta" ${my&&S.step==='play'?'':'disabled'}>${_('Help me')}</button>`}<button class="btn" data-a="to">${ui.by==='n'?_('By colour'):_('By number')} ⇅</button></div>`;
  return `${head}${me<0?'':`<p class="tm2"><span><b>${_`Your phase ${S.ph[me]+1}`}${S.laid[me]?' ✓':':'}</b> ${text(S.ph[me])}</span><button data-phases aria-label="${_('All phases')}">?</button></p>`}
  <div class="ts"><button data-a="td" ${dr?'':'disabled'} class="${dr?'fits':''}" aria-label="${_('Draw pile')}">${face('back')}<small>${_('New card')}</small></button><button data-a="tp" ${dr&&top!=='s'?'':'disabled'} class="${dr&&top!=='s'?'fits':''}" aria-label="${_('Discard pile')}: ${top?say(top):''}">${top?face(top):'<svg viewBox="0 0 60 84"></svg>'}<small>${_('Discarded')}</small></button><p aria-live="polite">${L?`<small>${L}</small><br>`:''}<strong>${line}</strong></p></div>${lay?`<div class="tl">${lay}</div>`:''}<div class="tz">${hand}${btn}</div>`;
}
// taps; returns false when only the selection changed
const on={
  td:(S,me)=>may.draw(S,me,false),tp:(S,me)=>may.draw(S,me,true),
  tc(S,me,i){i=+i;ui.msg='';ui.skip=false;const k=ui.sel.indexOf(i);if(k>=0)ui.sel.splice(k,1);else if(S.laid[me])ui.sel=[i];else ui.sel.push(i);return false},
  to(){ui.by=ui.by==='n'?'c':'n';return false},
  ta(S,me){if(S.step!=='play'||S.turn!==me||S.laid[me])return false;const h=S.hands[me],b=find(S,me);ui.skip=false;
    if(b){const u=[];for(const c of b.g.flatMap(g=>g.c))u.push(R(h.length).find(i=>h[i]===c&&!u.includes(i)));ui.sel=u;ui.msg=_('That works! Now lay out your phase.')}
    else{const q=build(h,part(S,me),99),m=q.w-wild(h);ui.sel=[];ui.msg=m===1?_('Not yet. One card is missing.'):_`Not yet. ${m} cards are missing.`}return false},
  tl(S,me){const c=sel(S,me),r=may.lay(S,me,c);if(r===false)ui.msg=_`That is not your phase yet. You need: ${text(S.ph[me])}.`;return r},
  th(S,me,v){const c=sel(S,me);if(c.length!==1)return false;const[o,i]=v.split('-');return may.hit(S,me,c[0],+o,+i)},
  tx(S,me){const c=sel(S,me);if(c.length!==1)return false;if(c[0]==='s'&&S.hands[me].length>1&&targets(S,me).length>1){ui.skip=true;return false}return may.put(S,me,c[0])},
  tk:(S,me,v)=>{ui.skip=false;return may.put(S,me,'s',+v)},
  tn:S=>may.deal(S)
};
// a group that fits may be hidden behind the hand: bring it into view
document.addEventListener('click',e=>{if(e.target.closest('[data-a=tc]'))setTimeout(()=>document.querySelector('.tg .fits')?.scrollIntoView({block:'nearest',behavior:'smooth'}),30)});
document.addEventListener('click',e=>{if(!e.target.closest('[data-phases]'))return;const $=i=>document.getElementById(i);$('rulesT').textContent=_('All phases');$('rulesL').className='steps';$('rulesL').innerHTML=R(10).map(i=>`<li>${text(i)}</li>`).join('');$('rulesD').showModal();$('rulesD').scrollTop=0});
window.Ten={newTen,view,on,bot,waits,may,build,find,fit,spots,PH,keys:['td','tp','tc','to','ta','tl','th','tx','tk','tn']};
}
