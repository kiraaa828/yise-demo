/* Phase 3: a single, distance-sampled Zuma spiral. No teleports between laps. */
(() => {
'use strict';
const c=()=>GameConfig.bossSnake,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const mix=(a,b,t)=>a+(b-a)*t,smooth=t=>{const q=clamp(t);return q*q*(3-2*q);};
const colors=['red','yellow','blue'];
const count=28,gap=61,rewindPerCore=180,chainRewind=116,terminalTell=1.05;
/* Points follow the drawing clockwise: start upper left, outside to inside. */
const route=[[.015,.04],[.975,.04],[.975,.965],[.03,.965],[.03,.205],[.865,.205],[.865,.79],[.145,.79],[.145,.37],[.745,.37],[.745,.625],[.31,.625],[.31,.49],[.51,.49]];
function track(a){
 const width=Math.min(a.gates[1]-a.gates[0]-64,a.length/1.30*.89),left=(a.length-width)*.5;
 const map=([x,y])=>[left+x*width,a.ground-430+y*403];
 const nodes=route.map(map),samples=[];
 let length=0,last=null;
 function capture(x,y){
  if(last)length+=Math.hypot(x-last.x,y-last.y);
  const q={x,y,d:length};samples.push(q);last=q;
 }
 function along(p,q,r){const d=Math.hypot(q[0]-p[0],q[1]-p[1])||1,t=Math.min(r,d*.38)/d;return [mix(p[0],q[0],t),mix(p[1],q[1],t)];}
 capture(...nodes[0]);
 for(let i=1;i<nodes.length-1;i++){
  const p=nodes[i],radius=i<5?83:i<9?56:36;
  const [ax,ay]=along(p,nodes[i-1],radius),[bx,by]=along(p,nodes[i+1],radius);
  capture(ax,ay);
  for(let n=1;n<=10;n++){const t=n/10,d=1-t;capture(d*d*ax+2*d*t*p[0]+t*t*bx,d*d*ay+2*d*t*p[1]+t*t*by);}
 }
 capture(...nodes.at(-1));
 return {samples,length,width,center:{x:last.x,y:last.y}};
}
function point(rail,dist){
 const ss=rail.samples,d=clamp(dist,0,rail.length);
 let lo=0,hi=ss.length-1;
 while(hi-lo>1){const m=(lo+hi)>>1;if(ss[m].d<=d)lo=m;else hi=m;}
 const p=ss[lo],q=ss[hi],u=clamp((d-p.d)/Math.max(.0001,q.d-p.d));
 return {x:mix(p.x,q.x,u),y:mix(p.y,q.y,u),angle:Math.atan2(q.y-p.y,q.x-p.x)};
}
function minimum(s){return Math.min(s.rail.length*.77,Math.max(78,s.segments.length*gap+20));}
function begin(e){
 const rail=track(e.arena);
 const s={origin:{x:e.x,y:e.y},rail,distance:Math.min(rail.length*.70,Math.max(count*gap+65,rail.length*.417)),
  segments:[],events:[],time:0,intro:0,stage:'advance',nextShot:1.72,shots:0,head:null,contactCooldown:0,
  retreat:0,compactWait:0,stageTime:0,terminalPulse:0,phaseProgress:0,outro:0,breaks:0};
 e.encounter.snake=s;return s;
}
function spawn(s,enemies,id){
 for(let i=0;i<count;i++){
  const armor=i%5===4,ordinal=i-Math.floor(i/5);
  const color=armor?null:colors[Math.floor(ordinal/3)%3];
  const n={kind:'snake-segment',id:id(),armor,color,hp:c().segmentHP,maxHP:c().segmentHP,
   x:s.origin.x,y:s.origin.y,height:44,vx:0,vy:0,stun:0,flash:0,state:'idle',timer:0,yellowMark:0,
   angle:0,arrive:0,chainAt:null,trialUnit:true,available:false,exposed:false,spent:false,offset:(i+1)*gap};
  s.segments.push(n);enemies.push(n);
 }
}
function locate(s,dt=0){
 const p=point(s.rail,s.distance),hot=s.intro===1&&s.stage==='advance';
 const intro=smooth((s.intro-.18)/.67);
 s.head={x:mix(s.origin.x,p.x,intro),y:mix(s.origin.y-72,p.y,intro),angle:p.angle,dangerous:hot,warning:0};
 for(const [i,n] of s.segments.entries()){
  const o=(i+1)*gap;
  if(s.compactWait<=0)n.offset=mix(n.offset,o,1-Math.exp(-dt*11));
  const p=point(s.rail,s.distance-n.offset);
  const t=s.intro===1?1:smooth((s.intro-.19-i*.014)/.41);
  n.arrive=t;n.available=s.intro===1;n.exposed=n.available&&!n.armor;
  n.x=mix(s.head.x,p.x,t);n.y=mix(s.head.y,p.y,t)+n.height*.5;n.angle=p.angle;
 }
 s.phaseProgress=clamp(s.distance/s.rail.length);
}
function clear(e,s,hooks){
 const remains=s.segments.map(n=>({x:n.x,y:n.y-n.height*.5,color:n.color,armor:n.armor,angle:n.angle}));
 if(s.head)remains.unshift({x:s.head.x,y:s.head.y,color:null,armor:true,angle:s.head.angle,head:true});
 for(const n of s.segments){n.hp=0;n.yellowMark=0;n.timer=0;n.available=n.exposed=false;}
 s.segments=[];s.outro=1;e.projectiles.length=0;
 if(globalThis.PrismBoss?.beginFinale(e,remains,hooks))return;
 e.encounter.phase='PHASE_4_PENDING';e.encounter.mode='snakeOutro';e.encounter.time=0;
 hooks.onBossPhase?.('PHASE_4_PENDING');
}
function back(s,amount){
 s.retreat=Math.min(s.rail.length*.36,s.retreat+amount);
 s.stage='rewind';s.stageTime=0;s.compactWait=.09;
}
function interrupt(){return false;} // The spiral no longer has a pounce or a timed exposure state.
function destroy(e,node,hooks={},chain=false){
 const s=e?.encounter?.snake;
 if(!s||e.encounter.mode!=='snake'||node.armor||node.spent||!s.segments.includes(node)||!node.exposed)return 0;
 // Same-color groups can conduct under an armor link; a different color stops the chain.
 const cores=s.segments.filter(n=>!n.armor),index=cores.indexOf(node);
 for(const dir of [-1,1]){
  for(let j=index+dir,n=0;j>=0&&j<cores.length&&cores[j].color===node.color;j+=dir,n++){
   const due=s.time+c().chainDelay+n*c().chainSpacing;
   cores[j].chainAt=Math.min(cores[j].chainAt??Infinity,due);
  }
 }
 const before=node.hp;
 s.events.push({x:node.x,y:node.y-node.height*.5,angle:node.angle,color:node.color,age:0,chain});
 s.segments.splice(s.segments.indexOf(node),1);Object.assign(node,{spent:true,hp:0,timer:0,available:false,exposed:false,yellowMark:0,chainAt:null});
 s.breaks++;back(s,chain?chainRewind:rewindPerCore);
 const gate=e.maxHP*GameConfig.bossEncounter.phase4At,prev=e.hp;
 const dealt=e.maxHP*(c().breakRatio+(chain?c().chainBonus:0));
 e.hp=Math.max(gate,prev-dealt);
 hooks.onSnakeBurst?.(node,prev-e.hp,chain,before);
 if(!chain)hooks.onBossPhase?.('SNAKE_PUSHBACK');
 if(e.hp<=gate+1e-7){e.hp=gate;clear(e,s,hooks);}
 return prev-e.hp;
}
function step(e,dt,p,enemies,id,hooks,receive,boxTest){
 const zone=e.encounter,s=zone.snake??begin(e);
 for(const fx of s.events)fx.age+=dt;s.events=s.events.filter(fx=>fx.age<.80);
 if(zone.mode==='snakeOutro'){s.outro=Math.max(0,s.outro-dt/.67);if(!s.outro)zone.mode='pending';return;}
 if(zone.mode==='pending')return;
 if(zone.mode==='snakeIntro'){
  const film=zone.cutscene?.kind==='snake'?zone.cutscene:null;
  const t=zone.time/(film?.duration??c().introTime);
  s.intro=film?.active?Math.min(.999,clamp(t)):clamp(t+1e-8);
  if(!s.segments.length)spawn(s,enemies,id);
  locate(s);
  if(s.intro===1){zone.mode='snake';zone.phase='PHASE_3';zone.time=0;hooks.onBossPhase?.('PHASE_3');}
  return;
 }
 const old=s.head,lastDistance=s.distance;
 s.time+=dt;s.stageTime+=dt;s.compactWait=Math.max(0,s.compactWait-dt);
 s.contactCooldown=Math.max(0,s.contactCooldown-dt);s.terminalPulse=Math.max(0,s.terminalPulse-dt);
 for(const n of s.segments.slice()){
  if(n.chainAt!==null&&s.time>=n.chainAt)destroy(e,n,hooks,true);
  if(zone.mode!=='snake')return;
 }
 if(s.stage==='center'){
  if(s.stageTime>=terminalTell){
   const center=s.rail.center;
   if(Math.hypot(p.x-center.x,(p.y-33)-center.y)<146)
    receive(18,Math.sign(p.x-center.x)||1,{kind:'snake-center',owner:'boss',parryable:false,originX:center.x});
   s.terminalPulse=.45;back(s,s.rail.length*.24);hooks.onBossPhase?.('SNAKE_CENTER_PULSE');
  }
 }else if(s.retreat>0){
  const delta=Math.min(s.retreat,(440+Math.min(860,s.retreat)*1.1)*dt);
  s.distance=Math.max(minimum(s),s.distance-delta);s.retreat-=delta;
  if(s.retreat<=1e-6||s.distance<=minimum(s)+1e-6){s.retreat=0;s.stage='advance';s.stageTime=0;}
 }else{
  s.distance=Math.min(s.rail.length,s.distance+c().railSpeed*dt);
  if(s.distance>=s.rail.length){s.stage='center';s.stageTime=0;s.nextShot=s.time+1;hooks.onBossPhase?.('SNAKE_CENTER_TELL');}
 }
 locate(s,dt);const h=s.head;e.x=h.x;e.y=h.y;
 if(old&&h.dangerous&&s.distance>lastDistance&&!s.contactCooldown){
  const pad=receive.bluePadding?.()??0;
  if(boxTest(old.x,old.y,h.x,h.y,p.x-37-pad,p.y-73-pad,p.x+37+pad,p.y+13+pad)){
   s.contactCooldown=.80;
   receive(15,Math.sign(h.x-old.x)||1,{kind:'snake-head',owner:'boss',parryable:false,originX:old.x});
  }
 }
 if(s.stage==='advance'&&s.time>=s.nextShot){
  const x=h.x+Math.cos(h.angle)*31,y=h.y+Math.sin(h.angle)*31,aim=Math.atan2(p.y-33-y,p.x-x);
  e.projectiles.push({kind:'orb',color:colors[s.shots++%3],x,y,vx:Math.cos(aim)*335,vy:Math.sin(aim)*335,radius:11,age:0,ttl:2.45,done:false});
  s.nextShot=s.time+Math.max(2.7,c().shotPeriod);
 }
}
function resize(e,ratio){
 const s=e.encounter.snake;if(!s)return;
 const progress=s.distance/s.rail.length;
 s.rail=track(e.arena);s.distance=s.rail.length*progress;s.retreat*=ratio;
 s.origin.x=clamp(s.origin.x*ratio,e.arena.playerMinX,e.arena.playerMaxX);
 for(const fx of s.events)fx.x=clamp(fx.x*ratio,e.arena.gates[0],e.arena.gates[1]);
 locate(s);if(e.encounter.mode==='snake'){e.x=s.head.x;e.y=s.head.y;}
}
function view(s){
 if(!s)return null;
 const {segments,...paint}=s;
 return {...paint,head:s.head&&{...s.head},origin:{...s.origin},segments:segments.map(n=>({...n})),events:s.events.map(f=>({...f}))};
}
globalThis.PrismSnake={step,begin,destroy,resize,view,point,interrupt};
})();