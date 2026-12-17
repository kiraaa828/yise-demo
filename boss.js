(() => {
 'use strict';
 const defaults={ground:550,enemyMinX:60,enemyMaxX:4450,playerMinX:100,playerMaxX:3990};
 const profiles={
  slam:{windup:.60,active:.15,recovery:.87},
  barrage:{windup:.62,active:.64,recovery:.69},
  retreat:{windup:.27,active:.47,recovery:.72}
 };
 const limit=(n,min,max)=>Math.max(min,Math.min(max,n));
 const positive=(value,fallback)=>Number.isFinite(value)&&value>0?value:fallback;
 const sign=(n,fallback=1)=>Math.sign(n)||fallback;
 function spawn({id,playerX,motion={},world=globalThis.GameConfig?.world??defaults}){
  const arena={...defaults,...world}, hp=positive(motion.bossHP,globalThis.CharacterTuning?.defaults.bossHP??2700);
  const direction=playerX+370<=arena.playerMaxX?1:-1;
  const boss={kind:'boss',id,x:world.podium&&Number.isFinite(world.bossStartX)?world.bossStartX:limit(playerX+direction*335,arena.playerMinX,arena.playerMaxX),
   y:arena.ground,homeY:arena.ground,height:156,hp,maxHP:hp,vx:0,vy:0,stun:0,flash:0,
   state:'idle',timer:.2,facing:-direction,yellowMark:0,attackHit:false,
   attackKind:null,phaseProgress:0,approachTime:0,projectiles:[],arena,clock:0,hitTimes:[],
   retreatPending:false,retreatReadyAt:0,normalAttack:0,releaseCount:0,retreatDirection:0,
   encounter:world.podium?{phase:'COLOR_CYCLE',mode:'entrance',color:'red',round:0,time:0,startX:world.bossStartX,startY:arena.ground,nodes:[],exposed:0,tanks:0,burst:0,overload:0,floorBeamY:null,hazards:[]}:null};
  if(boss.encounter)playScene(boss,'entrance');
  return boss;
 }

 function redContact(e,attack,warded=false){
  if((attack?.color??'red')!=='red'||!['light','air','uppercut','skill','counter'].includes(attack?.kind))return false;
  const s=e.encounter;
  if(e.hp<=0||e.stun>0||s&&s.mode!=='ground'||s?.ward?.tell>0||s?.ward?.lock>0)return false;
  if(e.state==='active'||s?.rhythm?.stage==='active'||(e.redFlinchCooldown??0)>1e-8)return false;
  const hard=attack.kind==='skill'||attack.kind==='uppercut'||attack.kind==='counter'||attack.combo===3||attack.slash==='airRoll';
  const f=settings().redFlinch,duration=warded?(hard?f.wardHeavy:f.wardLight):(hard?f.heavy:f.light);
  e.redFlinch=duration;e.redFlinchSpan=duration;e.redFlinchDir=sign(attack.facing,-e.facing);
  e.redFlinchCooldown=duration+f.gap;
  return true;
 }
 function tickRedFlinch(e,dt){
  e.redFlinchCooldown=Math.max(0,(e.redFlinchCooldown??0)-dt);
  if(e.stun>0){e.redFlinch=0;return 0;}
  const hold=Math.min(dt,e.redFlinch??0);
  e.redFlinch=Math.max(0,(e.redFlinch??0)-dt);
  return hold;
 }
 function noteHit(e,attack,player){
  redContact(e,attack);
  if(globalThis.PrismGroundOne?.active(e)){PrismGroundOne.noteHit(e,attack,player);return;}
  // Light blue needles still deal full damage, but do not constantly bait the close-combat retreat.
  if(e.encounter&&attack?.kind==='blue-feather'&&!attack.volley)return;
  if(e.hp<=0||e.encounter&&e.encounter.mode!=='ground'||e.state==='dead'||e.attackKind==='retreat'||e.clock<e.retreatReadyAt||e.retreatPending)return;
  e.hitTimes=e.hitTimes.filter(at=>e.clock-at<=1.45);
  e.hitTimes.push(e.clock);
  if(e.hitTimes.length>=3){e.retreatPending=true;e.hitTimes.length=0;}
 }
 function clearAttack(e,state='idle'){
  e.state=state;e.timer=0;e.attackKind=null;e.phaseProgress=0;e.attackHit=false;
 }
 function phase(e,state){
  e.state=state;e.timer=profiles[e.attackKind][state];e.phaseProgress=0;
 }
 function begin(e,kind,player){
  e.approachTime=0;e.attackKind=kind;e.lastAttack=kind;e.attackHit=false;e.releaseCount=0;
  e.facing=sign(player.x-e.x,e.facing);
  if(kind==='retreat'){
   e.retreatPending=false;e.retreatReadyAt=e.clock+2.2;e.hitTimes.length=0;
   const away=-e.facing,space=away>0?e.arena.playerMaxX-e.x:e.x-e.arena.playerMinX;
   e.retreatDirection=space>=110?away:-away;
  }else e.normalAttack++;
  phase(e,'windup');
 }
 function spawnOrb(e,player){
  const x=e.encounter?limit(e.x+e.facing*31,e.arena.gates[0]+12,e.arena.gates[1]-12):e.x+e.facing*31,y=e.y-93;
  const dx=player.x-x,dy=player.y-33-y,len=Math.hypot(dx,dy)||1;
  const vx=len===1&&dx===0&&dy===0?e.facing*410:410*dx/len;
  e.projectiles.push({kind:'orb',x,y,vx,vy:410*dy/len,radius:12,age:0,ttl:e.encounter?Math.max(2.2,len/410+.4):2.2,done:false});
 }
 function spawnWave(e,player){
  const facing=sign(player.x-e.x,e.facing);e.facing=facing;
  e.projectiles.push({kind:'wave',x:e.encounter?limit(e.x+facing*24,e.arena.gates[0]+18,e.arena.gates[1]-18):e.x+facing*24,y:e.homeY-7,vx:facing*480,vy:0,radius:18,age:0,ttl:1.1,done:false});
 }
 // Swept segment against the player's axis-aligned hurt box expanded by orb radius.
 function sweepsBox(x,y,nx,ny,left,top,right,bottom){
  let start=0,end=1;
  for(const [origin,delta,lo,hi] of [[x,nx-x,left,right],[y,ny-y,top,bottom]]){
   if(Math.abs(delta)<1e-8){if(origin<lo||origin>hi)return false;continue;}
   const a=(lo-origin)/delta,b=(hi-origin)/delta;
   start=Math.max(start,Math.min(a,b));end=Math.min(end,Math.max(a,b));
   if(start>end)return false;
  }
  return true;
 }
 function advanceShots(e,dt,player,receiveHit){
  for(const p of e.projectiles){
   if(p.done)continue;
   const prevX=p.x,prevY=p.y,r=p.radius;
   const delta=Math.max(0,Math.min(dt,p.ttl-p.age));
   const min=e.encounter?e.arena.gates[0]+r:-Infinity,max=e.encounter?e.arena.gates[1]-r:Infinity;
   const nextX=p.x+p.vx*delta;p.x=limit(nextX,min,max);p.y+=p.vy*delta;p.age+=delta;
   const aerial=p.kind==='orb'||p.kind==='prism-blade'||p.kind==='overdrive-needle',low=p.kind==='prism-floor'||p.kind==='prism-shock';
   const pad=receiveHit.bluePadding?.()??0;
   const hit=aerial?sweepsBox(prevX,prevY,p.x,p.y,player.x-16-r-pad,player.y-65-r-pad,player.x+16+r+pad,player.y+3+r+pad):
    (player.y>=e.homeY-(low?26:10)-pad)&&sweepsBox(prevX,p.y,p.x,p.y,player.x-16-r-pad,p.y,player.x+16+r+pad,p.y);
   if(hit){
    const source=aerial||p.kind==='prism-floor'?{kind:'projectile',owner:'boss',move:p.move,onBlocked(){p.done=true;}}:{kind:'ground-wave',owner:'boss'};
    p.done=true;
    receiveHit(p.damage??(aerial?13:17),sign(p.vx,e.facing),source);
   }
   if(nextX!==p.x||p.age>=p.ttl||p.x<e.arena.enemyMinX-64||p.x>e.arena.enemyMaxX+64||p.y>e.homeY+22)p.done=true;
  }
  e.projectiles=e.projectiles.filter(p=>!p.done);
 }
 function active(e,dt,player,receiveHit){
  const elapsed=profiles[e.attackKind].active-e.timer;
  if(e.attackKind==='slam'){
   const ahead=(player.x-e.x)*e.facing;
   const pad=receiveHit.bluePadding?.()??0;
   if(!e.attackHit&&ahead>=-21-pad&&ahead<=131+pad&&player.y>=e.y-96-pad&&player.y-65<=e.y+5+pad){
    e.attackHit=true;
    receiveHit(23,e.facing,{kind:'boss-melee',owner:'boss'});
   }
  }else if(e.attackKind==='barrage'){
   while(e.releaseCount<3&&elapsed+1e-7>=e.releaseCount*.24){spawnOrb(e,player);e.releaseCount++;}
  }else if(e.attackKind==='retreat'){
   if(elapsed<=.36){
    e.x=limit(e.x+e.retreatDirection*525*dt,e.arena.playerMinX,e.arena.playerMaxX);
   }
   if(e.releaseCount===0&&elapsed>=.36){spawnWave(e,player);e.releaseCount++;}
  }
 }
 function step(e,dt,player,motion={},receiveHit=()=>{}){
  if(e.hp<=0){
   if(e.state!=='dead')clearAttack(e,'dead');else{e.attackKind=null;e.phaseProgress=0;}
   e.projectiles.length=0;e.retreatPending=false;return;
  }
  if(!Number.isFinite(dt)||dt<=0)return;
  const duration=Math.min(dt,.25);
  // Bounded substeps preserve short active frames, collision and timed projectile cadence.
  const subdivisions=Math.ceil(duration/(1/60)),delta=duration/subdivisions;
  for(let n=0;n<subdivisions&&e.hp>0;n++){
   e.clock+=delta;
   advanceShots(e,delta,player,receiveHit);
   if(tickRedFlinch(e,delta)>0)continue;
   if(e.stun>0||e.y<e.homeY-.01||e.state==='stunned'&&e.attackKind!==null){
    const stunTimer=e.stun;clearAttack(e,'stunned');e.timer=stunTimer;
    continue;
   }
   if(e.state==='stunned')clearAttack(e);
   if(e.state==='idle'){
    e.timer=Math.max(0,e.timer-delta);
    if(e.timer>0)continue;
    if(e.encounter&&Math.abs(player.x-e.x)>305&&e.lastAttack!=='barrage'){begin(e,'barrage',player);continue;}
    if(e.retreatPending){begin(e,'retreat',player);continue;}
    const kind=e.encounter&&e.normalAttack%3===2?'retreat':e.normalAttack%(e.encounter?3:2)===0?'slam':'barrage';
    if(kind==='retreat'){e.normalAttack++;begin(e,kind,player);continue;}
    e.facing=sign(player.x-e.x,e.facing);
    if(kind==='slam'&&Math.abs(player.x-e.x)>104){
     const speed=positive(motion.bossSpeed,95);
     e.x=limit(e.x+e.facing*speed*delta,e.arena.playerMinX,e.arena.playerMaxX);
     if(e.encounter&&(e.approachTime+=delta)>=1.35){e.normalAttack++;begin(e,'barrage',player);}
    }else begin(e,kind,player);
    continue;
   }
   const state=e.state,kind=e.attackKind,profile=profiles[kind];
   e.timer=Math.max(0,e.timer-delta);
   e.phaseProgress=limit(1-e.timer/profile[state],0,1);
   if(state==='active')active(e,delta,player,receiveHit);
   // A parry can synchronously change the enemy state.
   if(e.state!==state||e.attackKind!==kind)continue;
   if(e.timer<=1e-8){
    if(state==='windup')phase(e,'active');
    else if(state==='active')phase(e,'recovery');
    else clearAttack(e);
   }
  }
 }
 const settings=()=>GameConfig.bossEncounter;
 const colors=['red','yellow','blue'];
 const protectedBoss=e=>e.kind==='boss'&&!!e.encounter&&(inCutscene(e)||!['ground','stagger','overdrive','finalDuel','finalKneel'].includes(e.encounter.mode));
 const center=a=>(a.gates[0]+a.gates[1])/2;
 const podium=a=>a.podium;
 const helper=(id,kind,x,y,height,hp=1)=>({id,kind,x,y,height,homeY:y,hp,maxHP:hp,vx:0,vy:0,stun:0,flash:0,state:'idle',timer:0,facing:1,attackHit:false,yellowMark:0,trialUnit:true});
 const mix=(a,b,t)=>a+(b-a)*t;
 const smooth=t=>t*t*(3-2*t);
 const entranceBeats=Object.freeze({stopAt:1.25,gateStart:1.07,gateLock:1.25,panAt:1.30,focusAt:2.30,returnAt:2.80,staffAt:1.47,tankAt:1.85,tankGap:.24});
 function entranceShot(clip,arena){
  if(clip?.kind!=='entrance'||!clip.active||!arena)return null;
  const t=clip.time,b=entranceBeats,g=arena.ground,gateX=arena.gates[0];
  const start=arena.startX??arena.length*.23,bossX=arena.bossStartX??arena.length*.615;
  const step=(a,z)=>smooth(limit((t-a)/(z-a),0,1));
  const from=gateX-Math.min(36,gateX*.70);
  // Quick acceleration, then a long ease into the final planted idle pose.
  const u=limit(t/b.stopAt,0,1),walk=u*u*(6-8*u+3*u*u);
  const heroX=mix(from,start,walk);
  const gateTravel=limit((t-b.gateStart)/(b.gateLock-b.gateStart),0,1);
  const pan=step(b.panAt,b.focusAt),release=step(b.returnAt,clip.duration);
  const focus={x:mix(mix(gateX+70,bossX,pan),(start+bossX)*.5,release),y:mix(g-86,g-105,pan)};
  const dustAge=t-b.gateLock;
  return {gateX,gateOpen:1-gateTravel*gateTravel,lock:step(b.gateLock,b.gateLock+.07),dustAge,
   impact:dustAge<0?0:Math.max(0,1-dustAge/.19)**2,
   heroX,walkDistance:heroX-from,moving:t<b.stopAt,bossX,bossY:g,entryLight:1-pan,
   staffRise:step(b.staffAt,2.12)*(1-release),staffLow:1-step(b.staffAt,2.12),
   tankLights:[0,1,2].map(i=>step(b.tankAt+i*b.tankGap,b.tankAt+i*b.tankGap+.16)*(1-release)),
   focus,pan,release,phase:t<b.panAt?(t<b.stopAt?'walk-in':'seal'):t<b.returnAt?'staff':'return'};
 }
 const cinema={
  entrance:{duration:3.5,detailAt:entranceBeats.panAt,resolveAt:entranceBeats.returnAt,subtitleAt:1.53,subtitleEndAt:3.17,text:'失控的黑色容器……也敢直视光谱的秩序？',cue:entranceBeats.gateLock},
  blue:{duration:6,detailAt:1.85,resolveAt:4.85,subtitleAt:3.03,arrivalAt:1.85,text:'杂质终究是杂质。在无色之雾里沉沦吧。',cue:2.35},
  snake:{duration:8,detailAt:2.40,resolveAt:6.45,subtitleAt:1.62,text:'既贪婪色彩……便连同这具炼金巨构，一并吞下。',cue:2.40}
 };
 const inCutscene=e=>e?.encounter?.cutscene?.active===true;
 // A future phase can supply a world-space {x,y} focus, or track the live boss or snake.
 function triggerBossCutscene(e,text,focusTarget='boss',duration=1.45,options={}){
  if(!e?.encounter)return null;
  const span=positive(duration,1.45);
  e.projectiles.length=0;e.encounter.hazards.length=0;
  return e.encounter.cutscene={text,focusTarget,duration:span,subtitleDuration:options.subtitleDuration??Math.max(1.94,span+.2),
   kind:options.kind??'generic',cue:options.cue??.35,time:0,active:true,
   detailAt:options.detailAt??0,resolveAt:options.resolveAt??span,subtitleAt:options.subtitleAt??0,
   subtitleEndAt:options.subtitleEndAt??(options.subtitleAt===undefined?null:options.subtitleAt+2.05),arrivalAt:options.arrivalAt,
   progress:0,stage:options.detailAt>0?'establish':'detail',stageProgress:0};
 }
 function playScene(e,kind){
  const beat=cinema[kind];
  return triggerBossCutscene(e,beat.text,kind==='snake'?'snake':'boss',beat.duration,{...beat,kind});
 }
 function tickScene(e,dt,hooks){
  const s=e.encounter,f=s.cutscene;
  if(!f)return;
  const before=f.time;
  f.time+=dt;
  f.progress=limit(f.time/f.duration,0,1);
  const enterAt=f.detailAt,exitAt=f.resolveAt;
  f.stage=f.time<enterAt?'establish':f.time<exitAt?'detail':'resolve';
  f.stageProgress=f.stage==='establish'?limit(f.time/Math.max(.01,enterAt),0,1):f.stage==='detail'?limit((f.time-enterAt)/Math.max(.01,exitAt-enterAt),0,1):limit((f.time-exitAt)/Math.max(.01,f.duration-exitAt),0,1);
  if(f.kind==='snake'&&f.active){
   const p=limit((f.time-f.cue)/.55,0,1)*limit((f.duration-f.time)/1.15,0,1);
   s.cinemaRotor=(s.cinemaRotor??0)+dt*23*p;
  }
  if(f.active&&f.kind==='entrance'){
   for(let i=0;i<3;i++){const at=entranceBeats.tankAt+i*entranceBeats.tankGap;if(before<at&&f.time>=at)hooks.onBossPhase?.('CINEMA_TANK:'+i);}
  }
  if(f.active&&f.kind==='snake'){
   for(let i=0;i<9;i++){const at=f.cue+1.5+i*.205;if(before<at&&f.time>=at)hooks.onBossPhase?.('CINEMA_LINK:'+i);}
   const roarAt=f.cue+3.47;if(before<roarAt&&f.time>=roarAt)hooks.onBossPhase?.('CINEMA_SNAKE_LOCK');
  }
  if(f.active&&before<f.cue&&f.time>=f.cue){
   if(f.kind==='blue'){s.tanks=Math.max(1,s.tanks);s.burst=1;}
   if(f.kind==='snake'){s.tanks=3;s.overload=1;s.burst=1;}
   hooks.onBossPhase?.('CINEMA_'+f.kind);
  }
  if(f.time+1e-8>=f.duration)f.active=false;
  if(f.time>=f.subtitleDuration)s.cutscene=null;
 }
 function beginAscent(e,hooks){
  enter(e,'ascent','ascending');
  if(e.encounter.color==='blue'&&!e.encounter.blueCutscenePlayed){
   e.encounter.blueCutscenePlayed=true;playScene(e,'blue');
  }
  hooks.onBossPhase?.('ASCENT');
 }
 function clean(e,enemies){
  const s=e.encounter;
  Object.assign(s,{hazards:[],nodes:[],floorBeamY:null,floorBeamCharge:0,floorBeamActive:false,blueCue:null,blueRest:0,spectrum:null,crystalId:null,blueWave:null,yellowSweep:null,command:null,nextCommand:null,pair:null,nextPair:null,rhythm:null,groundBeat:0,groundOne:null,exposed:0,shieldDuel:false,shieldDuelWait:false});
  for(const unit of enemies)if(unit.trialUnit&&unit.hp>0){unit.hp=0;unit.timer=0;unit.yellowMark=0;}
  s.ward=null;
  e.redFlinch=e.redFlinchCooldown=0;
  e.yellowMark=e.vx=e.vy=e.stun=0;e.projectiles.length=0;e.hitTimes.length=0;e.retreatPending=false;
 }
 function enter(e,mode,state){
  const s=e.encounter;
  Object.assign(s,{mode,time:0,startX:e.x,startY:e.y});
  s.ward=mode==='ground'?{hp:0,max:0,tell:0,lock:0,cool:3,flash:0}:null;
  clearAttack(e,state);
 }
 function wardHit(e,attack,hooks,player){
  const s=e.encounter,w=s?.ward;
  if(s?.mode!=='ground'||!w||w.hp<=0)return null;
  const wrong=(attack.color??'red')!=='red';
  if(wrong){
   if((w.blockCue??0)<.12){w.blockCue=.44;hooks.onBossWard?.('blocked');}
   return {blocked:true};
  }
  const execution=attack.kind==='counter'&&attack.targetId===e.id;
  const amount=Math.min(w.hp,execution?56:attack.kind==='skill'?30:22);
  w.hp-=amount;w.flash=.20;
  const broken=w.hp<=0;
  if(broken){
   w.lock=1.5;w.cool=0;w.burst=.48;e.redFlinch=e.redFlinchCooldown=0;
   e.stun=1.5;e.y=e.arena.ground;e.vx=e.vy=0;
   e.projectiles.length=0;e.hitTimes.length=0;e.retreatPending=false;s.rhythm=null;clearAttack(e,'stunned');
  }
  const flinch=!broken&&redContact(e,attack,true);
  if(!broken)globalThis.PrismGroundOne?.noteHit(e,attack,player);
  hooks.onBossWard?.(broken?'broken':'hit');
  return {execution,amount,broken,flinch};
 }
 function tickWard(e,dt,motion,hooks){
  const s=e.encounter,w=s.ward;if(!w)return false;
  w.blockCue=Math.max(0,(w.blockCue??0)-dt);w.flash=Math.max(0,w.flash-dt);w.burst=Math.max(0,(w.burst??0)-dt);
  if(w.lock>0){
   w.lock=Math.max(0,w.lock-dt);e.stun=w.lock;
   if(!w.lock){w.cool=positive(motion.bossWardCooldown,10);e.state='idle';}
   return true;
  }
  if(w.tell>0){
   w.tell=Math.max(0,w.tell-dt);
   if(w.tell<1e-8){w.tell=0;w.hp=w.max=positive(motion.bossWardHP,100);e.yellowMark=0;hooks.onBossWard?.('formed');}
   return true;
  }
  if(w.hp>0)return false;
  w.cool=Math.max(0,w.cool-dt);
  if(w.cool<1e-8&&!(e.redFlinch>0)&&s.time<settings().groundTime-2.2&&!e.projectiles.length&&(!s.rhythm||s.rhythm.stage==='rest')&&e.stun<=0){
   w.tell=.6;hooks.onBossWard?.('tell');return true;
  }
  return false;
 }
 function takeDamage(e,attack,enemies,hooks){
  const s=e.encounter,prev=e.hp;
  if(!s){e.hp=Math.max(0,prev-attack.damage);return prev-e.hp;}
  if(protectedBoss(e))return 0;
  if(s.phase==='PHASE_4')return globalThis.PrismFinal?.damage(e,attack,hooks,triggerBossCutscene)??0;
  if(s.mode==='overdrive'){
   const gate=e.maxHP*settings().phase4At;
   const limit=attack.kind==='counter'?e.maxHP*.047:Infinity;
   e.hp=Math.max(gate,prev-Math.min(attack.damage,limit));
   if(e.hp<=gate){const remnants=PrismOverload.remnants(e);s.overdrive=null;beginFinale(e,remnants,hooks);}
   return prev-e.hp;
  }
  const gate=e.maxHP*settings().phase3At;
  e.hp=Math.max(gate,prev-attack.damage);
  if(e.hp<=gate&&!s.queuedSnake){
   if(s.blueCleared)beginPhaseThree(e,enemies,hooks);
   else{
    clean(e,enemies);s.queuedSnake=true;s.color='blue';
    beginAscent(e,hooks);
   }
  }
  return prev-e.hp;
 }
 function beginPhaseThree(e,enemies,hooks){
  const s=e.encounter;
  if(globalThis.PrismOverload){
   clean(e,enemies);enter(e,'overdriveIntro','idle');
   Object.assign(s,{phase:'PHASE_3',queuedSnake:false,snake:null,tanks:0,burst:0,overload:0,color:'red'});
   PrismOverload.begin(e,triggerBossCutscene);return;
  }
  // The old encounter remains available to standalone legacy fixtures.
  clean(e,enemies);enter(e,'snakeIntro','reforming');s.queuedSnake=false;
  s.phase='PHASE_3_PENDING';s.burst=0;s.overload=0;
  playScene(e,'snake');
 }

 function beginFinale(e,remnants,hooks={}){
  if(!globalThis.PrismFinal)return false;
  clean(e,[]);PrismFinal.begin(e,remnants,hooks,triggerBossCutscene);return true;
 }

 function yellowLane(a,index){return mix(a.gates[0],a.gates[1],(index+.5)/5);}
 function makeYellowSweep(a){
  const c=settings().command.yellow, strikes=[];
  for(let pass=0;pass<2;pass++)for(let k=0;k<5;k++){
   const index=pass?k:4-k,at=c.opening+pass*(4*c.interval+c.turn)+k*c.interval;
   strikes.push({index,at,dir:pass?1:-1,pass,hit:false,fired:false});
  }
  return {strikes,pass:0,active:[],end:strikes.at(-1).at+c.impact+c.finish,seen:[false,false]};
 }
 function stepYellowSweep(e,player,hooks,receiveHit){
  const s=e.encounter,y=s.yellowSweep,c=settings().command.yellow,t=s.time,a=e.arena;
  if(!y||t>=y.end)return true;
  const [left,right]=a.gates,half=(right-left)*c.width/2;
  y.active=[];
  for(const strike of y.strikes){
   const age=t-strike.at;
   if(age< -c.warning||age>=c.impact)continue;
   y.pass=strike.pass;
   const x=yellowLane(a,strike.index),l=Math.max(left,x-half),r=Math.min(right,x+half);
   const warning=age<0,progress=warning?limit(1+age/c.warning,0,1):limit(age/c.impact,0,1);
   y.active.push({x,l,r,dir:strike.dir,warning,progress,index:strike.index});
   if(warning){if(!y.seen[strike.pass]){y.seen[strike.pass]=true;hooks.onBossPhase?.('YELLOW_STORM_TELL');}continue;}
   if(!strike.fired){strike.fired=true;hooks.onBossPhase?.('YELLOW_STORM_HIT');}
   const padding=12+(receiveHit.bluePadding?.()??0);
   if(!strike.hit&&player.x>=l-padding&&player.x<=r+padding){
    strike.hit=true;receiveHit(c.damage,strike.dir,{kind:'yellow-thunder',owner:'boss',parryable:false});
   }
  }
  const hot=y.active.find(x=>!x.warning)??y.active[0];
  telegraphCommand(e,hot?{stage:hot.warning?'warning':'impact',progress:hot.progress}:null,'slam');
  return false;
 }
 function startTrial(e,player,enemies,id,hooks){
  const s=e.encounter,a=e.arena,c=settings(),m=center(a);
  enter(e,'trial','commanding');
  s.nextCommand=c.command?.[s.color]?.opening??null;
  s.redTactics=s.color==='red';
  s.nextPair=s.redTactics?null:c.rhythm.opening;
  if(s.color==='red'){
   const span=Math.min(a.length*.18,210),px=player.x;
   const dir=px<m?1:-1;
   const first=s.round===0;
   const origin=limit(px+dir*(first?112:140),a.enemyMinX+span+12,a.enemyMaxX-span-12);
   const shield=helper(id(),'prism-shield',origin,a.ground,98);
   shield.firstDuel=first;shield.windupDuration=first?.72:c.shieldWindup;shield.facing=sign(px-origin);
   enemies.push(shield);
   // One escort on either approach: the shield keeps the direct line to the player.
   for(const side of [dir,-dir]){
    const edge=side>0?a.enemyMaxX:a.enemyMinX;
    const platform=a.platforms?.[side>0?a.platforms.length-1:0];
    const outer=platform?(platform.left+platform.right)/2:mix(m,edge,.59);
    const near=side===dir?origin+dir*155:px-dir*156;
    const x=limit(mix(near,outer,.30),a.enemyMinX+22,a.enemyMaxX-22);
    const escort=helper(id(),'guard',x,a.ground,GameConfig.red.hitbox.enemyHeight,c.addHP);
    Object.assign(escort,{spear:true,flank:side,facing:sign(px-x),windupDuration:.50,
     spearReadyAt:side===dir?1.35:.30,spearShelf:side>0?(a.platforms?.length??1)-1:0});
    enemies.push(escort);
   }
  }else if(s.color==='yellow'){
   s.yellowSweep=makeYellowSweep(a);
   s.nodes=Array.from({length:5},(_,i)=>({...helper(id(),'prism-node',yellowLane(a,i),a.ground-22,42),stormAnchor:true}));
   enemies.push(...s.nodes);
  }else{
   s.blueWave={index:0,nextAt:null,readyAt:c.blueWarning+c.blueMinPlay};
   spawnBlueCore(e,enemies,id);
   for(const [index,side] of [-1,1].entries()){
    const edge=limit(m+side*a.length*.29,a.enemyMinX+42,a.enemyMaxX-42);
    const shard=helper(id(),'prism-crystal',edge,a.ground-(index===0?199:214),40,c.healingCrystalHP);
    shard.healingOnly=true;enemies.push(shard);
   }
   if(!s.tanks)s.tanks=1;
  }
  hooks.onBossPhase?.('TRIAL');
 }
 function spawnBlueCore(e,enemies,id){
  const s=e.encounter,a=e.arena,c=settings(),wave=s.blueWave;
  const [x,y]=[[.09,62],[-.15,84],[.19,39]][wave.index%3];
  const crystal=helper(id(),'prism-crystal',limit(center(a)+a.length*x,a.enemyMinX+48,a.enemyMaxX-48),podium(a).y+y,54,c.crystalHP);
  s.crystalId=crystal.id;enemies.push(crystal);
 }
 function advanceBlueWaves(e,enemies,id,hooks){
  const s=e.encounter,c=settings(),wave=s.blueWave;
  if(!wave||enemies.some(u=>u.id===s.crystalId&&u.hp>0)||s.time<wave.readyAt||!s.spectrum?.pillarCount)return false;
  if(wave.index+1>=c.blueCrystalWaves)return true;
  if(wave.nextAt===null){
   wave.nextAt=s.time+c.blueCrystalRefresh;
   // A hit doesn't add a dead wait: finish the current telegraph, but reserve the next beat for the new crystal.
   const local=wave.nextAt-c.blueWarning,spectrum=s.spectrum;
   spectrum.nextSweep=Math.max(spectrum.nextSweep,local+.80);
   spectrum.nextPillar=Math.max(spectrum.nextPillar,local+.27);
   return false;
  }
  if(s.time<wave.nextAt)return false;
  wave.index++;wave.nextAt=null;wave.readyAt=s.time+1.45;
  spawnBlueCore(e,enemies,id);
  hooks.onBossPhase?.('BLUE_CRYSTAL_REFRESH');
  return false;
 }
 function pausesMelee(e,unit){
  const s=e?.encounter,p=settings().command?.red;
  if(!p||s?.mode!=='trial'||s.color!=='red')return false;
  if(s.command||s.pair||e.projectiles.length)return true;
  // Prioritize a floor-level opponent who closes on the first trial's shield.
  if(s.shieldDuel&&unit)return unit.kind!=='prism-shield'||s.shieldDuelWait||s.redTactics&&s.time>=(s.nextCommand??p.opening);
  if(s.redTactics)return s.time>=(s.nextCommand??p.opening);
  return pairDue(s)||s.time>=(s.nextCommand??p.opening)&&roomForCommand(s,p);
 }
 function vicinity(e){return e.trialUnit&&e.hp>0&&(e.kind==='guard'||e.kind==='prism-shield');}
 function aimCommand(e,player,half){
  const [left,right]=e.arena.gates;
  return limit(player.x,left+half,right-half);
 }
 function stepCommand(e,player,enemies,receiveHit,hooks={}){
  const s=e.encounter,base=settings().command?.red;
  const p=s.redTactics&&base?{...base,warning:1.1,interval:3.55,half:99}:base;
  if(!p)return;
  const t=s.time;
  let shot=s.command;
  if(!shot){
   if(t<(s.nextCommand??p.opening))return;
   // Let every committed melee finish before the podium calls its turn.
   if(enemies.some(u=>vicinity(u)&&['windup','active'].includes(u.state)))return;
   const half=Math.min(p.half,(e.arena.gates[1]-e.arena.gates[0])*.20);
   shot=s.command={kind:'red',x:aimCommand(e,player,s.redTactics?13:half),half,at:t+p.warning,stage:'warning',progress:0};
   s.nextCommand=t+(s.redTactics?p.interval:p.warning+p.recovery+(p.interval-p.warning-p.recovery)*.625);
   if(s.redTactics)hooks.onBossPhase?.('RED_LOCK_TELL');
  }
  if(shot.stage==='warning'){
   shot.progress=limit(1-(shot.at-t)/p.warning,0,1);
   if(t>=shot.at){
    shot.stage='impact';shot.end=t+p.recovery;
    const dx=player.x-shot.x,pad=receiveHit.bluePadding?.()??0;
    if(Math.abs(dx)<shot.half+14+pad&&player.y>e.arena.ground-48-pad){
     receiveHit(p.damage,sign(dx,e.facing),{kind:'podium-crush',owner:'boss',parryable:false,groundOnly:true});
    }
    // A missed floor press can still pin nearby grunts, never steal the shield execution.
    for(const u of enemies){
     if(!vicinity(u)||u.kind!=='guard'||Math.abs(u.x-shot.x)>=shot.half||u.y<e.arena.ground-48)continue;
     if(s.redTactics){
      const damage=Math.min(u.hp,34);u.hp-=damage;u.vx=sign(u.x-shot.x,u.facing)*108;
      hooks.onRedPressHit?.(u,damage);
     }
     u.stun=Math.max(u.stun,s.redTactics?1.28:.92);u.flash=Math.max(u.flash,.26);u.state=u.hp>0?'stunned':'dead';u.timer=u.hp>0?0:.45;u.attackHit=false;
    }
    if(s.redTactics)hooks.onBossPhase?.('RED_LOCK_HIT');
   }
  }else{
   shot.progress=limit(1-(shot.end-t)/p.recovery,0,1);
   if(t>=shot.end)s.command=shot=null;
  }
  telegraphCommand(e,shot,'slam');
 }
 const pairDue=s=>s.time>=(s.nextPair??Infinity);
 const roomForCommand=(s,p)=>!s.pair&&(s.nextPair??Infinity)-s.time>=p.warning+p.recovery+.06;
 function blade(e,x,y,tx,ty,move,speed,damage=13,angleOffset=0,ttl=null){
  const angle=Math.atan2(ty-y,tx-x)+angleOffset;
  const r=9,a=e.arena,g=a.gates;
  e.projectiles.push({kind:'prism-blade',move,x:limit(x,g[0]+r,g[1]-r),y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,
   radius:r,damage,age:0,ttl:ttl??Math.max(.35,a.length/speed+.12),done:false});
 }
 function floorBlade(e,x,dir,move,ttl,kind='prism-floor',damage=13){
  const a=e.arena,r=10,[left,right]=a.gates;
  const speed=kind==='prism-shock'?820:(right-left)/ttl;
  e.projectiles.push({kind,move,x:limit(x,left+r,right-r),y:a.ground-12,vx:dir*speed,vy:0,radius:r,damage,age:0,ttl,done:false});
 }
 function ray(a,x,y,tx,ty){
  const dx=tx-x,dy=ty-y,[l,r]=a.gates;
  const t=Math.min(dx>0?(r-x)/dx:dx<0?(l-x)/dx:Infinity,dy>0?(a.ground+12-y)/dy:dy<0?(a.ground-720-y)/dy:Infinity);
  return Number.isFinite(t)?[x+dx*t,y+dy*t]:[l,y];
 }
 function beginPair(e,hooks){
  const s=e.encounter,p=settings().rhythm,[left,right]=e.arena.gates,g=e.arena.ground;
  s.nextPair=s.time+p.period;
  s.pair={kind:'high-floor',stage:'warning',age:0,duration:p.highGround,progress:0,x:right-10,y:g-12,endX:left+10,endY:g-12};
  hooks.onBossPhase?.('RHYTHM_FLOOR');
 }
 function stepPair(e,dt,player,hooks,receiveHit){
  const s=e.encounter,p=settings().rhythm,a=e.arena;
  let b=s.pair;
  b.age+=dt;
  if(b.stage==='warning'){
   b.progress=limit(b.age/b.duration,0,1);
   if(b.age>=b.duration){
    if(b.kind==='high-floor'){
     // The second cue starts when the floor blade releases, but that blade expires before the next release.
     floorBlade(e,b.x,-1,'podium-floor',.54,'prism-floor',10);
     const x=limit(e.x-28,a.gates[0]+12,a.gates[1]-12),y=e.y-81;
     const tx=player.x,ty=player.y-33,len=Math.hypot(tx-x,ty-y)||1;
     const speed=Math.max(p.projectileSpeed,(len+96)/.58),ttl=Math.min(.58,(len+96)/speed),reach=speed*ttl;
     const [rx,ry]=ray(a,x,y,tx===x&&ty===y?x-1:tx,ty),k=Math.min(1,reach/(Math.hypot(rx-x,ry-y)||1));
     const endX=mix(x,rx,k),endY=mix(y,ry,k);
     b=s.pair={kind:'high-blade',stage:'warning',age:0,duration:p.highBlade,progress:0,x,y,endX,endY,aimX:tx,aimY:ty,speed,ttl};
     hooks.onBossPhase?.('RHYTHM_DIAGONAL');
    }else{
     blade(e,b.x,b.y,b.endX,b.endY,'podium-diagonal',b.speed,12,0,b.ttl);
     b.stage='impact';b.age=0;b.progress=0;
    }
   }
  }else{
   b.progress=limit(b.age/.24,0,1);
   if(b.age>=.20&&!e.projectiles.length)s.pair=b=null;
  }
  telegraphCommand(e,b,b?.kind==='high-floor'?'slam':'barrage');
 }
 function trialsRhythm(e,dt,player,enemies,hooks,receiveHit){
  const s=e.encounter,p=settings().command[s.color];
  advanceShots(e,dt,player,receiveHit);
  const shield=s.color==='red'&&enemies.find(u=>u.kind==='prism-shield'&&u.hp>0);
  s.shieldDuel=!!shield&&player.y>=shield.y-60&&Math.abs(shield.x-player.x)<(s.shieldDuel?218:166);
  s.shieldDuelWait=s.shieldDuel&&enemies.some(u=>u.kind==='guard'&&u.trialUnit&&u.hp>0&&['windup','active'].includes(u.state));
  if(s.pair){stepPair(e,dt,player,hooks,receiveHit);return;}
  if(s.command){stepCommand(e,player,enemies,receiveHit,hooks);return;}
  if(s.redTactics){stepCommand(e,player,enemies,receiveHit,hooks);return;}
  if(s.shieldDuel)return;
  const busy=s.color==='red'&&enemies.some(u=>vicinity(u)&&['windup','active'].includes(u.state));
  if(pairDue(s)){if(!busy)beginPair(e,hooks);return;}
  if(!roomForCommand(s,p))return;
  stepCommand(e,player,enemies,receiveHit);
 }
 const groundSets=[['dash-cut','leap-crush','retreat-fan'],['razor-wave','heavy-cut']];
 const groundTiming={'dash-cut':[.47,.16],'leap-crush':[.52,.05],'retreat-fan':[.48,.05],'razor-wave':[.46,.06],'heavy-cut':[.55,.12]};
 function beginGroundBeat(e,s,b,player,hooks){
  const a=e.arena,kind=b.moves[b.index],g=a.ground,[base,activeTime]=groundTiming[kind];
  const duration=base+(s.ward?.hp>0?(kind==='dash-cut'||kind==='heavy-cut'?.16:.09):0);
  const f=sign(player.x-e.x,e.facing),clampX=x=>limit(x,a.playerMinX,a.playerMaxX);
  e.facing=f;
  Object.assign(b,{kind,stage:'warning',progress:0,age:0,duration,activeTime,x:e.x,y:g,dir:f,
   fromX:e.x,landX:e.x,hit:false,aimX:player.x,aimY:player.y-34});
  if(kind==='dash-cut'){
   b.landX=clampX(e.x+f*limit(Math.abs(player.x-e.x)-22,54,365));
   b.endX=clampX(b.landX+f*92);b.endY=g-38;b.y=g-38;
  }else if(kind==='leap-crush'){
   b.landX=clampX(e.x+f*limit(Math.abs(player.x-e.x)-24,0,205));
   b.x=b.landX;b.endX=b.landX;b.endY=g;
  }else if(kind==='retreat-fan'){
   const back=clampX(e.x-f*170);
   b.landX=back;b.x=back+f*23;b.y=g-84;[b.endX,b.endY]=ray(a,b.x,b.y,b.aimX,b.aimY);
  }else if(kind==='razor-wave'){
   b.x=limit(e.x+f*22,a.gates[0]+10,a.gates[1]-10);b.y=g-58;
   [b.endX,b.endY]=ray(a,b.x,b.y,b.aimX,b.aimY);
  }else{
   b.landX=clampX(e.x+f*limit(Math.abs(player.x-e.x)-91,0,220));
   b.x=b.landX;b.y=g-39;b.endX=clampX(b.landX+f*166);b.endY=b.y;
  }
  hooks.onBossPhase?.('RHYTHM_'+kind);
 }
 function poseGround(e,b){
  e.state=b.stage==='warning'?'windup':b.stage==='active'?'active':'recovery';
  e.attackKind=b.kind==='retreat-fan'||b.kind==='razor-wave'?'barrage':'slam';
  e.phaseProgress=b.progress;
 }
 function releaseGround(e,b,player,receiveHit){
  const p=settings().rhythm,a=e.arena,g=a.ground;
  if(b.kind==='leap-crush'){
   e.x=b.landX;e.y=g;
   const pad=receiveHit.bluePadding?.()??0;
   if(Math.abs(player.x-e.x)<=64+pad&&player.y>=g-91-pad)receiveHit(21,sign(player.x-e.x,b.dir),{kind:'boss-crush',owner:'boss',parryable:false});
   for(const side of [-1,1])floorBlade(e,e.x,side,'leap-shock',.49,'prism-shock',14);
  }else if(b.kind==='retreat-fan'){
   for(const offset of [-.19,0,.19])blade(e,b.x,b.y,b.endX,b.endY,'retreat-fan',p.projectileSpeed,14,offset);
  }else if(b.kind==='razor-wave'){
   blade(e,b.x,b.y,b.endX,b.endY,'razor-wave',p.projectileSpeed*.89,13);
  }
 }
 function finishGround(e,b){
  e.y=e.arena.ground;b.stage='rest';b.age=0;b.progress=0;e.phaseProgress=0;
 }
 function stepGround(e,dt,player,hooks,receiveHit){
  const s=e.encounter,p=settings().rhythm,g=e.arena.ground;
  e.clock+=dt;
  advanceShots(e,dt,player,receiveHit);
  const hold=tickRedFlinch(e,dt);
  s.time-=hold;dt-=hold;
  if(dt<=1e-8)return;
  let b=s.rhythm;
  if(e.stun>0||e.state==='stunned'&&b&&b.stage!=='rest'){
   if(!b)b=s.rhythm={kind:'interrupted'};
   if(b.stage!=='rest'){finishGround(e,b);e.projectiles.length=0;}
   e.state='stunned';e.attackKind=null;return;
  }
  if(!b){
   const moves=groundSets[(s.groundBeat??0)%groundSets.length];
   if(s.time+(moves.length===3?3.2:2.45)>settings().groundTime+1.05)return;
   s.groundBeat=(s.groundBeat??0)+1;
   b=s.rhythm={moves,index:0};
   beginGroundBeat(e,s,b,player,hooks);poseGround(e,b);return;
  }
  b.age+=dt;
  if(b.stage==='rest'){
   const rest=p.recover+(s.ward?.hp>0?.20:0);
   e.state='recovery';e.attackKind=null;e.phaseProgress=limit(b.age/rest,0,1);
   if(b.age>=rest&&!e.projectiles.length)s.rhythm=null;
   return;
  }
  if(b.stage==='warning'){
   const k=limit(b.age/b.duration,0,1);
   if(b.kind==='leap-crush'){
    e.x=mix(b.fromX,b.landX,smooth(k));
    e.y=g-150*Math.sin(Math.PI*k);
   }else if(b.kind==='retreat-fan'||b.kind==='heavy-cut')e.x=mix(b.fromX,b.landX,smooth(Math.min(1,k/.68)));
   b.progress=k;
   poseGround(e,b);
   if(b.age>=b.duration){
    b.stage='active';b.age=0;b.progress=0;
    releaseGround(e,b,player,receiveHit);poseGround(e,b);
   }
   return;
  }
  if(b.stage==='active'){
   const k=limit(b.age/b.activeTime,0,1),prev=e.x;
   if(b.kind==='dash-cut')e.x=mix(b.fromX,b.landX,1-(1-k)**2);
   const pad=receiveHit.bluePadding?.()??0;
   if((b.kind==='dash-cut'||b.kind==='heavy-cut')&&!b.hit&&player.y>=g-98-pad&&player.y-65<=g+pad){
    const ahead=(player.x-e.x)*b.dir,was=(player.x-prev)*b.dir;
    const reach=b.kind==='heavy-cut'?166:92;
    if(Math.min(ahead,was)<=reach+pad&&Math.max(ahead,was)>=-18-pad){
     b.hit=true;
     receiveHit(b.kind==='heavy-cut'?25:19,b.dir,{kind:'boss-melee',owner:'boss',move:b.kind});
     if(e.stun>0){finishGround(e,b);e.projectiles.length=0;return;}
    }
   }
   b.progress=k;poseGround(e,b);
   if(k===1){
    if(b.index+1>=b.moves.length)finishGround(e,b);
    else{b.stage='link';b.age=0;}
   }
   return;
  }
  if(b.stage==='link'){
   e.state='recovery';
   const ward=!!(s.ward?.hp>0);
   if(b.age>=p.beatGap+(ward?.13:0)&&(!ward||!e.projectiles.length)){b.index++;beginGroundBeat(e,s,b,player,hooks);poseGround(e,b);}
  }
 }
 function telegraphCommand(e,shot,kind){
  if(!shot||shot.stage==='cancel'){clearAttack(e,'commanding');return;}
  e.attackKind=kind;e.phaseProgress=shot.progress;
  e.state=shot.stage==='warning'?'windup':shot.progress<.42?'active':'recovery';
 }
 function overload(e,enemies,hooks){
  if(e.encounter.color==='blue')e.encounter.blueCleared=true;
  clean(e,enemies);enter(e,'fall','falling');e.encounter.overload=1;
  hooks.onBossPhase?.('OVERLOAD');
 }
 function stepEncounter(e,dt,player,enemies,id,hooks,receiveHit,motion={}){
  const s=e.encounter;if(!s)return false;
  const c=settings(),a=e.arena,wall=podium(a);
  tickScene(e,dt,hooks);
  if(s.mode==='entrance'){
   e.facing=sign(player.x-e.x,e.facing);
   if(!inCutscene(e))beginAscent(e,hooks);
   return true;
  }
  s.time+=dt;s.burst=Math.max(0,s.burst-dt/.64);s.overload=Math.max(0,s.overload-dt/1.15);
  if(s.phase==='PHASE_4'){globalThis.PrismFinal?.step(e,dt,player,hooks,receiveHit,sweepsBox);return true;}
  if(s.mode==='overdriveIntro'||s.mode==='overdrive'){
   PrismOverload.step(e,dt,player,hooks,receiveHit,sweepsBox,advanceShots);return true;
  }
  if(inCutscene(e)&&s.mode!=='snakeIntro'&&!(s.mode==='ascent'&&s.cutscene.kind==='blue'))return true;
  if(s.mode.startsWith('snake')||s.phase==='PHASE_4_PENDING'){
   globalThis.PrismSnake?.step(e,dt,player,enemies,id,hooks,receiveHit,sweepsBox);
   const film=s.cutscene,head=s.snake?.head;
   if(film?.kind==='snake'&&head){
    const k=smooth(limit((film.time-(film.cue+.45))/2.6,0,1));
    film.focusTarget={x:mix(e.x,head.x,k*.97),y:mix(e.y-78,head.y,k*.93)};
   }
   if(s.mode==='snake')advanceShots(e,dt,player,receiveHit);
   return true;
  }
  if(s.mode==='pending'){e.facing=sign(player.x-e.x,e.facing);return true;}
  if(s.mode==='ascent'){
   const clip=s.color==='blue'&&s.cutscene?.kind==='blue'?s.cutscene:null;
   const t=limit(s.time/(clip?clip.arrivalAt??clip.cue:s.color==='blue'?c.blueRiseTime:c.riseTime),0,1),k=smooth(t);
   e.x=mix(s.startX,wall.x,k);e.y=mix(s.startY,wall.y,k)-Math.sin(Math.PI*t)*32;
   e.facing=sign(player.x-e.x,e.facing);
   if(t===1&&!inCutscene(e))startTrial(e,player,enemies,id,hooks);
   return true;
  }
  if(s.mode==='trial'){
   e.x=wall.x;e.y=wall.y;e.facing=-1;
   const any=enemies.some(unit=>unit.trialUnit&&!unit.healingOnly&&unit.hp>0);
   const blue=s.color==='blue';
   if(s.color==='yellow'){
    if(stepYellowSweep(e,player,hooks,receiveHit))overload(e,enemies,hooks);
    return true;
   }
   if(blue?s.time>=c.blueWarning+c.blueTime||advanceBlueWaves(e,enemies,id,hooks):!any)overload(e,enemies,hooks);
   else if(s.color==='blue'){
    const before=s.blueCue;
    globalThis.BossSpectrum?.step(e,dt,player,receiveHit);
    if(before!==s.blueCue&&s.blueCue)hooks.onBossPhase?.('SPECTRUM_'+s.blueCue);
    const sweep=s.hazards.find(h=>h.kind==='sweep'&&(h.heavy||h.age<(h.warningTime??c.sweepWarning)+.46));
    const warn=sweep?.warningTime??c.sweepWarning;
    const shot=s.blueCue==='heavy-rest'?{stage:'impact',progress:.46+.54*(1-s.blueRest)}:
     sweep&&{stage:sweep.telegraph>0?'warning':'impact',progress:sweep.telegraph>0?1-sweep.telegraph/warn:limit((sweep.age-warn)/.46,0,1)};
    telegraphCommand(e,shot,'barrage');
   }else trialsRhythm(e,dt,player,enemies,hooks,receiveHit);
   return true;
  }
  if(s.mode==='fall'){
   const t=limit(s.time/c.fallTime,0,1);
   e.x=mix(s.startX,center(a),1-(1-t)**2);
   e.y=mix(s.startY,a.ground,t*t)-Math.sin(Math.PI*t)*18;
   if(t===1){
    enter(e,'stagger','stunned');s.exposed=c.breakTime;e.timer=s.exposed;s.burst=1;
    hooks.onBossPhase?.('EXPOSED');
   }
   return true;
  }
  if(s.mode==='stagger'){
   if(s.queuedSnake&&s.time>=.55){beginPhaseThree(e,enemies,hooks);return true;}
   s.exposed=Math.max(0,c.breakTime-s.time);e.timer=s.exposed;
   if(s.exposed===0){enter(e,'ground','idle');e.stun=0;}
   return true;
  }
  if(s.mode==='ground'&&tickWard(e,dt,motion,hooks)){s.time-=dt;return true;}
  if(s.mode==='ground'&&!(s.rhythm?.parryBroken&&e.stun>0)&&!(e.redFlinch>0)&&(!s.rhythm&&s.time>=c.groundTime-.45||s.time>=c.groundTime+1.05)){
   clean(e,enemies);s.round++;s.color=colors[s.round%colors.length];
   beginAscent(e,hooks);return true;
  }
  if(s.mode==='ground'){
   if(globalThis.PrismGroundOne?.active(e))PrismGroundOne.step(e,dt,player,hooks,receiveHit,{advanceShots,tickRedFlinch,sweepsBox,groundTime:c.groundTime});
   else stepGround(e,dt,player,hooks,receiveHit);
   return true;
  }
  return false;
 }
 function resize(e,ratio){
  const s=e.encounter;
  if(s.startX!==undefined)s.startX*=ratio;
  for(const shape of [s.pair,s.rhythm])if(shape)for(const k of ['x','endX','fromX','landX','aimX'])if(Number.isFinite(shape[k]))shape[k]*=ratio;
  if(s.command?.kind==='red')s.command.x=aimCommand(e,{x:s.command.x*ratio},s.redTactics?13:s.command.half);
  if(s.yellowSweep)s.nodes.forEach((n,i)=>{n.x=yellowLane(e.arena,i);});
  globalThis.PrismGroundOne?.resize(e,ratio);
  globalThis.BossSpectrum?.resize(e,ratio);globalThis.PrismSnake?.resize(e,ratio);globalThis.PrismFinal?.resize(e,ratio);globalThis.PrismOverload?.resize(e,ratio);
 }
 function stepShield(e,dt,p,receive,hold=false){
  if(e.stun>0)return;
  const c=settings().shieldGuard,offset=p.x-e.x,distance=Math.abs(offset);
  if(e.state==='windup'){
   if((e.timer-=dt)<=0){e.timer=.16;e.state='active';e.attackHit=false;e.lungeLeft=c.advance;}
  }else if(e.state==='active'){
   const advance=Math.min(e.lungeLeft??0,280*dt,Math.max(0,offset*e.facing-43));
   e.x+=advance*e.facing;e.lungeLeft=(e.lungeLeft??0)-advance;
   const front=(p.x-e.x)*e.facing,pad=receive.bluePadding?.()??0;
   if(!e.attackHit&&front>=-14-pad&&front<=c.reach+pad&&p.y>e.y-87-pad&&p.y<e.y+44+pad){
    e.attackHit=true;receive(21,e.facing,{kind:'shield-melee',owner:'boss'});
   }
   if(e.state==='active'&&(e.timer-=dt)<=0){e.state='recovery';e.timer=e.firstDuel?.62:.78;}
  }else if(e.state==='recovery'){
   if((e.timer-=dt)<=0)e.state='idle';
  }else{
   if(distance<=c.aggro&&Math.abs(p.y-e.y)<125)e.engaged=true;
   if(!e.engaged)return;
   e.facing=sign(offset,e.facing);
   if(distance>c.engage)e.x+=e.facing*Math.min(distance-c.engage,(e.firstDuel?175:155)*dt);
   else if(!hold&&p.y>e.y-87&&p.y<e.y+42){e.state='windup';e.timer=e.windupDuration;}
  }
 }
 const SPEAR=Object.freeze({active:.17,recovery:.64,speed:410,reach:98});
 function stepEscort(b,u,dt,player,enemies,receive){
  const s=b?.encounter;
  if(!u.spear||s?.mode!=='trial'||!s.redTactics)return false;
  const a=b.arena,g=a.ground,profile=SPEAR,edge=x=>limit(x,a.enemyMinX,a.enemyMaxX);
  if(u.stun>0){
   u.spearHop=null;u.spearPlatform=null;u.state='stunned';
   if(u.y<g||u.vy<0){u.vy+=1280*dt;u.y=Math.min(g,u.y+u.vy*dt);if(u.y>=g)u.vy=0;}
   return true;
  }
  if(u.state==='stunned')u.state='idle';
  const chasing=s.command?.stage==='warning';
  if(u.spearHop){
   const hop=u.spearHop;hop.age=Math.min(hop.duration,hop.age+dt);
   const q=hop.age/hop.duration;
   u.y=mix(hop.fromY,hop.toY,q)-Math.sin(Math.PI*q)*hop.arc;
   if(q>=1){u.y=hop.toY;u.spearHop=null;u.spearPlatform=hop.platform;u.state='idle';}
   return true;
  }
  const platform=a.platforms?.[u.spearShelf];
  const playerOnShelf=!!platform&&player.y<=platform.y+17&&player.x>=platform.left-18&&player.x<=platform.right+18;
  if(u.state==='idle'){
   if(u.spearPlatform!=null&&(!playerOnShelf||chasing||!platform||u.x<platform.left||u.x>platform.right)){
    u.spearHop={age:0,duration:.31,fromY:u.y,toY:g,arc:7,platform:null};u.state='hop';return true;
   }
   if(u.spearPlatform==null&&platform&&playerOnShelf&&!chasing&&Math.abs(u.x-player.x)<280&&u.y===g&&u.x>platform.left+13&&u.x<platform.right-13){
    u.spearHop={age:0,duration:.45,fromY:g,toY:platform.y,arc:36,platform:u.spearShelf};u.state='hop';return true;
   }
   // Air knockback is separate from the authored leap.
   if(u.spearPlatform==null&&(u.y<g||u.vy<0)){u.vy+=1280*dt;u.y=Math.min(g,u.y+u.vy*dt);if(u.y===g)u.vy=0;return true;}
  }
  if(u.state==='windup'){
   if((u.timer-=dt)<=0){u.state='active';u.timer=profile.active;u.attackHit=false;}
   return true;
  }
  if(u.state==='active'){
   const old=u.x,pad=receive.bluePadding?.()??0;
   const step=Math.min(dt,Math.max(0,u.timer))*profile.speed*u.facing;
   u.x=u.spearPlatform!=null&&platform?limit(old+step,platform.left+9,platform.right-9):edge(old+step);
   const tip=u.y-46,reach=profile.reach+13+pad,near=14+pad;
   const before=(player.x-old)*u.facing,after=(player.x-u.x)*u.facing;
   if(!u.attackHit&&Math.max(before,after)>=-near&&Math.min(before,after)<=reach
      &&tip>=player.y-65-pad&&tip<=player.y+3+pad){
    u.attackHit=true;receive(GameConfig.red.enemy.damage,u.facing,{kind:'spear-thrust',owner:'boss'});
   }
   if(u.state==='active'&&(u.timer-=dt)<=0){u.state='recovery';u.timer=profile.recovery;}
   return true;
  }
  if(u.state==='recovery'){if((u.timer-=dt)<=0)u.state='idle';return true;}

  const dx=player.x-u.x,distance=Math.abs(dx),side=(u.x-player.x)*u.flank>=18;
  u.facing=sign(dx,u.facing);
  const peer=enemies.find(v=>v!==u&&v.spear&&v.hp>0);
  const shield=enemies.find(v=>v.kind==='prism-shield'&&v.hp>0);
  const busy=enemies.some(v=>v!==u&&vicinity(v)&&['windup','active'].includes(v.state));
  const sameHeight=player.y>=u.y-43&&player.y<=u.y+44;
  if(side&&sameHeight&&distance>=69&&distance<=163&&!s.command&&!pausesMelee(b,u)&&!busy&&s.time>=u.spearReadyAt){
   u.state='windup';u.timer=u.windupDuration;u.attackHit=false;u.spearReadyAt=s.time+1.85;return true;
  }
  const flank=player.x+u.flank*(s.shieldDuel?148:118);
  // The near escort stays behind the tower while it has a clear line to the player.
  const behind=shield&&(shield.x-player.x)*u.flank>35?shield.x+u.flank*86:flank;
  const waiting=shield&&u.flank===Math.sign(shield.x-player.x)?behind:flank;
  let goal=chasing?player.x:playerOnShelf&&u.spearPlatform==null?(platform.left+platform.right)/2:waiting;
  if(peer&&Math.abs(peer.x-u.x)<53&&!chasing)goal+=u.flank*46;
  if(u.spearPlatform!=null&&platform)goal=limit(goal,platform.left+10,platform.right-10);
  const delta=edge(goal)-u.x,speed=chasing?136:s.shieldDuel?83:116;
  if(Math.abs(delta)>6&&(!chasing||distance>23))u.x=edge(u.x+sign(delta)*Math.min(speed*dt,Math.abs(delta)));
  return true;
 }
 globalThis.PrismBoss={spawn,step,noteHit,stepEscort,takeDamage,stepEncounter,stepShield,pausesMelee,protectedBoss,wardHit,resize,triggerBossCutscene,inCutscene,entranceShot,beginFinale,beginPhaseThree};
})();

