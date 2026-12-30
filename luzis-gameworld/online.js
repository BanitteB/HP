// Playing on several phones: room page, lobby, and what each phone shows in each game.
{
const{esc,B,board,best,shuffle,range,rnd,GAMES,nameOf,data,rules}=window.LZ,$=i=>document.getElementById(i),st=$('ostage');
let warn='',asked='',trT=0,name='',pick='cards',peek=false,err='',busy=false,down=false,timer=0,clock=0;
try{name=localStorage.getItem('luzi-me')||''}catch{}
const keep=(k,v)=>{try{sessionStorage.setItem(k,v)}catch{}try{localStorage.setItem(k,v)}catch{}};
try{name=sessionStorage.getItem('luzi-me')||name}catch{}
const lang=()=>luziLang.get(),other=()=>lang()==='de'?'en':'de',dat=()=>data(lang()),LN={de:'Deutsch',en:'English'};
// everything in a room is stored without a language: words as numbers, typed text together with its translation
const mixed=()=>{const R=Room.data;return !!R&&R.p.some(n=>(R.pl?.[n]||lang())!==lang())};
const tx=o=>!o?'':o.l===lang()||!o.x?esc(o.t):`${esc(o.x)} <small>(${esc(o.t)})</small>`;
const both=async t=>({t,l:lang(),x:mixed()?await Tr(t,lang()):null});
// the two teams side by side, with your own marked; m = who belongs to which, tag = a short word behind a name
const teamBox=(T,m,p,me,sub,tag,on)=>`<div class="tms">${[0,1].map(q=>`<div class="tm t${q}${m[q].includes(me)?' own':''}"><b>${T[q]}</b>${m[q].includes(me)?`<em>${_('Your team')}</em>`:''}${sub?`<span>${sub(q)}</span>`:''}<ul>${m[q].map(i=>`<li>${i===me?`<strong>${esc(p[i])} (${_('you')})</strong>`:esc(p[i])}${tag?.(i,q)?`<small>${tag(i,q)}</small>`:''}</li>`).join('')||`<li>Luzo <small>${_('the computer')}</small></li>`}</ul>${on===q?`<i>${_('Now playing')}</i>`:''}</div>`).join('')}</div>`;
const halves=n=>[0,1].map(q=>range(n).filter(i=>i%2===q));
const langs=()=>`<div class="lang" role="group" aria-label="Sprache / Language">${['de','en'].map(l=>`<button class="btn" data-a="lang" data-v="${l}" aria-pressed="${lang()===l}">${LN[l]}</button>`).join('')}</div>`;
const list=(act,S,ids,on=[])=>`<div class="names">${ids.map(i=>`<button class="btn ${on.includes(i)?'picked':''}" data-a="${act}" data-v="${i}" aria-pressed="${on.includes(i)}">${esc(S.p[i])}</button>`).join('')}</div>`;
const wait=(S,a)=>{const w=range(S.p.length).filter(i=>a[i]==null&&!(S.skip??[]).includes(i));return `<p class="wait">${_`Waiting for ${w.map(i=>esc(S.p[i])).join(', ')}`}</p>`};
const send=(act,label,id,ph,k)=>`<div class="send"><input id="${id}" data-k="${k}" maxlength="80" autocomplete="off" enterkeyhint="send" aria-label="${ph}" placeholder="${ph}"><button class="btn go" data-a="${act}" data-in="${id}">${label}</button></div>`;
const plain=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ß/g,'ss').replace(/^(der|die|das|ein|eine|einen|the|a|an)\s+/,'').replace(/[^a-z0-9]/g,'');
const pull=(S,id,n)=>{S.deck??={};let q=S.deck[id];if(!q?.length||q.some(x=>x>=n))q=shuffle(range(n));const x=q.pop();S.deck[id]=q;return x};
const PTS=S=>board(S.sc,S.p);

const ON={
cards:{min:2,max:4,opts:{z:['Cards in each stock pile',[[10,'10'],[20,'20'],[30,'30']]]},
  start(S,o){S.c=luziGame.deal(S.p.length-1,o.z);S.step='play'}},
dog:{min:2,max:4,opts:{t:['Teams',[['vs','Against each other'],['co','Together']]]},
  start(S,o){const q=S.p.slice(),C=['Luza','Luzo','Luzette'].filter(n=>!q.includes(n));let a=q;
    if(q.length===2)a=o.t==='co'?[q[0],C[0],q[1],C[1]]:[q[0],q[1],C[0],C[1]];if(q.length===3)a=[...q,C[0]];
    S.p=a;S.d=Dog.newDog(a,a.map(n=>q.includes(n)?0:1));S.step='play'},
  view:(S,me)=>Dog.view(S.d,me,esc)+(S.d.over>=0?B('start',_('Play again'),'go')+B('lobby',_('Back to the room')):''),
  on:Object.fromEntries(['dc','dg','dv','dm','dto'].map(k=>[k,(S,me,v)=>Dog.on[k](S.d,me,v)])),
  tick(S){if(!Dog.waits(S.d))return;const t=S.d.tick;return[1100,s=>s.d.tick===t?Dog.bot(s.d):false]}},
codes:{min:2,max:12,
  start(S){S.n=(S.n??-1)+1;S.co=S.p.length<4;
    const seen=new Set,ids=shuffle(range(172)).filter(i=>{const k=['de','en'].map(l=>l+LZ.word(i,l));if(k.some(x=>seen.has(x)))return false;k.forEach(x=>seen.add(x));return true}).slice(0,25);
    S.c=Codes.make(ids,S.co);S.step='play'},
  team:(S,i)=>S.co?0:i%2,
  chief(S,t){const m=range(S.p.length).filter(i=>S.co||i%2===t);return m[S.n%m.length]},
  view(S,me){const c=S.c,G=ON.codes,t=G.team(S,me),ch=G.chief(S,c.turn),boss=me===G.chief(S,0)||(!S.co&&me===G.chief(S,1)),T=['Team Lu',S.co?'Team Zi (Luzo)':'Team Zi'],my=me>=0&&t===c.turn;
    const m=S.co?[range(S.p.length),[]]:halves(S.p.length),head=(me<0?'':`<p class="youare t${t}">${boss?_`You are in ${T[t].split(' (')[0]} and give the clues`:_`You are in ${T[t].split(' (')[0]} and guess`}</p>`)
      +teamBox(T,m,S.p,me,q=>_`${c.k.filter((k,i)=>k==='ab'[q]&&!c.o[i]).length} words left`,(i,q)=>i===G.chief(S,q)?_('gives clues'):'',c.over==null?c.turn:null);
    let h;
    if(c.over!=null)h=`<h2 class="big">${me>=0&&c.over===t?_('Your team wins!'):_`${T[c.over]} wins`}</h2>${c.boo?`<p>${_('Somebody found the Boo!')}</p>`:''}${B('start',_('Play again'),'go')}${B('lobby',_('Back to the room'))}`;
    else if(c.left==null)h=me===ch?`<p>${_('You give the clue: one word, and how many cards it fits.')}</p><input id="clueW" data-k="c${S.n}" maxlength="24" autocomplete="off" placeholder="${_('Your clue')}" aria-label="${_('Your clue')}">${mixed()?`<label class="trl" for="clueX">${_`For the others in ${other()==='de'?_('German'):_('English')}:`}<input id="clueX" data-k="x${S.n}" maxlength="24" autocomplete="off" placeholder="…"></label>`:''}${warn?`<p class="note" role="alert">${warn}</p>`:''}${Codes.numbers()}`:`<p class="wait">${_`${esc(S.p[ch])} is thinking of a clue.`}</p>`;
    else h=`<h2>${tx(c.clue[0])} ${c.clue[1]}</h2><p>${my&&!boss?_`Tap the words you mean. Up to ${c.left} more.`:_`${T[c.turn]} is guessing.`}</p>${my&&!boss&&c.g?B('pass',_('End turn')):''}`;
    return head+h+Codes.view(c,boss,my&&!boss&&c.left!=null,esc)+(boss?`<p>${_('You see the colours. Don’t let your face show anything.')}</p>`:'')},
  // checks the clue in both languages before it goes out
  pre:{async clue(n,S){const w=$('clueW')?.value.trim()||'',X=$('clueX');if(!w)return{n:+n,c:null};
    const bad=(t,l)=>!/^[\p{L}\p{N}’'-]+$/u.test(t)?_('The clue has to be exactly one word.'):(x=>x?_`Not allowed: ${esc(x)} is still on the table.`:'')(Codes.clash(S.c,t,l));
    if(warn=bad(w,lang()))return null;let x=null;
    if(X){if(!X.value.trim())X.value=await Tr(w,lang())||'';x=X.value.trim();
      if(!x&&asked!==w){asked=w;warn=_`No translation found. Type it into the ${other()==='de'?_('German'):_('English')} field, or tap the number again to send it as it is.`;return null}
      if(x&&(x=x.replace(/^(to|the|a) /i,''),warn=bad(x,other())))return null}
    return{n:+n,c:{t:w,l:lang(),x:x||null}}}},
  on:{clue(S,me,v){return me===ON.codes.chief(S,S.c.turn)?Codes.clue(S.c,v.n,v.c):false},
    tap(S,me,v){return ON.codes.team(S,me)===S.c.turn&&me!==ON.codes.chief(S,S.c.turn)?Codes.tap(S.c,+v):false},pass(S,me){return ON.codes.team(S,me)===S.c.turn?Codes.pass(S.c):false}}},
draw:{min:2,max:10,opts:{t:['Seconds',[[80,'80'],[60,'60'],[120,'120']]],r:['Rounds',[[2,'2'],[1,'1'],[3,'3']]]},
  // numbers of the words that can be drawn, and other spellings that count
  ids:LZ.DRAW,
  also:{'Hairdryer':'Haartrockner,Fön,Haarföhn','Crab':'Krabbe','Pancakes':'pancake,Omelette,Palatschinken','Bagpipes':'bagpipe','Rollercoaster':'roller coaster','Lawnmower':'lawn mower','Jellyfish':'Medusa','Umbrella':'Schirm,parasol','Turtle':'tortoise','Toothbrush':'Zahnbürsteli','Suitcase':'case','Spaghetti':'pasta,Teigwaren,noodles,Nudeln','Octopus':'Tintenfisch,Krake,squid','Shark':'Haifisch','Gift':'present,Päckli,Päckchen','Boat':'ship,Schiff,Segelboot,sailboat','Phone':'telephone,Handy,mobile,cellphone,smartphone','Clock':'watch,Wecker,Armbanduhr','Fire':'flame,Flamme','Ghost':'Geist','Magician':'wizard,Magier','Chain':'necklace,Halskette','Train':'Eisenbahn,locomotive,Lokomotive','Snow':'snowflake,Schneeflocke','Planet':'Saturn','Castle':'Burg','Hedgehog':'Igeli','Glass':'cup,Becher','Ball':'Fussball,football','Bread':'loaf','Newspaper':'paper','Camera':'Fotoapparat','Rocket':'spaceship','Crown':'Königskrone','Wheel':'Reifen,tyre,tire','Leaf':'Laubblatt','Scale':'scales','Sunglasses':'Brille,glasses','Eye':'eyes,Augen','Sushi':'Maki','Coffee':'Kafi','Bus':'coach','Forest':'woods,wood,Bäume'},
  right(id,g){const p=plain(g);return[LZ.word(id,'de'),LZ.word(id,'en'),...(ON.draw.also[LZ.word(id,'en')]||'').split(',')].filter(Boolean).some(w=>plain(w)===p||plain(w)+'s'===p||plain(w)===p+'s')},
  start(S){S.sc=S.p.map(()=>0);S.i=-1;ON.draw.turn(S)},
  turn(S){S.i++;if(S.i>=S.p.length*S.o.r){S.step='end';return}const W=ON.draw.ids;S.pick=range(3).map(()=>W[pull(S,'draw',W.length)]);S.ink=[];S.chat=[];S.hit=[];S.word=null;S.step='pick'},
  // what your last guess was worth
  mark(S,me){const k=S.hit.indexOf(me),l=S.chat.filter(c=>c[0]===me).pop();
    if(k>=0)return `<p class="mark yes" role="status"><b>${_('Right!')}</b> ${_`+${k?2:3} points for you`}</p>`;
    return S.step==='sum'?`<p class="mark no" role="status"><b>${l?_('Not guessed this time'):_('No guess from you')}</b></p>`:l?`<p class="mark no" role="status"><b>${_`“${esc(l[1])}” is wrong.`}</b> ${_('Try again!')}</p>`:''},
  view(S,me){const a=S.i%S.p.length,I=me===a,len=S.word==null?0:LZ.word(S.word).length;
    if(S.step==='pick')return `<p>${_`Round ${(S.i/S.p.length|0)+1} of ${S.o.r}`}</p>`+(I?`<h2>${_('You draw. Choose a word:')}</h2>${S.pick.map((w,i)=>B('take',LZ.word(w),'go',i)).join('')}`:`<h2 class="big">${_`${esc(S.p[a])} chooses a word`}</h2>`)+PTS(S);
    if(S.step==='draw')return `<div class="clock small" id="clock" role="timer"></div>${I?`<h2>${esc(LZ.word(S.word))}</h2>`:`<h2>${S.hit.includes(me)?esc(LZ.word(S.word)):[...LZ.word(S.word)].map(c=>c===' '?'&nbsp;':c==='-'?'-':'_').join(' ')}</h2>${S.hit.includes(me)?'':`<p>${_`${len} letters`}</p>`}`}${I||me<0?'':ON.draw.mark(S,me)}<div id="pad"></div>${I||me<0||S.hit.includes(me)?'':send('guess',_('Guess'),'gs',_('What is it?'),'g'+S.i)}<ul class="chat">${S.chat.slice(-6).reverse().map(([i,t])=>`<li><b>${esc(S.p[i])}</b> ${t===1?_('got it!'):esc(t)}</li>`).join('')}</ul>`;
    if(S.step==='sum')return `<p>${_('The word was')}</p><h2 class="big">${esc(LZ.word(S.word))}</h2>${me<0?'':I?`<p class="mark ${S.hit.length?'yes':'no'}"><b>${S.hit.length?_('Your drawing was guessed!'):_('Nobody guessed it')}</b></p>`:ON.draw.mark(S,me)}<div id="pad"></div><ul class="chat">${range(S.p.length).filter(i=>i!==a).map(i=>`<li><b>${esc(S.p[i])}</b> ${S.hit.includes(i)?_('guessed right'):_('did not guess it')}</li>`).join('')}</ul>${PTS(S)}${B('next',_('Next'),'go')}`;
    return `<p>${_('The best Luzi artist')}</p><h2 class="big">${best(S.sc,S.p)}</h2>${PTS(S)}${B('start',_('Play again'),'go')}${B('lobby',_('Back to the room'))}`},
  after(S,me){if(!$('pad'))return;const I=S.step==='draw'&&me===S.i%S.p.length,t=S.i,go=f=>Room.act(d=>d.S?.i===t&&d.S.step==='draw'?f(d.S):false);
    Pad.mount($('pad'),S.ink.slice(),I,{stroke:s=>go(S=>{S.ink.push(s)}),undo:()=>go(S=>{S.ink.pop()}),clear:()=>go(S=>{S.ink=[]}),live:p=>Room.send({...p,i:t})})},
  on:{take(S,me,v){if(S.step!=='pick'||me!==S.i%S.p.length)return false;S.word=S.pick[+v];S.until=Room.now()+S.o.t*1000;S.step='draw'},
    guess(S,me,v){v=v?.trim();const a=S.i%S.p.length;if(S.step!=='draw'||!v||me<0||me===a||S.hit.includes(me))return false;
      if(ON.draw.right(S.word,v)){S.chat.push([me,1]);S.sc[me]+=S.hit.length?2:3;S.sc[a]+=S.hit.length?1:2;S.hit.push(me);if(S.hit.length===S.p.length-1)S.step='sum'}else S.chat.push([me,v.slice(0,40)]);S.chat=S.chat.slice(-12)},
    next(S){if(S.step!=='sum')return false;ON.draw.turn(S)}},
  tick(S){if(S.step!=='draw')return;const i=S.i;return[S.until-Room.now()+rnd(400),s=>{if(s.i!==i||s.step!=='draw'||Room.now()<s.until)return false;s.step='sum'}]}},
imp:{min:3,max:12,opts:{n:['Impostors',[[1,'1'],[2,'2']]]},
  start(S){S.sc??=S.p.map(()=>0);S.w=pull(S,'imp',72);const n=S.p.length<5?1:S.o.n;S.bad=shuffle(range(S.p.length)).slice(0,n);S.first=rnd(S.p.length);S.votes=S.p.map(()=>null);S.step='talk'},
  view(S,me){const bad=S.bad.includes(me),word=LZ.word(S.w),cat=Object.keys(dat().words)[S.w/12|0];
    if(S.step==='talk')return `<p>${_`Category: ${cat}`}</p>${me<0?'':B('peek',peek?(bad?_('You are the impostor Luzi'):word):_('Show my word'),'secret')}<h2>${_`${esc(S.p[S.first])} starts`}</h2><p>${_('Go round twice. Everyone says one word that fits, without giving too much away. Then vote here:')}</p>${me<0?'':list('vote',S,range(S.p.length).filter(i=>i!==me),[S.votes[me]])}${wait(S,S.votes)}`;
    return `<p>${S.caught?_('Caught!'):_('Got away!')}</p><h2 class="big">${S.bad.map(i=>esc(S.p[i])).join(' & ')}</h2><p>${_`The word was <strong>${word}</strong>.`}</p><p>${S.votes.map((v,i)=>`${esc(S.p[i])} → ${esc(S.p[v])}`).join('<br>')}</p>${PTS(S)}${B('start',_('Next round'),'go')}${B('lobby',_('Back to the room'))}`},
  on:{vote(S,me,v){if(S.step!=='talk'||me<0)return false;S.votes[me]=+v;if(S.votes.some(x=>x==null))return;const c=S.p.map((_,i)=>S.votes.filter(x=>x===i).length),m=Math.max(...c),t=c.map((x,i)=>x===m?i:-1).filter(i=>i>=0);
    S.caught=t.length===1&&S.bad.includes(t[0]);S.p.forEach((_,i)=>{if(S.bad.includes(i)!==S.caught)S.sc[i]+=S.caught?1:2});S.step='end'}}},
know:{min:2,max:12,opts:{r:['Turns as Luzi',[[1,'1×'],[2,'2×'],[3,'3×']]]},
  start(S){S.sc=S.p.map(()=>0);S.i=-1;ON.know.turn(S)},
  turn(S){S.i++;if(S.i>=S.p.length*S.o.r){S.step='end';return}S.q=pull(S,'know',dat().know.length);S.a=S.p.map(()=>null);S.ok=[];S.step='write'},
  view(S,me){const a=S.i%S.p.length,n=esc(S.p[a]),I=me===a,q=()=>`<h2>${esc(dat().know[S.q]).replace('{n}',()=>n)}</h2>`;
    if(S.step==='write')return `<p>${I?_('You are Luzi. Answer honestly.'):_`${n} is Luzi. What do you think?`}</p>${q()}${me<0?'':S.a[me]==null?send('say',_('Send'),'an',_('Your answer'),'k'+S.i+'-'+S.q):`<p class="note">${tx(S.a[me])}</p>`}${I&&S.a.every(x=>x==null)?B('swap',_('Another question')):''}${wait(S,S.a)}`;
    if(S.step==='mark')return q()+`<p>${_`Luzi (${n}) says`}</p><h2 class="big">${tx(S.a[a])}</h2><div class="ans">${range(S.p.length).filter(i=>i!==a).map(i=>`<button class="btn ${S.ok.includes(i)?'picked':''}" ${I?`data-a="ok" data-v="${i}"`:'disabled'} aria-pressed="${S.ok.includes(i)}"><b>${esc(S.p[i])}</b> ${tx(S.a[i])}</button>`).join('')}</div>${I?`<p>${_('Tap the answers that count as right.')}</p>${B('next',_('Next Luzi'),'go')}`:`<p class="wait">${_`${n} decides what counts.`}</p>`}${PTS(S)}`;
    return `<p>${_('Knows Luzi best')}</p><h2 class="big">${best(S.sc,S.p)}</h2>${PTS(S)}${B('start',_('Play again'),'go')}${B('lobby',_('Back to the room'))}`},
  pre:{async say(v){v=v?.trim();return v?both(v):null}},
  on:{say(S,me,v){if(S.step!=='write'||me<0||!v)return false;S.a[me]=v;if(S.a.every(x=>x!=null))S.step='mark'},swap(S){if(S.a.some(x=>x!=null))return false;S.q=pull(S,'know',dat().know.length)},
    ok(S,me,v){if(me!==S.i%S.p.length)return false;v=+v;S.ok=S.ok.includes(v)?S.ok.filter(x=>x!==v):[...S.ok,v]},next(S,me){if(S.step!=='mark'||me!==S.i%S.p.length)return false;S.ok.forEach(i=>S.sc[i]++);ON.know.turn(S)}}},
act:{min:2,max:14,opts:{m:['How',[['act','Act it out'],['say','Explain it']]],t:['Seconds',[[60,'60'],[45,'45'],[90,'90']]],r:['Rounds',[[2,'2'],[3,'3'],[5,'5']]]},
  start(S){S.T=S.p.length<4?1:2;S.sc=Array(S.T).fill(0);S.i=0;S.step='ready'},
  who(S){const t=S.i%S.T,m=range(S.p.length).filter(i=>i%S.T===t);return[t,m[(S.i/S.T|0)%m.length]]},
  names:S=>S.T===1?['Team Luzi']:['Team Lu','Team Zi'],
  word(S){if(Math.random()<.09){S.word='★';return}S.word=172+pull(S,'act',64)},
  view(S,me){const[t,a]=ON.act.who(S),N=ON.act.names(S),I=me===a,n=S.T*S.o.r*(S.T===1?S.p.length:1),pts=(S.got||[]).reduce((q,x)=>q+x[1],0),mem=S.T===2?teamBox(N,halves(S.p.length),S.p,me,null,null,S.step==='end'?null:t):'';
    if(S.step==='ready')return `<p>${_`Turn ${S.i+1} of ${n}`}</p><h2 class="big">${I?_('It’s your turn'):_`${esc(S.p[a])}, get ready`}</h2><p>${S.o.m==='act'?_('Act without speaking or making sounds.'):_('Explain without saying any part of the word.')}</p>${I?B('go',_`Start ${S.o.t} seconds`,'go'):''}${mem}${board(S.sc,N)}`;
    if(S.step==='run')return `<div class="clock" id="clock" role="timer"></div><p>${_`${N[t]}: ${pts} points`}</p>${I?`<h2 class="big">${S.word==='★'?_('Luzi bonus! Strike Luzi’s pose with the peace sign'):LZ.word(S.word)}</h2><div class="two">${B('skip',_('Skip'))}${B('yes',_('Guessed'),'go')}</div>`:`<h2 class="big">${t===me%S.T?_`Guess what ${esc(S.p[a])} means!`:_`${esc(S.p[a])} is on`}</h2>`}`;
    if(S.step==='sum')return `<p>${_`Time’s up, ${N[t]}!`}</p><h2 class="big">${_`Points: ${pts}`}</h2><p>${S.got.map(x=>x[0]==='★'?'Luzi':LZ.word(x[0])).join(', ')||_('No words this time. Luzi feels for you.')}</p>${board(S.sc,N)}${B('next',_('Next'),'go')}`;
    return `<h2 class="big">${best(S.sc,N)}</h2>${board(S.sc,N)}${B('start',_('Play again'),'go')}${B('lobby',_('Back to the room'))}`},
  on:{go(S,me){if(S.step!=='ready'||me!==ON.act.who(S)[1])return false;S.got=[];ON.act.word(S);S.until=Room.now()+S.o.t*1000;S.step='run'},skip(S){if(S.step!=='run')return false;ON.act.word(S)},yes(S){if(S.step!=='run')return false;S.got.push(S.word==='★'?['★',2]:[S.word,1]);ON.act.word(S)},
    next(S){if(S.step!=='sum')return false;S.i++;S.step=S.i>=S.T*S.o.r*(S.T===1?S.p.length:1)?'end':'ready'}},
  tick(S){if(S.step!=='run')return;const i=S.i;return[S.until-Room.now()+rnd(400),s=>{if(s.i!==i||s.step!=='run'||Room.now()<s.until)return false;s.sc[ON.act.who(s)[0]]+=s.got.reduce((q,x)=>q+x[1],0);s.step='sum'}]}},
fact:{min:2,max:14,opts:{r:['Questions',[[10,'10'],[5,'5'],[20,'20']]]},
  start(S){S.sc=S.p.map(()=>0);S.i=-1;ON.fact.turn(S)},
  turn(S){S.i++;if(S.i>=S.o.r){S.step='end';return}S.f=pull(S,'fact',dat().facts.length);S.a=S.p.map(()=>null);S.step='ask'},
  view(S,me){const f=dat().facts[S.f];
    if(S.step==='ask')return `<p>${_`Question ${S.i+1} of ${S.o.r}`}</p><h2 class="big">${f[1]}</h2>${me<0?'':`<div class="two">${B('say',_('Fact'),S.a[me]===1?'picked':S.a[me]==null?'go':'','1')}${B('say',_('Luzi fib'),S.a[me]===0?'picked':S.a[me]==null?'go':'','0')}</div>`}${wait(S,S.a)}`;
    if(S.step==='told')return `<h2 class="big">${f[0]?_('It’s a fact'):_('Luzi made it up')}</h2><p>${f[1]}</p><p><strong>${f[2]}</strong></p><p>${_('Right:')} ${S.a.map((x,i)=>x===f[0]?esc(S.p[i]):'').filter(Boolean).join(', ')||'–'}</p>${PTS(S)}${B('next',_('Next'),'go')}`;
    return `<p>${_('Can’t be fooled by Luzi')}</p><h2 class="big">${best(S.sc,S.p)}</h2>${PTS(S)}${B('start',_('Play again'),'go')}${B('lobby',_('Back to the room'))}`},
  on:{say(S,me,v){if(S.step!=='ask'||me<0)return false;S.a[me]=+v;if(S.a.every(x=>x!=null)){S.a.forEach((x,i)=>{if(x===dat().facts[S.f][0])S.sc[i]++});S.step='told'}},next(S){if(S.step!=='told')return false;ON.fact.turn(S)}}},
det:{min:2,max:14,
  start(S){S.i=S.i==null?0:(S.i+1)%S.p.length;S.step='list'},
  view(S,me){const I=me===S.i,n=esc(S.p[S.i]),c=dat().cases[S.c];
    if(S.step==='list')return I?`<h2>${_('You are Detective Luzi. Pick a case:')}</h2><div class="names">${dat().cases.map((x,i)=>B('case',x[0],'',i)).join('')}</div>`:`<h2 class="big">${_`${n} is Detective Luzi`}</h2><p class="wait">${_('and is picking a case.')}</p>`;
    return `<h2>${c[0]}</h2><p class="story">${c[1]}</p>${S.step==='told'||I?`<p class="note"><b>${_('Solution')}</b><br>${c[3]}</p>`:`<p>${_`Ask ${n} questions. Only yes, no or doesn’t matter are allowed as answers.`}</p>`}${S.h?`<p class="note"><b>${_('Hint')}</b><br>${c[2]}</p>`:''}${S.step==='told'?B('start',_('Next detective'),'go')+B('lobby',_('Back to the room')):I?`<p>${_('Only you see the solution.')}</p>${S.h?'':B('hint',_('Give the others the hint'))}${B('solved',_('Case solved'),'go')}`:''}`},
  on:{case(S,me,v){if(me!==S.i)return false;S.c=+v;S.h=false;S.step='case'},hint(S,me){if(me!==S.i)return false;S.h=true},solved(S,me){if(me!==S.i)return false;S.step='told'}}}
};

// ---------- pages ----------
const SITE=Share.site;
function begin(d){const g=ON[d.g],o={};for(const[k,[,l]]of Object.entries(g.opts||{}))o[k]=d.o[d.g]?.[k]??l[0][0];const old=d.S&&d.S.g===d.g&&d.g!=='dog'&&d.S.p.join()===d.p.join()?d.S:{};d.S={...old,z:2,g:d.g,p:d.p.slice(),o};g.start(d.S,o)}
function entry(){
  $('oname').textContent=_('Game room');
  if(!Room.enabled)return st.innerHTML=Luzi.pic('plain')+`<h2>${_('Rooms are almost ready')}</h2><p>${_('Playing on several phones works on the website as soon as the room service is switched on.')}</p><p><a href="${SITE}">${SITE.slice(8)}</a></p>`;
  const h=(location.hash.match(/^#([A-Za-z]{4})$/)||[])[1]||'';
  st.innerHTML=Luzi.pic('plain')+`${langs()}<p>${_('Everyone uses their own phone. One person opens a room, the others join with the code.')} ${_('Each of you can play in your own language.')}</p><label for="me">${_('Your name')}</label><input id="me" maxlength="12" autocomplete="nickname" value="${esc(name)}">${h?'':B('create',_`Open a room for ${esc(nameOf(GAMES[pick]))}`,'go')}<h2>${h?_('You have been invited'):_('Or join a room')}</h2><label for="code">${_('Room code')}</label><input id="code" class="codein" maxlength="4" autocomplete="off" autocapitalize="characters" value="${h.toUpperCase()}" placeholder="LUZI">${B('join',_('Join'),h?'go':'')}<p id="oerr" role="alert">${err}</p>`;
}
function lobby(R){
  const g=ON[R.g],n=R.p.length,big=n>g.max;
  st.innerHTML=`<p>${_('Room code')}</p><h2 class="big roomcode">${Room.code}</h2><p>${_('Send this link to everyone who wants to play:')}</p><div class="sharebox">${Share.box()}</div><h2>${_`In the room: ${n}`}</h2><p>${R.p.map(n=>`${esc(n)} <small>${LN[R.pl?.[n]]||''}</small>`).join(', ')}</p><p>${_('Your language:')}</p>${langs()}${/^(codes|act)$/.test(R.g)&&n>=g.min&&!big?(n<4?`<p>${R.g==='codes'?_('You all play as one team against Luzo, the computer.'):_('You all play as one team.')}</p>`:`<h2>${_('Teams')}</h2>${teamBox(['Team Lu','Team Zi'],halves(n),R.p,R.p.indexOf(name))}`):''}${mixed()?`<p><small>${_('You play in two languages. Typed clues and answers are translated with Wiktionary and MyMemory.')}</small></p>`:''}<label for="gsel">${_('Game')}</label><select id="gsel">${Object.keys(ON).map(k=>`<option value="${k}" ${k===R.g?'selected':''}>${esc(nameOf(GAMES[k]))}</option>`).join('')}</select>${Object.entries(g.opts||{}).map(([k,[t,l]])=>`<fieldset><legend>${_(t)}</legend><div class="seg">${l.map(([v,x])=>`<label><input type="radio" name="r${k}" id="r${k}${v}" data-o="${k}" value="${v}" ${(R.o[R.g]?.[k]??l[0][0])===v?'checked':''}><span>${/\d/.test(x)?x:_(x)}</span></label>`).join('')}</div></fieldset>`).join('')}${n<g.min?`<p class="wait">${_`This game needs ${g.min} players or more.`}</p>`:big?`<p class="wait">${_`This game is for ${g.max} players at most.`}</p>`:B('start',_('Start the game'),'go')}<ol class="steps">${rules(R.g)}</ol>`;
}
function render(){
  clearTimeout(timer);clearInterval(clock);if($('online').hidden&&$('game').hidden)return;
  const R=Room.data;$('onet').hidden=!down;
  if(!Room.code){entry();return}
  const S=R.S,g=GAMES[R.g];$('online').style.cssText=`background:${g.col};color:${g.ink||'#34102a'}`;$('oname').textContent=nameOf(g);
  const cards=S&&S.g==='cards';$('online').hidden=!!cards;$('game').hidden=!cards;
  if(S&&S.z!==2){Room.act(d=>d.S&&d.S.z!==2?void(d.S=null):false);return}
  if(!S){luziGame.off();return lobby(R)}
  const me=S.p.indexOf(name);
  if(cards){if(me<0){$('online').hidden=false;$('game').hidden=true;st.innerHTML=`<h2>${_('A round is running. You join in the next one.')}</h2>`;return}
    return luziGame.remote(S.c,me,S.p,m=>Room.act(d=>d.S?.c&&d.S.c.turn===me&&luziGame.apply(d.S.c,m.s,m.t)?undefined:false),()=>Room.act(d=>{d.S=null}))}
  luziGame.off();const G=ON[S.g];
  if(!Pad.busy){
    const old=[...st.querySelectorAll('input[id]')].map(e=>[e.id,e.dataset.k,e.value,document.activeElement===e]);
    st.innerHTML=(me<0?`<p class="note">${_('A round is running. You join in the next one.')}</p>`:'')+G.view(S,me)+`<div class="foot">${langs()}</div>`;
    for(const[i,k,v,f]of old){const e=$(i);if(e&&k&&e.dataset.k===k){e.value=v;if(f)e.focus({preventScroll:true})}}
    G.after?.(S,me);
  }
  if($('clock')){const c=()=>{if($('clock'))$('clock').textContent=Math.max(0,Math.ceil((S.until-Room.now())/1000))};c();clock=setInterval(c,250)}
  const t=G.tick?.(S,me);if(t)timer=setTimeout(()=>Room.act(d=>d.S&&d.S.g===S.g?t[1](d.S):false).then(ok=>{if(!ok)render()}),Math.max(t[0],50)+(me>0?me*350:0));
}
let step='';
Room.on=()=>{const R=Room.data,s=(R?.g||'')+(R?.S?.step||'')+(R?.S?.i??'');render();if(s!==step){step=s;peek=false;warn='';if(R?.S?.g!=='dog')scrollTo(0,0)}};
Room.net=ok=>{if(down===ok){down=!ok;$('onet').hidden=ok}};
Room.gone=()=>{err=_('This room no longer exists.');luziGame.off();show()};
Room.live=p=>{const S=Room.data?.S;if(S?.g==='draw'&&S.step==='draw'&&p.i===S.i)Pad.live(p)};
function show(k){if(k)pick=k;['home','start','game','party','express'].forEach(i=>$(i).hidden=true);$('online').hidden=false;$('online').style.cssText='background:#8d3a6b;color:#fff3e6';render();scrollTo(0,0)}
async function enter(f){name=$('me').value.trim().slice(0,12);if(!name){err=_('Please type your name first.');return entry()}if(busy)return;busy=true;err='';keep('luzi-me',name);
  try{await f()}catch{err=_('No connection to the room. Please try again.')}busy=false;render()}
const leave=()=>{Room.leave();try{sessionStorage.removeItem('luzi-room')}catch{}history.replaceState(null,'',location.pathname);luziGame.off();LZ.home()};
st.addEventListener('click',e=>{
  const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a,v=b.dataset.in?$(b.dataset.in).value:b.dataset.v;
  if(a==='create')return enter(async()=>{await Room.create({g:pick,p:[name],pl:{[name]:lang()},o:{},S:null});keepRoom()});
  if(a==='join')return enter(async()=>{const c=$('code').value.trim();if(!/^[a-z]{4}$/i.test(c)||!await Room.join(c)){err=_('There is no room with this code.');return}
    await Room.act(d=>{if(!d.p.includes(name)){if(d.p.length>=14)return false;d.p.push(name)}(d.pl??={})[name]=lang()});keepRoom()});
  if(a==='lang'){const n=$('me')?.value,c=$('code')?.value;luziLang.set(v);if(n!=null&&$('me'))$('me').value=n;if(c&&$('code'))$('code').value=c;return}
  if(a==='peek'){peek=!peek;return render()}
  if(a==='lobby')return Room.act(d=>{d.S=null});
  if(a==='start')return Room.act(d=>{const n=d.p.length,g=ON[d.g];if(n<g.min||n>g.max||(d.S&&!/end|told|play/.test(d.S.step)))return false;begin(d)});
  const S=Room.data?.S,me=S?.p.indexOf(name),go=v=>Room.act(d=>d.S&&me>=0?ON[d.S.g].on[a]?.(d.S,me,v):false).then(ok=>{if(!ok)render()}),pre=S&&ON[S.g].pre?.[a];
  if(!pre){if(b.dataset.in)$(b.dataset.in).value='';return go(v)}
  if(busy)return;busy=true;b.disabled=true;
  pre(v,S).then(v=>{busy=false;b.disabled=false;v?go(v):render()},()=>{busy=false;b.disabled=false});
});
// while a clue is being typed, the other language fills in by itself; it can still be corrected
st.addEventListener('input',e=>{
  if(e.target.id==='clueX'){e.target.dataset.own=1;return}if(e.target.id!=='clueW'||!$('clueX'))return;
  clearTimeout(trT);const w=e.target.value.trim();if(!$('clueX').dataset.own)$('clueX').value='';
  if(w.length>1)trT=setTimeout(()=>Tr(w,lang()).then(x=>{if(x&&$('clueW')?.value.trim()===w&&$('clueX')&&!$('clueX').dataset.own)$('clueX').value=x}),500)});
luziLang.on.push(()=>{if(!Room.enabled)return;if(Room.code&&name)Room.act(d=>{if(d.pl?.[name]===lang())return false;(d.pl??={})[name]=lang()});if(!$('online').hidden)render()});
st.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('.send input'))e.target.nextElementSibling.click();if((e.key==='Enter'||e.key===' ')&&e.target.closest('g[data-a]')){e.preventDefault();e.target.closest('g[data-a]').dispatchEvent(new MouseEvent('click',{bubbles:true}))}});
st.addEventListener('change',e=>{const t=e.target;if(t.id==='gsel')Room.act(d=>{d.g=t.value});if(t.dataset.o)Room.act(d=>{(d.o[d.g]??={})[t.dataset.o]=isNaN(t.value)?t.value:+t.value})});
const keepRoom=()=>{try{sessionStorage.setItem('luzi-room',Room.code)}catch{}history.replaceState(null,'','#'+Room.code)};
$('oleave').onclick=leave;$('orules').onclick=()=>LZ.help(Room.data?.g||pick);
document.documentElement.classList.add('noroom');Room.ready.then(ok=>{if(ok)document.documentElement.classList.remove('noroom')});
$('joinHome').onclick=()=>show();$('roomCards').onclick=()=>show('cards');
window.luziOnline={show,leave,
  // a reload goes straight back into the room; an invitation link opens the join page
  async boot(){let c=null;try{c=sessionStorage.getItem('luzi-room')}catch{}const inv=/^#[A-Za-z]{4}$/.test(location.hash);if(!c&&!inv)return false;if(!await Room.ready){if(inv)show();return inv}
    if(c&&name){try{if(await Room.join(c)&&Room.data.p.includes(name)){show();return true}}catch{}Room.leave()}
    if(/^#[A-Za-z]{4}$/.test(location.hash)){show();return true}return false}};
}
