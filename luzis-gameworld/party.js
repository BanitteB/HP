// The party games. One state object S per running game; every screen is drawn from it, so a reload picks up where you were.
{
const $=i=>document.getElementById(i),EN=window.LUZI,DE=window.LUZI_DE,KEY='luzi-party',NK='luzi-names';
let D=luziLang.get()==='de'?DE:EN;
const esc=s=>String(s).replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const store={get(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const range=n=>[...Array(n).keys()],rnd=n=>Math.floor(Math.random()*n);
// deals item numbers from a list without repeats until the list is used up, also across evenings
function pull(id,n){if(D===DE)id+='-de';let q=store.get('luzi-deck-'+id);if(!Array.isArray(q)||!q.length||q.some(x=>x>=n))q=shuffle(range(n));const x=q.pop();store.set('luzi-deck-'+id,q);return x}

const luzi=k=>Luzi.pic(k);

// ---------- the games ----------
const B=(act,label,cls='',v='')=>`<button class="btn ${cls}" data-a="${act}" data-v="${v}">${label}</button>`;
const nameList=(act,list,on=[])=>`<div class="names">${list.map(i=>`<button class="btn ${on.includes(i)?'picked':''}" data-a="${act}" data-v="${i}" aria-pressed="${on.includes(i)}">${esc(S.p[i])}</button>`).join('')}</div>`;
const board=(sc,names)=>{const m=Math.max(1,...sc);return `<ol class="board">${range(sc.length).sort((a,b)=>sc[b]-sc[a]).map(i=>`<li><span>${esc(names[i])}</span><i><b style="width:${sc[i]/m*100}%"></b></i><strong>${sc[i]}</strong></li>`).join('')}</ol>`};
const best=(sc,names)=>{const m=Math.max(...sc);return names.filter((_,i)=>sc[i]===m).map(esc).join(' & ')};
const pass=(i,label=_('I have the phone'))=>`<p>${_('Pass the phone to')}</p><h2 class="big">${esc(S.p[i])}</h2>${B('open',label,'go')}`;
let S=null;
const GAMES={
cards:{name:'luziBoo',col:'#8d3a6b',ink:'#fff3e6',line:'Stack your cards from 1 to 12',who:'1 to 4 players'},
dog:{name:'Luzi Dog',col:'#3f7d5a',ink:'#fff3e6',line:'Marbles, cards and a partner',who:'1 to 4 players',min:0,solo:1,
  start(){S.p=[_('You'),'Luza','Luzo','Luzette'];S.d=Dog.newDog(S.p,[0,1,1,1]);S.step='play'},
  view(){return Dog.view(S.d,0,esc)+(S.d.over>=0?B('again',_('Play again'),'go'):'')},
  on:{...Object.fromEntries(['dc','dg','dv','dm','dto'].map(k=>[k,v=>Dog.on[k](S.d,0,v)])),again(){GAMES.dog.start()}},
  tick(){if(Dog.waits(S.d))return[1000,()=>Dog.bot(S.d)]}},
train:{name:'The Luzi Express',col:'#0f2a38',ink:'#fff3e6',line:'Escape room: who stole the diamond?',who:1},
codes:{name:'Luzi Codes',col:'#4a4fa3',ink:'#fff',line:'One clue, many words',who:1,min:0,
  opts:{m:['Who plays?',[['solo','Alone, easy'],['fast','Alone, hard'],['team','Two teams']]]},
  start(){const solo=S.o.m!=='team',l=luziLang.get();S.p=solo?[_('You'),'Luzo']:['Team Lu','Team Zi'];S.solo=solo;S.l=l;S.note='';
    S.c=solo?Codes.board(l,S.o.m==='fast'):Codes.make([...Object.values(D.words).flat(),...D.codes]);S.key=false;S.step='play'},
  view(){const c=S.c,t=S.p[c.turn];if(S.solo)return GAMES.codes.alone();
    const h=c.over!=null?`<h2 class="big">${_`${S.p[c.over]} wins`}</h2>${c.boo?`<p>${_('Somebody found the Boo!')}</p>`:''}${B('again',_('Play again'),'go')}`
     :c.left==null?(S.key?`<p>${_('Say one word that fits several of your words. How many?')}</p>${Codes.numbers()}${B('key',_('Hide the colours'))}`:`<h2>${_`${t} gives a clue`}</h2>${B('key',_('Show the colours, only for the clue givers'),'go')}`)
     :`<h2>${_`${t}: up to ${c.left} more words`}</h2>${c.g?B('pass',_('End turn')):''}`;
    return Codes.score(c,S.p)+h+Codes.view(c,S.key,c.left!=null,esc)},
  // one player: Luzi gives the clues, Luzo uncovers one of his words after every turn
  alone(){const c=S.c,U=c.used||[],past=U.slice(0,c.over!=null?undefined:-1);
    const h=c.over!=null?`<h2 class="big">${c.over?_('Luzo wins'):_('You won!')}</h2><p>${c.boo?_('That was the Boo!'):c.over?_('Luzo found all his words first.'):_`Luzi is proud of you. Clues needed: ${U.length}`}</p>${B('again',_('Play again'),'go')}`
     :c.left==null?`<div class="says">${luzi('codes')}<p>${S.note?S.note+'<br>':''}${_('Luzi is thinking of a clue …')}</p></div>`
     :`<div class="says">${luzi('codes')}<p>${S.note?`<small>${S.note}</small><br>`:''}${_('Luzi says:')}<br><strong>${esc(c.clue[0])}, ${c.clue[1]}</strong></p></div>${c.g?B('pass',_('End turn')):''}`;
    return Codes.score(c,S.p)+h+Codes.view(c,false,c.left!=null,esc)+(past.length?`<div class="past"><b>${c.over!=null?_('What Luzi meant'):_('Earlier clues')}</b>${past.map(u=>`<span>${esc(u[0])}, ${u[1]}${c.over!=null?': '+u[2].map(i=>esc(c.w[i])).join(', '):''}</span>`).join('')}</div>`:'')},
  tick(){if(S.solo&&S.c.over==null&&S.c.left==null)return[S.c.used?1500:700,()=>{Codes.auto(S.c,S.l)}]},
  on:{key(){S.key=!S.key},clue(v){Codes.clue(S.c,+v);S.key=false},
    tap(v){const c=S.c,w=c.w[v],k=c.k[v];c.zo=null;if(Codes.tap(c,+v)===false)return;GAMES.codes.tell(k==='a'?_`${esc(w)} is right!`:k==='b'?_`${esc(w)} belongs to Luzo.`:_`${esc(w)} belongs to nobody.`)},
    pass(){S.c.zo=null;if(Codes.pass(S.c)===false)return;GAMES.codes.tell('')},again(){GAMES.codes.start()}},
  tell(t){const c=S.c;S.note=[t,c.zo?.length?_`Luzo uncovers ${c.zo.map(i=>esc(c.w[i])).join(' & ')}.`:''].filter(Boolean).join(' ')}},
draw:{name:'Luzi Draws',col:'#ff9a5c',line:'Draw it, guess it',who:'2+ players',min:0,
  opts:{t:['Seconds',[[60,'60'],[90,'90'],[120,'120']]],r:['Rounds',[[3,'3'],[2,'2'],[5,'5']]]},
  start(){Object.assign(S,{p:['Team Lu','Team Zi'],sc:[0,0],i:0,step:'ready'})},
  words:()=>DRAW.map(i=>word(i)),
  view(){const t=S.p[S.i%2];
    if(S.step==='ready')return `<p>${_`Round ${(S.i>>1)+1} of ${S.o.r}`}</p><h2 class="big">${_`${t}, get ready`}</h2><p>${_('One of you draws. Only that person may look now.')}</p>${B('look',_('Show my word'),'go')}`;
    if(S.step==='word')return `<p>${_('Draw this:')}</p><h2 class="big">${S.word}</h2>${B('go',_`Start ${S.o.t} seconds`,'go')}${B('swap',_('Another word'))}`;
    if(S.step==='run')return `<div class="clock small" id="clock" role="timer"></div><div id="pad"></div>${B('yes',_('Guessed'),'go')}`;
    if(S.step==='sum')return `<p>${S.got?_`A point for ${t}!`:_('Time’s up!')}</p><h2 class="big">${S.word}</h2><div id="pad"></div>${board(S.sc,S.p)}${B('cont',S.i+1>=S.o.r*2?_('See who won'):_('Next team'),'go')}`;
    return `<p>${S.sc[0]===S.sc[1]?_('It’s a draw between'):_('The winner is')}</p><h2 class="big">${best(S.sc,S.p)}</h2>${board(S.sc,S.p)}${B('again',_('Play again'),'go')}`},
  after(){if($('pad'))Pad.mount($('pad'),S.ink,S.step==='run',{stroke(){store.set(KEY,S)},undo(){S.ink.pop();render()},clear(){S.ink=[];render()}})},
  on:{look(){const W=GAMES.draw.words();S.word=W[pull('draw',W.length)];S.step='word'},swap(){GAMES.draw.on.look()},go(){S.ink=[];S.got=false;S.until=Date.now()+S.o.t*1000;S.step='run'},yes(){S.got=true;S.sc[S.i%2]++;S.step='sum'},cont(){S.i++;S.step=S.i>=S.o.r*2?'end':'ready'},again(){GAMES.draw.start()}},
  time(){const s=Math.ceil((S.until-Date.now())/1000);if(s<=0){Pad.busy=false;S.step='sum';render();return}if($('clock'))$('clock').textContent=s}},
imp:{name:'The Impostor Luzi',col:'#ff8069',line:'One Luzi doesn’t know the word',who:3,min:3,
  opts:{n:['Impostors',[[1,'1'],[2,'2']]]},
  start(){const cats=Object.keys(D.words),all=cats.flatMap(c=>D.words[c].map(w=>[c,w])),[c,w]=all[pull('words',all.length)];
    const n=S.p.length<5?1:S.o.n;Object.assign(S,{step:'deal',i:0,show:false,cat:c,word:w,bad:shuffle(range(S.p.length)).slice(0,n),first:rnd(S.p.length)})},
  view(){const bad=S.bad.includes(S.i);
    if(S.step==='deal')return S.show?`<p>${_`${esc(S.p[S.i])}, only you may look.`}</p><h2 class="big">${bad?_('You are the impostor Luzi'):S.word}</h2><p>${bad?_`Your only clue: ${S.cat}. Blend in.`:_`Category: ${S.cat}`}</p>${B('hide',_('Hide it'),'go')}`:pass(S.i,_('Show my word'));
    if(S.step==='talk')return `<p>${_`Category: ${S.cat}`}</p><h2 class="big">${_`${esc(S.p[S.first])} starts`}</h2><p>${_('Go round twice. Each player says one word that fits, without giving it away. Then everybody points at their impostor Luzi.')}</p>${B('reveal',_('We voted. Show the truth'),'go')}`;
    return `<p>${S.bad.length>1?_('The impostor Luzis were'):_('The impostor Luzi was')}</p><h2 class="big">${S.bad.map(i=>esc(S.p[i])).join(' & ')}</h2><p>${_`The word was <strong>${S.word}</strong>. If you caught the impostor, they get one last guess at the word. A right guess still wins.`}</p>${B('again',_('Next round'),'go')}`},
  on:{open(){S.show=true},hide(){S.show=false;if(++S.i>=S.p.length)S.step='talk'},reveal(){S.step='end'},again(){GAMES.imp.start()}}},
know:{name:'How well do you know Luzi?',col:'#ffd36e',line:'One of you is Luzi, the rest guess',who:2,min:2,
  opts:{r:['Turns as Luzi',[[1,'1×'],[2,'2×'],[3,'3×']]]},
  start(){Object.assign(S,{sc:S.p.map(()=>0),i:-1});GAMES.know.next()},
  next(){S.i++;if(S.i>=S.p.length*S.o.r){S.step='end';return}S.seat=S.i%S.p.length;S.qi=pull('know',D.know.length);S.step='pass';S.ans='';S.ok=[]},
  view(){const n=esc(S.p[S.seat]),q=()=>esc(D.know[S.qi]).replace('{n}',()=>n);
    if(S.step==='pass')return pass(S.seat,_('I am Luzi now'));
    if(S.step==='write')return `<p>${_`${n}, you are Luzi. Answer secretly.`}</p><h2>${q()}</h2><label for="ans">${_('Your answer')}</label><input id="ans" maxlength="80" autocomplete="off" value="${esc(S.ans)}">${B('lock',_('Lock it in'),'go')}${B('swap',_('Another question'))}`;
    if(S.step==='guess')return `<p>${_`Read it out. Everyone but ${n} guesses.`}</p><h2>${q()}</h2>${B('reveal',_('Show Luzi’s answer'),'go')}`;
    if(S.step==='score')return `<p>${_`Luzi (${n}) says`}</p><h2 class="big">${esc(S.ans)}</h2><p>${_('Who got it right?')}</p>${nameList('ok',range(S.p.length).filter(i=>i!==S.seat),S.ok)}${B('next',_('Next Luzi'),'go')}`;
    return `<p>${_('Knows Luzi best')}</p><h2 class="big">${best(S.sc,S.p)}</h2>${board(S.sc,S.p)}${B('again',_('Play again'),'go')}`},
  on:{open(){S.step='write'},swap(){S.qi=pull('know',D.know.length)},lock(){const v=$('ans').value.trim();if(!v){$('ans').focus();return}S.ans=v;S.step='guess'},reveal(){S.step='score'},
    ok(v){v=+v;S.ok=S.ok.includes(v)?S.ok.filter(x=>x!==v):[...S.ok,v]},next(){S.ok.forEach(i=>S.sc[i]++);GAMES.know.next()},again(){GAMES.know.start()}}},
act:{name:'Luzi Charades',col:'#4cc3c9',line:'Act or explain against the clock',who:'2 teams',min:0,
  opts:{m:['How',[['act','Act it out'],['say','Explain it']]],t:['Seconds',[[45,'45'],[60,'60'],[90,'90']]],r:['Rounds',[[2,'2'],[3,'3'],[5,'5']]]},
  start(){Object.assign(S,{p:['Team Lu','Team Zi'],sc:[0,0],i:0,step:'ready'})},
  draw(){if(Math.random()<.09)return S.word='★';const a=Object.values(D.charades).flat();S.word=a[pull('act',a.length)]},
  view(){const team=S.p[S.i%2],pts=(S.got||[]).reduce((a,x)=>a+x[1],0);
    if(S.step==='ready')return `<p>${_`Round ${(S.i>>1)+1} of ${S.o.r}`}</p><h2 class="big">${_`${team}, get ready`}</h2><p>${S.o.m==='act'?_('Act without speaking or making sounds.'):_('Explain without saying any part of the word.')} ${_('Only the player with the phone may look.')}</p>${B('go',_`Start ${S.o.t} seconds`,'go')}`;
    if(S.step==='run')return `<div class="clock" id="clock" role="timer"></div><p>${_`${team}: ${pts} points`}</p><h2 class="big">${S.word==='★'?_('Luzi bonus! Strike Luzi’s pose with the peace sign'):S.word}</h2><div class="two">${B('skip',_('Skip'))}${B('yes',_('Guessed'),'go')}</div>`;
    if(S.step==='sum')return `<p>${_`Time’s up, ${team}!`}</p><h2 class="big">${_`Points: ${pts}`}</h2><p>${S.got.map(x=>x[0]).join(', ')||_('No words this time. Luzi feels for you.')}</p>${board(S.sc,S.p)}${B('cont',S.i+1>=S.o.r*2?_('See who won'):_('Next team'),'go')}`;
    return `<p>${S.sc[0]===S.sc[1]?_('It’s a draw between'):_('The winner is')}</p><h2 class="big">${best(S.sc,S.p)}</h2>${board(S.sc,S.p)}${B('again',_('Play again'),'go')}`},
  on:{go(){S.got=[];S.until=Date.now()+S.o.t*1000;GAMES.act.draw();S.step='run'},skip(){GAMES.act.draw()},yes(){S.got.push(S.word==='★'?['Luzi',2]:[S.word,1]);GAMES.act.draw()},
    cont(){S.i++;S.step=S.i>=S.o.r*2?'end':'ready'},again(){GAMES.act.start()}},
  time(){const s=Math.ceil((S.until-Date.now())/1000);if(s<=0){S.sc[S.i%2]+=S.got.reduce((a,x)=>a+x[1],0);S.step='sum';render();return}if($('clock'))$('clock').textContent=s}},
fact:{name:'Fact or Luzi?',col:'#ffb35c',line:'True, or did Luzi make it up?',who:1,min:1,
  opts:{r:['Questions each',[[3,'3'],[5,'5'],[8,'8']]]},
  start(){Object.assign(S,{sc:S.p.map(()=>0),i:0,step:'ask',qi:pull('facts',D.facts.length)})},
  view(){const f=D.facts[S.qi],n=esc(S.p[S.i%S.p.length]);
    if(S.step==='ask')return `<p>${_`${n}, what do you think?`}</p><h2 class="big">${f[1]}</h2><div class="two">${B('say',_('Fact'),'go','1')}${B('say',_('Luzi fib'),'go','0')}</div>`;
    if(S.step==='told')return `<p>${S.right?_`Right, ${n}!`:_`Wrong, ${n}!`}</p><h2 class="big">${f[0]?_('It’s a fact'):_('Luzi made it up')}</h2><p>${f[1]}</p><p><strong>${f[2]}</strong></p>${B('next',_('Next'),'go')}`;
    return `<p>${_('Can’t be fooled by Luzi')}</p><h2 class="big">${best(S.sc,S.p)}</h2>${board(S.sc,S.p)}${B('again',_('Play again'),'go')}`},
  on:{say(v){S.right=+v===D.facts[S.qi][0];if(S.right)S.sc[S.i%S.p.length]++;S.step='told'},next(){S.i++;if(S.i>=S.o.r*S.p.length)S.step='end';else{S.qi=pull('facts',D.facts.length);S.step='ask'}},again(){GAMES.fact.start()}}},
det:{name:'Detective Luzi',col:'#b9a3e3',line:'Dark riddles: how did it happen?',who:2,min:0,
  start(){Object.assign(S,{step:'list'})},
  view(){const done=store.get('luzi-cases2')||[],c=D.cases[S.c];
    if(S.step==='list')return `<h2>${_('Pick a case')}</h2><div class="names">${D.cases.map((x,i)=>`<button class="btn" data-a="case" data-v="${i}">${x[0]}${done.includes(i)?` (${_('solved')})`:''}</button>`).join('')}</div>`;
    return `<p>${_('Read this aloud')}</p><h2>${c[0]}</h2><p class="story">${c[1]}</p><p>${_('Questions asked:')} <strong>${S.n}</strong></p><div class="two">${B('ask',_('Count a question'))}${B('hint',S.h?_('Hide hint'):_('Show hint'))}</div>${S.h?`<p class="note">${c[2]}</p>`:''}${B('sol',S.sol?_('Hide solution'):_('Solution, only for Detective Luzi'))}${S.sol?`<p class="note">${c[3]}</p>`:''}${B('solved',_('Case solved'),'go')}`},
  on:{case(v){Object.assign(S,{step:'case',c:+v,n:0,h:false,sol:false})},ask(){S.n++},hint(){S.h=!S.h},sol(){S.sol=!S.sol},solved(){store.set('luzi-cases2',[...new Set([...(store.get('luzi-cases2')||[]),S.c])]);S.step='list'}}}
};

// ---------- shell ----------
const rules=k=>(LUZI_RULES[k]?.[luziLang.get()]||[]).map(x=>`<li>${x}</li>`).join('');
const help=k=>{$('rulesT').textContent=nameOf(GAMES[k]);$('rulesL').className='steps';$('rulesL').innerHTML=rules(k);$('rulesD').showModal();$('rulesD').scrollTop=0};
$('rulesX').onclick=()=>$('rulesD').close();
const SAYS=['Luzi sees everything.','No cheating. Luzi would know.','Luzi is on your side. Maybe.','Boo! Only me, Luzi.','Luzi is very proud of you.','Luzi needs a snack break.','Luzi never lies. Well, rarely.','Go, team Luzi!','Luzi is getting nervous.','Everyone is a little bit Luzi.','Luzi smells drama.'];
let quip=0;
const T=g=>g.who===1?_('1 or more'):typeof g.who==='number'?_`${g.who}+ players`:_(g.who),nameOf=g=>g===GAMES.cards?g.name:_(g.name);
const tiles=()=>$('tiles').innerHTML=Object.entries(GAMES).map(([k,g])=>`<button class="tile" data-g="${k}" style="background:${g.col};color:${g.ink||'#34102a'}">${luzi(k)}<span><b>${nameOf(g)}</b><em>${_(g.line)}</em><small>${T(g)}</small></span></button>`).join('');
tiles();luziLang.on.push(()=>{D=luziLang.get()==='de'?DE:EN;tiles()});
const names=()=>[...document.querySelectorAll('#people input')].map(x=>x.value.trim());
function people(a){$('people').innerHTML=a.map((n,i)=>`<li><input id="pl${i}" maxlength="14" autocomplete="off" aria-label="${_`Name of player ${i+1}`}" placeholder="Luzi ${i+1}" value="${esc(n)}">${a.length>GAMES[S.g].min?`<button class="btn" data-rm="${i}" aria-label="${_`Remove player ${i+1}`}">${_('Remove')}</button>`:''}</li>`).join('')}
function setup(k){
  const g=GAMES[k],o={};S={g:k,step:'setup',o};
  for(const[n,[,l]]of Object.entries(g.opts||{}))o[n]=l[0][0];
  if(k==='act')o.t=60;
  $('peek').innerHTML='';$('stage').innerHTML=luzi(k)+`<ol class="steps">${rules(k)}</ol>`+(k==='dog'?`<button class="btn" data-legend>${_('What do the cards do?')}</button>`:'')+(k==='train'?'':B('room',_('Play on several phones')))+`<h2>${g.solo?_('Or against Luzis'):_('Or on this one phone')}</h2>`+(g.min?`<h2>${_('Who is playing?')}</h2><ul id="people"></ul>${B('add',_('Add a player'))}`:'')+
   Object.entries(g.opts||{}).map(([n,[t,l]])=>`<fieldset><legend>${_(t)}</legend><div class="seg">${l.map(([v,x])=>`<label><input type="radio" id="o${n}${v}" name="o${n}" value="${v}" ${v===o[n]?'checked':''}><span>${/\d/.test(x)?x:_(x)}</span></label>`).join('')}</div></fieldset>`).join('')+B('begin',_('Let’s play'),'go');
  if(g.min){const a=(store.get(NK)||[]).slice(0,16);while(a.length<g.min)a.push('');people(a)}
  $('prules').hidden=true;open(g);
}
function open(g){
  $('home').hidden=$('start').hidden=$('game').hidden=true;$('party').hidden=false;$('party').style.cssText=`background:${g.col};color:${g.ink||'#34102a'}`;$('pname').textContent=nameOf(g);scrollTo(0,0);
}
let ticker=0,botT=0;
function render(){
  clearInterval(ticker);clearTimeout(botT);store.set(KEY,S);const g=GAMES[S.g];$('prules').hidden=false;
  $('stage').innerHTML=g.view();
  $('peek').innerHTML=/dog|codes|draw/.test(S.g)?'':luzi(S.g)+`<p>${_(SAYS[quip])}</p>`;g.after?.();
  const t=g.tick?.(),was=S;if(t)botT=setTimeout(()=>{if(S===was){t[1]();render()}},t[0]);
  if(S.step==='run'){g.time();if(S.step==='run')ticker=setInterval(()=>g.time(),250)}
}
function home(){clearInterval(ticker);clearTimeout(botT);$('online').hidden=true;S=null;store.set(KEY,null);$('party').hidden=$('start').hidden=$('game').hidden=$('express').hidden=true;$('eframe').replaceChildren();$('home').hidden=false;scrollTo(0,0)}
$('tiles').addEventListener('click',e=>{const k=e.target.closest('[data-g]')?.dataset.g;if(!k)return;if(k==='cards'){$('home').hidden=true;window.luziCards()}else if(k==='train')express();else setup(k)});
$('stage').addEventListener('click',e=>{
  const rm=e.target.closest('[data-rm]');if(rm){const a=names();a.splice(+rm.dataset.rm,1);people(a);return}
  const b=e.target.closest('[data-a]');if(!b||!S)return;const a=b.dataset.a,g=GAMES[S.g];
  if(a==='room')return luziOnline.show(S.g);
  if(a==='add'){const n=names();if(n.length<16){n.push('');people(n);$('pl'+(n.length-1)).focus()}return}
  if(a==='begin'){
    if(g.min){const n=names();store.set(NK,n);S.p=n.map((x,i)=>x||`Luzi ${i+1}`)}
    for(const n in S.o){const v=document.querySelector(`input[name=o${n}]:checked`).value;S.o[n]=isNaN(v)?v:+v}
    g.start();render();scrollTo(0,0);return}
  const was=S.step;g.on[a]?.(b.dataset.v);if(S.step!==was)quip=(quip+1+rnd(SAYS.length-1))%SAYS.length;render();if(S.step!==was)scrollTo(0,0);
});
$('stage').addEventListener('input',e=>{if(e.target.id==='ans'&&S){S.ans=e.target.value;store.set(KEY,S)}});
$('stage').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='ans')document.querySelector('[data-a=lock]').click()});
// the escape room is a page of its own; it keeps its own progress
function express(){$('home').hidden=true;$('express').hidden=false;$('ename').textContent=nameOf(GAMES.train);
  const f=document.createElement('iframe');/* always the current game: change it in ../luzi-express, never here */f.src='../luzi-express/#'+(luziLang.get()==='de'?'de':'en');f.title=nameOf(GAMES.train);f.allow='autoplay';$('eframe').replaceChildren(f);scrollTo(0,0)}
$('prules').onclick=()=>S&&help(S.g);
$('ehome').onclick=home;$('phome').onclick=home;$('allGames').onclick=home;
$('stage').addEventListener('keydown',e=>{const t=e.target.closest('g[data-a]');if(t&&(e.key==='Enter'||e.key===' ')){e.preventDefault();t.dispatchEvent(new MouseEvent('click',{bubbles:true}))}});
const flat={},words=l=>flat[l]??=(d=>[...Object.values(d.words).flat(),...d.codes,...Object.values(d.charades).flat()])(l==='de'?DE:EN),word=(i,l=luziLang.get())=>words(l)[i];
// things that are easy to draw and are one single word in both languages
const DRAW=[0,1,2,3,4,6,8,10,11,13,20,24,25,26,27,28,29,30,31,32,34,35,36,37,38,39,40,42,43,45,46,47,50,70,72,73,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,92,93,94,95,96,97,98,100,101,102,103,104,105,107,108,110,113,114,115,116,117,118,119,120,121,123,124,127,128,129,130,132,133,135,136,137,138,139,142,143,149,151,152,153,154,155,156,160,161,162,163,164,165,166,167,169,188,189,190,193,195,196,197,202,203,207,212,216,222,223,225,227,228,230,233];
window.LZ={DRAW,words,word,esc,B,board,best,shuffle,range,rnd,GAMES,nameOf,rules,help,home,data:l=>l==='de'?DE:EN};
const ok=s=>s&&GAMES[s.g]?.view&&s.step&&s.step!=='setup';
window.luziParty={state:()=>S&&S.step!=='setup'?S:null,boot(s){s=ok(s)?s:store.get(KEY);if(ok(s)){S=s;open(GAMES[s.g]);render()}else home()}};
}
