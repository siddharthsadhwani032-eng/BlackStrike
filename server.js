const express=require('express'),http=require('http'),fs=require('fs'),crypto=require('crypto'),{Server}=require('socket.io'),BS=require('./maps.js');
const app=express(),srv=http.createServer(app),io=new Server(srv);
const OPEN=/^(index\.html|game\.(js|css)|maps\.js|manifest\.json|(soldier|weapons)\.fbx|\w+_\d\.jpg)$/;
app.get(['/','/:f'],(q,res,next)=>{const f=q.params.f||'index.html';OPEN.test(f)?res.sendFile(__dirname+'/'+f):next()});
const FILE=process.env.DB_FILE||__dirname+'/db.json',db=fs.existsSync(FILE)?JSON.parse(fs.readFileSync(FILE)):{};
const save=()=>fs.writeFileSync(FILE,JSON.stringify(db)),hash=(p,s)=>crypto.scryptSync(p,s,32).toString('hex'),rooms={};
const pub=r=>({id:r.id,name:r.name,map:r.map,size:r.size,quick:r.quick,host:r.host,state:r.state,locked:!!r.pass,players:Object.values(r.p).map(p=>({n:p.n,team:p.team,off:p.off,k:p.k,d:p.d,w:p.w,skin:p.skin}))});
const sync=r=>io.to(r.id).emit('room',pub(r));
const count=(r,t)=>Object.values(r.p).filter(p=>p.team==t).length;
const free=r=>[0,1].filter(t=>count(r,t)<r.size[t]).sort((a,b)=>count(r,a)-count(r,b));
function make(name,size,map,pass,host,quick){const id=crypto.randomBytes(3).toString('hex').toUpperCase(),names=Object.keys(BS.M);
return rooms[id]={id,name,size,map:BS.M[map]?map:names[crypto.randomInt(names.length)],pass,host,quick,p:{},state:'lobby'}}
function spawn(r,p){p.pos=[(Math.random()*8)-4,0,p.team?-19:19];p.hp=100;p.ammo={};for(const w of p.w)p.ammo[w]=BS.W[w].mag;p.t=Date.now();io.to(p.sid).emit('spawn',{pos:p.pos,team:p.team})}
function round(r){r.round++;r.phase='prep';r.end=Date.now()+10000;r.rk=[0,0];Object.values(r.p).forEach(p=>spawn(r,p))}
function start(r){r.state='match';r.round=0;r.score=[0,0];r.wins=[0,0];for(const p of Object.values(r.p))p.k=p.d=p.a=0;round(r);sync(r)}
function finish(r){const win=r.score[0]==r.score[1]?-1:r.score[0]>r.score[1]?0:1;
for(const p of Object.values(r.p)){const u=db[p.n],before=u.coins,gain=r.quick?(p.team==win?100:25)+p.k*10+p.a*5:0;u.coins+=gain;u.kills+=p.k;u.deaths+=p.d;u.matches++;if(p.team==win)u.wins++;
io.to(p.sid).emit('end',{win,team:p.team,score:r.score,rounds:r.wins,k:p.k,d:p.d,a:p.a,gain,before,coins:u.coins,custom:!r.quick})}
save();r.state='lobby';for(const n in r.p)if(r.p[n].off)delete r.p[n];if(r.quick||!Object.keys(r.p).length)delete rooms[r.id];else{if(!r.p[r.host])r.host=Object.keys(r.p)[0];sync(r)}}
function shoot(r,p,{w,dir}){const g=BS.W[w],now=Date.now();if(!g||r.phase!='live'||p.hp<=0||!p.w.includes(w)||!Array.isArray(dir))return;
if(now<(p.next||0))return;p.next=now+g.ms*.85;if(g.mag){if(p.ammo[w]<=0)return;p.ammo[w]--}
const l=Math.hypot(...dir);if(!(l>0))return;const d=dir.map(v=>v/l),o=[p.pos[0],p.pos[1]+1.65,p.pos[2]];
let best=Math.min(g.range,...BS.M[r.map].boxes.map(b=>BS.ray(o,d,b))),hit,head;
for(const e of Object.values(r.p)){if(e.team==p.team||e.hp<=0)continue;const dx=e.pos[0]-o[0],dz=e.pos[2]-o[2],h=d[0]*d[0]+d[2]*d[2];if(h<1e-6)continue;
const t=(dx*d[0]+dz*d[2])/h,y=o[1]+d[1]*t-e.pos[1];if(t>0&&t<best&&Math.hypot(dx-d[0]*t,dz-d[2]*t)<.45&&y>0&&y<1.9){best=t;hit=e;head=y>1.55}}
io.to(r.id).emit('shot',{n:p.n,w});if(!hit)return;hit.hp-=g.dmg*(head?2:1);(hit.by=hit.by||new Set).add(p.n);io.to(p.sid).emit('hit',head);io.to(hit.sid).emit('hp',Math.max(0,hit.hp));
if(hit.hp<=0){p.k++;hit.d++;r.score[p.team]++;r.rk[p.team]++;for(const n of hit.by)if(n!=p.n&&r.p[n])r.p[n].a++;hit.by.clear();hit.back=now+3000;io.to(r.id).emit('kill',{a:p.n,b:hit.n})}}
setInterval(()=>{const now=Date.now();for(const r of Object.values(rooms)){if(r.state!='match')continue;
for(const p of Object.values(r.p))if(p.hp<=0&&p.back<now)spawn(r,p);
if(now>=r.end){if(r.phase=='prep'){r.phase='live';r.end=now+90000}else{if(r.rk[0]!=r.rk[1])r.wins[r.rk[0]>r.rk[1]?0:1]++;if(r.round<4)round(r);else{finish(r);continue}}}
io.to(r.id).emit('state',{phase:r.phase,round:r.round,left:Math.ceil((r.end-now)/1000),score:r.score,p:Object.values(r.p).map(p=>[p.n,p.team,p.pos,p.yaw||0,p.hp,p.cur||p.w[0],p.skin])})}},66);
const clean=w=>BS.SLOTS.map((s,i)=>s.includes(w&&w[i])?w[i]:s[0]);
io.on('connection',s=>{let me,r,hits=0,sec=0;
s.use((_,next)=>{const t=Date.now()/1000|0;if(t!=sec){sec=t;hits=0}if(++hits<90)next()});
const on=(ev,fn)=>s.on(ev,(d,cb)=>{try{const err=fn(d||{});if(typeof cb=='function')cb(err||{})}catch(e){console.error(e)}});
const enter=room=>{r=room;s.join(r.id);sync(r)};
const login=n=>{me=n;const u=db[n];for(const x of Object.values(rooms))if(x.p[n]){x.p[n].sid=s.id;x.p[n].off=false;x.p[n].back=0;enter(x);if(x.state=='match')s.emit('spawn',{pos:x.p[n].pos,team:x.p[n].team})}
return{ok:1,name:n,token:u.token,coins:u.coins,kills:u.kills,wins:u.wins}};
on('auth',({name,pass,register,token})=>{const n=String(name||'');if(!/^\w{3,16}$/.test(n)||['constructor','__proto__'].includes(n))return{error:'Username: 3-16 letters or numbers'};
let u=Object.hasOwn(db,n)&&db[n];if(token)return u&&u.token===token?login(n):{error:'Please log in again'};
if(String(pass||'').length<6)return{error:'Password needs 6+ characters'};
if(register){if(u)return{error:'Username taken'};const salt=crypto.randomBytes(16).toString('hex');u=db[n]={salt,hash:hash(pass,salt),coins:0,kills:0,deaths:0,wins:0,matches:0}}
else if(!u||hash(String(pass),u.salt)!==u.hash)return{error:'Wrong username or password'};
u.token=crypto.randomBytes(24).toString('hex');save();return login(n)});
const player=(d,team)=>({n:me,sid:s.id,team,w:clean(d.w),skin:d.skin&3,k:0,d:0,a:0,hp:100,pos:[0,0,0]});
const leave=()=>{if(!r||!r.p[me])return;if(r.state=='match'){r.p[me].off=true;r.p[me].hp=0;r.p[me].back=Infinity;if(Object.values(r.p).every(p=>p.off))delete rooms[r.id]}
else{delete r.p[me];if(!Object.keys(r.p).length)delete rooms[r.id];else if(r.host==me)r.host=Object.keys(r.p)[0]}sync(r);s.leave(r.id);r=null};
const join=(x,d)=>{if(r)return{error:'Leave your room first'};const t=free(x)[0];if(t===undefined||x.state!='lobby')return{error:'Room is full or already playing'};x.p[me]=player(d,t);enter(x)};
on('quick',d=>{if(!me)return{error:'Log in first'};if(r)return{error:'Leave your room first'};
const x=Object.values(rooms).find(q=>q.quick&&q.state=='lobby'&&free(q).length&&(!BS.M[d.map]||q.map==d.map))||make('Quick match',[4,4],d.map,'',null,true);
const e=join(x,d);if(!free(x).length)start(x);return e});
on('create',d=>{if(!me)return{error:'Log in first'};if(r)return{error:'Leave your room first'};const a=d.a|0,b=d.b|0;if(a<1||b<1||a+b>8)return{error:'Teams need 1+ each, 8 players at most'};
return join(make(String(d.name||me+"'s room").replace(/[<>&]/g,'').slice(0,24),[a,b],d.map,String(d.pass||''),me,false),d)});
on('join',d=>{if(!me)return{error:'Log in first'};const x=rooms[String(d.id).toUpperCase()];if(!x||x.quick)return{error:'Room not found'};if(x.pass&&x.pass!==d.pass)return{error:'Wrong room password'};return join(x,d)});
on('swap',()=>{const p=r&&r.p[me];if(p&&r.state=='lobby'&&!r.quick&&count(r,1-p.team)<r.size[1-p.team]){p.team=1-p.team;sync(r)}});
on('start',()=>{if(!r||r.host!=me||r.state!='lobby')return;if(free(r).length)return{error:'Fill every team slot to start'};start(r)});
on('leave',leave);
on('loadout',d=>{const p=r&&r.p[me];if(p&&(r.phase=='prep'||p.hp<=0)){p.w=clean(d.w);for(const w of p.w)p.ammo[w]=BS.W[w].mag}});
on('move',d=>{const p=r&&r.state=='match'&&r.p[me];if(!p||p.hp<=0||!Array.isArray(d.pos)||!d.pos.every(Number.isFinite))return;
const now=Date.now(),max=14*Math.min(.5,(now-p.t)/1000)+.5;p.t=now;p.yaw=+d.yaw||0;if(p.w.includes(d.w))p.cur=d.w;
if(Math.hypot(d.pos[0]-p.pos[0],d.pos[2]-p.pos[2])>max||d.pos.some(v=>Math.abs(v)>BS.size)||(r.phase=='prep'&&Math.abs(d.pos[2])<16))s.emit('fix',p.pos);else p.pos=d.pos});
on('shoot',d=>{const p=r&&r.state=='match'&&r.p[me];if(p)shoot(r,p,d)});
on('reload',({w})=>{const p=r&&r.p[me],g=BS.W[w];if(p&&p.ammo&&g&&p.w.includes(w)){p.next=Date.now()+g.reload*.85;p.ammo[w]=g.mag}});
s.on('disconnect',leave)});
if(require.main===module)srv.listen(process.env.PORT||3000,()=>console.log('BLACK STRIKE on http://localhost:'+(process.env.PORT||3000)));
