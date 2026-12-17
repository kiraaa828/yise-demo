/* Phase 3 prototype: the Warden uses each pigment in a different fighting stance. */
(()=>{
'use strict';
const styles=['red','yellow','blue'];
const C=()=>GameConfig.bossOverload;
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n)),lerp=(a,b,t)=>a+(b-a)*t;
const sign=(n,f=1)=>Math.sign(n)||f;
const edge=(e,x)=>clamp(x,e.arena.playerMinX+28,e.arena.playerMaxX-28);
function set(e,o,stage,duration,state='idle'){
 Object.assign(o,{stage,age:0,duration,progress:0});
 e.state=state;e.timer=duration;e.phaseProgress=0;
}
function begin(e,scene){
 const z=e.encounter,c=C();
 z.overdrive={color:'red',stage:'intro',age:0,progress:0,order:0,seen:[],cue:false};
 e.y=e.homeY;
 scene(e,'三色未熄。你还挡得住吗？','boss',c.intro,{kind:'overdrive',cue:2.05,detailAt:1.22,resolveAt:c.intro-.78,subtitleAt:2.65});
}
function interrupt(e){
 const o=e?.encounter?.overdrive;
 if(!o||e.encounter.mode!=='overdrive')return false;
 e.projectiles.length=0;e.vx=e.vy=0;
 set(e,o,'rest',Math.max(.86,e.stun),'stunned');
 o.parried=true;
 return true;
}
function aim(o,e,p,range){
 o.originX=e.x;o.facing=e.facing=sign(p.x-e.x,e.facing);
 o.endX=edge(e,e.x+o.facing*range);
 o.locked=true;
}
function prepare(e,o,p,h){
 o.shot=0;o.hit=false;o.locked=false;o.parried=false;
 if(o.color==='red')aim(o,e,p,C().red.range);
 if(o.color==='yellow')aim(o,e,p,C().yellow.range);
 set(e,o,'tell',C()[o.color].tell,'windup');
 h.onBossPhase?.('OVERDRIVE_TELL_'+o.color);
}
function next(e,o,h){
 o.color=styles[++o.order%styles.length];e.encounter.color=o.color;
 o.parried=false;
 set(e,o,'switch',.30);
 h.onBossPhase?.('OVERDRIVE_SWITCH_'+o.color);
}
function fire(e,o,p,h){
 const c=C().blue;
 const angles=o.shot===2?[-.14,.14]:[0];
 const x=e.x+o.facing*36,y=e.y-(o.shot===1?66:86);
 const direct=Math.atan2(p.y-35-y,p.x-x),predicted=Math.atan2(p.y-32-y,p.x+(p.vx??0)*.13-x);
 for(const angle of angles){
  const a=(o.shot===2?predicted:direct)+angle;
  e.projectiles.push({kind:'overdrive-needle',x,y,vx:Math.cos(a)*c.speed,vy:Math.sin(a)*c.speed,
   radius:8,age:0,ttl:1.10,damage:c.damage,move:'overdrive-blue',color:'blue',done:false});
 }
 o.shot++;h.onBossPhase?.('OVERDRIVE_FIRE_blue');
}
function step(e,dt,p,h,receive,box,advance){
 const z=e.encounter,o=z.overdrive,c=C();
 if(z.mode==='overdriveIntro'){
  const f=z.cutscene;
  o.age=f?.time??o.age;o.progress=f?.progress??1;
  o.color=o.age<2.37?'red':o.age<2.76?'yellow':o.age<3.32?'blue':'red';
  e.facing=sign(p.x-e.x,e.facing);e.phaseProgress=clamp((o.age-1.12)/1.1);
  if(!f?.active){z.mode='overdrive';z.time=0;z.color='red';set(e,o,'switch',.38);h.onBossPhase?.('OVERDRIVE_SWITCH_red');}
  return;
 }
 if(e.stun>0&&!o.parried&&o.stage!=='switch')interrupt(e);
 advance(e,dt,p,receive);
 o.age+=dt;o.progress=clamp(o.age/Math.max(.001,o.duration));
 e.phaseProgress=o.progress;e.timer=Math.max(0,o.duration-o.age);
 const dx=p.x-e.x,dist=Math.abs(dx),d=sign(dx,e.facing);
 if(o.stage==='switch'){
  e.facing=d;
  if(o.progress===1){set(e,o,'approach',.95,'walk');o.originX=e.x;
   if(o.color==='blue'){
    const safe=x=>Math.abs(x-p.x);
    const a=edge(e,e.x-d*255),b=edge(e,e.x+d*240);
    o.endX=safe(a)>safe(e.x)+40||safe(a)>=safe(b)?a:b;
   }
  }
  return;
 }
 if(o.stage==='approach'){
  e.facing=d;
  const goal=o.color==='red'?148:o.color==='yellow'?290:395;
  if(o.color==='blue'){
   if(dist<goal)e.x+=sign(o.endX-e.x)*Math.min(Math.abs(o.endX-e.x),480*dt);
   else if(dist>goal+65)e.x=edge(e,e.x+d*Math.min(dist-goal-65,490*dt));
  }else if(dist>goal)e.x=edge(e,e.x+d*Math.min(dist-goal,(o.color==='red'?460:540)*dt));
  const ended=o.color==='blue'?(dist>=goal&&dist<=goal+75)||dist<goal&&Math.abs(o.endX-e.x)<3:dist<=goal+1;
  // The red Warden can keep closing on a runner but never invalidates a warning by tracking it.
  if(ended||o.progress===1)prepare(e,o,p,h);
  return;
 }
 if(o.stage==='tell'){
  if(o.color==='blue')o.facing=e.facing=d;
  if(o.progress===1){o.hit=false;
   const active=o.color==='blue'?c.blue.interval*2+.12:c[o.color].active;
   set(e,o,'attack',active,'active');
   if(o.color!=='blue')h.onBossPhase?.('OVERDRIVE_FIRE_'+o.color);
  }
  return;
 }
 if(o.stage==='attack'){
  if(o.color==='blue'){
   while(o.shot<3&&o.age>=o.shot*c.blue.interval-1e-6)fire(e,o,p,h);
  }else{
   const pad=receive.bluePadding?.()??0,hitY=e.homeY-(o.color==='yellow'?22:42),prevX=e.x;
   if(o.color==='yellow')e.x=lerp(o.originX,o.endX,1-(1-o.progress)**1.52);
   const end=o.color==='red'?o.endX:e.x+o.facing*20;
   if(!o.hit&&box(prevX,hitY,end,hitY,p.x-19-pad,p.y-65-pad,p.x+19+pad,p.y+4+pad)){
    o.hit=true;
    receive(c[o.color].damage,o.facing,{kind:o.color==='red'?'overdrive-red':'overdrive-yellow',
     owner:'boss',originX:o.originX,redBlade:o.color==='red',parryable:o.color==='red'});
    if(o.stage!=='attack')return;
   }
  }
  if(o.progress===1){set(e,o,'rest',c[o.color].rest,'recovery');if(!o.seen.includes(o.color))o.seen.push(o.color);}
  return;
 }
 if(o.stage==='rest'&&o.progress===1&&!e.projectiles.length){e.stun=0;next(e,o,h);}
}
function remnants(e){
 return styles.map((color,i)=>({color,x:e.x+(i-1)*52,y:e.y-95-16*(i%2),angle:(i-1)*.38}));
}
function resize(e,r){
 const o=e.encounter.overdrive;
 if(o)for(const key of ['originX','endX'])if(Number.isFinite(o[key]))o[key]*=r;
}
globalThis.PrismOverload={begin,step,interrupt,remnants,resize};
})();
