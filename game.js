const io_=io(),el=i=>document.getElementById(i),send=(e,d={})=>io_.emit(e,d,r=>r&&r.error&&alert(r.error));
let me,room,W=BS.W,arena,gcam,vm,vmS,vmC,key={},st={},pos=[0,0,19],vy=0,yaw=0,pitch=0,team=0,hp=100,slot=0,ammo={},next=0,busy=0,slide=0,fire=false,scope=false,others={},tpl={},last=0,sent=0,kick=0,feed='',AC;
const beep=(f,d,v=.08)=>{AC=AC||new AudioContext();const o=AC.createOscillator(),g=AC.createGain();o.type='sawtooth';o.frequency.value=f;g.gain.setValueAtTime(v,AC.currentTime);g.gain.exponentialRampToValueAtTime(.001,AC.currentTime+d);o.connect(g).connect(AC.destination);o.start();o.stop(AC.currentTime+d)};
const opts=l=>l.map(x=>`<option>${x}</option>`).join(''),maps=['Random Map',...Object.keys(BS.M)];
function menu(){const n=el('net');window.authed=!!me;gate();el('slots').hidden=!!room;
if(!me){el('auth').innerHTML='<input id="u" placeholder="Username"><input id="p" type="password" placeholder="Password (6+)"><button id="in">Sign in</button><button id="up">Register</button>';
for(const[id,register]of[['in',0],['up',1]])el(id).onclick=()=>auth({name:el('u').value,pass:el('p').value,register});return}
if(!room){const num=opts([1,2,3,4,5,6,7]);n.innerHTML=`<b>${me.name}</b><small>${me.coins} Black Coins | ${me.kills} kills | ${me.wins} wins</small><select id="map">${opts(maps)}</select><button id="q">PLAY 4v4</button><hr><input id="rn" placeholder="Room name"><div class="row"><select id="a">${num}</select>vs<select id="b">${num}</select></div><input id="rp" placeholder="Password (optional)"><button id="c">Create room</button><hr><input id="ri" placeholder="Room ID"><button id="j">Join room</button>`;
const base=()=>({w:S.w,skin:S.skin,map:el('map').value});el('q').onclick=()=>send('quick',base());el('c').onclick=()=>send('create',{...base(),name:el('rn').value,a:el('a').value,b:el('b').value,pass:el('rp').value});el('j').onclick=()=>send('join',{...base(),id:el('ri').value,pass:el('rp').value});return}
const list=t=>room.players.filter(p=>p.team==t).map(p=>p.n+(p.n==room.host?' 👑':'')).concat(Array(room.size[t]).fill('+')).slice(0,room.size[t]).join(', ');
n.innerHTML=`<div>${room.name} | ID ${room.id} | ${room.map} | ${room.size.join('v')}${room.locked?' 🔒':''}</div><div>Blue: ${list(0)}</div><div>Red: ${list(1)}</div>`+(room.quick?'<div>Waiting for 8 players…</div>':'<button id="sw">Switch team</button>'+(room.host==me.name?'<button id="go">Start match</button>':''))+'<button id="lv">Leave</button>';
if(el('sw'))el('sw').onclick=()=>send('swap');if(el('go'))el('go').onclick=()=>send('start');el('lv').onclick=()=>{send('leave');room=null;menu()}}
function auth(d){io_.emit('auth',d,r=>{if(r.ok){me=r;try{localStorage.bsu=JSON.stringify({name:r.name,token:r.token})}catch(e){}}else if(!d.token)alert(r.error);menu()})}
io_.on('connect',()=>{try{const s=JSON.parse(localStorage.bsu);auth(s)}catch(e){menu()}});menu();
io_.on('room',r=>{room=r;menu()});
function build(){const m=BS.M[room.map];arena=new THREE.Scene();arena.background=new THREE.Color(m.sky);arena.fog=new THREE.Fog(m.sky,30,75);
arena.add(new THREE.HemisphereLight(0xffffff,0x444444,.8));const s=new THREE.DirectionalLight(0xfff0d0,.9);s.position.set(20,35,10);s.castShadow=true;Object.assign(s.shadow.camera,{left:-30,right:30,top:30,bottom:-30});s.shadow.mapSize.set(2048,2048);arena.add(s);
const add=(w,h,d,x,y,z,c)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color:c,roughness:.8}));b.position.set(x,y,z);b.castShadow=b.receiveShadow=true;arena.add(b)};
add(46,1,46,0,-.5,0,m.floor);for(const k of[-22.5,22.5]){add(46,5,1,0,2.5,k,0x333333);add(1,5,46,k,2.5,0,0x333333)}for(const b of m.boxes)add(b.w,b.h,b.d,b.x,b.h/2,b.z,b.c);
gcam=new THREE.PerspectiveCamera(75,1,.05,200);gcam.rotation.order='YXZ';vmS=new THREE.Scene();vmS.add(new THREE.HemisphereLight(0xffffff,0x555555,1.2));vmC=new THREE.PerspectiveCamera(65,1,.02,10);others={}}
function model(w,skin){const k=w+skin;if(!tpl[k]){const old={...S},ry=rig.rotation.y;rig.rotation.y=0;S.w=[...S.w];const i=BS.SLOTS.findIndex(x=>x.includes(w));S.w[i]=w;S.hand=i;S.skin=skin;skin_();pose();tpl[k]=THREE.SkeletonUtils.clone(rig);char.traverse(o=>{if(o.isMesh)o.material=Array.isArray(o.material)?o.material.map(m=>m.clone()):o.material.clone()});Object.assign(S,old);skin_();pose();rig.rotation.y=ry}return THREE.SkeletonUtils.clone(tpl[k])}
const skin_=()=>skin();
function hands(){vmS.remove(vm);vm=model(S.w[slot],S.skin);vm.traverse(o=>{if(o.isSkinnedMesh)o.visible=/Miliary/.test(o.name);else if(o.isMesh)o.visible=true});vm.scale.setScalar(.01);vm.rotation.y=Math.PI;vmS.add(vm);hud()}
function equip(i){slot=i;busy=performance.now()+250;hands()}
function loadout(){const b=el('load');if(!b.hidden){b.hidden=true;return}if(st.phase!='prep'&&hp>0)return;document.exitPointerLock&&document.exitPointerLock();b.hidden=false;b.innerHTML='';
BS.SLOTS.forEach((l,i)=>{const row=document.createElement('div');b.append(row);for(const w of l){const x=document.createElement('button');x.textContent=(i+1)+'. '+G[w][0];x.className=S.w[i]==w?'on':'';x.onclick=()=>{S.w[i]=w;ammo[w]=W[w].mag;send('loadout',{w:S.w});apply();el('pop').hidden=true;equip(i);b.hidden=true};row.append(x)}})}
function reload(){const w=S.w[slot];if(!W[w].mag||performance.now()<busy)return;busy=performance.now()+W[w].reload;send('reload',{w});beep(180,.2);setTimeout(()=>{ammo[w]=W[w].mag;hud()},W[w].reload)}
function shoot(now){const w=S.w[slot],g=W[w];if(st.phase!='live'||hp<=0||now<next||now<busy)return;if(g.mag&&!ammo[w])return reload();next=now+g.ms;if(g.mag)ammo[w]--;
const d=new THREE.Vector3(0,0,-1).applyEuler(gcam.rotation);send('shoot',{w,dir:d.toArray()});kick=1;pitch+=g.mag?g.dmg*.0002:0;beep(g.mag?90+g.ms/10:400,.12,.15);if(w!='ak'&&w!='mp9')fire=false;hud()}
function hud(){const w=S.w[slot];el('hud').innerHTML=`<b style="color:#6af">Blue ${st.score?st.score[0]:0}</b> | Round ${st.round||1}/4 | ${st.left||0}s ${st.phase=='prep'?'PREPARE (F)':''} | <b style="color:#f66">Red ${st.score?st.score[1]:0}</b><br>You: ${team?'Red':'Blue'} | HP ${Math.max(0,hp|0)} | ${G[w][0]} ${W[w].mag?ammo[w]+'/'+W[w].mag:''}<br>${feed}`}
function step(dt){const m=BS.M[room.map];if(hp>0){let f=(key.KeyW?1:0)-(key.KeyS?1:0)+(st.fy||0),r=(key.KeyD?1:0)-(key.KeyA?1:0)+(st.fx||0);const l=Math.max(1,Math.hypot(f,r)),v=(slide>0?11:key.ShiftLeft?7.5:5)*dt/l;slide-=dt;
const nx=pos[0]+(-Math.sin(yaw)*f+Math.cos(yaw)*r)*v,nz=pos[2]+(-Math.cos(yaw)*f-Math.sin(yaw)*r)*v,
free=(x,z)=>Math.abs(x)<21.6&&Math.abs(z)<21.6&&(st.phase!='prep'||Math.abs(z)>16.5)&&!m.boxes.some(b=>pos[1]<b.h-.1&&Math.abs(x-b.x)<b.w/2+.35&&Math.abs(z-b.z)<b.d/2+.35);
if(free(nx,pos[2]))pos[0]=nx;if(free(pos[0],nz))pos[2]=nz;
const ground=Math.max(0,...m.boxes.filter(b=>Math.abs(pos[0]-b.x)<b.w/2+.35&&Math.abs(pos[2]-b.z)<b.d/2+.35&&pos[1]>=b.h-.1).map(b=>b.h));
if(key.Space&&pos[1]<=ground+.01)vy=6.5;vy-=17*dt;pos[1]+=vy*dt;if(pos[1]<ground){pos[1]=ground;vy=0}}
gcam.position.set(pos[0],pos[1]+(slide>0?1.1:1.65),pos[2]);gcam.rotation.set(pitch,yaw,0);const fov=scope&&slot!=2?({orsis:22,ak:42}[S.w[slot]]||52):75;gcam.fov+=(fov-gcam.fov)*.3;gcam.updateProjectionMatrix()}
function loop(t){const dt=Math.min(.05,(t-last)/1000);last=t;step(dt);if(fire)shoot(performance.now());kick*=.8;
if(vm){const bob=(key.KeyW||st.fy)?Math.sin(t/90)*.008:0;vm.position.set(0,-1.48+bob-(performance.now()<busy?.12:0),-.08+kick*.05);const aim=scope&&slot!=2&&hp>0;vm.visible=hp>0&&!aim;el('scope').hidden=!aim;el('x').hidden=aim}
if(t-sent>66){sent=t;send('move',{pos,yaw,w:S.w[slot]})}
const w=innerWidth,h=innerHeight;R.setSize(w,h);gcam.aspect=vmC.aspect=w/h;gcam.updateProjectionMatrix();vmC.updateProjectionMatrix();R.autoClear=true;R.render(arena,gcam);R.autoClear=false;R.clearDepth();R.render(vmS,vmC);R.autoClear=true}
function begin(){build();el('game').hidden=false;el('game').prepend(R.domElement);ammo={};for(const w of S.w)ammo[w]=W[w].mag;slot=0;hands();send('loadout',{w:S.w});R.setAnimationLoop(loop)}
io_.on('spawn',function onSpawn(d){if(!window.idle)return setTimeout(onSpawn,300,d);pos=[...d.pos];team=d.team;yaw=team?Math.PI:0;pitch=0;hp=100;vy=0;for(const w of S.w)ammo[w]=W[w].mag;if(el('game').hidden)begin();hud()});
io_.on('state',s=>{if(!arena||el('game').hidden)return;Object.assign(st,s,{p:0});const seen={};for(const[n,t,p,y,h,w,sk]of s.p){if(n==me.name)continue;seen[n]=1;let o=others[n];if(!o||o.key!=w+sk){if(o)arena.remove(o.g);const g=new THREE.Group(),mdl=model(w,sk);mdl.scale.setScalar(.01);g.add(mdl);
const tag=new THREE.Mesh(new THREE.SphereGeometry(.08),new THREE.MeshBasicMaterial({color:t?0xff3333:0x3388ff}));tag.position.y=2.1;g.add(tag);g.position.set(...p);arena.add(g);o=others[n]={g,key:w+sk}}o.g.visible=h>0;o.g.position.lerp(new THREE.Vector3(...p),.5);o.g.rotation.y=y+Math.PI}
for(const n in others)if(!seen[n]){arena.remove(others[n].g);delete others[n]}hud()});
io_.on('fix',p=>pos=[...p]);io_.on('hp',h=>{hp=h;beep(60,.15);hud()});io_.on('hit',h=>beep(h?900:600,.05));io_.on('kill',k=>{feed=k.a+' eliminated '+k.b;hud()});
io_.on('end',e=>{endGame();
alert(`${e.win<0?'DRAW':e.win==e.team?'VICTORY':'DEFEAT'}${e.custom?' (custom match, no coins)':''}\nScore ${e.score.join(' - ')} | Rounds ${e.rounds.join(' - ')}\nKills ${e.k} Deaths ${e.d} Assists ${e.a}\nCoins +${e.gain} (${e.before} → ${e.coins})`);me.coins=e.coins;me.kills+=e.k;if(e.win==e.team)me.wins++;if(room.quick)room=null;menu()});
const act={KeyF:loadout,KeyR:reload,KeyE:()=>slide=.45,Digit1:()=>equip(0),Digit2:()=>equip(1),Digit3:()=>equip(2)},playing=()=>!el('game').hidden;
addEventListener('keydown',e=>{if(!playing())return;e.stopImmediatePropagation();if(e.code=='Escape'&&!document.pointerLockElement&&performance.now()-paused>300){el('load').hidden=true;el('esc').hidden?pauseMenu():el('esc').hidden=true}if(!el('esc').hidden)return;key[e.code]=1;if(!e.repeat&&act[e.code])act[e.code]()},true);addEventListener('keyup',e=>key[e.code]=0);
const look=(x,y)=>{const s=.0025*(scope?.4:1)*(+(localStorage.sens??50))/50;yaw-=x*s;pitch=Math.max(-1.4,Math.min(1.4,pitch-y*s))};
let touch=null;const gm=el('game');
gm.addEventListener('pointerdown',e=>{if(e.target.tagName=='CANVAS'&&e.pointerType=='touch')touch={id:e.pointerId,x:e.clientX,y:e.clientY}});
addEventListener('pointerup',e=>{if(touch&&touch.id==e.pointerId)touch=null});
addEventListener('pointermove',e=>{if(!playing())return;if(document.pointerLockElement)look(e.movementX,e.movementY);else if(touch&&touch.id==e.pointerId){look((e.clientX-touch.x)*2,(e.clientY-touch.y)*2);touch.x=e.clientX;touch.y=e.clientY}});
gm.oncontextmenu=e=>e.preventDefault();
if('ontouchstart'in window){const pad=el('pad'),k=document.createElement('div');k.id='stick';gm.append(k);
const mv=e=>{const r=k.getBoundingClientRect();st.fx=Math.max(-1,Math.min(1,(e.clientX-r.x-60)/50));st.fy=Math.max(-1,Math.min(1,-(e.clientY-r.y-60)/50))};k.onpointerdown=e=>{k.setPointerCapture(e.pointerId);mv(e)};k.onpointermove=e=>{if(e.buttons)mv(e)};k.onpointerup=k.onpointercancel=()=>st.fx=st.fy=0;
for(const[n,down,up]of[['Fire',()=>fire=true,()=>fire=false],['Jump',()=>key.Space=1,()=>key.Space=0],['Slide',act.KeyE],['Scope',()=>scope=!scope],['Reload',reload],['Swap',()=>equip((slot+1)%3)],['Loadout',loadout]]){const b=document.createElement('button');b.textContent=n;b.onpointerdown=down;if(up)b.onpointerup=b.onpointercancel=up;pad.append(b)}}

let soc={friends:[],reqs:[]},grp={list:[]},mates=[],view='',found=[],lastLook='';
const bt=(a,n,t)=>`<button data-a="${a}" data-n="${n}">${t}</button>`;
function pop(v){view=v;const p=el('pop');p.hidden=!v;if(!v)return;const fr=soc.friends;
p.innerHTML=(v=='friends'?`<b>Add Friend</b><input id="sq" placeholder="Player name">${bt('search','','Search')}`+found.map(n=>fr.some(f=>f.n==n)?`<small>${n}: friend</small>`:bt('friend',n,'Send request to '+n)).join('')+
(soc.reqs.length?'<b>Requests</b>'+soc.reqs.map(n=>bt('yes',n,'Accept '+n)+bt('no',n,'Decline '+n)).join(''):'')+'<b>My friends</b>'+fr.map(f=>`<small>${f.on?'🟢':'⚪'} ${f.n}</small>`+bt('unfriend',f.n,'Remove '+f.n)).join('')
:'<b>Invite your friend</b>'+(fr.map(f=>f.on?bt('invite',f.n,'Invite '+f.n):`<small>⚪ ${f.n} (offline)</small>`).join('')||'<small>Add a friend first.</small>'))+bt('close','','Close')}
el('pop').onclick=e=>{const{a,n}=e.target.dataset;if(!a)return;
if(a=='close')pop('');else if(a=='search')io_.emit('search',{q:el('sq').value},r=>{found=r.list||[];pop('friends');if(!found.length)alert('No player found')});
else if(a=='friend'){send('friend',{name:n});e.target.textContent='Request sent';e.target.disabled=true}
else if(a=='yes'||a=='no')send('answer',{name:n,ok:a=='yes'});else if(a=='unfriend')send('unfriend',{name:n});
else if(a=='invite'){send('invite',{name:n});e.target.textContent='Invite sent'}else if(a=='join'){send('accept',{from:n});pop('')}};
el('bf').onclick=()=>pop('friends');el('lg').onclick=()=>send('unparty');
io_.on('social',d=>{soc=d;el('bf').textContent='Add Friend'+(d.reqs.length?` (${d.reqs.length})`:'');if(view=='friends'||view=='invite')pop(view)});
io_.on('invited',n=>{if(playing())return;view='ask';el('pop').hidden=false;el('pop').innerHTML=`<b>${n} invited you to a group</b>${bt('join',n,'Accept')}${bt('close','','Decline')}`});
function showParty(){if(!window.idle)return setTimeout(showParty,300);mates.forEach(m=>scene.remove(m));mates=[];const box=el('slots');box.innerHTML='';
const others=grp.list.filter(p=>p.n!=grp.you);window.party=others.length;el('lg').hidden=!others.length;size();cam.updateMatrixWorld();
[75,-75,150].forEach((x,i)=>{const p=others[i];if(p){const m=model(p.w[p.hand],p.skin);m.position.x=x;scene.add(m);mates.push(m)}
const v=new THREE.Vector3(x,p?198:105,0).project(cam),t=document.createElement(p?'span':'button');t.textContent=p?p.n:'+';t.style.left=(v.x+1)*innerWidth/2+'px';t.style.top=(1-v.y)*innerHeight/2+'px';if(!p)t.onclick=()=>pop('invite');box.append(t)})}
io_.on('party',d=>{grp=d;showParty()});addEventListener('resize',()=>{if(grp.you)showParty()});
setInterval(()=>{const k=JSON.stringify([S.w,S.skin,S.hand]);if(me&&window.idle&&k!=lastLook){lastLook=k;send('look',{w:S.w,skin:S.skin,hand:S.hand})}},700);
const apply=()=>R.domElement.style.filter=playing()?`brightness(${.5+(+(localStorage.br??50))/100})`:'';
let paused=0;
function pauseMenu(){paused=performance.now();key={};fire=scope=false;st.fx=st.fy=0;const m=el('esc');m.hidden=false;
m.innerHTML='<b>Menu</b><button id="res">Resume</button><button id="lm">Leave match</button><button id="sb">Settings</button><div id="set"></div>';
el('res').onclick=()=>{m.hidden=true;matchMedia('(pointer:fine)').matches&&el('game').requestPointerLock()};
el('lm').onclick=()=>{send('leave');endGame();room=null;menu()};
el('sb').onclick=()=>{el('set').innerHTML=[['br','Brightness'],['sens','Sensitivity']].map(([k,t])=>`<label>${t}: <span>${localStorage[k]??50}</span><input type="range" min="0" max="100" data-k="${k}" value="${localStorage[k]??50}"></label>`).join('')};
m.oninput=e=>{localStorage[e.target.dataset.k]=e.target.value;e.target.previousElementSibling.textContent=e.target.value;apply()}}
function endGame(){R.setAnimationLoop(idle);el('v').appendChild(R.domElement);el('game').hidden=true;el('esc').hidden=el('load').hidden=true;apply();size();document.pointerLockElement&&document.exitPointerLock();fire=scope=false;key={};feed='';st={}}
document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement&&playing()&&el('load').hidden)pauseMenu()});
addEventListener('mousedown',e=>{if(!playing()||!matchMedia('(pointer:fine)').matches||!el('esc').hidden||e.target.closest('button,#load'))return;
if(!document.pointerLockElement)el('game').requestPointerLock();if(e.button==0)fire=true;if(e.button==2)scope=true});
addEventListener('mouseup',e=>{if(e.button==0)fire=false;if(e.button==2)scope=false});
