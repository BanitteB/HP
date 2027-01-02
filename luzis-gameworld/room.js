// Shared game rooms: one JSON document per room, saved with a version number so that two phones never overwrite each other.
{
const test=/^(localhost|127\.)/.test(location.hostname);
const URL=test?'':'https://jcmeyermfogfnlmefvbd.supabase.co',KEY='sb_publishable_knpvVbthGYw-ohWyPBDKLw_ZXnSmFFZ'; // public key by design; the table itself is closed
const clone=o=>JSON.parse(JSON.stringify(o));
let code=null,v=0,data=null,skew=0,saving=0,timer=0,chan=null,client=null,q=Promise.resolve();
async function rpc(name,args){
  const r=await fetch(`${URL}/rest/v1/rpc/${name}`,{method:'POST',headers:{apikey:KEY,'content-type':'application/json'},body:JSON.stringify(args)});
  if(!r.ok)throw Error('server '+r.status);const j=await r.json();if(j.now)skew=j.now-Date.now();return j;
}
function take(d,n){data=d;v=n;Room.on(data)}
async function pull(){
  if(!code||saving)return;const c=code;
  try{const r=await rpc('luzi_get',{p_code:c,p_v:v});if(c!==code||saving)return;Room.net(true);if(r.missing){Room.leave();Room.gone()}else if(r.data&&r.v>v)take(r.data,r.v)}catch{Room.net(false)}
}
function loop(){clearTimeout(timer);if(!code)return;timer=setTimeout(async()=>{await pull();loop()},document.hidden?15000:chan?.ready?4000:1500)}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&code){pull();loop()}});
// quick messages between the phones; without them the room still works, only a little slower
async function connect(){
  if(test)return;
  try{
    if(!window.supabase)await new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js';s.onload=ok;s.onerror=no;document.head.append(s)});
    if(!code)return;
    client??=window.supabase.createClient(URL,KEY,{auth:{persistSession:false}});
    const c=client.channel('luzi-'+code);chan={c,ready:false};
    c.on('broadcast',{event:'v'},m=>{if(m.payload.v>v)pull()}).on('broadcast',{event:'live'},m=>Room.live(m.payload)).subscribe(s=>{if(chan?.c===c)chan.ready=s==='SUBSCRIBED'});
  }catch{chan=null}
}
const tell=(event,payload)=>{if(chan?.ready)chan.c.send({type:'broadcast',event,payload})};
window.Room={
  msg:(n,t,w)=>rpc('luzi_message',{p_name:n,p_text:t,p_page:w}),
  // rooms switch on by themselves once the luzi_* functions exist in the database (see rooms.sql)
  enabled:test,ready:null,
  on(){},gone(){},net(){},live(){},
  get code(){return code},get data(){return data},now:()=>Date.now()+skew,
  async create(d){const r=await rpc('luzi_create',{p_data:d});code=r.code;take(d,r.v);connect();loop();return code},
  async join(c){const r=await rpc('luzi_get',{p_code:c,p_v:0});if(r.missing)return false;code=c.toUpperCase();take(r.data,r.v);connect();loop();return true},
  // fn changes a copy of the newest state, or returns false to change nothing; it runs again if somebody else was faster
  act(fn){return q=q.then(async()=>{
    if(!code)return false;saving++;
    try{for(let i=0;i<8;i++){
      const d=clone(data);if(fn(d)===false)return false;
      Room.on(data=d);
      const r=await rpc('luzi_save',{p_code:code,p_v:v,p_data:d});Room.net(true);if(!code)return false;
      if(r.ok){v=r.v;tell('v',{v});return true}
      if(r.missing){Room.leave();Room.gone();return false}
      data=r.data;v=r.v;
    }Room.on(data);return false}
    catch{Room.net(false);v=0;return false}
    finally{saving--;if(!v)setTimeout(pull,600)}
  })},
  send:p=>tell('live',p),
  leave(){code=null;data=null;v=0;clearTimeout(timer);if(chan&&client)client.removeChannel(chan.c);chan=null}
};
Room.ready=test?Promise.resolve(true):/github\.io$/.test(location.hostname)?(async()=>{for(const ms of[0,1000,3000]){if(ms)await new Promise(r=>setTimeout(r,ms));try{await rpc('luzi_get',{p_code:'AAAA',p_v:0});return Room.enabled=true}catch{}}return false})():Promise.resolve(false);
}
