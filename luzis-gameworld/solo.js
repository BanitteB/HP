// Games for one person: Sudoku, Luzidoku (a small murder case on a floor plan), Solitaire and falling blocks.
// party.js calls this with its helpers and adds the result to its games.
window.LuziSolo=({B,store,render,S:cur,shuffle,range,rnd,luzi})=>{
const $=i=>document.getElementById(i),lang=()=>luziLang.get(),best=(k,v,hi)=>{const o=store.get('luzi-best')||{};if(v!=null&&(o[k]==null||(hi?v>o[k]:v<o[k]))){o[k]=v;store.set('luzi-best',o)}return o[k]};
const undo=S=>{(S.hist??=[]).push(JSON.stringify({...S,hist:0}));if(S.hist.length>80)S.hist.shift()},back=S=>{const h=S.hist;if(!h?.length)return;const o=JSON.parse(h.pop());for(const k in S)delete S[k];Object.assign(S,o,{hist:h})};

// ---------- Sudoku ----------
const dim=n=>n===6?[2,3]:[3,3];
function peers(n){const[h,w]=dim(n);return range(n*n).map(i=>range(n*n).filter(j=>j!==i&&((i/n|0)===(j/n|0)||i%n===j%n||((i/n/h|0)===(j/n/h|0)&&(i%n/w|0)===(j%n/w|0)))))}
const PEER={6:peers(6),9:peers(9)};
function solve(g,n,max,mix){ // counts solutions up to max; the first one stays in g when max is 1
  let b=-1,opt=null;
  for(let i=0;i<n*n;i++)if(!g[i]){const u=new Set(PEER[n][i].map(j=>g[j])),o=range(n).map(x=>x+1).filter(x=>!u.has(x));if(!opt||o.length<opt.length){b=i;opt=o;if(o.length<2)break}}
  if(b<0)return 1;let c=0;
  for(const x of mix?shuffle(opt):opt){g[b]=x;c+=solve(g,n,max-c,mix);if(c>=max){if(!mix)g[b]=0;return c}g[b]=0}
  return c;
}
function makeSudoku(n,give){const s=Array(n*n).fill(0);solve(s,n,1,true);const q=s.slice();let left=n*n;
  for(const i of shuffle(range(n*n))){if(left<=give)break;const x=q[i];q[i]=0;if(solve(q.slice(),n,2)>1)q[i]=x;else left--}
  return{q,s}}
const sudoku={name:'Luzi Sudoku',col:'#ffd36e',line:'Every number once per row, column and box',who:'1 player',one:true,min:0,
  opts:{l:['How hard?',[['easy','Easy'],['mid','Medium'],['hard','Hard'],['mini','Mini, 6 × 6']]]},
  start(){const S=cur(),n=S.o.l==='mini'?6:9;Object.assign(S,{n,...makeSudoku(n,{mini:18,easy:42,mid:34,hard:28}[S.o.l]),step:'play',sel:-1,pen:false,hist:[],err:0});S.v=S.q.slice();S.m=S.q.map(()=>[])},
  view(){const S=cur(),n=S.n,[h,w]=dim(n),a=S.v[S.sel],full=S.v.every((x,i)=>x===S.s[i]);
    const grid=`<div class="sd n${n}">${S.v.map((x,i)=>{const r=i/n|0,c=i%n,rel=S.sel>=0&&PEER[n][S.sel].includes(i);
      return `<button data-a="sel" data-v="${i}" class="${S.q[i]?'fix':''}${i===S.sel?' on':rel?' rel':''}${a&&x===a&&i!==S.sel?' same':''}${x&&x!==S.s[i]?' bad':''}${c%w===w-1&&c<n-1?' br':''}${r%h===h-1&&r<n-1?' bb':''}" aria-label="${_`Row ${r+1}, column ${c+1}:`} ${x||_('empty')}">${x||(S.m[i].length?`<small>${range(n).map(k=>`<i>${S.m[i].includes(k+1)?k+1:''}</i>`).join('')}</small>`:'')}</button>`}).join('')}</div>`;
    if(full)return `<h2 class="big">${_('Solved!')}</h2><p>${_('Luzi is very impressed.')}</p>${grid}${B('again',_('New Sudoku'),'go')}${B('menu',_('Change the level'))}`;
    return grid+`<div class="npad n${n}">${range(n).map(k=>{const l=n-S.v.filter((x,i)=>x===k+1&&S.s[i]===x).length;return `<button class="btn" data-a="num" data-v="${k+1}" ${l?'':'disabled'}><b>${k+1}</b><small>${l}</small></button>`}).join('')}</div>
      <div class="bar"><button class="btn" data-a="pen" aria-pressed="${S.pen}">${_('Notes')}: ${S.pen?_('on'):_('off')}</button>${B('del',_('Erase'))}${B('undo',_('Undo'))}${B('tip',_('Help me'))}</div><p class="tiny">${S.sel<0?_('Tap an empty box, then a number.'):S.pen?_('Notes: write down several small numbers.'):_('Red means that the number is wrong.')}</p>`},
  on:{sel(v){cur().sel=+v},pen(){const S=cur();S.pen=!S.pen},undo(){const S=cur(),s=S.sel,p=S.pen;back(S);S.sel=s;S.pen=p},
    num(v){const S=cur(),i=S.sel;v=+v;if(i<0||S.q[i]||S.v[i]===S.s[i])return;undo(S);
      if(S.pen){S.v[i]=0;S.m[i]=S.m[i].includes(v)?S.m[i].filter(x=>x!==v):[...S.m[i],v];return}
      S.v[i]=S.v[i]===v?0:v;S.m[i]=[];if(S.v[i]===S.s[i])PEER[S.n][i].forEach(j=>S.m[j]=S.m[j].filter(x=>x!==v))},
    del(){const S=cur(),i=S.sel;if(i<0||S.q[i])return;undo(S);S.v[i]=0;S.m[i]=[]},
    tip(){const S=cur(),open=range(S.n*S.n).filter(i=>S.v[i]!==S.s[i]);if(!open.length)return;undo(S);const i=open.includes(S.sel)?S.sel:open[rnd(open.length)];S.v[i]=S.s[i];S.m[i]=[];S.sel=i;PEER[S.n][i].forEach(j=>S.m[j]=S.m[j].filter(x=>x!==S.s[i]))},
    again(){sudoku.start()}},
  key(e){const S=cur();if(S.step!=='play')return;const n=S.n,m={ArrowLeft:-1,ArrowRight:1,ArrowUp:-n,ArrowDown:n}[e.key];
    if(m){const t=(S.sel<0?0:S.sel+m);if(t>=0&&t<n*n)S.sel=t}else if(/^[1-9]$/.test(e.key)&&+e.key<=n)sudoku.on.num(e.key);else if(e.key==='Backspace'||e.key==='Delete')sudoku.on.del();else return;return true}};

// ---------- Luzidoku ----------
// Everybody stands in a row and a column of their own. Whoever was alone in a room with Luzo did it.
const ROOM=[['Küche','in der Küche','Kitchen','in the kitchen','#ffc9a3'],['Bad','im Bad','Bath','in the bathroom','#b9e6ea'],['Garten','im Garten','Garden','in the garden','#c4e3a5'],['Keller','im Keller','Cellar','in the cellar','#cfc3d9'],['Büro','im Büro','Office','in the office','#f6dd8f'],['Salon','im Salon','Lounge','in the lounge','#f5b5c0'],['Flur','im Flur','Hall','in the hall','#e6d9c3'],['Estrich','im Estrich','Attic','in the attic','#a9c8f0']];
const THING={chair:['sass auf einem Stuhl','sat on a chair'],rug:['stand auf einem Teppich','stood on a rug'],plant:['stand direkt neben einer Pflanze','stood right beside a plant'],table:['stand direkt neben einem Tisch','stood right beside a table'],lamp:['stand direkt neben einer Lampe','stood right beside a lamp']};
const ICON={chair:'<path d="M12 6v20M12 18h14v10M12 18v14M26 18v14M12 6h3" stroke="#6b3d1f" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',rug:'<rect x="5" y="10" width="30" height="20" rx="3" fill="#c4506b"/><rect x="9" y="14" width="22" height="12" rx="2" fill="none" stroke="#ffd36e" stroke-width="2"/>',
  plant:'<path d="M20 24C8 22 8 10 10 7c8 2 10 8 10 17zM20 24c12-2 12-12 10-16-7 2-10 7-10 16zM20 24C17 14 19 7 21 4c4 5 3 12-1 20z" fill="#3f8f4f"/><path d="M12 24h16l-3 12H15z" fill="#b5562f"/>',table:'<ellipse cx="20" cy="16" rx="16" ry="7" fill="#9a5b2c"/><path d="M20 22v11M12 34h16" stroke="#6b3d1f" stroke-width="4" stroke-linecap="round"/>',lamp:'<path d="M12 5h16l5 14H7z" fill="#ffd36e" stroke="#34102a" stroke-width="1.500"/><path d="M20 19v14M13 34h14" stroke="#34102a" stroke-width="3.500" stroke-linecap="round"/>'};
const STAND={chair:1,rug:1},WHO=[['Anna','#e4572e',1],['Bruno','#2e86ab',0],['Carla','#7b2d8b',1],['Dario','#2f7d4f',0],['Emma','#c2185b',1],['Fabio','#8a5a00',0]];
const perms=n=>{const o=[],go=(a,l)=>l.length?l.forEach((x,i)=>go([...a,x],l.filter((_,j)=>j!==i))):o.push(a);go([],range(n));return o};
const next=(n,i)=>[i%n?i-1:-1,i%n<n-1?i+1:-1,i-n,i+n].filter(j=>j>=0&&j<n*n);
function plan(n){ // rooms grow from random starts until the floor is full
  const k=n-1,R=Array(n*n).fill(-1);shuffle(range(n*n)).slice(0,k).forEach((c,i)=>R[c]=i);
  while(R.includes(-1)){const e=[];R.forEach((r,i)=>{if(r<0)next(n,i).forEach(j=>R[j]>=0&&e.push([i,R[j]]))});const size=r=>R.filter(x=>x===r).length,m=Math.min(...e.map(x=>size(x[1])));const f=e.filter(x=>size(x[1])<=m+1),[c,r]=f[rnd(f.length)];R[c]=r}
  return R}
// is a clue true for person p, when everybody stands at pos?
function holds(C,c,p,pos){const{n,R,T}=C,at=pos[p],[t,x]=c;
  if(t==='room')return R[at]===x;if(t==='on')return T[at]===x;if(t==='by')return next(n,at).some(j=>T[j]===x&&R[j]===R[at]);
  if(t==='alone')return pos.every((q,i)=>i===p||R[q]!==R[at]);if(t==='with')return R[pos[x]]===R[at];
  if(t==='up')return(at/n|0)<(pos[x]/n|0);if(t==='down')return(at/n|0)>(pos[x]/n|0);if(t==='left')return at%n<pos[x]%n;return at%n>pos[x]%n}
const PERM={};
function makeCase(n){const P=PERM[n]??=perms(n);
  for(;;){
    const R=plan(n),T=Array(n*n).fill(0),all=shuffle(range(n*n));if(range(n-1).some(r=>R.filter(x=>x===r).length<3))continue;
    range(n-1).forEach(r=>{const c=all.filter(i=>R[i]===r);if(c.length>3)T[c[0]]=['plant','table','lamp'][rnd(3)];if(rnd(3)<2)T[c[1]]=['chair','rug'][rnd(2)]});
    const C={n,R,T},fits=P.map(p=>p.map((c,r)=>r*n+c)).filter(q=>q.every(i=>!T[i]||STAND[T[i]]));
    // q[row] = cell; who stands in which row is a second order, so the people are shuffled over the rows
    const rows=P;
    const sol=(()=>{for(let k=0;k<300;k++){const q=fits[rnd(fits.length)],o=rows[rnd(rows.length)];if(!q)return null;const pos=o.map(r=>q[r]);if(pos.filter(i=>R[i]===R[pos[n-1]]).length===2)return pos}})();
    if(!sol)continue;
    const clues=p=>{const o=[];o.push(['room',R[sol[p]]]);if(T[sol[p]])o.push(['on',T[sol[p]]]);['plant','table','lamp'].forEach(x=>o.push(['by',x]));o.push(['alone']);range(n-1).filter(x=>x!==p).forEach(x=>['with','up','down','left','right'].forEach(t=>o.push([t,x])));return o.filter(c=>holds(C,c,p,sol))};
    const pool=range(n-1).map(clues),rooms=n===5?2:1,hard=t=>/up|down|left|right/.test(t);
    // start with two or three clues each, then drop every clue that is not needed
    let pick=null;
    for(let k=0;k<6&&!pick;k++){
      const isR=x=>x[0]==='room',L=pool.map(l=>{const a=shuffle(l.filter(x=>!isR(x)&&!hard(x[0]))),b=shuffle(l.filter(x=>hard(x[0])));return[...a.slice(0,2),...b.slice(0,a.length?1:2)]});
      shuffle(range(n-1)).slice(0,rooms).forEach(i=>L[i].unshift(['room',R[sol[i]]]));
      const one=()=>count(C,L.map(l=>l[0]),L.flatMap((l,p)=>l.slice(1).map(x=>[p,x])),2)===1;
      if(L.some(l=>!l.length)||!one())continue;
      for(const[p,x]of shuffle(L.flatMap((l,p)=>l.map(x=>[p,x])))){if(L[p].length<2)continue;const old=L[p];L[p]=old.filter(y=>y!==x);if(!one())L[p]=old}
      if(L.flat().length<=n+(n>5?2:1))pick=L;
    }
    if(!pick)continue;
    return{n,R,T,sol,clues:pick,names:shuffle(range(ROOM.length)).slice(0,n-1),killer:sol.findIndex((i,p)=>p<n-1&&R[i]===R[sol[n-1]])};
  }}
const same=(a,b)=>a[0]===b[0]&&a[1]===b[1];
// number of ways to place everybody (stops at cap)
function count(C,c,extra,cap=40){const{n,R,T}=C,L=c.map((x,p)=>[x,...extra.filter(e=>e[0]===p).map(e=>e[1])]),cells=range(n*n).filter(i=>!T[i]||STAND[T[i]]);
  const loc=t=>/^(room|on|by)$/.test(t),dom=range(n).map(p=>p===n-1?cells:cells.filter(i=>{const q=[];q[p]=i;return L[p].every(x=>!loc(x[0])||holds(C,x,p,q))}));
  const ord=range(n).sort((a,b)=>dom[a].length-dom[b].length),pos=Array(n).fill(-1);let k=0;
  const pair=(p)=>L.every((l,i)=>pos[i]<0||l.every(x=>loc(x[0])||x[0]==='alone'?x[0]!=='alone'||pos.every((q,j)=>j===i||q<0||R[q]!==R[pos[i]]):pos[x[1]]<0||holds(C,x,i,pos)));
  const go=(d,rw,cl)=>{if(k>=cap)return;if(d===n){if(pos.filter(i=>R[i]===R[pos[n-1]]).length===2)k++;return}const p=ord[d];
    for(const i of dom[p]){const r=i/n|0,q=i%n;if(rw>>r&1||cl>>q&1)continue;pos[p]=i;if(pair(p))go(d+1,rw|1<<r,cl|1<<q);pos[p]=-1;if(k>=cap)return}};
  go(0,0,0);return k}
const nm=(S,p)=>p===S.n-1?'Luzo':WHO[p][0],face=(S,p)=>p===S.n-1?`<span class="pp dead" aria-hidden="true">✕</span>`:`<span class="pp" style="background:${WHO[p][1]}" aria-hidden="true">${WHO[p][0][0]}</span>`;
function say(S,p,c){const d=lang()==='de',[t,x]=c,w=d?1:3;
  if(t==='room')return(d?'war ':'was ')+ROOM[S.names[x]][w];if(t==='on'||t==='by')return THING[x][d?0:1];
  if(t==='alone')return d?'war ganz allein in einem Raum':'was all alone in a room';const o=nm(S,x);
  return d?{with:`war im gleichen Raum wie ${o}`,up:`stand weiter oben als ${o}`,down:`stand weiter unten als ${o}`,left:`stand weiter links als ${o}`,right:`stand weiter rechts als ${o}`}[t]
   :{with:`was in the same room as ${o}`,up:`stood further up than ${o}`,down:`stood further down than ${o}`,left:`stood further left than ${o}`,right:`stood further right than ${o}`}[t]}
const mord={name:'Luzidoku',col:'#17697a',ink:'#fff',line:'Who was alone in the room with Luzo?',who:'1 player',one:true,min:0,
  opts:{n:['How hard?',[[5,'Easy, 5 × 5'],[6,'Medium, 6 × 6'],[7,'Hard, 7 × 7']]]},
  start(){const S=cur();Object.assign(S,makeCase(S.o.n),{step:'play',pos:Array(S.o.n).fill(-1),x:[],sel:0,msg:'',hist:[],no:(S.no||0)+1})},
  view(){const S=cur(),n=S.n,won=S.step==='won',lab={};
    // the name of a room goes where the room has the most width
    range(n-1).forEach(r=>{let b=[0,0];for(let i=0;i<n*n;i++){let l=0;while(S.R[i+l]===r&&((i+l)/n|0)===(i/n|0))l++;if(l>b[0])b=[l,i]}lab[b[1]]=[ROOM[S.names[r]][lang()==='de'?0:2],b[0]]});
    const used=S.pos.filter(i=>i>=0);
    const grid=`<div class="fp" style="--n:${n}">${range(n*n).map(i=>{const p=S.pos.indexOf(i),t=S.T[i],w=[i<n||S.R[i-n]!==S.R[i]?'T':'',i%n===n-1||S.R[i+1]!==S.R[i]?'R':'',i>=n*n-n||S.R[i+n]!==S.R[i]?'D':'',i%n===0||S.R[i-1]!==S.R[i]?'L':''].join(' '),block=t&&!STAND[t],off=p<0&&!block&&used.some(q=>(q/n|0)===(i/n|0)||q%n===i%n);
      return `<button data-a="cell" data-v="${i}" ${block||won?'disabled':''} class="${w}${off?' off':''}" style="background-color:${ROOM[S.names[S.R[i]]][4]}" aria-label="${_`Row ${(i/n|0)+1}, column ${i%n+1}:`} ${ROOM[S.names[S.R[i]]][lang()==='de'?0:2]}${p>=0?', '+nm(S,p):''}">${lab[i]?`<em style="width:${lab[i][1]*100}%">${lab[i][0]}</em>`:''}${t?`<svg viewBox="0 0 40 40" aria-hidden="true">${ICON[t]}</svg>`:''}${p>=0?face(S,p):off||S.x.includes(i)?'<u>×</u>':''}</button>`}).join('')}</div>`;
    if(won){const k=S.killer;return `<h2 class="big">${_('Case solved!')}</h2><div class="says">${luzi('mord')}<p>${_`${nm(S,k)} was alone with Luzo ${ROOM[S.names[S.R[S.sol[n-1]]]][lang()==='de'?1:3]}. Arrested!`}</p></div>${grid}${B('again',_('Next case'),'go')}${B('menu',_('Change the level'))}`}
    const all=S.pos.every(i=>i>=0);
    return grid+`${S.msg?`<p class="note" role="status">${S.msg}</p>`:''}${all?`<h2>${_('Who did it?')}</h2><div class="names">${range(n-1).map(p=>B('accuse',nm(S,p),'',p)).join('')}</div>`:''}
      <ul class="sus">${range(n).map(p=>`<li><button data-a="pick" data-v="${p}" aria-pressed="${S.sel===p}" class="${S.pos[p]>=0?'done':''}">${face(S,p)}<span><b>${nm(S,p)}</b> ${p===n-1?_('is the victim. One single person was in the room with him.'):S.clues[p].map(c=>say(S,p,c)).join(', ').replace(/, ([^,]*)$/,(lang()==='de'?' und ':' and ')+'$1')+'.'}</span></button></li>`).join('')}</ul>
      <div class="bar"><button class="btn" data-a="pick" data-v="-1" aria-pressed="${S.sel===-1}">${_('Mark with ×')}</button>${B('undo',_('Undo'))}${B('tip',_('Help me'))}</div>`},
  on:{pick(v){cur().sel=+v;cur().msg=''},undo(){back(cur())},
    cell(v){const S=cur(),i=+v,p=S.pos.indexOf(i);undo(S);S.msg='';if(p>=0){S.pos[p]=-1;S.sel=p;return}
      if(S.sel<0){S.x=S.x.includes(i)?S.x.filter(q=>q!==i):[...S.x,i];return}
      const c=S.pos.findIndex((q,o)=>o!==S.sel&&q>=0&&((q/S.n|0)===(i/S.n|0)||q%S.n===i%S.n));if(c>=0){S.hist.pop();S.msg=_`${nm(S,c)} already stands in this row or column.`;return}
      S.pos[S.sel]=i;const f=range(S.n).map(k=>(S.sel+k)%S.n).find(k=>S.pos[k]<0);if(f!=null)S.sel=f},
    tip(){const S=cur(),w=range(S.n).filter(p=>S.pos[p]!==S.sol[p]);if(!w.length)return;undo(S);const p=w.includes(S.sel)?S.sel:w[0],i=S.sol[p];S.pos=S.pos.map((q,o)=>o===p?i:q>=0&&q!==S.sol[o]&&((q/S.n|0)===(i/S.n|0)||q%S.n===i%S.n)?-1:q);S.msg=_`Luzi is sure: ${nm(S,p)} stood here.`;const f=S.pos.indexOf(-1);if(f>=0)S.sel=f},
    accuse(v){const S=cur(),bad=S.pos.filter((i,p)=>i!==S.sol[p]).length;if(bad){S.msg=_`Not yet. ${bad} people are standing in the wrong place.`;return}
      if(+v!==S.killer){S.msg=_`It wasn’t ${nm(S,+v)}. Look who was in Luzo’s room.`;return}S.step='won'},
    again(){mord.start()}}};

// ---------- Solitaire ----------
const SU=['♠','♥','♣','♦'],red=c=>(c/13|0)%2,rk=c=>c%13,RN=r=>r===0?'A':r<10?r+1:(lang()==='de'?'BDK':'JQK')[r-10];
const top=a=>a[a.length-1];
const fitF=(S,c)=>S.F[c/13|0]===rk(c),fitT=(S,c,t)=>{const p=S.T[t];return p.u.length?red(top(p.u))!==red(c)&&rk(top(p.u))===rk(c)+1:!p.d.length&&rk(c)===12};
const from=(S,s)=>s==='w'?S.W.slice(-1):s[0]==='f'?(S.F[+s[1]]?[(+s[1])*13+S.F[+s[1]]-1]:[]):S.T[+s[1]].u.slice(+s.slice(3));
const take=(S,s)=>{if(s==='w')S.W.pop();else if(s[0]==='f')S.F[+s[1]]--;else{const p=S.T[+s[1]];p.u.splice(+s.slice(3));if(!p.u.length&&p.d.length)p.u.push(p.d.pop())}};
const can=(S,s,d)=>{const c=from(S,s);if(!c.length||s.slice(0,2)===d)return false;return d[0]==='f'?c.length===1&&s[0]!=='f'&&fitF(S,c[0]):fitT(S,c[0],+d[1])};
const mv=(S,s,d)=>{const c=from(S,s);take(S,s);if(d[0]==='f')S.F[c[0]/13|0]++;else S.T[+d[1]].u.push(...c)};
const draw=(S,k)=>{if(S.K.length)for(let i=0;i<k&&S.K.length;i++)S.W.push(S.K.pop());else{S.K=S.W.reverse();S.W=[]}};
const deal=()=>{const c=shuffle(range(52)),T=range(7).map(i=>({d:c.splice(0,i),u:c.splice(0,1)}));return{T,K:c,W:[],F:[0,0,0,0]}};
function botWins(S,k){S=JSON.parse(JSON.stringify(S));let idle=0;
  for(let n=0;n<900;n++){if(S.F.every(x=>x===13))return true;const srcs=['w',...range(7).map(i=>`t${i}:${S.T[i].u.length-1}`).filter((_,i)=>S.T[i].u.length)];
    let m=srcs.find(s=>can(S,s,'f0'));if(m){mv(S,m,'f0');idle=0;continue}
    m=null;for(let i=0;i<7&&!m;i++){const p=S.T[i];if(p.u.length&&(p.d.length||rk(p.u[0])!==12))for(let j=0;j<7;j++)if(j!==i&&can(S,`t${i}:0`,'t'+j)){m=[`t${i}:0`,'t'+j];break}}
    if(!m)for(let j=0;j<7;j++)if(can(S,'w','t'+j)){m=['w','t'+j];break}
    if(m){mv(S,...m);idle=0;continue}
    if(!S.K.length&&!S.W.length||idle++>60)return false;draw(S,k)}
  return false}
const soli={name:'Luzi Solitaire',col:'#f29ac0',line:'Sort all cards from ace to king',who:'1 player',one:true,min:0,
  opts:{k:['Turn over',[[1,'1 card (easy)'],[3,'3 cards (hard)']]]},
  start(){const S=cur();let d=deal();for(let i=0;i<500&&!botWins(d,S.o.k);i++)d=deal();Object.assign(S,d,{step:'play',hist:[],n:0})},
  card(c,s,x=''){const r=rk(c),t=`${RN(r)}${SU[c/13|0]}`;return `<button class="kc ${red(c)?'rd':''} ${x}" data-s="${s}" aria-label="${t}"><b>${RN(r)}<i>${SU[c/13|0]}</i></b>${r>9?`<svg viewBox="-20 -20 40 40" aria-hidden="true">${Luzi.mini(19)}</svg>`:`<s>${SU[c/13|0]}</s>`}</button>`},
  view(){const S=cur(),C=soli.card,won=S.F.every(x=>x===13),w=S.W.slice(-(S.o.k===3?3:1)),auto=!won&&!S.K.length&&S.W.length<2&&S.T.every(p=>!p.d.length);
    return `${won?`<h2 class="big">${_('You won!')}</h2><p>${_`Moves: ${S.n}`}</p>${B('again',_('New game'),'go')}`:''}<div class="kl" id="kl"><div class="kt"><button class="kc ${S.K.length?'bk':'hole'}" data-s="k" aria-label="${S.K.length?_('Turn over a card'):_('Start the pile again')}">${S.K.length?`<svg viewBox="-20 -20 40 40" aria-hidden="true">${Luzi.mini(17)}</svg>`:'↻'}</button><div class="kw">${w.map((c,i)=>C(c,i===w.length-1?'w':'',i===w.length-1?'':'under')).join('')}</div>${S.F.map((n,i)=>`<div data-d="f${i}">${n?C(i*13+n-1,'f'+i):`<span class="kc hole">${SU[i]}</span>`}</div>`).join('')}</div>
    <div class="kp">${S.T.map((p,i)=>`<div data-d="t${i}">${p.d.map(()=>'<span class="kc bk sm"></span>').join('')}${p.u.map((c,j)=>C(c,`t${i}:${j}`)).join('')||(p.d.length?'':'<span class="kc hole"></span>')}</div>`).join('')}</div></div>
    ${won?'':`<div class="bar">${B('undo',_('Undo'))}${auto?B('auto',_('Finish for me'),'go'):''}${B('again',_('New game'))}</div><p class="tiny">${_('Tap a card and it jumps to where it fits. Or drag it.')}</p>`}`},
  after(){const el=$('kl'),S=cur();let g=null;
    const go=(s,d)=>{undo(S);d==='k'?draw(S,S.o.k):mv(S,s,d[0]==='f'?'f0':d);S.n++;if(S.F.every(x=>x===13))S.step='won';render()};
    const tap=s=>{if(s==='k')return S.K.length||S.W.length?go(s,'k'):0;if(!s||s[0]==='f')return;if(can(S,s,'f0'))return go(s,'f0');
      const t=range(7).filter(i=>can(S,s,'t'+i)).sort((a,b)=>S.T[b].u.length-S.T[a].u.length)[0];if(t!=null)return go(s,'t'+t);
      const b=el.querySelector(`[data-s="${s}"]`);b?.animate?.([{translate:'0'},{translate:'-4px'},{translate:'4px'},{translate:'0'}],200)};
    el.onpointerdown=e=>{const b=e.target.closest('[data-s]');if(!b||b.dataset.s==='k'||!b.dataset.s||g)return;g={s:b.dataset.s,x:e.clientX,y:e.clientY,b,id:e.pointerId}};
    el.onpointermove=e=>{if(!g||e.pointerId!==g.id)return;const x=e.clientX-g.x,y=e.clientY-g.y;
      if(!g.m){if(Math.hypot(x,y)<8)return;g.m=g.s[0]==='t'?[...g.b.parentNode.querySelectorAll('[data-s]')].filter(q=>+q.dataset.s.slice(3)>=+g.s.slice(3)):[g.b];g.m.forEach(q=>q.classList.add('drag'));try{el.setPointerCapture(e.pointerId)}catch{}}
      g.m.forEach(q=>q.style.transform=`translate(${x}px,${y}px)`)};
    el.onpointerup=e=>{if(!g)return;const h=g;g=null;if(!h.m)return;el.dataset.drag=1;setTimeout(()=>delete el.dataset.drag,50);
      const r=h.b.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/3;let b=null;
      el.querySelectorAll('[data-d]').forEach(d=>{const q=d.getBoundingClientRect(),dx=Math.abs(cx-q.left-q.width/2);if(dx<q.width*.7&&cy>q.top-30&&(d.dataset.d[0]==='t'||cy<q.bottom+20)&&can(S,h.s,d.dataset.d[0]==='f'?'f0':d.dataset.d)&&(!b||dx<b[0]))b=[dx,d.dataset.d]});
      b?go(h.s,b[1]):render()};
    el.onpointercancel=()=>{if(g?.m)render();g=null};
    el.onclick=e=>{if(el.dataset.drag)return;const b=e.target.closest('[data-s]');if(b)tap(b.dataset.s)}},
  on:{undo(){back(cur())},again(){soli.start()},auto(){const S=cur();undo(S);for(let k=0;k<60&&!S.F.every(x=>x===13);k++){const s=['w',...range(7).map(i=>`t${i}:${S.T[i].u.length-1}`)].find(s=>can(S,s,'f0'));if(!s)break;mv(S,s,'f0');S.n++}}}};

// ---------- falling blocks ----------
const BW=9,BH=16,SHAPE=['x','xx','xxx','xx/x.','xxx/.x.','xx/xx','xxx/x..','xxx/..x','xx./.xx','.xx/xx.','xxxx','x.x/xxx'].map(s=>s.split('/').map(r=>[...r].map(c=>c==='x')));
const COL=['','#ffb35c','#ffd36e','#ff8069','#b9a3e3','#4cc3c9','#a6d977','#f29ac0','#7fb3f5','#e0a070','#dfe6ee','#c9506b'];
const cells=c=>{let s=SHAPE[c.k];for(let i=0;i<c.r;i++)s=s[0].map((_,x)=>s.map(r=>r[x]).reverse());return s.flatMap((r,y)=>r.map((v,x)=>v&&[c.x+x,c.y+y]).filter(Boolean))};
const free=(S,c)=>cells(c).every(([x,y])=>x>=0&&x<BW&&y<BH&&(y<0||!S.b[y*BW+x]));
const pickK=()=>rnd(11)===0?0:1+rnd(SHAPE.length-1);
let timer=0,facePic='';
const pic=()=>facePic||=(()=>{const d=$('lzDefs');return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-20 -20 40 40">${d?d.innerHTML:''}${Luzi.mini(20)}</svg>`)}")`})();
const blocks={name:'Luzi Blocks',col:'#2c5f9e',ink:'#fff',line:'Fill the rows before it gets too full',who:'1 player',one:true,min:0,
  opts:{v:['Speed',[['slow','Slow'],['norm','Normal'],['fast','Fast']]]},
  start(){const S=cur();Object.assign(S,{step:'play',b:Array(BW*BH).fill(0),pts:0,rows:0,stop:false,nx:pickK(),c:null});blocks.spawn(S)},
  spawn(S){const k=S.nx;S.nx=pickK();S.c={k,r:0,x:(BW-SHAPE[k][0].length)>>1,y:0};if(!free(S,S.c)){S.step='over';S.rec=best('blocks',S.pts,true)}},
  lvl:S=>1+(S.rows/8|0),
  wait:S=>Math.max(110,({slow:900,norm:650,fast:420}[S.o.v])*.86**(blocks.lvl(S)-1)),
  land(S){const L=S.c.k===0,own=cells(S.c);own.forEach(([x,y])=>{if(y>=0)S.b[y*BW+x]=S.c.k||99});let n=0;
    for(let y=0;y<BH;y++){const r=S.b.slice(y*BW,y*BW+BW);if(r.every(Boolean)||L&&y===own[0][1]){S.b.splice(y*BW,BW);S.b.unshift(...Array(BW).fill(0));n++}}
    if(n){S.pts+=n*n*10*blocks.lvl(S);S.rows+=n}S.pts++;blocks.spawn(S)},
  move(S,dx,dy,dr){const c={...S.c,x:S.c.x+dx,y:S.c.y+dy,r:(S.c.r+(dr||0))%4};
    for(const k of dr?[0,-1,1,-2]:[0]){const q={...c,x:c.x+k};if(free(S,q)){S.c=q;return true}}return false},
  view(){const S=cur();if(S.step==='over')return `<h2 class="big">${_('Full!')}</h2><p>${_`Points: ${S.pts}`} · ${_`Best: ${S.rec}`}</p>${blocks.board()}${B('again',_('Play again'),'go')}${B('menu',_('Change the speed'))}`;
    return `<div class="bt"><span id="bp"></span><span id="bl"></span><span class="bn">${_('Coming up')}<span id="bx"></span></span></div>${blocks.board()}<div class="bk5">${[['l',_('Left'),'M15 5l-7 7 7 7'],['r',_('Right'),'M9 5l7 7-7 7'],['t',_('Turn'),'M19 12a7 7 0 1 1-2-5M17 3v4.500h-4.500'],['d',_('Down'),'M5 9l7 7 7-7'],['f',_('Drop'),'M5 5l7 7 7-7M5 12l7 7 7-7']].map(([k,t,p])=>`<button class="btn" data-k="${k}" aria-label="${t}"><svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${p}"/></svg></button>`).join('')}</div><div class="bar">${B('stop',S.stop?_('Go on'):_('Pause'),S.stop?'go':'')}</div>`},
  board:()=>`<div class="bbo" id="bb" style="--n:${BW};--lz:none">${'<i></i>'.repeat(BW*BH)}<p id="bs" hidden>${_('Pause')}</p></div>`,
  paint(){const S=cur(),el=$('bb');if(!el||S?.g!=='blocks')return;const v=S.b.slice();if(S.step==='play')cells(S.c).forEach(([x,y])=>{if(y>=0)v[y*BW+x]=S.c.k||99});
    v.forEach((k,i)=>{const e=el.children[i];if(e._k===k)return;e._k=k;e.style.background=k===99?`#fff3e6 ${pic()} center/92% no-repeat`:COL[k]||'';e.className=k?'f':''});
    $('bs').hidden=!S.stop;if($('bp')){$('bp').textContent=_`Points: ${S.pts}`;$('bl').textContent=_`Level ${blocks.lvl(S)}`;const s=SHAPE[S.nx];$('bx').innerHTML=`<span style="grid-template-columns:repeat(${s[0].length},12px)">${s.flatMap(r=>r.map(c=>`<i style="background:${c?S.nx?COL[S.nx]:'#fff3e6 '+pic().replace(/"/g,'&quot;')+' center/100%':'none'}"></i>`)).join('')}</span>`}},
  act(k){const S=cur();if(S?.g!=='blocks'||S.step!=='play'||S.stop)return;
    if(k==='l')blocks.move(S,-1,0);if(k==='r')blocks.move(S,1,0);if(k==='t')blocks.move(S,0,0,1);if(k==='d'&&!blocks.move(S,0,1))blocks.land(S);if(k==='f'){while(blocks.move(S,0,1));blocks.land(S)}
    if(S.step==='over')render();else blocks.paint()},
  after(){clearTimeout(timer);blocks.paint();const S=cur(),el=$('bb');if(S.step!=='play')return;
    const loop=()=>{clearTimeout(timer);timer=setTimeout(()=>{if(cur()!==S||$('bb')!==el||S.step!=='play'||S.stop)return;if(document.querySelector('dialog[open]')||document.hidden){S.stop=true;return render()}
      if(!blocks.move(S,0,1))blocks.land(S);store.set('luzi-party',S);if(S.step==='over')return render();blocks.paint();loop()},blocks.wait(S))};
    if(!S.stop)loop();
    $('stage').querySelectorAll('[data-k]').forEach(b=>{let h=0,m=0;const k=b.dataset.k,off=()=>{clearTimeout(h);clearInterval(m)};
      b.onpointerdown=e=>{e.preventDefault();blocks.act(k);if(/[lrd]/.test(k))h=setTimeout(()=>m=setInterval(()=>b.isConnected?blocks.act(k):off(),70),230)};b.onpointerup=b.onpointerleave=b.onpointercancel=off;b.oncontextmenu=e=>e.preventDefault();b.onclick=e=>{if(!e.detail)blocks.act(k)}});
    let p=null;el.onpointerdown=e=>{p={x:e.clientX,y:e.clientY,t:Date.now(),m:0};try{el.setPointerCapture(e.pointerId)}catch{}};
    el.onpointermove=e=>{if(!p)return;const s=el.clientWidth/BW,dx=Math.trunc((e.clientX-p.x)/s),dy=Math.trunc((e.clientY-p.y)/s);if(dx){blocks.act(dx>0?'r':'l');p.x+=Math.sign(dx)*s;p.m=1}else if(dy>0){blocks.act('d');p.y+=s;p.m=1}};
    el.onpointerup=()=>{if(p&&!p.m&&Date.now()-p.t<400)blocks.act('t');p=null}},
  on:{stop(){const S=cur();S.stop=!S.stop},again(){blocks.start()}},
  key(e){const k={ArrowLeft:'l',ArrowRight:'r',ArrowUp:'t',ArrowDown:'d',' ':'f'}[e.key];if(!k)return;blocks.act(k);return'done'}};
document.addEventListener('visibilitychange',()=>{const S=cur();if(document.hidden&&S?.g==='blocks'&&S.step==='play'&&!S.stop){S.stop=true;render()}});
window.LuziSoloTest={makeSudoku,solve,makeCase,count,holds,deal,botWins,mv,can,draw};
return{sudoku,mord,soli,blocks};
};
