/* Color combat prototype. Shared attacks and enemy responses use GameConfig. */
(() => {
'use strict';
const tuning=GameConfig.red,world=GameConfig.world,skillTuning=tuning.skill,enemyTuning=tuning.enemy,feedback=tuning.feedback,hitbox=tuning.hitbox,airTuning=tuning.air,airSkill=tuning.airSkill;
const guardTuning=tuning.guard;
const practiceGuardBuffer=.05; // Seconds before a grounded red light ends, outside Boss mode.
const counterSpec=guardTuning.counter;
const counterPhases=[
 {name:'approach',duration:counterSpec.approach,frame:4},
 {name:'insert',duration:counterSpec.insert,frame:2},
 {name:'hold',duration:counterSpec.hold,frame:2},
 {name:'withdraw',duration:counterSpec.withdraw,frame:5},
 {name:'recovery',duration:counterSpec.recovery,frame:7}
];
const counterDuration=counterPhases.reduce((sum,phase)=>sum+phase.duration,0);
const lightAtlasRow={sweep:0,reverse:1,finisher:2};
const airAttacks=[airTuning.hover,airTuning.cleave,airTuning.roll];
const airFrames={airHover:[0,1,2,6],airCleave:[8,9,10,11],airRoll:[8,1,1,1]};
const yellow=GameConfig.colors.yellow,blue=GameConfig.colors.blue;
const practice=GameConfig.practice,bat=practice.bat;
const yellowFrames={
 yellowSweep:[0,1,2,14,3,3],
 yellowReturn:[4,5,2,6,7,3],
 yellowFinish:[12,8,10,14,15,11],
 yellowWave:[4,5,2,14,3,3],
 yellowCross:[12,1,10,14,15,11]
};
const rollProgress=(a,time)=>Math.max(0,Math.min(1,(time-a.windup)/a.active));
function prepareRoll(action,y){
 action.dropStart=y;
 action.dropDistance=Math.min(action.dropDistance,world.ground-y);
}
function projectileEntry(wave,enemy,travel,padding,halfWidth){
 if(enemy.kind==='boss')halfWidth=Math.max(halfWidth,21);
 if(enemy.kind==='snake-segment')halfWidth=Math.max(halfWidth,32);
 const axes=[
  [wave.x,wave.dx,enemy.x-halfWidth,enemy.x+halfWidth],
  [wave.y,wave.dy,enemy.y-enemy.height-padding,enemy.y+padding]
 ];
 let enter=0,exit=travel;
 for(const [origin,direction,min,max] of axes){
  if(!direction){
   if(origin<min||origin>max)return null;
   continue;
  }
  const a=(min-origin)/direction,b=(max-origin)/direction;
  enter=Math.max(enter,Math.min(a,b));
  exit=Math.min(exit,Math.max(a,b));
  if(enter>exit)return null;
  }
  return enter;
 }
 function waveEntry(wave,enemy,travel){
  const padding=yellow.wave.hitWidth;
  return projectileEntry(wave,enemy,travel,padding,enemy.kind==='bat'?bat.waveHalfWidth:padding);
 }
 function create(motion){
 let redGuardBuffer=0,practiceInvincible=false;
 let enabled=false,sparring=false,hp=tuning.playerHP,invincible=0,hurt=0,action=null,pendingSkill=false,chargeHeld=false,chargeTime=0,pendingReleased=false,queued=false,combo=0,comboTimer=0,skillCooldown=0,hitStop=0,shake=0,serial=0,impacts=[],enemies=[],stats;
 let airStage=0,airLink=0,airLanding=null,airRollTrail=null,airJumpBuffered=false;
 let attackTurn=0,attackTurnTimer=0;
 let guardCooldown=0,counterWindow=0,counterSpan=0,counterTargetId=null,guardImpact=null,counterGuard=0,redHeal=null,blueHeal=null;
 let yellowCombo=0,yellowLink=0,yellowCooldown=0,yellowWaves=[];
 let blueBuffer=0;
 let blueEquipped=false,blueWindow=0,blueCooldown=0,blueGate=0,blueIFrames=0,blueSceneTime=0,blueCharges=0,blueShotCooldown=0,blueEmpty=0,blueWave=null,blueFeathers=[];
 let formation,arena=world;
 const isSegment=e=>e.kind==='snake-segment';
 const pathUnit=e=>['prism-node','prism-crystal','snake-segment'].includes(e.kind);
 const targetable=e=>e.hp>0&&(!e.trialUnit||!isBossCutscene())&&(!isSegment(e)||e.available===true)&&!globalThis.PrismBoss?.protectedBoss(e);
 function reset(playerX=world.startX,live=false,preset='single',bounds=world){
  arena=bounds;
  enabled=true;sparring=live;hp=tuning.playerHP;invincible=0;hurt=0;action=null;cancelPending();
  combo=0;comboTimer=0;skillCooldown=0;yellowCombo=0;yellowLink=0;yellowCooldown=0;yellowWaves=[];
  hitStop=0;shake=0;impacts=[];guardCooldown=0;guardImpact=null;counterGuard=0;redHeal=null;blueHeal=null;resetAirCombo();airLanding=null;airRollTrail=null;
  stats={swings:0,hits:0,damage:0,lastDamage:0,lastCombo:0};
   blueBuffer=0;blueEquipped=false;blueWindow=0;blueCooldown=0;blueGate=0;blueIFrames=0;blueSceneTime=0;blueCharges=0;blueShotCooldown=0;blueEmpty=0;blueWave=null;blueFeathers=[];
  if(preset==='boss'&&globalThis.PrismBoss){
   formation='boss';enemies=[PrismBoss.spawn({id:++serial,playerX,motion,world:arena})];
   // A paused practice mannequin never advances encounter time; do not lock controls with an entrance film.
   if(!live&&enemies[0].encounter)enemies[0].encounter.cutscene=null;
   if(arena.bossStartX!==undefined){enemies[0].x=arena.bossStartX;enemies[0].facing=Math.sign(playerX-arena.bossStartX)||-1;}
   return;
  }
  const lesson=globalThis.PracticeGuide?.roomBy(preset);
  if(lesson){
   formation=lesson.id;enemies=[PracticeGuide.spawn(++serial,lesson)];return;
  }
  formation=preset==='mixed'?'mixed':preset===true||preset==='guards'?'guards':'single';
  const count=formation==='mixed'?practice.mixedGuardCount:formation==='guards'?practice.groupGuardCount:1;
  const bats=formation==='mixed'?practice.bats:[];
  const span=Math.max(world.enemySpawnDistance+(count-1)*practice.guardSpacing,...bats.map(entry=>entry.offset));
  const side=formation!=='single'&&playerX+span>world.playerMaxX?-1:1;
  const guardSpawns=Array.from({length:count},(_,i)=>({offset:world.enemySpawnDistance+i*practice.guardSpacing}));
  enemies=[...guardSpawns,...bats].map(({offset,height:altitude})=>{
   const flying=altitude!==undefined;
   const homeY=world.ground-(altitude??0),maxHP=flying?bat.hp:tuning.enemyHP;
   return {
    id:++serial,kind:flying?'bat':'guard',
    x:Math.max(world.enemyMinX,Math.min(world.playerMaxX,playerX+side*offset)),
    y:homeY,homeY,height:flying?bat.hitHeight:hitbox.enemyHeight,
    hp:maxHP,maxHP,vx:0,vy:0,stun:0,flash:0,state:'idle',timer:0,flightTime:0,flightOffset:0,
    facing:-side,attackHit:false,yellowMark:0
   };
  });
 }
 reset();enabled=false;
 function resizeArena(next,ratio){
  arena=next;
  for(const e of enemies){
   e.x=Math.max(next.enemyMinX,Math.min(next.enemyMaxX,e.x*ratio));
   if(e.kind!=='boss')continue;
   Object.assign(e.arena,next);
   for(const p of e.projectiles)p.x=e.encounter?Math.max(next.gates[0]+p.radius,Math.min(next.gates[1]-p.radius,p.x*ratio)):p.x*ratio;
   if(e.encounter)PrismBoss.resize(e,ratio);
  }
  for(const p of [...yellowWaves,...blueFeathers,...impacts]){
   p.x*=ratio;if(p.aim)p.aim.x*=ratio;if(p.castX!==undefined)p.castX*=ratio;
   if(p.startX!==undefined)p.startX*=ratio;if(p.baseX!==undefined)p.baseX*=ratio;
  }
  if(blueWave)blueWave.x*=ratio;if(guardImpact){guardImpact.x*=ratio;guardImpact.waveX*=ratio;}
  if(action?.targetX!==undefined)action.targetX*=ratio;
  if(action?.kind==='counter'){action.startX*=ratio;action.endX*=ratio;}
 }
 function setEnabled(value){enabled=value;if(!value){blueBuffer=0;cancelPending();action=null;queued=false;airRollTrail=null;}}
 function cancelAirJump(){airJumpBuffered=false;}
 function resetAirCombo(){airStage=0;airLink=0;cancelAirJump();}
 function bufferAirJump(){
  if(action?.kind!=='air'||airStage>=airAttacks.length)return false;
  airJumpBuffered=true;queued=false;
  return true;
 }
 function takeAttackFacing(facing,direction){
  const selected=direction||attackTurn||facing;
  attackTurn=0;attackTurnTimer=0;
  return selected;
 }
 function startAirAttack(player,stage,direction,finishToken){
  const spec=airAttacks[stage-1];
  action={finishToken,kind:'air',combo:0,t:0,facing:takeAttackFacing(player.facing,direction),power:0,...spec,hit:new Set()};
  if(spec===airTuning.roll)prepareRoll(action,player.y);
  airStage=stage;airLink=0;combo=0;comboTimer=0;
  stats.swings++;stats.lastCombo=0;
  return true;
 }
 function attack(player,direction,color='red',manual=true){if(!enabled||hp<=0||airJumpBuffered||isFinale()&&isBossCutscene())return false;if(action){
  if((action.color||'red')!==color)return false;
  if(action.kind==='light'||action.kind==='uppercut'||action.kind==='yellow-light'||action.kind==='yellow-blink'||(action.kind==='air'&&airStage<airAttacks.length&&player.grounded===false)){queued=true;return true;}
  return false;
 }
  const finishToken=manual&&enemies[0]?.encounter?.mode==='finalKneel'?enemies[0].encounter.finale.kneelToken:null;
  if(color==='yellow'){
   yellowCombo=yellowLink>0?yellowCombo%yellow.light.length+1:1;yellowLink=0;
   action={kind:'yellow-light',color,combo:yellowCombo,t:0,facing:takeAttackFacing(player.facing,direction),power:0,...yellow.light[yellowCombo-1],hit:new Set()};
   stats.swings++;stats.lastCombo=yellowCombo;
   return true;
  }
  if(player.grounded===false){
   if(airStage===0)return startAirAttack(player,1,direction,finishToken);
   return airStage<airAttacks.length&&airLink>0?startAirAttack(player,airStage+1,direction,finishToken):false;
  }
  combo=comboTimer>0?combo%3+1:1;comboTimer=0;const spec=tuning.light[combo-1];action={finishToken,kind:'light',combo,t:0,facing:takeAttackFacing(player.facing,direction),power:0,...spec,hit:new Set()};stats.swings++;stats.lastCombo=combo;return true;}
 function uppercut(player,direction){
  if(!enabled||hp<=0||action)return false;
  action={finishToken:enemies[0]?.encounter?.mode==='finalKneel'?enemies[0].encounter.finale.kneelToken:null,kind:'uppercut',combo:0,t:0,facing:takeAttackFacing(player.facing,direction),power:0,airborne:player.grounded===false,...tuning.uppercut,hit:new Set()};
  stats.swings++;
  return true;
 }
 const groundBoss=()=>enemies.find(e=>e.kind==='boss'&&e.hp>0&&['ground','overdrive'].includes(e.encounter?.mode)&&e.y>=arena.ground-2);
 const inFinalDuel=()=>enemies[0]?.encounter?.mode==='finalDuel';
 const groundBossGuard=guardTuning.bossGround,chainGuard=groundBossGuard.chain;
 const chainBeats={
  'chain-run':['cut-one','cut-two','cut-final'],
  'delay-cut':['cut-one','cut-slow','cut-fast']
 };
 // New chains name each distinct swing once. Single heavy blows keep
 // the ordinary ground parry and its existing execution rules.
 for(const [name,spec] of Object.entries(GameConfig.groundCombos)){
  if(spec.marks.length>=3)chainBeats[name]=spec.marks.map(mark=>mark[1]);
 }
 function liveGuardChain(boss=groundBoss()){
  const b=boss?.encounter?.mode==='ground'&&boss.encounter.rhythm;
  return chainBeats[b?.kind]&&b.beat!=='rest'&&!b.interrupted?b:null;
 }
 function beginGuard(player){
  if(isFinale()&&enemies[0]?.encounter?.mode!=='finalDuel')return false;
  if(!enabled||hp<=0||hurt>0||guardCooldown>0||player.grounded!==true)return false;
  const boss=groundBoss(),chain=liveGuardChain(boss);
  if(action){
   // Key repeat is filtered by pressBinding. Keep at most one fresh press on this recovery.
   if(action.nextChain&&action.nextChain===chain&&action.duration-action.t<=chainGuard.inputBuffer+1e-8)action.guardQueued=true;
   if(action.kind!=='light')return false;
   if(formation!=='boss'){
    const elapsed=action.t-action.windup-action.active;
    if(elapsed>=0&&action.recovery-elapsed<=practiceGuardBuffer+1e-8)action.guardQueued=true;
    return false;
   }
   if(!boss&&!inFinalDuel())return false;
   const untilRecovery=action.windup+action.active-action.t;
   if(untilRecovery>1e-7){
    const buffer=chain?chainGuard.inputBuffer:groundBossGuard.recoveryBuffer;
    if(untilRecovery<=buffer)redGuardBuffer=buffer;
    return false;
   }
   // Do not cancel the committed strike; only a grounded red light's recovery may be cancelled.
   queued=false;pendingSkill=false;pendingReleased=false;chargeHeld=false;chargeTime=0;
  }
  redGuardBuffer=0;
  action={kind:'guard',t:0,facing:player.facing,bossGuard:!!boss||isFinale(),
   timedHew:boss?.encounter?.rhythm?.kind==='charged-hew',
   duration:chain?chainGuard.startup+chainGuard.active:isFinale()?.35:boss?groundBossGuard.duration:guardTuning.duration,
   startup:chain?chainGuard.startup:isFinale()||boss?0:guardTuning.startup,chain};
  comboTimer=0;attackTurn=0;attackTurnTimer=0;
  return true;
 }
 function guardStart(){return action?.startup??guardTuning.startup;}
 function guardEnd(){return action?.duration??guardTuning.duration;}
 function finishGuard(missed=true,keepChainProgress=false){
  if(action?.kind!=='guard')return;
  if(action.chain){
   if(missed&&!keepChainProgress)action.chain.redParries=0;
   // Only the quick follow-up is in range of a guard started at recovery end.
   // Buffering through the long heavy tell would force a whiff before the third cut.
   const first=!missed&&action.chain.beat===chainBeats[action.chain.kind][0];
   const nextChain=first&&action.chain.kind==='chain-run'?action.chain:null;
   action={kind:'guard-recovery',t:0,facing:action.facing,nextChain,guardQueued:false,
    duration:missed?chainGuard.missRecovery:first?chainGuard.firstRecovery:chainGuard.successRecovery};
   return;
  }
  guardCooldown=missed?guardTuning.cooldown:guardTuning.successCooldown;
  action=missed?{kind:'guard-recovery',t:0,facing:action.facing}:null;
 }
 function openCounter(id,span){counterTargetId=id;counterWindow=counterSpan=span;}
 function clearCounter(){counterWindow=counterSpan=0;counterTargetId=null;}
 function clearGuardInput(){
  redGuardBuffer=0;
  if(action?.nextChain)action.nextChain=null;
  if(action?.guardQueued)action.guardQueued=false;
 }
 function counterProtected(){return counterGuard>0||action?.kind==='counter';}
 function clearGuard(keepChainProgress=false){
  const chain=liveGuardChain();
  if(chain&&!keepChainProgress)chain.redParries=0;
  clearGuardInput();
  finishGuard(true,keepChainProgress);
  const target=enemies.find(e=>e.id===counterTargetId);
  if(!keepChainProgress||!target?.encounter?.rhythm?.parryBroken)clearCounter();
 }
 function counterAttack(player){
  if(!enabled||hp<=0||counterWindow<=0||action?.kind==='counter')return false;
  const target=enemies.find(enemy=>enemy.id===counterTargetId&&targetable(enemy)&&enemy.y===world.ground);
  if(!target)return false;
  const dx=target.x-player.x;
  const facing=Math.sign(dx)||player.facing;
  const direction=dx===0?0:facing;
  const endX=Math.max(arena.playerMinX,Math.min(arena.playerMaxX,target.x-direction*Math.min(Math.abs(dx),counterSpec.gap)));
  if(action?.kind==='guard')finishGuard(false);
  pendingSkill=false;chargeHeld=false;pendingReleased=false;queued=false;chargeTime=0;
  clearCounter();
  target.vx=0;
  target.stun=target.encounter?.rhythm?.parryBroken?counterDuration:Math.max(target.stun,counterDuration);
  action={kind:'counter',t:0,stage:0,targetId:target.id,targetX:target.x,facing,startX:player.x,endX,startY:player.y,endY:target.y,combo:0,power:0,color:'red',...counterSpec,hit:new Set()};
  comboTimer=0;attackTurn=0;attackTurnTimer=0;
  stats.swings++;stats.lastCombo=0;
  return true;
 }
 function yellowLanding(player,enemy){
  const side=player.x<=enemy.x?1:-1;
  if(enemy.stormAnchor)return {x:Math.max(arena.playerMinX,Math.min(arena.playerMaxX,enemy.x)),y:arena.ground,facing:side};
  for(const facing of [side,-side]){
   const x=enemy.x-facing*yellow.blink.gap;
   if(x>=arena.playerMinX&&x<=arena.playerMaxX)return {x,y:enemy.y,facing};
  }
  return null;
 }
 function yellowTarget(player,aim=null,direction=0){
  const anchors=enemies.filter(enemy=>enemy.stormAnchor&&enemy.hp>0&&enemy.yellowMark>0);
  if(anchors.length&&aim){
   const d=e=>Math.hypot(aim.x-e.x,aim.y-(e.y-e.height/2));
   const pointed=anchors.reduce((a,e)=>d(e)<d(a)?e:a);
   if(d(pointed)<110)return pointed.id;
  }
  if(anchors.length&&direction){
   const forward=anchors.filter(e=>(e.x-player.x)*direction>36);
   if(forward.length)return forward.reduce((a,e)=>Math.abs(e.x-player.x)<Math.abs(a.x-player.x)?e:a).id;
  }
  let target=null,closest=Infinity;
  for(const enemy of enemies){
   if(!targetable(enemy)||enemy.yellowMark<=0||!yellowLanding(player,enemy))continue;
   const dx=player.x-enemy.x,dy=player.y-enemy.y;
   const distance=dx*dx+dy*dy;
   if(distance<closest){target=enemy.id;closest=distance;}
  }
  return target;
 }
 function yellowBlink(player,targetId){
  if(!enabled||hp<=0||action)return false;
  const target=enemies.find(enemy=>enemy.id===targetId&&targetable(enemy)&&enemy.yellowMark>0);
  if(!target)return false;
  const landing=yellowLanding(player,target);
  if(!landing)return false;
  target.yellowMark=0;
  Object.assign(player,landing,{grounded:landing.y===world.ground});
  action={kind:'yellow-blink',color:'yellow',combo:0,t:0,targetId,facing:landing.facing,power:0,airborne:!player.grounded,...yellow.blink,hit:new Set()};
  attackTurn=0;attackTurnTimer=0;yellowLink=0;
  stats.swings++;stats.lastCombo=0;
  return true;
 }
 function castYellowWave(player,pointer){
  if(!enabled||hp<=0||action||yellowCooldown>0)return false;
  const y=player.y-yellow.wave.originHeight;
  const dx=pointer?pointer.x-player.x:player.facing,dy=pointer?pointer.y-y:0;
  const length=Math.hypot(dx,dy);
  const directionX=length?dx/length:player.facing,directionY=length?dy/length:0;
  const storm=!!enemies.find(e=>e.stormAnchor&&e.hp>0);
  const reach=storm?Math.max(yellow.wave.distance,arena.length+60):yellow.wave.distance;
  yellowWaves.push({x:player.x,y,dx:directionX,dy:directionY,distance:0,reach,hit:new Set()});
  action={kind:'yellow-wave',color:'yellow',combo:0,t:0,facing:Math.sign(directionX)||player.facing,power:0,airborne:player.grounded===false,...yellow.wave};
  yellowCooldown=yellow.cooldown;
  attackTurn=0;attackTurnTimer=0;yellowLink=0;
  stats.swings++;stats.lastCombo=0;
  return true;
 }
 function updateYellowWaves(dt,player,hooks){
  for(const enemy of enemies)enemy.yellowMark=Math.max(0,enemy.yellowMark-dt);
  for(const wave of yellowWaves){
   const travel=Math.min(dt*yellow.wave.speed,wave.reach-wave.distance);
   for(const enemy of enemies){
    if(!targetable(enemy)||enemy.kind==='prism-crystal'||wave.hit.has(enemy.id))continue;
    const entry=waveEntry(wave,enemy,travel);
    if(entry!==null){
     wave.hit.add(enemy.id);
     if((!isSegment(enemy)||enemy.exposed&&enemy.color==='yellow')&&enemy.kind!=='prism-shield'&&!(enemy.encounter?.ward?.hp>0))enemy.yellowMark=enemy.stormAnchor?GameConfig.bossEncounter.command.yellow.markTime:yellow.wave.markDuration;
     if(enemy.kind==='boss'||enemy.kind==='prism-shield'||isSegment(enemy))hitEnemy(enemy,{kind:'yellow-wave',color:'yellow',combo:0,damage:12,hit:new Set(),contact:{x:wave.x+entry*wave.dx,y:wave.y+entry*wave.dy},facing:Math.sign(wave.dx)||player.facing,knock:0,stun:0,stop:0,shake:0},player,hooks,true);
    }
   }
   wave.x+=wave.dx*travel;wave.y+=wave.dy*travel;wave.distance+=travel;
  }
  yellowWaves=yellowWaves.filter(wave=>wave.distance<wave.reach);
 }
 function airMotion(dt){
  if(action?.kind!=='air'&&!action?.airborne)return null;
  if(action.slash==='airRoll'){
   if(action.t>=action.windup+action.active)return null;
   const p=rollProgress(action,action.t+dt);
   const dropY=action.dropStart+action.dropDistance*p*p;
   return {dropY};
  }
  return {hold:dt};
 }
 function beginCharge(player){if(!enabled||hp<=0||skillCooldown>0)return false;if(action&&action.kind!=='light')return false;chargeHeld=true;chargeTime=0;pendingReleased=false;if(action){pendingSkill=true;return true;}action={kind:'charge',t:0,facing:player.facing,airborne:player.grounded===false};queued=false;comboTimer=0;return true;}
 function aim(direction){
  if(!action)return 0;
  if(direction===-1||direction===1){
   if(action.kind==='charge'||action.kind==='guard')action.facing=direction;
   if(action.kind==='light'||action.kind==='air'||action.kind==='uppercut'||action.kind==='yellow-light'){
    if(action.t<action.windup){
     action.facing=direction;
     attackTurn=0;attackTurnTimer=0;
    }else if(action.slash!=='airRoll'){
     attackTurn=direction;attackTurnTimer=tuning.attackTurnBuffer;
    }
   }
  }
  return action.facing;
 }
 function launchSkill(facing,power,airborne=false){cancelPending();comboTimer=0;skillCooldown=skillTuning.cooldown;action={kind:'dash',t:0,facing,power,airborne};}
 function castBlackDash(player){if(!isFinale()||!enabled||hp<=0||hurt>0||isBossCutscene())return false;
  if(counterWindow>0&&counterAttack(player))return true;
  if(action||skillCooldown>0||enemies[0]?.encounter?.mode!=='finalDuel')return false;
  launchSkill(player.facing,0,player.grounded===false);return true;
 }
 function releaseCharge(){if(pendingSkill){chargeHeld=false;pendingReleased=true;return true;}if(action?.kind!=='charge')return false;launchSkill(action.facing,chargeTime/skillTuning.chargeMax,action.airborne);return true;}
 function cancelPending(keepMarker=false){clearGuardInput();pendingSkill=false;chargeHeld=false;chargeTime=0;pendingReleased=false;queued=false;attackTurn=0;attackTurnTimer=0;cancelAirJump();finishGuard();if(!keepMarker)clearCounter();if(action?.kind==='charge')action=null;}
 function skillSlash(kind,player,{facing,power,airborne}){
  const specTuning=airborne?airSkill:skillTuning,spec=specTuning[kind];
  const rangeScale=1+(specTuning.maxRangeScale-1)*power;
  action={kind:'skill',slash:kind,t:0,facing,combo:0,power,rangeScale,airborne,...spec,range:spec.range*rangeScale,hit:new Set()};
  if(airborne){
   action.downReach*=rangeScale;
   if(kind==='roll'){
    action.backReach*=rangeScale;
    prepareRoll(action,player.y);
   }
  }
  stats.swings++;stats.lastCombo=0;
 }
 function dashDuration(airborne){return airborne?airSkill.dashDuration:motion?.dashDuration??skillTuning.dashDuration;}
 function dashBodyX(player,distance,radius=15,oldY=player.y){
  const dir=Math.sign(distance);if(!dir)return player.x;
  let end=Math.max(arena.playerMinX,Math.min(arena.playerMaxX,player.x+distance));
  if(!enabled)return end;
  const top=Math.min(oldY,player.y)-hitbox.playerTop,bottom=Math.max(oldY,player.y)+3;
  for(const e of enemies){
   // Trial targets and mechanical snake body segments aren't solid combatants.
   if(e.hp<=0||pathUnit(e)||!targetable(e)||top>=e.y||bottom<=e.y-e.height)continue;
   const reach=radius+(e.kind==='boss'?24:e.kind==='prism-shield'?25:16);
   const ahead=(e.x-player.x)*dir;
   if(ahead<0)continue;
   const contact=e.x-dir*reach;
   end=dir>0?Math.min(end,Math.max(player.x,contact)):Math.max(end,Math.min(player.x,contact));
  }
  return end;
 }
 function advance(player,distance,facing,gap){let destination=player.x+facing*distance;for(const e of enemies){const blocks=e.y===world.ground||(player.y>=e.y-e.height&&player.y-hitbox.playerTop<=e.y);if(!pathUnit(e)&&targetable(e)&&blocks&&(e.x-player.x)*facing>=0)destination=facing>0?Math.min(destination,Math.max(player.x,e.x-gap)):Math.max(destination,Math.min(player.x,e.x+gap));}player.x=Math.max(arena.playerMinX,Math.min(arena.playerMaxX,destination));}
 function freeze(dt){if(!enabled||hitStop<=0)return false;hitStop=Math.max(0,hitStop-dt);return true;}
 function receiveHit(damage,direction,player,hooks={},attackerId=null,source=null){
  if(!enabled||hp<=0||isBossCutscene())return false;
  const attacker=enemies.find(enemy=>enemy.id===attackerId);
  const rhythm=chainBeats[source?.move]&&attacker?liveGuardChain(attacker):null;
  const chain=rhythm?.kind===source?.move?rhythm:null;
  const chainBeat=chain?chainBeats[chain.kind].indexOf(source.beat):-1;
  // Legacy red guard protection must not swallow a real beat of this chain.
  if(chainBeat>=0)counterGuard=0;
  const attackerX=source?.originX??attacker?.x??player.x-direction;
  const front=attackerX===player.x?-direction:Math.sign(attackerX-player.x);
   if(source?.kind!=='spectral-floor-beam'&&blueParryPadding()>0){
    blueWindow=0;blueCooldown=0;blueGate=blue.parry.duplicateGate;blueCharges=Math.min(5,blueCharges+1);
    blueIFrames=blue.parry.invulnerability;blueSceneTime=blue.parry.stop+blue.parry.slowTime;
    blueWave={x:player.x,y:player.y-40,age:0,flip:front<0,seed:Math.random()*Math.PI*2,struckIds:[]};
    for(const enemy of enemies){
     const dx=enemy.x-player.x;
     if(pathUnit(enemy)||!targetable(enemy)||Math.abs(dx)>blue.parry.radius||player.y-hitbox.playerBottom<enemy.y-enemy.height||player.y-hitbox.playerTop>enemy.y)continue;
     enemy.vx=(Math.sign(dx)||front||player.facing)*blue.parry.recoil;
     blueWave.struckIds.push(enemy.id);
     enemy.stun=Math.max(enemy.stun,blue.parry.stagger);enemy.timer=enemy.stun;enemy.state='stunned';enemy.attackHit=false;
    }
    if(source?.kind==='projectile')source.onBlocked?.();
    if(chain)chain.redParries=0;
    hooks.onBlueParry?.();return true;
   }
  if(invincible>0||blueIFrames>0||counterProtected()){if(chain)chain.redParries=0;return false;}
  const nearCrossUp=action?.bossGuard&&(source?.redBlade===true||source?.kind==='finale-sword')&&attacker?.kind==='boss'&&
   Math.min(Math.abs(player.x-attacker.x),Math.abs(player.x-attackerX))<=groundBossGuard.crossUp;
  const guardAge=action?.t-(chainBeat>=0||source?.move==='charged-hew'?(source.secondsBeforeStepEnd??0):0);
  if(action?.kind==='guard'&&guardAge+1e-8>=guardStart()&&guardAge<=guardEnd()+1e-8&&player.grounded===true&&(front===action.facing||nearCrossUp)&&!source?.blueOnly&&source?.parryable!==false&&source?.kind!=='ground-wave'&&!(source?.owner==='boss'&&source.kind==='projectile')){
   if(chainBeat>=0&&chain&&attacker?.kind==='boss'){
    // Each real swing is one beat. Dodging or missing a beat cannot advance the chain.
    // Three adjacent blocks also break a longer string on beats 2–4
    // or 3–5. A skipped swing, whiff, timeout or injury breaks the run.
    const stage=chain.redParries>0&&chain.lastBlockedIndex===chainBeat-1?chain.redParries+1:1;
    chain.lastBlockedIndex=chainBeat;
    chain.redParries=stage;
    chain.redParryLeft=chainGuard.streakTimeout;
    clearCounter();
    action.chain=chain;
    finishGuard(false);
    if(stage===3){
     openCounter(attacker.id,chainGuard.executionWindow);
     chain.parryBroken=true;attacker.stun=chainGuard.executionWindow;
     attacker.flash=.18;attacker.vx=0;
    }
    hitStop=Math.max(hitStop,chainGuard.stop[stage-1]);shake=chainGuard.shake[stage-1];
    guardImpact={x:player.x+front*32,y:player.y-52,facing:front,age:0,waveX:player.x,waveY:player.y-25,radius:0,chainBeat:stage};
    hooks.onBlock?.(stage);
    return true;
   }
   const crowd=guardTuning.crowd,origin=player.x;
   const snakeParry=source?.kind==='snake-lunge'&&attacker?.encounter?.mode==='snake'&&
    globalThis.PrismSnake?.interrupt(attacker,hooks);
   if(snakeParry)clearCounter();
   else if(attacker){
    openCounter(attacker.id,guardTuning.counterWindow);
   }
   counterGuard=guardTuning.invulnerability;
   action.chain=null;finishGuard(false);
   for(const enemy of enemies){
    if(pathUnit(enemy)||!targetable(enemy))continue;
    const dx=enemy.x-origin;
    if(enemy!==attacker&&(Math.abs(dx)>crowd.radius||player.y-hitbox.playerBottom<enemy.y-enemy.height||player.y-hitbox.playerTop>enemy.y))continue;
    enemy.vx=(Math.sign(dx)||front)*(enemy===attacker?guardTuning.recoil:crowd.recoil);
    enemy.stun=Math.max(enemy.stun,enemy===attacker?guardTuning.parryStagger:crowd.stagger);
    enemy.state='stunned';enemy.timer=enemy.stun;enemy.attackHit=false;
   }
   if(source?.kind==='overdrive-red')globalThis.PrismOverload?.interrupt(attacker);
   if(isFinale()&&attacker?.kind==='boss'&&source?.kind==='finale-sword')globalThis.PrismFinal?.interrupt(attacker);
   hitStop=Math.max(hitStop,guardTuning.stop);shake=guardTuning.shake;
   player.x=Math.max(arena.playerMinX,Math.min(arena.playerMaxX,player.x+direction*guardTuning.push));
   guardImpact={x:player.x+front*32,y:player.y-52,facing:front,age:0,waveX:origin,waveY:player.y-25,radius:crowd.radius};
   hooks.onBlock?.();
   return true;
  }
  if(chain)chain.redParries=0;
  // Practice immunity is last: real red/blue counters still see the incoming contact.
  if(practiceInvincible)return false;
  const streak=liveGuardChain();
  if(streak)streak.redParries=0;
  const broken=enemies.find(e=>e.id===counterTargetId)?.encounter?.rhythm;
  if(broken?.parryBroken){
   broken.redParries=0;broken.parryBroken=false;clearCounter();
  }
  hp=Math.max(0,hp-damage);invincible=tuning.invulnerability;hurt=feedback.hurtDuration;hitStop=Math.max(hitStop,feedback.hurtStop);shake=feedback.hurtShake;
  cancelPending(true);action=null;comboTimer=0;airLink=0;player.x+=direction*feedback.hurtPush;hooks.onHurt?.(damage);if(hp===0)hooks.onDefeat?.();return true;
 }
 function inAttackReach(enemy,attack,player){
  const dx=(enemy.x-player.x)*attack.facing,scale=attack.airborne?1:attack.rangeScale||1;
  const roll=attack.slash==='airRoll',reach=roll?attack.startReachScale+(1-attack.startReachScale)*rollProgress(attack,attack.t):1;
  return dx>=-(attack.backReach??hitbox.backAllowance)*reach&&dx<=attack.range*reach+hitbox.forwardPadding+(enemy.kind==='snake-segment'?12:0)&&
   player.y-hitbox.playerBottom+(attack.downReach||0)*reach>=enemy.y-enemy.height*scale&&player.y-hitbox.playerTop*scale-(attack.upReach||0)<=enemy.y;
 }
 function healCounter(enemy,hooks){
  const before=hp;hp=Math.min(tuning.playerHP,hp+tuning.playerHP/5);
  if(hp>before){redHeal={x:enemy.x,y:enemy.y-enemy.height*.47,age:0};hooks.onRedParryHeal?.(hp-before);}
 }
 function hitEnemy(enemy,attack,player,hooks,projectileHit=false){
   const segment=isSegment(enemy);
  const lockedBlink=segment&&attack.kind==='yellow-blink'&&attack.targetId===enemy.id&&Math.hypot(player.x-enemy.x,player.y-enemy.y)<120;
  if(attack.hit.has(enemy.id)||!targetable(enemy)||(!projectileHit&&!lockedBlink&&!inAttackReach(enemy,attack,player)))return false;
  const dx=(enemy.x-player.x)*attack.facing;
  const roll=attack.slash==='airRoll',vertical=attack.slash==='vertical'||attack.slash==='airCleave';
  const direction=roll&&dx<0?-attack.facing:attack.facing;
  const opening=enemy.id===counterTargetId&&!attack.launchSpeed?counterWindow:0;
  const color=segment?(attack.color??'red'):attack.color;
  if(segment&&(enemy.armor||!enemy.exposed||color!==enemy.color)){
   attack.misses??=new Set();
   if(!attack.misses.has(enemy.id)){
    attack.misses.add(enemy.id);
    const spark={x:attack.contact?.x??enemy.x-direction*12,y:attack.contact?.y??enemy.y-enemy.height/2,damage:0,age:0,kind:'snake-mismatch',metal:!enemy.exposed,facing:direction};
    impacts.push(spark);if(spark.metal&&!attack.snakeClink){attack.snakeClink=true;hooks.onShieldBlock?.(spark);}
   }
   return false;
  }
  const firstHit=attack.hit.size===0;
  attack.hit.add(enemy.id);
  const shield=enemy.kind==='prism-shield',node=enemy.kind==='prism-node',crystal=enemy.kind==='prism-crystal';
  if(crystal&&color!=='blue')return;
  if(shield&&(attack.kind!=='counter'||attack.targetId!==enemy.id)){
   const guard={x:enemy.x-direction*14,y:enemy.y-enemy.height*.52,damage:0,age:0,kind:'shield',guard:true,facing:direction};
   impacts.push(guard);hooks.onShieldBlock?.(guard);return;
  }
  if(node&&(enemy.stormAnchor||attack.kind!=='yellow-blink'||attack.targetId!==enemy.id))return;
  const primaryCounter=attack.kind==='counter'&&enemy.id===attack.targetId;
  const ward=enemy.kind==='boss'&&PrismBoss.wardHit(enemy,attack,hooks,player);
  if(ward){
   impacts.push({x:enemy.x-direction*14,y:enemy.y-enemy.height*.52,damage:ward.amount??0,age:0,kind:ward.blocked?'shield':'boss-ward-hit',guard:!!ward.blocked,facing:direction,color:ward.blocked?'yellow':'red',heavy:ward.broken});
   if(ward.execution){
    const before=hp;hp=Math.min(tuning.playerHP,hp+tuning.playerHP/5);
    if(hp>before){redHeal={x:enemy.x,y:enemy.y-enemy.height*.47,age:0};hooks.onRedParryHeal?.(hp-before);}
   }
   if(ward.broken){hitStop=Math.max(hitStop,.045);shake=Math.max(shake,7);}
   else if(!ward.blocked&&firstHit){hitStop=Math.max(hitStop,ward.flinch?.032:.016);shake=Math.max(shake,ward.flinch?3.8:1.8);}
   if(!ward.blocked&&(firstHit||ward.broken))hooks.onWardContact?.(ward,attack.kind!=='light');
   return !ward.blocked;
  }
  let damage=crystal?Math.min(enemy.hp,attack.damage*(attack.volley?GameConfig.bossEncounter.crystalVolleyScale:1)):primaryCounter&&enemy.kind==='boss'?attack.bossDamage:attack.damage;
  if(segment){
   damage=Math.min(enemy.hp,damage*(attack.volley?GameConfig.bossSnake.blueVolleyScale:1));
   if(damage+1e-8>=enemy.hp){
    stats.hits++;stats.damage+=damage;stats.lastDamage=damage;
    if(firstHit)hitStop=Math.max(hitStop,attack.stop);
    PrismSnake.destroy(enemies.find(e=>e.kind==='boss'),enemy,hooks);
    return true;
   }
   enemy.hp-=damage;
  }else if(enemy.kind==='boss'){
   if(enemy.encounter){
    const modeBefore=enemy.encounter.mode;
    damage=PrismBoss.takeDamage(enemy,{...attack,damage},enemies,hooks);
    if(damage<=0){
     // The 1-HP route can change modes without changing the displayed HP; its counter still landed.
     if(primaryCounter&&modeBefore==='finalDuel'&&enemy.encounter.mode==='finalKneel')healCounter(enemy,hooks);
     return;
    }
    damage=Math.round(damage*100)/100;
    if(globalThis.PrismGroundOne?.knockOff(enemy,attack)){
     hitStop=Math.max(hitStop,.045);shake=Math.max(shake,5);hooks.onBossPhase?.('RHYTHM_platform-drop');
    }
   }else enemy.hp=Math.max(0,enemy.hp-damage);
  }else if(shield||node||primaryCounter){damage=enemy.hp;enemy.hp=0;}
  else enemy.hp=damage+1e-8>=enemy.hp?0:enemy.hp-damage;
  if(crystal&&enemy.hp===0){
   const before=hp;hp=Math.min(tuning.playerHP,hp+tuning.playerHP/5);
   if(hp>before){blueHeal={age:0,amount:hp-before};hooks.onBlueTrialHeal?.(hp-before);}
  }
  enemy.flash=feedback.enemyFlash;
  if(!segment&&(enemy.kind!=='boss'||enemy.hp===0||attack.kind==='counter'&&(!enemy.encounter||enemy.encounter.mode==='ground'))){
   enemy.vx=direction*attack.knock*(crystal?0:1);enemy.stun=Math.max(enemy.stun,attack.stun,opening);
   enemy.state=enemy.hp>0?'stunned':'dead';enemy.timer=enemy.hp>0?enemy.stun:feedback.deathFade;enemy.attackHit=false;
  }
  if(enemy.kind==='boss'&&enemy.hp>0&&(!enemy.encounter||enemy.encounter.mode==='ground'))PrismBoss.noteHit(enemy,attack,player);

  stats.hits++;stats.damage+=damage;stats.lastDamage=damage;
  if(primaryCounter)healCounter(enemy,hooks);
  if(!segment&&attack.launchSpeed&&enemy.kind!=='boss')enemy.vy=Math.min(enemy.vy,-attack.launchSpeed);
  if(enemy.hp<=0)enemy.yellowMark=0;
  if(enemy.id===counterTargetId&&(enemy.hp<=0||attack.launchSpeed))clearCounter();
  const counter=attack.kind==='counter',skill=attack.kind==='skill'||attack.kind==='yellow-blink'||counter;
  const enhanced=attack.kind==='skill'&&attack.airborne,heavy=counter||enhanced||vertical||roll||attack.combo===3||!!attack.launchSpeed;
  if(firstHit){
   hitStop=Math.max(hitStop,attack.stop);
   shake=attack.shake??(vertical?feedback.verticalShake:(attack.combo===3||roll)?feedback.finisherShake:feedback.lightShake);
  }
  const impact={x:enemy.x-direction*feedback.impactX,y:enemy.y-(enemy.kind==='bat'||enemy.kind==='boss'||crystal||segment?enemy.height*.47:feedback.impactHeight),damage,age:0,heavy,skill,facing:direction,combo:attack.combo,slash:attack.slash,power:attack.power,enhanced,color,volley:attack.volley,execution:primaryCounter,executed:primaryCounter&&enemy.kind!=='boss'};
  if(counter&&enemy.id===attack.targetId){
   impact.withdrawal={x:player.x,y:player.y,targetX:enemy.x,startFrame:counterPhases[2].frame,frame:counterPhases[attack.stage].frame,progress:0};
   attack.withdrawal=impact.withdrawal;
  }
  impacts.push(impact);
  hooks.onHit?.(damage,heavy,enhanced,color,impact,{
   id:enemy.id,x:enemy.x,y:enemy.y,hp:enemy.hp,maxHP:enemy.maxHP,
   kind:enemy.kind,lesson:enemy.lesson,height:enemy.height,previousHP:Math.min(enemy.maxHP,enemy.hp+damage)
  },firstHit);return true;}
  function blueValue(key,fallback){return motion?.[key]??fallback;}
  function unequipBlue(){
   if(blueWindow>0)blueCooldown=blueValue('blueECooldown',blue.parry.cooldown);
   blueWindow=0;blueEquipped=false;blueBuffer=0;
  }
  function setBlueEquipped(value){if(value)blueEquipped=true;else unequipBlue();}
  function blueParryPadding(){return blueEquipped&&blueWindow>0&&blueGate<=1e-8?blue.parry.contactPadding:0;}
  function beginBlueParry(){
   const cancellable=action&&['light','uppercut','air','yellow-light','guard-recovery'].includes(action.kind);
   if(!enabled||!blueEquipped||hp<=0||hurt>1e-8||action&&!cancellable||blueWindow>0||blueCooldown>1e-8||blueGate>1e-8)return false;
   if(cancellable){action=null;queued=false;cancelAirJump();cancelPending();}
   blueBuffer=0;blueWindow=blueValue('blueParryWindow',blue.parry.window);return true;
  }
  function pressBlueParry(defer=false){
   if(!defer&&beginBlueParry())return true;
   if(enabled&&hp>0&&blueWindow<=0&&Math.max(blueCooldown,blueGate,hurt)<=blue.parry.inputBuffer+1e-8)blueBuffer=blue.parry.inputBuffer;
   return false;
  }
  function takeBlueBuffer(allowed=true){
   return allowed&&blueBuffer>0&&beginBlueParry();
  }
  function blueTargets(aim){
   const radius=blue.volley.aimRadius;
   const candidates=enemies.filter(e=>targetable(e)&&Math.hypot(e.x-aim.x,e.y-e.height/2-aim.y)<=radius)
    .sort((a,b)=>Math.hypot(a.x-aim.x,a.y-a.height/2-aim.y)-Math.hypot(b.x-aim.x,b.y-b.height/2-aim.y)||a.id-b.id);
   const closest=candidates[0];
   if(closest&&isSegment(closest)&&closest.exposed&&closest.color==='blue'&&Math.hypot(closest.x-aim.x,closest.y-closest.height/2-aim.y)<30)return [closest];
   const matching=candidates.filter(e=>isSegment(e)&&e.exposed&&e.color==='blue');
   return matching.length?matching:candidates;
  }
  function castBlue(player,pointer,volley=false){
   if(!enabled||!blueEquipped||hp<=0||hurt>0||action||blueWindow>0)return false;
   if(volley&&blueCharges===0){blueEmpty=blue.volley.emptyFlash;return false;}
   if(!volley&&blueShotCooldown>0)return false;
   const base=blue.feather,spec=blue.volley,y=player.y-base.originHeight;
   const target=pointer?{x:pointer.x,y:pointer.y}:{x:player.x+player.facing*(base.distance*.75),y};
   const n=Math.hypot(target.x-player.x,target.y-y)||1;
   const ordinal=blueCharges;
   if(volley){
    const count=ordinal*spec.feathersPerCharge,targets=blueTargets(target);
    const damage=blueValue('blueVolleyDamage',spec.damagePerCharge)/spec.feathersPerCharge;
    for(let i=0;i<count;i++){
     const side=i%2?-1:1,rank=Math.floor(i/2)/Math.max(1,Math.ceil(count/2)-1);
     blueFeathers.push({x:player.x,y,volley:true,damage,hit:new Set(),stage:'queued',delay:i*spec.spacing,
      aim:target,targetId:targets.length?targets[i%targets.length].id:null,ordinal:i,
      castX:player.x,castY:player.y,facing:player.facing,side,rank,age:0,dx:0,dy:-1});
    }
    blueCharges=0;
   }else{
    blueFeathers.push({x:player.x,y,dx:((target.x-player.x)||((target.y===y)?player.facing:0))/n,dy:(target.y-y)/n,distance:0,volley:false,damage:blueValue('blueFeatherDamage',base.damage),hit:new Set()});
    blueShotCooldown=blueValue('blueFeatherInterval',base.interval);
   }
   stats.swings++;stats.lastCombo=0;return true;
  }
  function advanceBlueReal(elapsed,physicsDt=elapsed){
   elapsed=Math.max(0,elapsed);
   const hardRemaining=Math.max(0,blueSceneTime-blue.parry.slowTime);
   const hard=Math.min(elapsed,hardRemaining);
   const slow=Math.min(Math.max(0,elapsed-hard),Math.min(blueSceneTime,blue.parry.slowTime));
   blueSceneTime=Math.max(0,blueSceneTime-elapsed);
   blueIFrames=Math.max(0,blueIFrames-elapsed);
   if(blueHeal&&(blueHeal.age+=elapsed)>=.75)blueHeal=null;
   if(blueWindow>0){
    const over=Math.max(0,elapsed-blueWindow);
    blueWindow=Math.max(0,blueWindow-elapsed);
    if(blueWindow===0)blueCooldown=Math.max(0,blueValue('blueECooldown',blue.parry.cooldown)-over);
   }else blueCooldown=Math.max(0,blueCooldown-elapsed);
   blueGate=Math.max(0,blueGate-elapsed);
   if(elapsed>blueBuffer+1e-8)blueBuffer=0;
   else if(blueBuffer>0)blueBuffer=Math.max(1e-10,blueBuffer-elapsed);
   blueShotCooldown=Math.max(0,blueShotCooldown-elapsed);
   blueEmpty=Math.max(0,blueEmpty-elapsed);
   if(blueWave&&(blueWave.age+=elapsed)>=blue.parry.waveLife)blueWave=null;
   const unit=elapsed>0?physicsDt/elapsed:0;
   const heroDt=(elapsed-hard)*unit;
   return {heroDt,slowDt:slow*unit,worldDt:Math.max(0,heroDt-(1-blue.parry.slowScale)*slow*unit)};
  }
  function clearBlueCinematic(){blueSceneTime=0;blueWave=null;}
  function blueDamage(arrow,enemy,player,hooks){
   const spec=arrow.volley?blue.volley:blue.feather;
   arrow.misses??=new Set();
   return hitEnemy(enemy,{kind:'blue-feather',slash:'blue-feather',color:'blue',volley:arrow.volley,combo:0,damage:arrow.damage,
    facing:Math.sign(arrow.dx)||player.facing,hit:arrow.hit,misses:arrow.misses,contact:{x:arrow.x,y:arrow.y},knock:spec.knock,stun:spec.stun,stop:arrow.volley?0:spec.stop,shake:0},player,hooks,true);
  }
  function arrowSweep(arrow,tx,ty,targets,player,hooks){
   const dx=tx-arrow.x,dy=ty-arrow.y,length=Math.hypot(dx,dy);
   if(length<=1e-8)return false;
   arrow.dx=dx/length;arrow.dy=dy/length;
   const width=blue.feather.hitWidth,entries=[];
   for(const enemy of targets){
    if(!targetable(enemy)||arrow.hit.has(enemy.id)||arrow.misses?.has(enemy.id))continue;
    const distance=projectileEntry(arrow,enemy,length,width,width+(enemy.kind==='bat'?11:15));
    if(distance!==null)entries.push({enemy,distance});
   }
   entries.sort((a,b)=>a.distance-b.distance);
   if(entries.length){
    const {enemy,distance}=entries[0];
    arrow.x+=arrow.dx*distance;arrow.y+=arrow.dy*distance;
    blueDamage(arrow,enemy,player,hooks);return true;
   }
   arrow.x=tx;arrow.y=ty;return false;
  }
  function stepVolley(arrow,dt,player,hooks){
   const spec=blue.volley;
   if(arrow.stage==='queued'){
    if(arrow.delay>dt+1e-9){arrow.delay-=dt;return;}
    dt=Math.max(0,dt-arrow.delay);arrow.delay=0;arrow.stage='hover';
    const centerX=blueEquipped?player.x:arrow.castX,centerY=blueEquipped?player.y:arrow.castY;
    arrow.sx=centerX-arrow.facing*10+arrow.side*(9+arrow.rank*12);
    arrow.sy=centerY-42-arrow.rank*12;
    const fanX=-arrow.facing*.55+arrow.side*(.5+arrow.rank*.48);
    const fanY=-.85-arrow.rank*.16,den=Math.hypot(fanX,fanY);
    arrow.outX=fanX/den;arrow.outY=fanY/den;
    arrow.x=arrow.sx;arrow.y=arrow.sy;arrow.dx=arrow.outX;arrow.dy=arrow.outY;
   }
   if(arrow.stage==='hover'){
    const spent=Math.min(dt,Math.max(0,spec.hover-arrow.age));
    arrow.age+=spent;dt-=spent;
    const eased=1-(1-Math.min(1,arrow.age/spec.hover))**2;
    arrow.x=arrow.sx+arrow.outX*(23+arrow.rank*19)*eased;
    arrow.y=arrow.sy+arrow.outY*(23+arrow.rank*19)*eased;
    if(arrow.age+1e-9<spec.hover)return;
    arrow.stage='seek';arrow.age=0;arrow.startX=arrow.x;arrow.startY=arrow.y;
    arrow.ctrlX=arrow.x+arrow.outX*(53+arrow.rank*38);
    arrow.ctrlY=arrow.y+arrow.outY*(53+arrow.rank*38);
   }
   let enemy=enemies.find(e=>e.id===arrow.targetId&&targetable(e));
   if(!enemy&&arrow.targetId!==null){
    const remaining=blueTargets(arrow.aim);
    enemy=remaining.length?remaining[arrow.ordinal%remaining.length]:null;
    arrow.targetId=enemy?.id??null;
   }
   const end=enemy?{x:enemy.x,y:enemy.y-enemy.height/2}:arrow.aim;
   arrow.seekTime??=Math.max(.125,Math.min(.64,(Math.hypot(end.x-arrow.startX,end.y-arrow.startY)+90)/spec.speed));
   while(dt>1e-8){
    const piece=Math.min(dt,1/120);dt-=piece;arrow.age+=piece;
    const progress=Math.min(1,arrow.age/arrow.seekTime)**1.19,left=1-progress;
    const x=left*left*arrow.startX+2*left*progress*arrow.ctrlX+progress*progress*end.x;
    const y=left*left*arrow.startY+2*left*progress*arrow.ctrlY+progress*progress*end.y;
    if(arrowSweep(arrow,x,y,enemy?[enemy]:[],player,hooks)){arrow.done=true;break;}
    if(progress===1){arrow.done=true;break;}
   }
  }
  function stepBlue(dt,player,hooks){
   for(const arrow of blueFeathers){
    if(arrow.volley){stepVolley(arrow,dt,player,hooks);continue;}
    const base=blue.feather;
    const travel=Math.min(dt*blueValue('blueFeatherSpeed',base.speed),base.distance-arrow.distance);
    arrow.done=arrowSweep(arrow,arrow.x+arrow.dx*travel,arrow.y+arrow.dy*travel,enemies,player,hooks);
    arrow.distance+=travel;
    if(arrow.distance>=base.distance||arrow.x<arena.playerMinX-64||arrow.x>arena.playerMaxX+64||arrow.y>world.ground+20)arrow.done=true;
   }
   blueFeathers=blueFeathers.filter(a=>!a.done);
  }
  function updateCounter(a,dt,player,hooks){
  const phase=counterPhases[a.stage];
  const target=enemies.find(enemy=>enemy.id===a.targetId&&enemy.hp>0);
  a.t=Math.min(phase.duration,a.t+dt);
  if(phase.name==='withdraw'&&a.withdrawal)a.withdrawal.progress=a.t/phase.duration;
  if(phase.name==='approach'&&target){
   const p=a.t/phase.duration,ease=1-(1-p)**2;
   player.x=a.startX+(a.endX-a.startX)*ease;
   if(a.startY!==a.endY){player.y=a.startY+(a.endY-a.startY)*ease;player.grounded=p>=1;player.redExecutionDescent=true;}
  }
  if(a.t<phase.duration)return;
  a.t=0;
  if(phase.name==='recovery'){
   action=null;
   return;
  }
  if(phase.name==='approach'&&!target){
   a.stage=counterPhases.length-1;
   return;
  }
  a.stage++;
  if(phase.name==='insert'){
   hitStop=Math.max(hitStop,a.insertStop);shake=a.insertShake;
   hooks.onCounterContact?.(a.targetX);
  }else if(phase.name==='hold'){
   if(target)hitEnemy(target,a,player,hooks,Math.abs(player.x-target.x)<a.range);
   for(const enemy of enemies)if(enemy!==target)hitEnemy(enemy,a,player,hooks);
  }
 }
 function update(dt,player,hooks={},blueRealStepped=false,cinematicDT=dt){if(!enabled)return;if(!blueRealStepped)advanceBlueReal(dt);invincible=Math.max(0,invincible-dt);hurt=Math.max(0,hurt-dt);skillCooldown=Math.max(0,skillCooldown-dt);shake=Math.max(0,shake-dt*feedback.shakeDecay);impacts.forEach(i=>i.age+=dt);impacts=impacts.filter(i=>i.age<feedback.impactDuration);
  if(action?.kind!=='uppercut'){comboTimer=Math.max(0,comboTimer-dt);airLink=Math.max(0,airLink-dt);}
  yellowLink=Math.max(0,yellowLink-dt);yellowCooldown=Math.max(0,yellowCooldown-dt);
  counterWindow=Math.max(0,counterWindow-dt);counterGuard=Math.max(0,counterGuard-dt);
  guardCooldown=Math.max(0,guardCooldown-dt);
  if(redHeal&&(redHeal.age+=dt)>=guardTuning.healLife)redHeal=null;
  if(counterWindow===0)clearCounter();
  else if(!enemies.some(e=>e.id===counterTargetId&&targetable(e)))clearCounter();
  if(guardImpact&&(guardImpact.age+=dt)>=(guardImpact.chainBeat?.45:guardTuning.clashDuration))guardImpact=null;
  const outward=hooks;
  hooks={...outward,onRedPressHit(unit,damage){
   const impact={x:unit.x,y:unit.y-unit.height*.62,damage,age:0,heavy:true,skill:true,color:'red',facing:unit.facing,kind:'podium-friendly'};
   impacts.push(impact);
   outward.onRedPressHit?.(unit,damage);
  },onFinaleStart(boss){
   cancelPending();action=null;yellowWaves=[];blueFeathers=[];blueEquipped=false;blueWindow=blueBuffer=blueCooldown=blueGate=blueIFrames=0;
   blueCharges=0;blueWave=null;blueSceneTime=0;guardCooldown=0;hurt=0;counterGuard=0;invincible=0;
   impacts=[];guardImpact=null;redHeal=blueHeal=null;hitStop=0;shake=0;
   outward.onFinaleStart?.(boss);
  },onSnakeBurst(node,damage,chain,previousHP){
   if(chain)shake=Math.max(shake,3.1);
   const impact={x:node.x,y:node.y-node.height*.5,damage:Math.round(damage),age:0,heavy:true,skill:true,
    kind:'snake-break',color:node.color,facing:Math.sign(node.x-player.x)||player.facing,combo:0};
   impacts.push(impact);
   outward.onHit?.(damage,true,false,node.color,impact,{...node,previousHP},false);
   outward.onSnakeBurst?.(node,damage,chain);
  }};
  updateYellowWaves(dt,player,hooks);
   stepBlue(dt,player,hooks);
  if(attackTurn&&(attackTurnTimer-=dt)<=0)attackTurn=0;
  if(airLanding&&(airLanding.age+=dt)>=airLanding.duration)airLanding=null;
  if(airRollTrail&&(airRollTrail.age+=dt)>=airRollTrail.duration)airRollTrail=null;
  if(chargeHeld&&(pendingSkill||action?.kind==='charge'))chargeTime=Math.min(skillTuning.chargeMax,chargeTime+dt);
  if(action){const a=action;
   if(a.kind==='guard'){
    a.t+=dt;
    if(player.grounded!==true)clearGuard();
    else if(!a.chain&&!a.timedHew&&a.t>guardEnd()+1e-8)finishGuard();
   }
   else if(a.kind==='guard-recovery'){
    a.t+=dt;
    if(a.t+1e-8>=(a.duration??guardTuning.recovery)){
     action=null;
     if(a.guardQueued&&a.nextChain===liveGuardChain()&&beginGuard(player))hooks.onRedGuard?.();
    }
   }
   else if(a.kind==='counter')updateCounter(a,dt,player,hooks);
   else if(a.kind==='charge'){a.t+=dt;}
   else if(a.kind==='dash'){
    const duration=dashDuration(a.airborne);
    const speed=a.airborne?airSkill.dashDistance/duration:motion?.dashSpeed??skillTuning.dashDistance/skillTuning.dashDuration;
    const step=Math.max(0,Math.min(dt,duration-a.t))*speed;
    advance(player,step,a.facing,(a.airborne?airSkill:skillTuning).stopBeforeEnemy);
    a.t+=dt;
    if(a.t>=duration)skillSlash('horizontal',player,a);
   }
   else{const previous=a.t;a.t+=dt;
    if(a.hit&&!a.swingCue&&a.t>=a.windup){
     a.swingCue=true;
     if(a.kind!=='yellow-blink')hooks.onSwing?.(a.color??'red',a.kind==='skill'||a.combo===3||a.kind==='uppercut'||a.slash==='airRoll');
    }
    if(a.stepDistance){const overlap=Math.max(0,Math.min(a.t,a.windup+a.active)-Math.max(previous,a.windup));advance(player,a.stepDistance*overlap/a.active,a.facing,hitbox.backAllowance);}
    if(a.slash==='airRoll'&&a.t>a.windup&&previous<a.windup+a.active){
     airRollTrail={x:player.x,y:player.y,facing:a.facing,frame:airFrames.airRoll[1],
      roll:rollProgress(a,a.t),dropDistance:a.dropDistance,age:0,active:a.active,range:a.range,backReach:a.backReach,
      stepDistance:a.stepDistance,enhanced:a.airborne,duration:(a.airborne?airSkill:airTuning).rollTrailDuration};
    }
    if(a.hit&&a.t>=a.windup&&previous<a.windup+a.active)for(const e of enemies)hitEnemy(e,a,player,hooks);
    if((a.kind==='air'||a.airborne)&&player.grounded===true){
     if(a.slash==='airRoll')airLanding={x:player.x,facing:a.facing,age:0,enhanced:a.airborne,duration:(a.airborne?airSkill:airTuning).landingSplash};
     action=null;queued=false;
    }else if(a.slash!=='airRoll'&&a.t>=a.windup+a.active+a.recovery){const chain=queued;action=null;queued=false;
     if(a.kind==='skill'){
      if(a.slash==='horizontal'||a.slash==='airHover')skillSlash('vertical',player,a);
      else if(a.slash==='airCleave')skillSlash('roll',player,a);
     }
     else if(a.kind==='air'){if(chain)startAirAttack({...player,facing:a.facing},airStage+1);else airLink=airTuning.linkWindow;}
     else if(a.kind==='light'){
      comboTimer=tuning.comboWindow;
      if(chain)attack({...player,facing:a.facing},0,'red',false);
      else if(pendingSkill){
       if(pendingReleased)launchSkill(a.facing,chargeTime/skillTuning.chargeMax);
       else action={kind:'charge',t:0,facing:a.facing};
      }
      // The press expires with this slash. A queued combo or skill keeps priority.
      else if(a.guardQueued&&beginGuard(player))hooks.onRedGuard?.();
     }
     else if(a.kind==='yellow-light'){yellowLink=yellow.comboWindow;if(chain)attack({...player,facing:a.facing},0,'yellow');}
     else if(a.kind==='yellow-blink'&&chain)attack({...player,facing:a.facing},0,'yellow');
     else if(a.kind==='uppercut'&&chain)attack({...player,facing:a.facing},0,'red',false);
    }
   }
  }
  const rhythm=formation==='boss'&&enemies[0]?.encounter?.rhythm;
  if(chainBeats[rhythm?.kind]&&rhythm.redParries>0&&!rhythm.parryBroken){
   rhythm.redParryLeft=Math.max(0,(rhythm.redParryLeft??0)-dt);
   if(rhythm.redParryLeft<=1e-8)rhythm.redParries=0;
  }
  // A completed or expired execution must not leave the old move marked as broken.
  if(chainBeats[rhythm?.kind]&&rhythm.beat==='rest'&&!counterWindow&&action?.kind!=='counter'){
   rhythm.redParries=0;rhythm.parryBroken=false;
  }
  if(redGuardBuffer>0){
   const left=redGuardBuffer-dt;
   if(left<-.000001||(!groundBoss()&&!inFinalDuel())||!player.grounded)redGuardBuffer=0;
   else if((!action||action.kind==='light'&&action.t>=action.windup+action.active-1e-7)&&beginGuard(player))hooks.onRedGuard?.();
   else redGuardBuffer=Math.max(0,left);
  }
  if(takeBlueBuffer())hooks.onBlueGuard?.();
  if(player.grounded===true)resetAirCombo();
  for(const e of enemies){e.x=Math.max(arena.enemyMinX,Math.min(arena.enemyMaxX,e.x+e.vx*dt));e.vx*=Math.exp(-enemyTuning.knockFriction*dt);e.flash=Math.max(0,e.flash-dt);e.stun=Math.max(0,e.stun-dt);
   if(e.kind==='bat'&&e.hp>0){
    e.flightTime+=dt;
    if(e.flightOffset<0||e.vy<0){
     e.vy+=enemyTuning.gravity*dt;
     e.flightOffset=Math.min(0,e.flightOffset+e.vy*dt);
     if(e.flightOffset===0)e.vy=0;
    }
    e.y=e.homeY+Math.sin(e.flightTime*bat.hoverRate)*bat.hoverAmplitude+e.flightOffset;
    e.state=e.stun>0?'stunned':'idle';
    continue;
   }
   if(pathUnit(e)){if(e.hp<=0)e.timer=Math.max(0,e.timer-dt);continue;}
   if((e.y<world.ground||e.vy<0)&&!e.encounter&&!e.spear){
    e.vy+=enemyTuning.gravity*dt;
    e.y=Math.min(world.ground,e.y+e.vy*dt);
    if(e.y===world.ground)e.vy=0;
   }
   if(e.kind==='boss'){
    if(e.hp<=0)e.timer=Math.max(0,e.timer-dt);
    if(e.hp<=0||hp>0&&sparring){
     const receive=(damage,direction,source)=>receiveHit(damage,direction,player,hooks,e.id,source);
     receive.bluePadding=blueParryPadding;
     const delta=e.encounter?.mode==='finalFinish'?cinematicDT:dt;
     if(!PrismBoss.stepEncounter(e,delta,player,enemies,()=>++serial,hooks,receive,motion))PrismBoss.step(e,dt,player,motion,receive);
    }
    continue;
   }
   if(e.trialUnit&&isBossCutscene())continue;
   if(e.kind==='prism-shield'&&e.hp>0){
    if(hp>0&&sparring){const receive=(damage,direction,source)=>receiveHit(damage,direction,player,hooks,e.id,source);receive.bluePadding=blueParryPadding;PrismBoss.stepShield(e,dt,player,receive,PrismBoss.pausesMelee(enemies[0],e));}
    continue;
   }
   if(e.hp<=0){e.timer=Math.max(0,e.timer-dt);continue;}if(hp<=0)continue;
   if(e.spear&&sparring){
    const receive=(damage,direction,source)=>receiveHit(damage,direction,player,hooks,e.id,source);
    receive.bluePadding=blueParryPadding;
    if(PrismBoss.stepEscort(enemies[0],e,dt,player,enemies,receive))continue;
   }
   if(e.y<world.ground||e.stun>0){e.state='stunned';continue;}if(e.state==='stunned')e.state='idle';if(!sparring){e.state='idle';continue;}

   if(e.state==='windup'){e.timer-=dt;if(e.timer<=0){e.state='active';e.timer=enemyTuning.active;e.attackHit=false;}}
   else if(e.state==='active'){e.timer-=dt;const pad=blueParryPadding();if(!e.attackHit&&(player.x-e.x)*e.facing>=-enemyTuning.backAllowance-pad&&(player.x-e.x)*e.facing<=enemyTuning.range+pad&&player.y>e.y-enemyTuning.hitHeight-pad&&Math.abs(player.x-e.x)<enemyTuning.range+pad){e.attackHit=true;receiveHit(enemyTuning.damage,e.facing,player,hooks,e.id);}if(e.state==='active'&&e.timer<=0){e.state='recovery';e.timer=enemyTuning.recovery;}}
   else if(e.state==='recovery'){e.timer-=dt;if(e.timer<=0)e.state='idle';}
   else{e.facing=player.x<e.x?-1:1;const distance=Math.abs(player.x-e.x);if(distance>enemyTuning.approachDistance)e.x+=e.facing*enemyTuning.speed*dt;else if(!e.trialUnit||!globalThis.PrismBoss?.pausesMelee(enemies[0],e)){e.state='windup';e.timer=enemyTuning.windup;}}}
  // A swept blade can reach the player before the guard expires within this step.
  if(action?.kind==='guard'&&(action.chain||action.timedHew)&&action.t>guardEnd()+1e-8)finishGuard();
  enemies=enemies.filter(e=>!e.trialUnit||e.hp>0||e.timer>0);
  if(airJumpBuffered&&!action){
   cancelAirJump();
   hooks.onBufferedAirJump?.();
  }
 }
 function pose(){
  const a=action;
  if(!a)return null;
  if(a.slash==='airRoll'&&a.t>=a.windup+a.active)return null;
  if(a.kind==='guard')return {kind:'guard',frame:a.t<guardStart()?0:guardImpact?.age<guardTuning.stop?3:1,facing:a.facing,t:a.t,duration:a.duration};
  if(a.kind==='guard-recovery')return {kind:'guard-recovery',frame:3,facing:a.facing,t:a.t,duration:a.duration??guardTuning.recovery};
  if(a.kind==='counter'){
   const phase=counterPhases[a.stage];
   return {kind:'counter',slash:a.slash,frame:phase.frame,startFrame:counterPhases[2].frame,phase:phase.name,progress:a.t/phase.duration,t:a.t,facing:a.facing,targetId:a.targetId,targetX:a.targetX};
  }
  if(a.kind==='charge')return {kind:'charge',frame:13,facing:a.facing,charge:chargeTime/skillTuning.chargeMax,t:a.t,airborne:a.airborne};
  if(a.kind==='dash')return {kind:'dash',frame:14,facing:a.facing,t:a.t,duration:dashDuration(a.airborne),phase:'dash',airborne:a.airborne,power:a.power};
  const phase=a.t<a.windup?'windup':a.t<a.windup+a.active?'active':'recovery';
  const part=phase==='windup'?0:phase==='recovery'?3:a.t-a.windup<a.active/2?1:2;
  let frame;
  if(a.kind==='uppercut')frame=[7,3,5,6][part];
  else if(a.color==='yellow'){
   const stride=phase==='windup'?0:phase==='active'
    ?1+Math.min(2,Math.floor(3*(a.t-a.windup)/a.active))
    :a.t-a.windup-a.active<a.recovery*.56?4:5;
   frame=yellowFrames[a.slash][stride];
  }
  else if(a.kind==='air'||a.airborne)frame=airFrames[a.slash][part];
  else if(a.kind==='skill')frame=a.slash==='vertical'?(phase==='windup'?8:phase==='active'?10:11):(phase==='windup'?0:phase==='active'?1:3);
  else frame=lightAtlasRow[a.slash]*4+part;
  return {kind:a.kind,slash:a.slash,frame,facing:a.facing,combo:a.combo,power:a.power,airborne:a.airborne,color:a.color,
   rangeScale:a.rangeScale||1,phase,t:a.t,windup:a.windup,active:a.active,recovery:a.recovery,range:a.range,
   roll:a.slash==='airRoll'?rollProgress(a,a.t):null};
 }
 function view(){return {enabled,sparring,formation,practiceInvincible,hp,maxHP:tuning.playerHP,hurtIFrames:invincible,invincible:(isBossCutscene()?Math.max(invincible,blueIFrames,counterGuard,1):Math.max(invincible,blueIFrames,counterGuard)),blueIFrames,blueSceneTime,bluePhase:blueSceneTime>blue.parry.slowTime?'freeze':blueSceneTime>0?'slow':null,counterProtected:counterProtected(),redIFrames:counterGuard,redHeal:redHeal&&{...redHeal},blueHeal:blueHeal&&{...blueHeal},blueCharges,blueWindow,blueCooldown,blueGate,blueEmpty,blueWave,blueFeathers:blueFeathers.map(({x,y,dx,dy,volley,distance,stage,targetId,age,delay})=>({x,y,dx,dy,volley,distance,stage,targetId,age,delay})),hurt,pendingSkill,airStage,airLanding,airRollTrail,charging:action?.kind==='charge',charge:chargeTime/skillTuning.chargeMax,locked:enabled&&!!action,guardCooldown,counterWindow,counterSpan,counterTargetId,guardImpact,skillCooldown,yellowCooldown,yellowWaves:yellowWaves.map(({x,y,dx,dy})=>({x,y,dx,dy})),hitStop,shake,combo,comboTimer,queued,pose:pose(),enemies:enemies.map(e=>e.kind==='boss'?{...e,projectiles:e.projectiles.map(p=>({...p})),encounter:e.encounter?{...e.encounter,pair:e.encounter.pair&&{...e.encounter.pair},rhythm:e.encounter.rhythm&&{...e.encounter.rhythm},command:e.encounter.command&&{...e.encounter.command},nodes:e.encounter.nodes.map(n=>({...n})),hazards:e.encounter.hazards.map(h=>({...h})),overdrive:e.encounter.overdrive&&{...e.encounter.overdrive,seen:[...e.encounter.overdrive.seen]},snake:globalThis.PrismSnake?.view(e.encounter.snake)??null,finale:globalThis.PrismFinal?.view(e.encounter.finale)??null}:null}:{...e}),impacts:impacts.map(i=>i.withdrawal?{...i,withdrawal:{...i.withdrawal}}:{...i}),stats:{...stats}};}
 function isFinale(){return enemies[0]?.encounter?.phase==='PHASE_4';}
 function isBossCutscene(){return globalThis.PrismBoss?.inCutscene(enemies[0])===true;}
 function bossCutscene(){
  const boss=enemies[0],clip=boss?.encounter?.cutscene;
  if(!enabled||!clip)return null;
  const head=boss.encounter.snake?.head;
  const focus=clip.focusTarget==='snake'&&head&&boss.encounter.snake.intro>.38?
   {x:boss.x+(head.x-boss.x)*Math.min(.56,(boss.encounter.snake.intro-.38)*1.22),y:boss.y-75+(head.y-(boss.y-75))*Math.min(.55,(boss.encounter.snake.intro-.38)*1.22)}:
   typeof clip.focusTarget==='object'&&clip.focusTarget!==null?clip.focusTarget:{x:boss.x,y:boss.y-82};
  return {...clip,focus};
 }
 return {reset,resizeArena,blueParryPadding,setPracticeInvincible(value){practiceInvincible=value===true;},bossCutscene,isBossCutscene,isFinale,castBlackDash,dashBodyX,onSnakeRail(){return enemies[0]?.encounter?.mode?.startsWith('snake')===true;},setEnabled,setBlueEquipped,beginBlueParry,pressBlueParry,takeBlueBuffer,castBlue,advanceBlueReal,clearBlueCinematic,attack,uppercut,beginGuard,clearGuard,counterAttack,castYellowWave,yellowBlink,yellowTarget,aim,resetAirCombo,bufferAirJump,cancelAirJump,airMotion,beginCharge,releaseCharge,cancelPending,freeze,update,receiveHit,view,setSparring(value){sparring=value;},isLocked(){return enabled&&!!action;},isHurt(){return hurt>0;},movementScale(){return enabled&&!!action?0:1;}};
}
globalThis.RedCombat={create,tuning};
})();
