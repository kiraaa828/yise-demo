(() => {
'use strict';
const PERIOD=2.35, SWEEP_SPEED=1720, FLOOR_HEIGHT=40, GAP_HEIGHT=180;
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const points=(boss)=>({
 left:boss.arena.gates?.[0]??boss.arena.enemyMinX, right:boss.arena.gates?.[1]??boss.arena.enemyMaxX, ground:boss.arena.ground,
 flightLine:Math.min(...(boss.arena.platforms||[]).map(p=>p.y),boss.arena.ground-120)-12
});
function prepare(boss,zone,t){
 if(zone.spectrum)return zone.spectrum;
 return zone.spectrum={lastPlayerX:null,nextPillar:.78,nextSweep:.18,pillarCount:0,sweepCount:0,nextFloorBeam:t,heavyRestUntil:0};
}
function entry(zone,kind,x,width,dir,speed,gapY,gapHeight,telegraph=0){
 const hazard={kind,x,width,dir,speed,gapY,gapHeight,telegraph,warningTime:telegraph,age:0,hit:false};
 zone.hazards.push(hazard);return hazard;
}
function pillar(zone,s,b){
 const dir=s.pillarCount%2===0?1:-1;
 const offsets=[-32,13,37,-7], gapY=b.flightLine-78+offsets[s.pillarCount%offsets.length];
 entry(zone,'pillar',dir>0?b.left+19:b.right-19,38,dir,GameConfig.bossEncounter.pillarSpeed,gapY,GAP_HEIGHT);
 s.pillarCount++;
}
function sweep(zone,s,b,player){
 let dir=s.sweepCount%2===0?1:-1;
 const lead=SWEEP_SPEED*.295;
 if((dir>0?player.x-b.left:b.right-player.x)<Math.min(lead,(b.right-b.left)*.42))dir=-dir;
 // Spawn within one fixed approach distance of the target lane. Starting hit-to-hit
 // timing consequently stays predictable, rather than depending on arena width.
 const c=GameConfig.bossEncounter,heavy=s.sweepCount===0,width=heavy?64:48;
 const x=clamp(player.x-dir*lead,b.left+width/2,b.right-width/2);
 entry(zone,'sweep',x,width,dir,SWEEP_SPEED,null,null,heavy?c.heavySweepWarning:c.sweepWarning).heavy=heavy;
 s.sweepCount++;
}
function advance(zone,s,b,dt,player,receiveHit){
 const startPlayer=s.lastPlayerX??player.x;
 for(const h of zone.hazards){
  h.age+=dt;
  const movement=Math.max(0,dt-h.telegraph);
  h.telegraph=Math.max(0,h.telegraph-dt);
  if(!movement)continue;
  const oldX=h.x,edge=h.dir>0?b.right-h.width/2:b.left+h.width/2;
  const end=h.x+h.dir*h.speed*movement;
  h.x=h.dir>0?Math.min(edge,end):Math.max(edge,end);h.finished=(end-edge)*h.dir>=0;
  if(h.finished&&h.heavy){
   const t=zone.time-GameConfig.bossEncounter.blueWarning;
   s.heavyRestUntil=t+GameConfig.bossEncounter.heavySweepRest;
   s.nextSweep=Math.max(s.nextSweep,s.heavyRestUntil+.52);
  }
  const pad=receiveHit.bluePadding?.()??0;
  const a=oldX-startPlayer,c=h.x-player.x,half=h.width/2+14+pad;
  if(h.hit||Math.min(a,c)>half||Math.max(a,c)<-half)continue;
  const gapped=h.kind==='pillar';
  const bodyInsideGap=gapped&&player.y-65>=h.gapY-h.gapHeight/2&&player.y+3<=h.gapY+h.gapHeight/2;
  if(bodyInsideGap)continue;
  h.hit=true;
  const source={kind:gapped?'spectral-pillar':'spectral-beam',owner:'boss',blueOnly:true,parryable:!gapped};
  receiveHit(gapped?11:18,h.dir,source);
 }
 s.lastPlayerX=player.x;
 zone.hazards=zone.hazards.filter(h=>!h.finished);
}
function step(boss,dt,player,receiveHit){
 const zone=boss.encounter;
 if(!zone||zone.mode!=='trial'||zone.color!=='blue')return;
 const warning=GameConfig.bossEncounter.blueWarning, t=zone.time-warning, b=points(boss),center=(b.left+b.right)/2;
 zone.hazards??=[];
 zone.floorBeamY=b.ground-FLOOR_HEIGHT;
 if(t<0){
  const p=clamp(zone.time/warning,0,1);
  zone.floorBeamCharge=p;
  zone.floorBeamActive=false;return;
 }
 const s=prepare(boss,zone,t);
 zone.floorBeamCharge=1;zone.floorBeamActive=true;
 // Move existing hazards before spawning new ones so an announced sweep
 // does not quietly lose one integration tick of telegraph.
 if(Number.isFinite(dt)&&dt>0)advance(zone,s,b,Math.min(dt,.25),player,receiveHit);
 const resting=t<(s.heavyRestUntil??0);
 if(!resting&&!zone.hazards.some(h=>h.heavy)&&t+1e-8>=s.nextSweep){sweep(zone,s,b,player);s.nextSweep=t+PERIOD;}
 const heavy=zone.hazards.find(h=>h.kind==='sweep'&&h.heavy);
 zone.blueCue=resting?'heavy-rest':heavy?(heavy.telegraph>0?'heavy-tell':'heavy-fire'):null;
 zone.blueRest=resting?(s.heavyRestUntil-t)/GameConfig.bossEncounter.heavySweepRest:0;
 // A sweep owns its warning and approach beat; the heavy opener clears before rest starts.
 const sweepBeat=resting||!!heavy||zone.hazards.some(h=>h.kind==='sweep'&&!h.hit&&(h.telegraph>0||h.age<(h.warningTime??GameConfig.bossEncounter.sweepWarning)+.37));
 if(!sweepBeat&&t+1e-8>=s.nextPillar&&t+.28<s.nextSweep){pillar(zone,s,b);s.nextPillar=t+1.08;}
 if(player.y>=zone.floorBeamY&&t>=s.nextFloorBeam){
  s.nextFloorBeam=t+.42;
  receiveHit(9,player.x<center?-1:1,{kind:'spectral-floor-beam',owner:'boss',blueOnly:true,parryable:false});
 }
}
function resize(boss,ratio){
 const zone=boss.encounter;
 if(!zone||!Number.isFinite(ratio)||ratio<=0)return;
 const b=points(boss);
 for(const h of zone.hazards||[])h.x=clamp(h.x*ratio,b.left+h.width/2,b.right-h.width/2);
 if(zone.spectrum){
  if(zone.spectrum.lastPlayerX!==null)zone.spectrum.lastPlayerX*=ratio;
 }
}
globalThis.BossSpectrum={step,resize};
})();

