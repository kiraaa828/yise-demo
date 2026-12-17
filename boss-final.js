/* Phase 4: clean, unarmored sword duel. */
(()=>{
'use strict';
const I=7,F=1.2,AFTER=1.5, LAND_START=2.55, LAND_AT=4.35;
const pace=Object.freeze({quickTell:.34,secondTell:.62,lungeTell:.43,leapTell:.73,guardLife:.62,touchGap:46});
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t,smooth=t=>t*t*(3-2*t),sign=(n,f=1)=>Math.sign(n)||f;
const within=(e,x)=>clamp(x,e.arena.playerMinX+45,e.arena.playerMaxX-45);
function state(f,stage,duration){Object.assign(f,{stage,age:0,duration,progress:0,hit:false});}
function mode(e,mode,stateName){
 Object.assign(e.encounter,{mode,time:0});
 Object.assign(e,{state:stateName,attackKind:null,phaseProgress:0,vx:0,vy:0,stun:0});
}
function begin(e,remnants,hooks,scene){
 const s=e.encounter,src=remnants.find(n=>n.head)??e;
 s.phase='PHASE_4';mode(e,'finalIntro','falling');
 const f=s.finale={move:null,stage:'intro',age:0,duration:I,progress:0,beat:0,order:0,
  originX:src.x,originY:src.y,landingX:within(e,(e.arena.playerMinX+e.arena.playerMaxX)/2),
  facing:e.facing,remnants,landed:false,parry:false,introProgress:0,finishProgress:0,kneelToken:0,
  lastMove:null,guard:0,clash:0,pressure:0,pressureTime:0};
 s.snake=null;s.ward=null;e.x=src.x;e.y=src.y;e.flash=0;
 scene(e,'吞尽万色，终究还是这副漆黑的模样……来吧，做个了断。','boss',I,{kind:'finalIntro',cue:LAND_AT,subtitleAt:LAND_AT,subtitleDuration:7.18,detailAt:2.35,resolveAt:5.95});
 hooks.onFinaleStart?.(e);hooks.onBossPhase?.('FINAL_ENTER');
 return f;
}
function damage(e,attack,hooks,scene){
 const s=e.encounter,f=s.finale;
 if(!f||!['finalDuel','finalKneel'].includes(s.mode))return 0;
 if(s.mode==='finalKneel'){
  if(attack.finishToken!==f.kneelToken||!['light','air','uppercut'].includes(attack.kind))return 0;
  const previous=e.hp;e.hp=0;
  mode(e,'finalFinish','stunned');state(f,'finish',F);f.move=null;f.finishProgress=0;f.parry=false;
  e.projectiles.length=0;
  scene(e,'……我想起来了。','boss',F,{kind:'finalFinish',cue:.04});
  hooks.onBossPhase?.('FINAL_FINISH');return previous;
 }
 if(!['light','uppercut','air','skill','counter'].includes(attack.kind))return 0;
 const previous=e.hp,front=attack.facing===-e.facing,guarding=front&&f.guard>0&&(f.stage==='idle'||(f.stage==='tell'||f.stage==='link')&&f.duration-f.age>.16);
 let dealt=attack.damage;
 // One successful counter opens the exchange; its optional execution should not erase the duel.
 if(attack.kind==='counter')dealt=Math.min(dealt,e.maxHP*GameConfig.bossEncounter.phase4At*.27);
 else if(guarding){dealt*=.42;f.clash=.17;hooks.onBossPhase?.('FINAL_CLASH');}
 else if(f.stage==='rest'){dealt*=f.parry?1.24:1.16;}
 else if(front&&(f.stage==='idle'||f.stage==='tell'||f.stage==='link')&&f.move!=='leap'){
  f.pressure=f.pressureTime>0?f.pressure+1:1;f.pressureTime=.90;
  if(f.pressure>=2){f.guard=pace.guardLife;f.pressure=f.pressureTime=0;}
 }
 if(previous-dealt>0){e.hp=previous-dealt;return previous-e.hp;}
 e.hp=1;e.y=e.arena.ground;
 mode(e,'finalKneel','stunned');state(f,'kneel',0);f.move=null;f.parry=false;f.kneelToken++;
 e.projectiles.length=0;
 hooks.onBossPhase?.('FINAL_KNEEL');return Math.max(0,previous-e.hp);
}
function rest(e,f,duration,parry=false){
 state(f,'rest',duration);f.parry=parry;f.guard=0;f.pressure=f.pressureTime=0;e.state=parry?'stunned':'recovery';
 e.y=e.arena.ground;e.attackKind=null;e.vx=e.vy=0;
}
function interrupt(e){
 const f=e?.encounter?.finale;
 if(e?.encounter.mode!=='finalDuel'||f?.stage!=='active')return false;
 e.projectiles.length=0;rest(e,f,1.15,true);return true;
}
function start(e,p,f,hooks){
 const d=Math.abs(p.x-e.x),lift=e.arena.ground-p.y;
 // Close hits, an overhead bait, and a committed gap-close: no fixed rotation.
 const ranked=lift>68?['leap','slashes','lunge']:d>154?['lunge','leap','slashes']:
  d<111?['slashes','leap','lunge']:['leap','slashes','lunge'];
 f.move=ranked.find(m=>m!==f.lastMove);f.lastMove=f.move;f.order++;f.beat=0;f.parry=false;
 f.originX=e.x;f.originY=e.arena.ground;f.facing=e.facing=sign(p.x-e.x,e.facing);
 const travel=f.move==='lunge'?clamp(d-pace.touchGap,38,285):f.move==='slashes'?clamp(d-58,0,64):0;
 f.landingX=f.move==='leap'?within(e,p.x):within(e,e.x+f.facing*travel);
 if(f.move==='leap')state(f,'rise',.34);
 else state(f,'tell',f.move==='lunge'?pace.lungeTell:pace.quickTell);
 hooks.onBossPhase?.('FINAL_TELL_'+f.move);
}
function sword(e,f,p,receive,left,right,top,bottom,amount,sourceX=e.x){
 if(f.hit||p.x+15<left||p.x-15>right||p.y-60>bottom||p.y<top)return;
 f.hit=true;return receive(amount,f.facing,{kind:'finale-sword',owner:'boss',parryable:true,originX:sourceX});
}
function step(e,dt,p,hooks,receive){
 const s=e.encounter,f=s.finale;if(!f)return;
 const g=e.arena.ground;
 f.age+=dt;f.progress=f.duration>0?clamp(f.age/f.duration,0,1):1;
 const u=f.progress,done=f.age+1e-8>=f.duration;
 if(s.mode==='finalIntro'){
  f.introProgress=u;const fall=clamp((f.age-LAND_START)/(LAND_AT-LAND_START),0,1);
  e.x=mix(f.originX,f.landingX,smooth(fall));e.y=mix(f.originY,g,fall*fall);
  if(!f.landed&&fall>=1-1e-8){f.landed=true;e.state='stunned';hooks.onBossPhase?.('FINAL_LAND');}
  if(done){mode(e,'finalDuel','idle');state(f,'idle',.45);f.remnants=[];}
  return;
 }
 if(s.mode==='finalKneel'||s.mode==='finalWon')return;
 if(s.mode==='finalFinish'){
  f.finishProgress=u;
  if(f.age+1e-8>=F+AFTER){mode(e,'finalWon','dead');state(f,'won',0);hooks.onBossPhase?.('FINAL_WON');}
  return;
 }
 f.guard=Math.max(0,f.guard-dt);f.clash=Math.max(0,f.clash-dt);f.pressureTime=Math.max(0,f.pressureTime-dt);
 e.phaseProgress=u;e.attackKind='final-'+f.move;
 e.state=f.stage==='tell'||f.stage==='link'?'windup':f.stage==='active'?'active':f.stage==='rest'?(f.parry?'stunned':'recovery'):'idle';
 if(f.stage==='idle'){
  e.facing=sign(p.x-e.x,e.facing);const d=Math.abs(p.x-e.x);
  if(d>120)e.x=within(e,e.x+e.facing*Math.min(255*dt,d-120));
  if(done)start(e,p,f,hooks);
  return;
 }
 if(f.stage==='rest'){if(done){state(f,'idle',.22);f.move=null;f.parry=false;}return;}
 if(f.stage==='rise'){
  e.x=mix(f.originX,f.landingX,smooth(u));e.y=g-197*Math.sin(u*Math.PI/2);
  if(done)state(f,'tell',pace.leapTell);return;
 }
 if(f.stage==='tell'){if(done)state(f,'active',f.move==='leap'?.23:f.move==='lunge'?.17:.125);return;}
 if(f.stage==='link'){
  if(done){f.beat=1;state(f,'active',.17);}
  return;
 }
 if(f.stage!=='active')return;
 const old=e.x;
 if(f.move==='slashes'){
  if(!f.beat)e.x=mix(f.originX,f.landingX,1-(1-u)*(1-u));
  const end=e.x+f.facing*(f.beat?150:103),back=e.x-f.facing*16;
  if(u>=(f.beat?.33:.24))sword(e,f,p,receive,Math.min(end,old,back),Math.max(end,old,back),g-(f.beat?115:82),g+3,f.beat?22:14,old);
  if(f.stage!=='active')return;
  if(done){if(f.beat)rest(e,f,.66);else state(f,'link',pace.secondTell);}
 }else if(f.move==='lunge'){
  e.x=mix(f.originX,f.landingX,u);
  const nose=e.x+f.facing*76;
  if(u>=.10)sword(e,f,p,receive,Math.min(nose,e.x,old)-10,Math.max(nose,e.x,old)+10,g-83,g+1,19,old);
  if(f.stage==='active'&&done)rest(e,f,.53);
 }else{
  e.x=f.landingX;e.y=mix(g-197,g,u*u);
  if(u>.60){sword(e,f,p,receive,e.x-59,e.x+59,e.y-70,e.y+16,24);if(f.stage!=='active')return;}
  if(done)rest(e,f,.91);
 }
}
function resize(e,ratio){
 const f=e.encounter.finale;if(!f)return;
 for(const key of ['originX','landingX'])f[key]=within(e,f[key]*ratio);
 for(const n of f.remnants)n.x*=ratio;
}
function view(f){return f?{...f,remnants:f.remnants.map(n=>({...n}))}:null;}
globalThis.PrismFinal={begin,damage,step,interrupt,resize,view};
})();
