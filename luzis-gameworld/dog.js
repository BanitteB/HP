// Luzi Dog: marbles, cards and partners. Rules first, then the board. Works against the computer and in a room.
{
const SZ=[6,5,4,3,2],VAL=['A','2','3','4','5','6','7','8','9','10','J','Q','K'],R4=[0,1,2,3];
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const val=c=>c==='*'?'*':c.slice(0,-1),mate=p=>(p+2)%4;
// positions: -1 at home, 0-63 on the track, 100-103 in the finish. fr = has just come out and blocks its start
function newDog(names,bot){
  const d=[];for(let k=0;k<2;k++){for(const v of VAL)for(const s of'♠♥♦♣')d.push(v+s);d.push('*','*','*')}
  const S={p:names,bot,pos:R4.map(()=>[-1,-1,-1,-1]),fr:R4.map(()=>[0,0,0,0]),hands:[[],[],[],[]],draw:shuffle(d),pile:[],rnd:-1,lead:3,turn:0,log:[],tick:0,over:-1,sv:null};
  dealHands(S);return S;
}
function dealHands(S){
  S.rnd++;S.lead=(S.lead+1)%4;const n=SZ[S.rnd%5];
  if(S.draw.length<n*4)S.draw=shuffle([...S.draw,...S.pile.splice(0)]);
  S.hands=R4.map(()=>S.draw.splice(0,n));S.give=[null,null,null,null];S.step='swap';S.tick++;
}
const at=(S,x)=>{for(const o of R4)for(const i of R4)if(S.pos[o][i]===x)return[o,i];return null};
const done=(S,o)=>S.pos[o].every(x=>x>=100),mine=(S,p)=>done(S,p)?mate(p):p;
const block=(S,x)=>{const a=at(S,x);return a&&S.fr[a[0]][a[1]]};
function path(S,o,i,n,fin){
  let x=S.pos[o][i];const out=[];if(x<0)return null;
  if(x>=100){for(let k=0;k<n;k++){x++;if(x>103||S.pos[o].includes(x))return null;out.push(x)}return fin?null:out}
  let d=(o*16-x+64)%64;if(!d&&S.fr[o][i])d=64;
  const go=fin?d:n,into=n-d;if(fin&&(into<1||into>4))return null;
  for(let k=1;k<=go;k++){const y=(x+k)%64;if(block(S,y))return null;out.push(y)}
  if(fin)for(let j=0;j<into;j++){if(S.pos[o].includes(100+j))return null;out.push(100+j)}
  return out;
}
const hit=(S,x,o,i)=>{if(x>=100)return;const a=at(S,x);if(a&&!(a[0]===o&&a[1]===i))S.pos[a[0]][a[1]]=-1,S.fr[a[0]][a[1]]=0};
function move(S,m,all){
  const{o,i}=m;
  if(m.k==='out'){hit(S,o*16,o,i);S.pos[o][i]=o*16;S.fr[o][i]=1;return}
  if(m.k==='swap'){const[a,b]=m.x,t=S.pos[a][b];S.pos[a][b]=S.pos[o][i];S.pos[o][i]=t;return}
  if(all)m.way.forEach(x=>hit(S,x,o,i));else hit(S,m.to,o,i);
  S.pos[o][i]=m.to;S.fr[o][i]=0;
}
const lite=S=>({pos:S.pos.map(a=>a.slice()),fr:S.fr.map(a=>a.slice())});
function steps(S,o,n){const r=[];for(const i of R4)for(const fin of[false,true]){const w=path(S,o,i,n,fin);if(w)r.push({k:'go',o,i,n,fin,way:w,to:w[w.length-1]})}return r}
// can the rest of a seven still be used up?
function split(S,p,left,memo=new Map){
  if(!left||(done(S,p)&&done(S,mate(p))))return true;
  const key=left+JSON.stringify(S.pos);if(memo.has(key))return memo.get(key);
  let ok=false;const o=mine(S,p);
  for(let n=left;n>0&&!ok;n--)for(const m of steps(S,o,n)){const c=lite(S);move(c,m,1);if(split(c,p,left-n,memo)){ok=true;break}}
  memo.set(key,ok);return ok;
}
function moves(S,p,v,left=7){
  const o=mine(S,p),r=[];
  if((v==='A'||v==='K')&&!block(S,o*16))for(const i of R4)if(S.pos[o][i]<0)r.push({k:'out',o,i,to:o*16});
  const N={A:[1,11],K:[13],Q:[12],J:[]}[v]||(v==='7'?[]:[+v]);
  for(const n of N)r.push(...steps(S,o,n));
  if(v==='4')for(const i of R4){const x=S.pos[o][i];if(x<0||x>=100)continue;const w=[1,2,3,4].map(k=>(x-k+64)%64);if(!w.some(y=>block(S,y)))r.push({k:'go',o,i,n:-4,way:w,to:w[3]})}
  if(v==='J')for(const i of R4){if(S.pos[o][i]<0||S.pos[o][i]>=100||S.fr[o][i])continue;for(const a of R4)if(a!==o)for(const b of R4)if(S.pos[a][b]>=0&&S.pos[a][b]<100&&!S.fr[a][b])r.push({k:'swap',o,i,x:[a,b],to:S.pos[a][b]})}
  if(v==='7')for(let n=1;n<=left;n++)for(const m of steps(S,o,n)){const c=lite(S);move(c,m,1);if(split(c,p,left-n))r.push(m)}
  return r;
}
const opts=c=>val(c)==='*'?VAL:[val(c)];
const any=(S,p)=>S.hands[p].some(c=>opts(c).some(v=>moves(S,p,v).length));
const log=(S,e)=>{S.log.push(e);S.log=S.log.slice(-4);S.tick++};
function advance(S){
  if(S.over<0)for(const t of[0,1])if(done(S,t)&&done(S,t+2)){S.over=t;S.step='end';S.tick++;return}
  for(let g=0;g<12;g++){
    S.turn=(S.turn+1)%4;const h=S.hands[S.turn];
    if(S.hands.every(x=>!x.length))return dealHands(S);
    if(!h.length)continue;
    if(any(S,S.turn))return;
    log(S,{t:'fold',p:S.turn});S.pile.push(...h.splice(0));
  }
}
function give(S,p,i){
  if(S.step!=='swap'||S.give[p]!=null||!S.hands[p][i])return false;
  S.give[p]=i;S.tick++;
  if(S.give.every(x=>x!=null)){const c=R4.map(q=>S.hands[q].splice(S.give[q],1)[0]);R4.forEach(q=>S.hands[mate(q)].push(c[q]));S.step='play';S.turn=(S.lead+3)%4;advance(S)}
}
function play(S,p,ci,v,m){
  if(S.step!=='play'||S.turn!==p)return false;
  if(!S.sv){const c=S.hands[p][ci];if(!c||!opts(c).includes(v))return false;S.hands[p].splice(ci,1);S.pile.push(c);S.last=c;log(S,{t:'play',p,c,v});if(v==='7')S.sv=7}
  move(S,m,v==='7');S.tick++;S.mv=[m.o,m.i];
  if(S.sv){S.sv-=m.n;if(S.sv>0&&!(done(S,p)&&done(S,mate(p))))return;S.sv=null}
  advance(S);
}
function worth(S,p){let t=0;for(const o of R4)for(const i of R4){const x=S.pos[o][i],g=S.fr[o][i]?1:x===o*16?64:(x-o*16+64)%64,w=x<0?0:x>=100?75+(x-100)*3:14+g*.65;t+=o%2===p%2?w:-w*.8}return t}
function best(S,p){
  let b=null,s=-1e9;const list=S.sv?[[null,'7',0]]:S.hands[p].flatMap((c,i)=>opts(c).map(v=>[i,v,c==='*'?14:v==='A'||v==='K'?6:v==='J'?2:0]));
  for(const[ci,v,cost]of list)for(const m of moves(S,p,v,S.sv||7)){const c=lite(S);move(c,m,v==='7');const w=worth(c,p)-cost+Math.random();if(w>s)s=w,b=[ci,v,m]}
  return b;
}
function bot(S){
  if(S.step==='swap'){const p=R4.find(q=>S.bot[q]&&S.give[q]==null);if(p==null)return false;
    const h=S.hands[p],key=c=>/^[AK*]/.test(c),n=h.filter(key).length;let i=n>1?h.findIndex(c=>/^[AK]/.test(c)):-1;if(i<0)i=h.findIndex(c=>!key(c));return give(S,p,Math.max(i,0))}
  if(S.step==='play'&&S.bot[S.turn]){const b=best(S,S.turn);return b?play(S,S.turn,...b):false}
  return false;
}
const waits=S=>S.step==='swap'?R4.some(q=>S.bot[q]&&S.give[q]==null):S.step==='play'&&S.bot[S.turn];

// ---------- the board ----------
const COL=['#ff8069','#4cc3c9','#ffd36e','#b9a3e3'],E=19.5,M=17;
const XY=(x,y)=>[M+x*E,M+y*E],turnBy=(r,x,y)=>{for(let k=0;k<r;k++)[x,y]=[16-y,x];return[x,y]};
function field(x,me){const a=(x-me*16+64)%64,s=a>>4,k=a%16;return XY(...[[0,16-k],[k,0],[16,k],[16-k,16]][s])}
const place=(S,o,i,me,x=S.pos[o][i])=>{const r=(o-me+4)%4;return x<0?XY(...turnBy(r,5.3+(i%2)*1.45,13.15+(i>>1)*1.45)):x>=100?XY(...turnBy(r,1.35+(x-100)*1.15,14.65-(x-100)*1.15)):field(x,me)};
let ui={c:null,v:null,m:null,t:-1};
const red=c=>/[♥♦]/.test(c);
// what a card does: a short label printed on it, and a full sentence
const SHORT={A:'Start · 1 · 11',K:'Start · 13',Q:'12',J:'⇄','4':'+4 / −4','7':'7 = 1+1+…'};
const tag=v=>v==='*'?_('any card'):v==='J'?_('swap'):v==='7'?_('split 7'):SHORT[v]||_`${v} forward`;
const about=v=>v==='A'?_('Ace: bring a marble to the start, or move 1 or 11 forward.'):v==='K'?_('King: bring a marble to the start, or move 13 forward.'):v==='Q'?_('Queen: move 12 forward.'):v==='J'?_('Jack: swap one of your marbles with one of another player, also your partner’s. Marbles at home, in the finish or fresh on their start field are safe.'):v==='4'?_('Four: move 4 forward or 4 backward.'):v==='7'?_('Seven: 7 single steps, which you may split between your marbles. Every marble you pass goes home, your own too. All 7 steps must be used.'):v==='*'?_('Joker with Luzi: can be any card. You choose which one, for example an Ace to start or a Seven to split.'):_`${v}: move ${v} forward.`;
const face=(c,w=58)=>{const v=val(c),k=red(c)?'#c4273c':'#34102a',T='text-anchor="middle" font-weight="800" font-family="Grandstander,Trebuchet MS,sans-serif"',l=tag(v);
  return `<svg class="dcard" viewBox="0 0 60 84" width="${w}" aria-hidden="true"><rect x="1" y="1" width="58" height="82" rx="7" fill="#fff3e6" stroke="#34102a" stroke-width="2"/>${v==='*'?`<g transform="translate(6 5) scale(.8)">${Luzi.bust(2)}</g>`:`<text x="30" y="36" ${T} font-size="33" fill="${k}">${v}</text><text x="30" y="59" ${T} font-size="21" fill="${k}">${c.slice(-1)}</text>`}<path d="M2 65h56v11a6 6 0 0 1-6 6H8a6 6 0 0 1-6-6z" fill="${v==='*'?'#8d3a6b':/^[AK]$/.test(v)?'#2f7d4f':/^[J47]$/.test(v)?'#4a4fa3':'#e6d3b3'}"/><text x="30" y="77" ${T} font-size="${v==='*'?13:l.length>11?8.6:l.length>8?10:11}" fill="${/^[AKJ47*]$/.test(v)?'#fff':'#34102a'}">${v==='*'?'Joker':l}</text></svg>`};
const legend=()=>['A','K','*','J','4','7','Q','10'].map(v=>`<li>${face(v==='*'?'*':v+(v==='J'||v==='7'?'♥':'♠'),64)}<span>${v==='10'?_('2, 3, 5, 6, 8, 9 and 10: move that many steps forward.'):about(v)}</span></li>`).join('');
function current(S,me){
  if(S.step!=='play'||S.turn!==me||S.over>=0)return[];
  if(S.sv)return moves(S,me,'7',S.sv);
  const c=S.hands[me]?.[ui.c];if(!c||(c==='*'&&!ui.v))return[];return moves(S,me,ui.v||val(c));
}
function view(S,me,esc){
  if(ui.t!==S.tick)ui={c:null,v:null,m:null,t:S.tick};
  const seat=Math.max(me,0),ms=current(S,me),who=[...new Set(ms.map(m=>m.o+'-'+m.i))];if(who.length===1&&ui.m!==who[0])ui.m=who[0];
  const dest=ui.m?ms.filter(m=>m.o+'-'+m.i===ui.m):[];
  let b=`<rect x="1" y="1" width="344" height="344" rx="20" fill="#fbe3c0" stroke="#34102a" stroke-width="2"/>`;
  for(let x=0;x<64;x++){const[a,c]=field(x,seat),s=x%16===0;b+=`<circle cx="${a}" cy="${c}" r="${s?9.5:7.5}" fill="${s?COL[x/16]:'#fff'}" stroke="#34102a" stroke-width="${s?2.5:1.2}"/>`}
  for(const o of R4){for(const i of R4){const[a,c]=place(S,o,i,seat,100+i),[d,e]=place(S,o,i,seat,-1);b+=`<circle cx="${a}" cy="${c}" r="8.500" fill="#fff" stroke="${COL[o]}" stroke-width="4"/><circle cx="${d}" cy="${e}" r="11" fill="${COL[o]}" opacity=".45"/>`}
    const[a,c]=XY(...turnBy((o-seat+4)%4,...([[8.6,14.6],[1.4,8.9],[8.1,1.6],[1.4,8.9]][(o-seat+4)%4])));const r=(o-seat+4)%4,X=[[M+8.2*E,M+14.7*E,'start'],[M+1*E,M+8.3*E,'start'],[M+7.8*E,M+1.5*E,'end'],[M+15*E,M+7.9*E,'end']][r];
    const nm=(S.p[o].length>9?S.p[o].slice(0,8)+'…':S.p[o])+(o===mate(seat)&&me>=0?' ♥':'');b+=`<text x="${X[0]}" y="${X[1]}" text-anchor="${X[2]}" font-size="13" font-weight="800" fill="#34102a" ${S.turn===o&&S.step==='play'?'text-decoration="underline"':''}>${esc(nm)}</text>`}
  b+=S.last?`<svg x="146" y="136" width="54" height="75">${face(S.last,54)}</svg>`:`<svg x="138" y="130" width="70" height="86" viewBox="0 -14 108 132">${Luzi.pic('dog')}</svg>`;
  for(const o of R4)for(const i of R4){const[a,c]=place(S,o,i,seat),id=o+'-'+i,can=who.includes(id),on=ui.m===id,tgt=dest.find(m=>m.k==='swap'&&m.x[0]===o&&m.x[1]===i);
    b+=`<g transform="translate(${a} ${c})" ${tgt?`data-a="dto" data-v="${ms.indexOf(tgt)}" role="button" tabindex="0" aria-label="${esc(S.p[o])}" style="cursor:pointer"`:can?`data-a="dm" data-v="${id}" role="button" tabindex="0" aria-label="${esc(S.p[o])} ${i+1}" style="cursor:pointer"`:''}>${can||tgt?'<circle r="15" fill="#ffd36e" opacity=".01"/>':''}<circle r="11.500" fill="${COL[o]}" stroke="${on||tgt?'#c4273c':'#34102a'}" stroke-width="${on||tgt?3.5:can?3:1.5}" ${can&&!on||tgt?'class="blink"':''}/>${Luzi.mini(7.5)}</g>`}
  for(const m of dest)if(m.k!=='swap'){const[a,c]=place(S,m.o,m.i,seat,m.to);b+=`<g transform="translate(${a} ${c})" data-a="dto" data-v="${ms.indexOf(m)}" role="button" tabindex="0" aria-label="${m.n||''}" style="cursor:pointer"><circle r="15" fill="#c4273c" opacity=".01"/><circle r="9.500" fill="#c4273c" stroke="#fff" stroke-width="2.500" class="blink"/><text y="4.500" text-anchor="middle" font-size="12.500" font-weight="800" fill="#fff">${m.n?Math.abs(m.n):'↑'}</text></g>`}
  const h=S.hands[me]||[],my=S.step==='play'&&S.turn===me,given=S.step==='swap'?S.give?.[me]:null;
  const line=S.over>=0?'':me<0?'':S.step==='swap'?(given!=null?_('Waiting for the others to swap.'):_`Choose a card for ${esc(S.p[mate(me)])}.`):!my?_`${esc(S.p[S.turn])} is thinking.`:S.sv?_`Seven: ${S.sv} steps left. Tap a marble, then a red field.`:ui.c==null?_('Your turn. Tap a card.'):h[ui.c]==='*'&&!ui.v?_('Which card should the Joker be?'):!ms.length?_('This card does not work right now. Try another.'):!ui.m?_('Tap one of the framed marbles.'):_('Tap a red field.');
  const e=S.log[S.log.length-1],L=e?(e.t==='fold'?_`${esc(S.p[e.p])} can’t move and puts all cards down.`:e.c==='*'?_`${esc(S.p[e.p])} played the Joker as ${e.v}.`:_`${esc(S.p[e.p])} played ${e.c}.`):'';
  const T=o=>`<span style="background:${COL[o]}">${o===me?_('You'):esc(S.p[o])}</span>`,home=o=>S.pos[o].filter(x=>x>=100).length;
  const teams=me<0?'':`<div class="teams"><p><b>${_('Your team')}</b>${T(me)}${T(mate(me))}<small>${_`${home(me)+home(mate(me))} of 8 in the finish`}</small></p><p><b>${_('Opponents')}</b>${T((me+1)%4)}${T((me+3)%4)}<small>${_`${home((me+1)%4)+home((me+3)%4)} of 8 in the finish`}</small></p></div>`;
  return `${teams}<svg class="board4" viewBox="0 0 346 346" role="group" aria-label="Luzi Dog">${b}</svg><p class="dl" aria-live="polite">${L?`<small>${L}</small><br>`:''}<strong>${line}</strong></p>`+
   (S.over>=0?`<h2 class="big">${_`${esc(S.p[S.over])} & ${esc(S.p[S.over+2])} win`}</h2>`:me<0?'':
   `<div class="dh">${h.map((c,i)=>`<button data-a="dc" data-v="${i}" class="${ui.c===i?'up':''} ${given===i?'gone':''}" aria-label="${c==='*'?'Joker':c}">${face(c)}</button>`).join('')}</div>`+(h[ui.c]!=null&&given==null?`<p class="dx">${about(ui.v||val(h[ui.c]))}</p>`:'')+(S.step==='swap'&&given==null&&h[ui.c]!=null?`<button class="btn go" data-a="dg">${_('Give this card')}</button>`:'')+(my&&!S.sv&&h[ui.c]==='*'?`<div class="vals">${VAL.map(v=>`<button class="btn ${ui.v===v?'picked':''}" data-a="dv" data-v="${v}" ${moves(S,me,v).length?'':'disabled'}>${v}</button>`).join('')}</div>`:'')+`<button class="btn" data-legend>${_('What do the cards do?')}</button>`);
}
// taps; returns false when only the selection changed
const on={
  dc(S,me,i){i=+i;if(S.step==='swap'?S.give[me]!=null:S.turn!==me||S.sv)return false;ui={c:ui.c===i?null:i,v:null,m:null,t:S.tick};return false},
  dg(S,me){return ui.c==null?false:give(S,me,ui.c)},
  dv(S,me,v){ui.v=v;ui.m=null;return false},
  dm(S,me,id){ui.m=id;const ms=current(S,me).filter(m=>m.o+'-'+m.i===id);if(ms.length===1)return on.go(S,me,ms[0]);return false},
  dto(S,me,k){const m=current(S,me)[+k];return m?on.go(S,me,m):false},
  go(S,me,m){return play(S,me,ui.c,S.sv?'7':ui.v||val(S.hands[me][ui.c]),m)}
};
document.addEventListener('click',e=>{if(!e.target.closest('[data-legend]'))return;const $=i=>document.getElementById(i);$('rulesT').textContent=_('The cards');$('rulesL').className='legend';$('rulesL').innerHTML=legend();$('rulesD').showModal();$('rulesD').scrollTop=0});
window.Dog={newDog,view,on,bot,waits,moves,best,play};
}
