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

// ---------- Luzi in costume ----------
const EYES='<ellipse cx="42" cy="50" rx="4.500" ry="6.500"/><ellipse cx="66" cy="50" rx="4.500" ry="6.500"/>',SMILE='<path d="M45 65q9 9 18 0" fill="none" stroke="#34102a" stroke-width="4" stroke-linecap="round"/>';
const LOOK={
  cards:EYES+SMILE+'<g transform="rotate(14 88 84)"><rect x="72" y="66" width="28" height="38" rx="4" fill="#4cc3c9" stroke="#34102a" stroke-width="3"/><text x="86" y="93" text-anchor="middle" font-size="22" font-weight="800" font-family="Grandstander,sans-serif">7</text></g>',
  imp:'<path d="M26 40q28-9 56 0v11q-3 11-15 11-9 0-13-9-4 9-13 9-12 0-15-11z"/><g fill="#fff3e6"><ellipse cx="42" cy="50" rx="5" ry="4"/><ellipse cx="66" cy="50" rx="5" ry="4"/></g><path d="M47 72h14" stroke="#34102a" stroke-width="4" stroke-linecap="round"/>',
  know:EYES+SMILE+'<path d="M54 104c-20-13-15-26-6-26 4 0 6 4 6 4s2-4 6-4c9 0 14 13-6 26z" fill="#ff8069"/>',
  act:EYES+'<ellipse cx="54" cy="68" rx="7" ry="8"/><path d="M54-6 72 24H36z" fill="#ff8069"/><path d="M43 12l22 0M39 19h30" stroke="#ffd36e" stroke-width="4"/><circle cx="54" cy="-6" r="6" fill="#4cc3c9"/>',
  likely:EYES+SMILE+'<path d="M34 24V4l11 9 9-14 9 14 11-9v20z" fill="#ffd36e" stroke="#34102a" stroke-width="3" stroke-linejoin="round"/>',
  fact:EYES+'<path d="M54 56q30 0 40-3 4 8-4 9-16 3-36 2z" fill="#f7a8c9" stroke="#34102a" stroke-width="3"/><path d="M42 76q8-5 16 0" fill="none" stroke="#34102a" stroke-width="4" stroke-linecap="round"/>',
  wolf:'<path d="M26 34 20 2l22 17zM82 34 88 2 66 19z" fill="#8d3a6b"/>'+EYES+'<path d="M38 64h32q-4 14-16 14T38 64z"/><path d="M43 64l4 8 4-8zM57 64l4 8 4-8z" fill="#fff3e6"/>',
  det:EYES+SMILE+'<path d="M24 32q4-30 30-30t30 30q-30-9-60 0z" fill="#8d3a6b"/><path d="M12 38q42-18 84 0l-6 4q-36-13-72 0z" fill="#34102a"/><circle cx="84" cy="80" r="13" fill="#4cc3c9" opacity=".85" stroke="#34102a" stroke-width="5"/><path d="M93 91l11 13" stroke="#34102a" stroke-width="7" stroke-linecap="round"/>'
};
LOOK.train=EYES+SMILE+'<path d="M24 26Q22 4 54 2T84 26z" fill="#8a2b3a"/><path d="M22 24h64v9H22z" fill="#dfb15f"/><path d="M24 33h60q4 8-6 9-24-7-48 0-10-1-6-9z"/><circle cx="54" cy="16" r="6" fill="#dfb15f"/><path d="M62 82h26l10 12-23 24-23-24z" fill="#bff1ff" stroke="#34102a" stroke-width="3" stroke-linejoin="round"/><path d="M52 94h46M67 94l8 24 8-24-8-12z" fill="none" stroke="#34102a" stroke-width="2"/>';
const luzi=k=>`<svg class="lz" viewBox="0 -14 108 132" aria-hidden="true"><path d="M16 114V56a38 38 0 0 1 76 0v58l-12.700-11-12.700 11L54 103l-12.600 11-12.700-11z" fill="#fff3e6"/><path d="M76 25a38 38 0 0 1 16 31v58l-12.700-11-3.300 3z" fill="#34102a" opacity=".12"/><g fill="#34102a">${LOOK[k]}</g></svg>`;

// ---------- the games ----------
const B=(act,label,cls='',v='')=>`<button class="btn ${cls}" data-a="${act}" data-v="${v}">${label}</button>`;
const nameList=(act,list,on=[])=>`<div class="names">${list.map(i=>`<button class="btn ${on.includes(i)?'picked':''}" data-a="${act}" data-v="${i}" aria-pressed="${on.includes(i)}">${esc(S.p[i])}</button>`).join('')}</div>`;
const board=(sc,names)=>{const m=Math.max(1,...sc);return `<ol class="board">${range(sc.length).sort((a,b)=>sc[b]-sc[a]).map(i=>`<li><span>${esc(names[i])}</span><i><b style="width:${sc[i]/m*100}%"></b></i><strong>${sc[i]}</strong></li>`).join('')}</ol>`};
const best=(sc,names)=>{const m=Math.max(...sc);return names.filter((_,i)=>sc[i]===m).map(esc).join(' & ')};
const pass=(i,label=_('I have the phone'))=>`<p>${_('Pass the phone to')}</p><h2 class="big">${esc(S.p[i])}</h2>${B('open',label,'go')}`;
let S=null;
const alive=()=>range(S.p.length).filter(i=>S.live[i]);
const wolves=()=>alive().filter(i=>S.role[i]==='w');
const role=(i,k=0)=>_(ROLE[S.role[i]][k]);
const ROLE={w:['WereLuzi','You hunt at night. By day, look innocent.'],s:['Luzi the Seer','Each night you may look at one player’s true face.'],d:['Doctor Luzi','Each night you protect one player.'],v:['Villager','Find the WereLuzis and vote them out.']};
const nightDone=()=>{const dead=S.kill!==S.save?S.kill:null;if(dead!=null)S.live[dead]=false;S.dead=dead;S.last=S.save;S.step=over()?'end':'dawn'};
const over=()=>{const w=wolves().length,n=alive().length;S.win=!w?'v':w*2>=n?'w':null;return S.win};
const nextNight=()=>{S.q=alive();S.i=0;S.show=false;S.done=false;S.kill=S.save=null;S.step='night'};

const GAMES={
cards:{name:'luziBoo',col:'#8d3a6b',ink:'#fff3e6',line:'Stack 1 to 12 against ghosts',who:'1 player'},
train:{name:'The Luzi Express',col:'#0f2a38',ink:'#fff3e6',line:'Escape room: who stole the diamond?',who:1},
imp:{name:'The Impostor Luzi',col:'#ff8069',line:'One Luzi doesn’t know the word',who:3,min:3,
  how:'Everyone secretly sees the same word, except the impostor Luzi. Take turns saying one word that fits. Then vote: who is only pretending?',
  opts:{n:['Impostors',[[1,'1'],[2,'2']]]},
  start(){const cats=Object.keys(D.words),all=cats.flatMap(c=>D.words[c].map(w=>[c,w])),[c,w]=all[pull('words',all.length)];
    const n=S.p.length<5?1:S.o.n;Object.assign(S,{step:'deal',i:0,show:false,cat:c,word:w,bad:shuffle(range(S.p.length)).slice(0,n),first:rnd(S.p.length)})},
  view(){const bad=S.bad.includes(S.i);
    if(S.step==='deal')return S.show?`<p>${_`${esc(S.p[S.i])}, only you may look.`}</p><h2 class="big">${bad?_('You are the impostor Luzi'):S.word}</h2><p>${bad?_`Your only clue: ${S.cat}. Blend in.`:_`Category: ${S.cat}`}</p>${B('hide',_('Hide it'),'go')}`:pass(S.i,_('Show my word'));
    if(S.step==='talk')return `<p>${_`Category: ${S.cat}`}</p><h2 class="big">${_`${esc(S.p[S.first])} starts`}</h2><p>${_('Go round twice. Each player says one word that fits, without giving it away. Then everybody points at their impostor Luzi.')}</p>${B('reveal',_('We voted. Show the truth'),'go')}`;
    return `<p>${S.bad.length>1?_('The impostor Luzis were'):_('The impostor Luzi was')}</p><h2 class="big">${S.bad.map(i=>esc(S.p[i])).join(' & ')}</h2><p>${_`The word was <strong>${S.word}</strong>. If you caught the impostor, they get one last guess at the word. A right guess still wins.`}</p>${B('again',_('Next round'),'go')}`},
  on:{open(){S.show=true},hide(){S.show=false;if(++S.i>=S.p.length)S.step='talk'},reveal(){S.step='end'},again(){GAMES.imp.start()}}},
know:{name:'How well do you know Luzi?',col:'#ffd36e',line:'One of you is Luzi, the rest guess',who:2,min:2,
  how:'Each round one player is “the Luzi” and secretly writes an answer. The others say their guess out loud. A right guess scores a point.',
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
  how:'Split into Team Lu and Team Zi. One player holds the phone and acts out or explains the words, the team guesses. A Luzi bonus is worth two points.',
  opts:{m:['How',[['act','Act it out'],['say','Explain it']]],t:['Seconds',[[45,'45'],[60,'60'],[90,'90']]],r:['Rounds',[[2,'2'],[3,'3'],[5,'5']]]},
  start(){Object.assign(S,{p:['Team Lu','Team Zi'],sc:[0,0],i:0,step:'ready'})},
  draw(){if(Math.random()<.09)return S.word='★';const a=Object.values(D.charades).flat();S.word=a[pull('act',a.length)]},
  view(){const team=S.p[S.i%2],pts=(S.got||[]).reduce((a,x)=>a+x[1],0);
    if(S.step==='ready')return `<p>${_`Round ${(S.i>>1)+1} of ${S.o.r}`}</p><h2 class="big">${_`${team}, get ready`}</h2><p>${S.o.m==='act'?_('Act without speaking or making sounds.'):_('Explain without saying any part of the word.')} ${_('Only the player with the phone may look.')}</p>${B('go',_`Start ${S.o.t} seconds`,'go')}`;
    if(S.step==='run')return `<div class="clock" id="clock" role="timer"></div><p>${_`${team}: ${pts} points`}</p><h2 class="big">${S.word==='★'?_('Luzi bonus! Be a ghost called Luzi'):S.word}</h2><div class="two">${B('skip',_('Skip'))}${B('yes',_('Guessed'),'go')}</div>`;
    if(S.step==='sum')return `<p>${_`Time’s up, ${team}!`}</p><h2 class="big">${_`Points: ${pts}`}</h2><p>${S.got.map(x=>x[0]).join(', ')||_('No words this time. Luzi feels for you.')}</p>${board(S.sc,S.p)}${B('cont',S.i+1>=S.o.r*2?_('See who won'):_('Next team'),'go')}`;
    return `<p>${S.sc[0]===S.sc[1]?_('It’s a draw between'):_('The winner is')}</p><h2 class="big">${best(S.sc,S.p)}</h2>${board(S.sc,S.p)}${B('again',_('Play again'),'go')}`},
  on:{go(){S.got=[];S.until=Date.now()+S.o.t*1000;GAMES.act.draw();S.step='run'},skip(){GAMES.act.draw()},yes(){S.got.push(S.word==='★'?['Luzi',2]:[S.word,1]);GAMES.act.draw()},
    cont(){S.i++;S.step=S.i>=S.o.r*2?'end':'ready'},again(){GAMES.act.start()}},
  time(){const s=Math.ceil((S.until-Date.now())/1000);if(s<=0){S.sc[S.i%2]+=S.got.reduce((a,x)=>a+x[1],0);S.step='sum';render();return}if($('clock'))$('clock').textContent=s}},
likely:{name:'Most Luzily to…',col:'#f7a8c9',line:'Who’s most likely to do it?',who:3,min:3,
  how:'Read the sentence out. On three, everybody points at someone. Tap whoever got the most fingers. At the end one of you is crowned the biggest Luzi.',
  opts:{r:['Questions',[[10,'10'],[20,'20'],[30,'30']]]},
  start(){Object.assign(S,{sc:S.p.map(()=>0),i:0,step:'ask',qi:pull('likely',D.likely.length)})},
  view(){return S.step==='ask'?`<p>${_`Question ${S.i+1} of ${S.o.r}. Who is most Luzily to`}</p><h2 class="big">${D.likely[S.qi]}?</h2><p>${_('One, two, three, point! Who got the most fingers?')}</p>${nameList('hit',range(S.p.length))}${B('hit',_('Tie, nobody gets it'),'','x')}`
    :`<p>${_('The biggest Luzi of all is')}</p><h2 class="big">${best(S.sc,S.p)}</h2>${board(S.sc,S.p)}${B('again',_('Play again'),'go')}`},
  on:{hit(v){if(v!=='x')S.sc[+v]++;S.i++;if(S.i>=S.o.r)S.step='end';else S.qi=pull('likely',D.likely.length)},again(){GAMES.likely.start()}}},
fact:{name:'Fact or Luzi?',col:'#ffb35c',line:'True, or did Luzi make it up?',who:1,min:1,
  how:'Read the sentence out. Is it a real fact, or a fib from Luzi? Take turns; every right answer scores a point.',
  opts:{r:['Questions each',[[3,'3'],[5,'5'],[8,'8']]]},
  start(){Object.assign(S,{sc:S.p.map(()=>0),i:0,step:'ask',qi:pull('facts',D.facts.length)})},
  view(){const f=D.facts[S.qi],n=esc(S.p[S.i%S.p.length]);
    if(S.step==='ask')return `<p>${_`${n}, what do you think?`}</p><h2 class="big">${f[1]}</h2><div class="two">${B('say',_('Fact'),'go','1')}${B('say',_('Luzi fib'),'go','0')}</div>`;
    if(S.step==='told')return `<p>${S.right?_`Right, ${n}!`:_`Wrong, ${n}!`}</p><h2 class="big">${f[0]?_('It’s a fact'):_('Luzi made it up')}</h2><p>${f[1]}</p><p><strong>${f[2]}</strong></p>${B('next',_('Next'),'go')}`;
    return `<p>${_('Can’t be fooled by Luzi')}</p><h2 class="big">${best(S.sc,S.p)}</h2>${board(S.sc,S.p)}${B('again',_('Play again'),'go')}`},
  on:{say(v){S.right=+v===D.facts[S.qi][0];if(S.right)S.sc[S.i%S.p.length]++;S.step='told'},next(){S.i++;if(S.i>=S.o.r*S.p.length)S.step='end';else{S.qi=pull('facts',D.facts.length);S.step='ask'}},again(){GAMES.fact.start()}}},
wolf:{name:'The WereLuzis',col:'#5a5fb0',ink:'#fff3e6',line:'Who turns into a WereLuzi at night?',who:5,min:5,
  how:'Everyone gets a secret role. At night the phone goes round and every player taps something, so nobody can tell who is who. By day you discuss and vote someone out. No narrator needed.',
  start(){const n=S.p.length,w=n<8?1:n<12?2:3;S.role=shuffle([...Array(w).fill('w'),'s','d',...Array(n-w-2).fill('v')]);Object.assign(S,{live:S.p.map(()=>true),step:'role',i:0,show:false,last:null,round:1})},
  view(){const A=alive(),nm=i=>esc(S.p[i]);
    if(S.step==='role'){if(!S.show)return pass(S.i,_('Show my role'));const mates=range(S.p.length).filter(i=>S.role[i]==='w'&&i!==S.i);
      return `<p>${_`${nm(S.i)}, only you may look. You are`}</p><h2 class="big">${role(S.i)}</h2><p>${role(S.i,1)}${S.role[S.i]==='w'&&mates.length?' '+_`Your pack: ${mates.map(nm).join(', ')}.`:''}</p>${B('hide',_('Hide it'),'go')}`}
    if(S.step==='night'){const me=S.q[S.i],r=S.role[me];if(!S.show)return `<p>${_`Night ${S.round}. Nobody talks.`}</p>${pass(me)}`;
      if(S.done)return `<h2 class="big">${r==='s'?(S.role[S.seen]==='w'?_`${nm(S.seen)} is a WereLuzi!`:_`${nm(S.seen)} is not a WereLuzi`):_('Done')}</h2><p>${_('Keep a straight face.')}</p>${B('sleep',_('Hide it'),'go')}`;
      const ask=r==='w'?_('Whom do the WereLuzis haunt tonight?')+(S.kill!=null?' '+_`Your pack chose ${nm(S.kill)}. Your choice counts.`:''):r==='s'?_('Whose true face do you want to see?'):r==='d'?_('Whom do you protect tonight?')+(S.last!=null?' '+_`Not ${nm(S.last)} again.`:''):_('Whom do you suspect? This is only for you, it changes nothing.');
      const who=A.filter(i=>r==='w'?S.role[i]!=='w':r==='d'?i!==S.last:i!==me);
      return `<p>${_`${nm(me)}, only you may look. You are: ${role(me)}`}</p><h2>${ask}</h2>${nameList('pick',who)}`}
    if(S.step==='dawn')return `<p>${_('Good morning, Luzi village')}</p><h2 class="big">${S.dead==null?_('Everyone survived the night'):_`${nm(S.dead)} was haunted`}</h2><p>${S.dead==null?_('Doctor Luzi may have had a hand in that.'):_`${nm(S.dead)} was: ${role(S.dead)}. They are out and stay silent.`}</p><p>${_('Discuss: who is a WereLuzi? Then vote.')}</p>${B('vote',_('We are ready to vote'),'go')}`;
    if(S.step==='vote')return `<h2>${_('Who got the most votes?')}</h2>${nameList('out',A)}${B('out',_('Tie, nobody goes'),'','x')}`;
    if(S.step==='dusk')return `<p>${_('The village sent away')}</p><h2 class="big">${nm(S.dead)}</h2><p>${_`${nm(S.dead)} was: ${role(S.dead)}.`}</p>${B('night',_('Night falls'),'go')}`;
    return `<p>${S.dead!=null?_`${nm(S.dead)} was: ${role(S.dead)}.`:''}</p><h2 class="big">${S.win==='w'?_('The WereLuzis win'):_('The village wins')}</h2><ul class="roles">${S.p.map((n,i)=>`<li><span>${esc(n)}</span><strong>${role(i)}</strong></li>`).join('')}</ul>${B('again',_('New roles'),'go')}`},
  on:{open(){S.show=true},hide(){S.show=false;if(++S.i>=S.p.length)nextNight()},
    pick(v){v=+v;const r=S.role[S.q[S.i]];if(r==='w')S.kill=v;if(r==='d')S.save=v;if(r==='s')S.seen=v;S.done=true},
    sleep(){S.show=S.done=false;if(++S.i>=S.q.length)nightDone()},vote(){S.step='vote'},
    out(v){S.dead=v==='x'?null:+v;if(S.dead!=null)S.live[S.dead]=false;S.round++;if(over())S.step='end';else if(S.dead==null)nextNight();else S.step='dusk'},
    night(){nextNight()},again(){GAMES.wolf.start()}}},
det:{name:'Detective Luzi',col:'#b9a3e3',line:'Dark riddles: how did it happen?',who:2,min:0,
  how:'One player is Detective Luzi, reads the case aloud and knows the solution. The others ask questions that Luzi may only answer with yes, no or doesn’t matter, until they know what happened.',
  start(){Object.assign(S,{step:'list'})},
  view(){const done=store.get('luzi-cases')||[],c=D.cases[S.c];
    if(S.step==='list')return `<h2>${_('Pick a case')}</h2><div class="names">${D.cases.map((x,i)=>`<button class="btn" data-a="case" data-v="${i}">${x[0]}${done.includes(i)?` (${_('solved')})`:''}</button>`).join('')}</div>`;
    return `<p>${_('Read this aloud')}</p><h2>${c[0]}</h2><p class="story">${c[1]}</p><p>${_('Questions asked:')} <strong>${S.n}</strong></p><div class="two">${B('ask',_('Count a question'))}${B('hint',S.h?_('Hide hint'):_('Show hint'))}</div>${S.h?`<p class="note">${c[2]}</p>`:''}${B('sol',S.sol?_('Hide solution'):_('Solution, only for Detective Luzi'))}${S.sol?`<p class="note">${c[3]}</p>`:''}${B('solved',_('Case solved'),'go')}`},
  on:{case(v){Object.assign(S,{step:'case',c:+v,n:0,h:false,sol:false})},ask(){S.n++},hint(){S.h=!S.h},sol(){S.sol=!S.sol},solved(){store.set('luzi-cases',[...new Set([...(store.get('luzi-cases')||[]),S.c])]);S.step='list'}}}
};

// ---------- shell ----------
const SAYS=['Luzi sees everything.','No cheating. Luzi would know.','Luzi would have picked the same.','Luzi is on your side. Maybe.','Boo! Only me, Luzi.','Luzi is very proud of you.','Luzi needs a snack break.','Luzi never lies. Well, rarely.','Go, team Luzi!','Luzi is getting nervous.','Everyone is a little bit Luzi.','Luzi smells drama.'];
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
  $('peek').innerHTML='';$('stage').innerHTML=luzi(k)+`<p>${_(g.how)}</p>`+(g.min?`<h2>${_('Who is playing?')}</h2><ul id="people"></ul>${B('add',_('Add a player'))}`:'')+
   Object.entries(g.opts||{}).map(([n,[t,l]])=>`<fieldset><legend>${_(t)}</legend><div class="seg">${l.map(([v,x])=>`<label><input type="radio" id="o${n}${v}" name="o${n}" value="${v}" ${v===o[n]?'checked':''}><span>${/\d/.test(x)?x:_(x)}</span></label>`).join('')}</div></fieldset>`).join('')+B('begin',_('Let’s play'),'go');
  if(g.min){const a=(store.get(NK)||[]).slice(0,16);while(a.length<g.min)a.push('');people(a)}
  open(g);
}
function open(g){
  $('home').hidden=$('start').hidden=$('game').hidden=true;$('party').hidden=false;$('party').style.cssText=`background:${g.col};color:${g.ink||'#34102a'}`;$('pname').textContent=nameOf(g);scrollTo(0,0);
}
let ticker=0;
function render(){
  clearInterval(ticker);store.set(KEY,S);const g=GAMES[S.g];
  $('stage').innerHTML=g.view();
  $('peek').innerHTML=luzi(S.g)+`<p>${_(SAYS[quip])}</p>`;
  if(S.step==='run'){g.time();if(S.step==='run')ticker=setInterval(()=>g.time(),250)}
}
function home(){clearInterval(ticker);S=null;store.set(KEY,null);$('party').hidden=$('start').hidden=$('game').hidden=$('express').hidden=true;$('eframe').replaceChildren();$('home').hidden=false;scrollTo(0,0)}
$('tiles').addEventListener('click',e=>{const k=e.target.closest('[data-g]')?.dataset.g;if(!k)return;if(k==='cards'){$('home').hidden=true;window.luziCards()}else if(k==='train')express();else setup(k)});
$('stage').addEventListener('click',e=>{
  const rm=e.target.closest('[data-rm]');if(rm){const a=names();a.splice(+rm.dataset.rm,1);people(a);return}
  const b=e.target.closest('[data-a]');if(!b||!S)return;const a=b.dataset.a,g=GAMES[S.g];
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
  const f=document.createElement('iframe');f.src=luziLang.get()==='de'?'express.de.html':'express.html';f.title=nameOf(GAMES.train);f.allow='autoplay';$('eframe').replaceChildren(f);scrollTo(0,0)}
$('ehome').onclick=home;$('phome').onclick=home;$('allGames').onclick=home;
const ok=s=>s&&GAMES[s.g]?.view&&s.step&&s.step!=='setup';
window.luziParty={state:()=>S&&S.step!=='setup'?S:null,boot(s){s=ok(s)?s:store.get(KEY);if(ok(s)){S=s;open(GAMES[s.g]);render()}else home()}};
}
