'use strict';
(() => {
const canvas=document.querySelector('#scene'),ctx=canvas.getContext('2d');
const $=s=>document.querySelector(s), keys=new Set();
const B=globalThis.InkBindings;
let settingsStorage;try{settingsStorage=globalThis.localStorage;}catch{}
const bindings=B.create(settingsStorage),heldInputs=new Map();
const guide=globalThis.PracticeGuide?.create();
let guideDrawKey='';
let chargeInput=null,lastFilmInputKind=null;
let shortDash=null,dashBufferUntil=-1,dashReadyAt=0;
const clearDash=()=>{shortDash=null;dashBufferUntil=-1;};
function clearHeldInputs(){keys.clear();heldInputs.clear();chargeInput=null;clearDash();}
const config=GameConfig,world=config.world,storyConfig=config.story;
const WORLD=world.length, GROUND=world.ground;
let sceneMode='street',arena=null,streetReturn=null;
const bounds=()=>arena||world;
const clampX=value=>Math.max(bounds().playerMinX,Math.min(bounds().playerMaxX,value));
const blinkFeedback=config.colors.yellow.blinkFeedback;
const counterFeedback=config.red.guard.counter,blueFeedback=config.colors.blue;
const motion=CharacterTuning.values;
const combat=RedCombat.create(motion);
const inkFx=InkEffects.create();
let width=1280,height=720,scale=1,camera=0,time=0,last=0,mode='title',previous='walk',x=world.startX,walk=0;
let storyIndex=-1,storyUntil=0,encounter=0,shots=[],sparks=[],shotCount=0,hitFlash=0,sound=false,audio=null,foot=0;
let velocityX=0,lastGroundTime=0;
let blinkEffect=null,blinkFlashOpacity=0;
let yellowBlinkUntil=0,yellowBlinkBufferUntil=0;
let counterFocusAge=null,counterFocusVisible=false;
let gaitDistance=0,moving=false,facing=1,animation='idle';
const footDust=Array.from({length:config.scene.atmosphere.footDust},()=>({birth:-Infinity}));
let footDustCursor=0;
const jumpSettings=config.player.jump;
let blueFlying=false,blueTakeoffPending=false,blueFlightUsed=0,blueSpentStep=0;
const blueStamina=()=>Math.max(0,motion.blueFlightTime-blueFlightUsed);
let labWorldVisualTime=0,sfx=null;
const bossMusic=globalThis.InkBossMusic?.create();
const blueMotion={clock:0,wing:'perch',wingAge:9,open:.63,vortex:0,guardCue:0,strike:null};
function clearBluePresentation(){
 Object.assign(blueMotion,{clock:0,wing:'perch',wingAge:9,open:.63,vortex:0,guardCue:0,strike:null});
 combat.clearBlueCinematic();
}
function stepBluePresentation(dt,rawDt,fight){
 if(activeColor==='blue'){
  const wing=blueFlying?'flight':grounded?'perch':'glide';
  if(wing!==blueMotion.wing){blueMotion.wing=wing;blueMotion.wingAge=0;}
  blueMotion.clock+=dt;blueMotion.wingAge+=dt;
  const target=wing==='flight'?1:wing==='glide'?(velocityY>0?.72:.77):.63;
  blueMotion.open+=(target-blueMotion.open)*(1-Math.exp(-14*dt));
 }
 const desired=activeColor==='blue'&&fight.blueWindow>0?1:0;
 blueMotion.vortex+=(desired-blueMotion.vortex)*(1-Math.exp(-(desired?32:24)*Math.min(rawDt,.08)));
 if(blueMotion.vortex<.005)blueMotion.vortex=0;
 blueMotion.guardCue=Math.max(0,blueMotion.guardCue-rawDt);
 if(blueMotion.strike){
  blueMotion.strike.age+=dt;
  if(blueMotion.strike.age>=blueMotion.strike.life)blueMotion.strike=null;
 }
}
function castBluePresented(cursor,volley=false){
 const body=combatBody(),aim=combatPointer(cursor),charges=volley?combat.view().blueCharges:0;
 if(!combat.castBlue(body,aim,volley))return false;
 const dx=aim?aim.x-body.x:body.facing,dy=aim?aim.y-(body.y-blueFeedback.feather.originHeight):0;
 const length=Math.hypot(dx,dy)||1;
 const life=volley?Math.max(.38,(charges*blueFeedback.volley.feathersPerCharge-1)*blueFeedback.volley.spacing+.17):.19;
 blueMotion.strike={volley,charges,age:0,life,dx:dx/length,dy:dy/length,dir:Math.abs(dx/length)>.18?Math.sign(dx):body.facing};
 if(volley){guide?.cast(charges);AudioManager.blueVolley(charges*blueFeedback.volley.feathersPerCharge);}
 else AudioManager.swing('blue');
 return true;
}
function stopBlueFlight(){blueTakeoffPending=false;if(blueFlying){blueFlying=false;velocityY=0;}}
function startBlueFlight(){clearDash();blueTakeoffPending=false;blueFlying=true;velocityX=0;velocityY=0;jumpRequest=null;AudioManager.blueWing();}
let playerY=GROUND,velocityY=0,grounded=true,jumpsUsed=0,maxJumps=config.player.maxJumps,jumpKind='none',jumpAge=0,jumpRequest=null,jumpPreparation=0,landingTimer=0,jumpHeld=false,jumpRing=null;
function canAirJump(){return !grounded&&playerY<GROUND&&jumpsUsed>0&&jumpsUsed<maxJumps;}
function jumpDown(){
 if(finaleEnding||mode==='lab'&&combat.isBossCutscene())return;
 if(!activePlay()||jumpHeld||blinkPending())return;
 if(mode==='lab'&&activeColor==='blue'&&!grounded&&jumpsUsed>=2&&blueStamina()>0&&!combat.isLocked()&&!combat.view().hurt){
  jumpHeld=true;startBlueFlight();return;
 }
 if(mode==='lab'&&combat.isLocked()){
  if(canAirJump()&&combat.bufferAirJump())jumpHeld=true;
  return;
 }
 jumpHeld=true;jumpRequest=time;
}
function jumpUp(){jumpHeld=false;stopBlueFlight();if(activePlay()&&!blinkPending()&&velocityY<jumpSettings.releaseVelocity)velocityY=jumpSettings.releaseVelocity;}
function kickFootDust(count,direction=0){
 if(!footDust.length)return;
 for(let i=0;i<count;i++){
  const serial=footDustCursor++,p=footDust[serial%footDust.length];
  const scatter=(serial*17%23)/23;
  p.x=x+(scatter-.5)*21;p.y=playerY-1;p.birth=time;
  p.vx=(direction||(i%2?-1:1))*(15+scatter*28);
  p.vy=-10-scatter*26;
  p.opacity=.38+scatter*.20;
  p.size=i%4===0?2:1;
 }
}
function beginJump(second){
 grounded=false;jumpsUsed=second?jumpsUsed+1:1;jumpKind=second?'second':'first';
 jumpAge=0;jumpRequest=null;landingTimer=0;jumpPreparation=second?0:jumpSettings.preparation;
 velocityY=second?jumpSettings.secondVelocity:0;
 blueTakeoffPending=second&&jumpHeld&&mode==='lab'&&activeColor==='blue';
 kickFootDust(second?4:7,-facing);
 if(second){
  jumpRing={x,y:playerY,age:0};
  if(mode==='lab')combat.resetAirCombo();
 }
 tone(second?300:165,.12,'triangle',.025);
}
function landPlayer(at){
 blueTakeoffPending=false;
 playerY=at;velocityY=0;grounded=true;blueFlightUsed=0;lastGroundTime=time;jumpsUsed=0;jumpKind='none';landingTimer=jumpSettings.landing;
 kickFootDust(8);tone(72,.07,'triangle',.022);
}
function settleSanctum(oldX,oldY){
 if(!arena)return;
 if(grounded){if(!SanctumGeometry.support(arena,x,playerY))grounded=false;return;}
 if(velocityY<0)return;
 const y=SanctumGeometry.landing(arena,oldX,oldY,x,playerY);
 if(y!==null){stopBlueFlight();landPlayer(y);if(!SanctumGeometry.support(arena,x,playerY))grounded=false;}
}
function updateJump(dt){
 blueSpentStep=0;
 if(grounded)blueFlightUsed=0;
 landingTimer=Math.max(0,landingTimer-dt);
 if(jumpRing&&(jumpRing.age+=dt)>=jumpSettings.secondRingDuration)jumpRing=null;
 if(grounded)lastGroundTime=time;
 if(jumpRequest!==null){
  const groundJump=CharacterTuning.canGroundJump(grounded,time-lastGroundTime,jumpsUsed);
  const airJump=canAirJump();
  const age=time-jumpRequest;
  if((groundJump||airJump)&&age<=Math.max(motion.jumpBuffer,dt)+1e-8)beginJump(!groundJump);
  else if(age>=motion.jumpBuffer)jumpRequest=null;
 }
 if(grounded)return;
 jumpAge+=dt;
 if(blueTakeoffPending&&jumpAge>=blueFeedback.flight.takeoffHold){
  // Keep the second jump's initial lift; a tap never spends flight stamina.
  if(!jumpHeld||activeColor!=='blue'||blueStamina()<=0||combat.view().hurt)blueTakeoffPending=false;
  else if(!combat.isLocked())startBlueFlight();
 }
 if(blueFlying){
  if(activeColor!=='blue'||!jumpHeld||blueStamina()<=0)stopBlueFlight();
  else{
   const vertical=(keys.has('s')||keys.has('arrowdown')?1:0)-(keys.has('w')||keys.has('arrowup')?1:0),horizontal=moveDirection();
   const speed=motion.blueFlightSpeed/(Math.hypot(horizontal,vertical)||1);
   const slice=Math.min(dt,blueStamina());
   velocityX=horizontal*speed;velocityY=vertical*speed;blueSpentStep=slice;
   playerY=Math.max(GROUND-blueFeedback.flight.ceiling,playerY+velocityY*slice);
   blueFlightUsed+=slice;
   if(playerY>=GROUND){blueFlightUsed=0;stopBlueFlight();}
   else if(blueStamina()<=1e-8){stopBlueFlight();return;}
   else return;
  }
 }
 if(jumpPreparation>0){
  jumpPreparation=Math.max(0,jumpPreparation-dt);
  if(jumpPreparation===0)velocityY=jumpHeld?-motion.jumpSpeed:Math.max(-motion.jumpSpeed,jumpSettings.releaseVelocity);
  return;
 }
 const air=mode==='lab'?combat.airMotion(dt):null;
 if(air?.dropY!=null){
  velocityY=dt>0?(air.dropY-playerY)/dt:0;
  playerY=air.dropY;
 }else{
  const fallTime=Math.max(0,dt-(air?.hold||0));
  if(air?.hold>0)velocityY=0;
  velocityY+=motion.gravity*fallTime;
  playerY+=velocityY*fallTime;
 }
 if(!arena&&playerY>=GROUND&&velocityY>=0)landPlayer(GROUND);
}
function updateHorizontal(dt,locked){
 if(locked){velocityX=0;return;}
 const max=motion.moveSpeed*(mode==='encounter'?config.player.encounterSpeedScale:1);
 const control=grounded?1:motion.airControl;
 if(control===0){velocityX=Math.max(-max,Math.min(max,velocityX));return;}
 const target=walk*max*control;
 const rate=walk?motion.acceleration:grounded?motion.groundDeceleration:motion.acceleration;
 const difference=target-velocityX;
 velocityX=rate===0?target:velocityX+Math.sign(difference)*Math.min(Math.abs(difference),rate*control*dt);
 velocityX=Math.max(-max,Math.min(max,velocityX));
}
function verticalPose(){if(!grounded)return velocityY>110?'fall':jumpKind==='second'?'jump-second':'jump-first';return landingTimer>0?'land':null;}
function verticalFrame(){
 if(grounded)return landingTimer>jumpSettings.landing/2?10:11;
 if(velocityY>110)return velocityY>300?9:8;
 if(jumpKind==='second')return jumpAge<.04?4:velocityY< -155?5:7;
 if(jumpPreparation>0)return 0;
 return velocityY< -300?1:velocityY< -60?2:3;
}
// Progression can still disable the air jump when a later chapter needs to gate it.
window.CharacterCapabilities={setAirJumpUnlocked(value){maxJumps=value?config.player.maxJumps:config.player.lockedMaxJumps;}};
let sessionMode='lab';
let activeColor='red',qHeld=false,wheelVisible=false,touchWheel=false,uiTime=0,effects=[];
let wheelChoice=null,wheelAnchor=null,wheelCenter=null,switchPulse=null;
const wheelFocus=config.input.wheelFocus,wheelSector=Math.PI*2/ColorSystem.wheel.length;
let wheelFocusAt=0,wheelFocusFrom=0,wheelFocusOn=false,wheelLens={scale:1,dx:0,dy:0};
const wheelMotion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
const wheelSlow=config.input.wheelSlow;
let wheelSlowStart=null,wheelCooldownUntil=0,wheelRecovery=null,activeTimeScale=1,wheelRingVisible=false;
const cooldowns={};
let finalBlack=false,lockRipple=null,finaleShown=false,finaleEnding=false;
function beginFinalBlack(){
 sfx?.cancelVolley();
 if(finalBlack)return;
 finalBlack=true;
 closeWheel();cancelBlink();stopBlueFlight();clearBluePresentation();
 wheelRecovery=null;chargeInput=null;blueFlightUsed=0;counterFocusAge=null;
 combat.cancelPending();combat.clearGuard();combat.setBlueEquipped(false);
 activeColor='red';lastColor=null;cooldownEnds.clear();
 $('#game').setAttribute('data-final-black','true');$('#hint').classList.add('hidden');
}
function clearFinalPresentation(){
 finalBlack=false;finaleShown=false;finaleEnding=false;
 lockRipple?.cancel();lockRipple=null;
 $('#game').setAttribute('data-final-black','false');
 $('#game').style.setProperty('--final-desat','0');
 $('#boss-victory').classList.add('hidden');
 $('#final-lock').classList.add('hidden');
 lastColor=null;
}
function showColorLock(){
 const el=$('#final-lock');
 el.classList.remove('hidden');
 lockRipple?.cancel();
 const reduced=wheelMotion?.matches;
 lockRipple=el.animate([{opacity:.92,scale:reduced?'1':'.92'},{opacity:0,scale:reduced?'1':'1.05'}],
  {duration:650,easing:'ease-out',fill:'forwards'});
 lockRipple.onfinish=()=>el.classList.add('hidden');
}
function finalDesaturation(){
 const c=combat.bossCutscene();
 return finalBlack?(c?.kind==='finalIntro'?cinemaRange(c.time,1.05,3.65):1):0;
}
function showFinalVictory(){
 if(finaleShown)return;
 finaleShown=true;mode='victory';clearHeldInputs();closeWheel();cancelBlink();counterFocusAge=null;
 $('#boss-victory').classList.remove('hidden');
 $('header').inert=true;$('#final-retry').focus?.();
}
function activeAbility(){return ColorSystem.get(activeColor);}
function activePlay(){return mode==='lab'||mode==='walk'||mode==='encounter';}
const unitClamp=t=>Math.max(0,Math.min(1,t));
const easeTime=t=>{const p=unitClamp(t);return p*p*(3-2*p);};
const easeScale=(a,b,t)=>t<=0?a:t>=1?b:a+(b-a)*easeTime(t);
// Source scales are ceilings, not multipliers. Blue E's hard stop is sliced out of the physics step separately.
const getActiveTimeScale=(wheelScale,blueScale=1)=>Math.min(wheelScale,blueScale);
function getWheelTimeScale(){
 if(wheelSlowStart!==null){
  const age=uiTime-wheelSlowStart;
  if(age<wheelSlow.limit)return easeScale(1,wheelSlow.scale,age/wheelSlow.enter);
  return easeScale(wheelSlow.scale,1,(age-wheelSlow.limit)/wheelSlow.exit);
 }
 if(wheelRecovery){
  const amount=(uiTime-wheelRecovery.at)/wheelSlow.exit;
  if(amount<1)return easeScale(wheelRecovery.from,1,amount);
 }
 return 1;
}
function wheelFocusAmount(){
 return easeScale(wheelFocusFrom,wheelFocusOn?1:0,(uiTime-wheelFocusAt)/(wheelFocusOn?wheelFocus.enter:wheelFocus.exit));
}
function focusWheel(on){
 if(wheelFocusOn===on)return;
 wheelFocusFrom=wheelFocusAmount();wheelFocusAt=uiTime;wheelFocusOn=on;
}
// Crop only within the already-rendered viewport. The normal world camera, gate
// clamping, zoomed aim inversion and previous red/blue camera effects stay independent.
function heroViewport(){
 const z=scale*2,groundPixel=Math.round((GROUND+(height/scale-700)/2)/2);
 return {x:(Math.round(x/2)-Math.round(camera/2))*z-(canvas.width*z-width)/2,
  y:(groundPixel+Math.round((playerY-GROUND)/2)-23)*z-(canvas.height*z-height)/2};
}
function wheelLensFor(z){
 if(z===1)return {scale:1,dx:0,dy:0};
 const h=heroViewport();
 const shift=(size,p)=>-Math.max(0,Math.min((z-1)*size,z*p-size/2));
 return {scale:z,dx:shift(width,h.x),dy:shift(height,h.y)};
}
const cinemaEase=(n)=>{const t=Math.max(0,Math.min(1,n));return t*t*(3-2*t);};
const cinemaRange=(t,a,b)=>cinemaEase((t-a)/Math.max(.001,b-a));
const filmShots={
 entrance:{pushStart:1.30,pushEnd:2.30,returnAt:2.80,zoom:.10},
 blue:{pushStart:.64,pushEnd:1.85,returnAt:4.85,zoom:.33},
 overdrive:{pushStart:.36,pushEnd:1.65,returnAt:4.55,zoom:.20},
 snake:{pushStart:.45,pushEnd:1.80,returnAt:6.45,zoom:.38},
 finalIntro:{pushStart:.55,pushEnd:1.85,returnAt:5.95,zoom:.36}
};
function filmPush(clip){
 const shot=filmShots[clip.kind];
 return shot?cinemaRange(clip.time,shot.pushStart,shot.pushEnd)*(1-cinemaRange(clip.time,shot.returnAt,clip.duration)):0;
}
function filmSubject(clip){
 if(clip.kind==='entrance')return globalThis.PrismBoss?.entranceShot(clip,arena)?.focus??clip.focus;
 if(clip.kind!=='finalIntro')return clip.focus;
 const share=cinemaRange(clip.time,2.40,4.45);
 const boss=clip.focus;
 return {x:x+(boss.x-x)*share,y:playerY-48+(boss.y-playerY+48)*share};
}
function filmLens(clip){
 if(wheelMotion?.matches)return {scale:1,dx:0,dy:0};
 const t=clip.time, shot=filmShots[clip.kind];
 if(!shot){
  // Preserve the fast, existing last-blow punch-in.
  const push=cinemaEase(t/.36)*cinemaEase((clip.duration-t)/.34),z=1+(clip.kind==='finalFinish'?.29:.12)*push;
  const fx=(clip.focus.x-camera)*scale,fy=(clip.focus.y+(height/scale-700)/2)*scale;
  const shift=(size,p)=>-Math.max(0,Math.min((z-1)*size,(p-size*.5)*.14*push+(z-1)*size*.5));
  const d=t-clip.cue,a=(d<0?0:Math.max(0,1-d/.26)**2)*5;
  return {scale:z,dx:Math.max(-(z-1)*width,Math.min(0,shift(width,fx)+Math.sin(d*91)*a)),
   dy:Math.max(-(z-1)*height,Math.min(0,shift(height,fy)+Math.cos(d*77)*a*.7))};
 }
 const push=filmPush(clip);
 // Relax the crop on long silhouettes; refocus briefly at the signature impact.
 const breathe=clip.kind==='snake'?.055*cinemaRange(t,3.65,5.7):clip.kind==='finalIntro'?.055*cinemaRange(t,4.55,5.45):0;
 const accent=clip.kind==='entrance'?0:.025*Math.exp(-Math.abs(t-clip.cue-.16)*4);
 const z=1+(shot.zoom-breathe+accent)*push,o=filmSubject(clip);
 const fx=(o.x-camera)*scale,fy=(o.y+(height/scale-700)/2)*scale;
 const d=t-clip.cue,shock=(d<0||clip.kind==='entrance'?0:Math.max(0,1-d/.34)**2)*(clip.kind==='snake'?6:4);
 const shift=(size,p,shake)=>Math.max(-(z-1)*size,Math.min(0,size*.5-z*p+shake));
 return {scale:z,dx:shift(width,fx,Math.sin(d*71)*shock),dy:shift(height,fy,Math.cos(d*63)*shock*.5)};
}
function renderedBossFilm(){return arena&&(mode==='lab'||mode==='pause'&&previous==='lab')?combat.bossCutscene():null;}
function drawBossSubtitle(){
 const title=$('#boss-subtitle'),clip=renderedBossFilm();
 const reveal=clip?.subtitleAt??0,hide=clip?.subtitleEndAt??clip?.subtitleDuration;
 if(!clip?.text||clip.time<reveal||clip.time>=hide){title.classList.add('hidden');title.textContent='';return;}
 if(title.textContent!==clip.text)title.textContent=clip.text;
 title.classList.remove('hidden');
 const alpha=cinemaEase((clip.time-reveal)/.19)*cinemaEase((hide-clip.time)/.36);
 title.style.opacity=alpha.toFixed(3);
}
function drawWheelFocus(){
 const stage=renderedBossFilm();
 const lens=stage?.active?filmLens(stage):wheelLensFor(wheelMotion?.matches?1:1+(wheelFocus.scale-1)*wheelFocusAmount());
 const z=lens.scale;
 if(lens.scale!==wheelLens.scale||lens.dx!==wheelLens.dx||lens.dy!==wheelLens.dy){
  $('#wheel-camera').style.transform=z===1&&lens.dx===0&&lens.dy===0?'':`translate(${lens.dx}px,${lens.dy}px) scale(${z})`;
  wheelLens=lens;
 }
 if(switchPulse?.playState==='running')positionSwitchRipple();
}
function positionSwitchRipple(){
 const p=heroViewport(),ripple=$('#wheel-switch-ripple');
 ripple.style.left=(p.x*wheelLens.scale+wheelLens.dx)+'px';
 ripple.style.top=(p.y*wheelLens.scale+wheelLens.dy)+'px';
}
function closeWheel(confirm=false){
 const choice=wheelChoice;
 if(wheelVisible){
  const current=getWheelTimeScale();
  if(wheelSlowStart!==null&&current<1){
   const cap=wheelSlowStart+wheelSlow.limit;
   // Closing during the timeout ramp must not restart the ramp.
   wheelRecovery=uiTime>=cap?{at:cap,from:wheelSlow.scale}:{at:uiTime,from:current};
  }
  wheelCooldownUntil=uiTime+wheelSlow.cooldown;
 }
 focusWheel(false);
 qHeld=false;touchWheel=false;wheelVisible=false;wheelChoice=null;wheelAnchor=null;wheelCenter=null;wheelSlowStart=null;
 $('#color-wheel').classList.add('hidden');
 $('#game').classList.remove('wheel-open');
 if(confirm&&choice&&activePlay())equipColor(choice);
}
function resetWheel(){
 closeWheel();wheelFocusFrom=0;wheelFocusOn=false;wheelFocusAt=uiTime;drawWheelFocus();
 wheelRecovery=null;wheelCooldownUntil=0;activeTimeScale=1;switchPulse?.cancel();
}
function updateWheelRing(){
 const remaining=wheelSlowStart===null?0:unitClamp(1-(uiTime-wheelSlowStart)/wheelSlow.limit);
 const ring=$('#wheel-time-ring');
 if(remaining>0){ring.setAttribute('stroke-dasharray',remaining+' 1');wheelRingVisible=true;}
 else if(wheelRingVisible){ring.setAttribute('stroke-dasharray','0 1');wheelRingVisible=false;}
}
function previewWheel(id,angle){
 if(!wheelVisible)return;
 const slot=id===null?-1:ColorSystem.wheel.findIndex(a=>a.id===id);
 if(id!==null&&slot<0)return;
 if(id!==wheelChoice){
  wheelChoice=id;
  $('#wheel-svg .wheel-sector.active')?.classList.remove('active');
  if(id!==null)$(`#wheel-svg [data-color="${id}"]`)?.parentElement?.classList.add('active');
 }
 const needle=$('#wheel-needle');
 if(id===null){needle.setAttribute('opacity','0');return;}
 const ray=angle??(-Math.PI/2+slot*wheelSector);
 needle.setAttribute('transform',`rotate(${Number((ray*180/Math.PI).toFixed(2))})`);
 needle.setAttribute('opacity','1');
 needle.style.setProperty('--aim-ink',ColorSystem.wheel[slot].hex);
}
function aimWheel(cx,cy){
 if(!wheelVisible||!wheelCenter||!Number.isFinite(cx)||!Number.isFinite(cy))return;
 const dx=cx-wheelCenter.x,dy=cy-wheelCenter.y;
 if(dx*dx+dy*dy<=config.input.wheelDeadZone**2){previewWheel(null);return;}
 const angle=Math.atan2(dy,dx),turn=(angle+Math.PI/2+wheelSector/2+Math.PI*2)%(Math.PI*2);
 previewWheel(ColorSystem.wheel[Math.floor(turn/wheelSector)].id,angle);
}
function openWheel(){
 if(finalBlack){showColorLock();return;}
 if(wheelVisible||combat.isBossCutscene())return;
 wheelVisible=true;focusWheel(true);
 wheelSlowStart=uiTime>=wheelCooldownUntil?uiTime:null;
 if(wheelSlowStart!==null)wheelRecovery=null;
 $('#color-wheel').classList.remove('hidden');
 $('#game').classList.add('wheel-open');
 wheelMarkup();placeWheel();updateWheelRing();AudioManager.wheelOpen();
}
function wheelMarkup(){
 const half=wheelSector/2,gap=3.5*Math.PI/180,outer=151,inner=81;
 const point=(r,a)=>Math.cos(a)*r+' '+Math.sin(a)*r;
 const arc=(r,a,b)=>'M'+point(r,a)+' A'+r+' '+r+' 0 0 1 '+point(r,b);
 const line=(r1,r2,a)=>'M'+point(r1,a)+' L'+point(r2,a);
 const palette={red:'#ff5a69',yellow:'#f7d35b',blue:'#59cef9'};
 const emblems={
  red:'<path class="wheel-icon-fill" d="M-3-14 9-10 9 0Q8 9-3 15-14 9-15 0v-10z"/><path d="M-11-8-3-11l8 3v7q-1 6-8 10m3 1L14-10l2-7-7 2L-4 2m-3-4 12 9m-8 1-2 3"/><path d="m4 1 9-12" opacity=".7"/>',
  yellow:'<path class="wheel-icon-fill" d="M0-14 7 0 0 14-7 0z"/><path d="M0-12 6 0 0 12-6 0zM-9 9l-9-2 4-11 8-7-3 11-4 4zm18-18 9 2-4 11-8 7 3-11 4-4z"/><path d="M0-3v6" opacity=".7"/>',
  blue:'<path class="wheel-icon-fill" d="M0 12C-11 8-16 0-19-12q12 5 19 12 7-7 19-12C16 0 11 8 0 12Z"/><path d="M0 13C-10 9-17 0-19-12-9-9-5-5 0 0c5-5 9-9 19-12-2 12-9 21-19 25zm0-13v13m-15-18 10 4m-7 2 7 3m20-9-10 4m7 2-7 3"/>'
 };
 const common='<defs>'
   +'<linearGradient id="wheel-glass" x2=".85" y2="1"><stop stop-color="#22272e" stop-opacity=".87"/><stop offset=".38" stop-color="#0c0e12" stop-opacity=".82"/><stop offset=".8" stop-color="#0c0e12" stop-opacity=".77"/><stop offset="1" stop-color="#171c23" stop-opacity=".87"/></linearGradient>'
   +'<linearGradient id="wheel-silver" x2=".86" y2="1"><stop stop-color="#b9c3cc"/><stop offset=".23" stop-color="#3b4652"/><stop offset=".49" stop-color="#a0adb7"/><stop offset=".68" stop-color="#232c39"/><stop offset="1" stop-color="#79838d"/></linearGradient>'
   +'<pattern id="wheel-frost" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M-1 7 7-1M4 8 8 4" stroke="#c9dfef" stroke-width=".33" opacity=".19"/><circle cx="2" cy="2" r=".45" fill="#e9f4ff" opacity=".22"/></pattern>'
   +'</defs>';
 let ticks='';
 for(let i=0;i<72;i++){
  const a=-Math.PI/2+i*Math.PI/36,major=i%6===0;
  ticks+='<path d="'+line(major?157:161,164,a)+'" class="'+(major?'wheel-tick-major':'wheel-tick')+'"/>';
  if(i%2===0)ticks+='<path d="'+line(major?68:70,73,a)+'" class="'+(major?'wheel-tick-major':'wheel-tick')+'"/>';
 }
 const vines=Array.from({length:3},(_,i)=>{
  const deg=-30+i*120;
  return '<g transform="rotate('+deg+')" class="wheel-vine"><path class="wheel-vine-body" d="M85 0c16-7 31 8 48 1 10-4 19-8 29-1 4 3 6 1 7-1M105 2q4-9 10-8m25 4 7 5"/><path class="wheel-vine-edge" d="M85-1c16-6 31 8 48 1 10-4 19-7 25-3m-54 4 9-6m29 4 5 4"/><path class="wheel-vine-thorns" d="m102 0 5 6 2-5m27-1 5-6-1 6m13-3 3-5 1 5"/><circle cx="161" cy="0" r="2"/></g>';
 }).join('');
 const rails='<g class="wheel-rails" aria-hidden="true"><circle r="166.1"/><circle r="157.3"/><circle r="73.4"/><circle r="68"/><g class="wheel-engraving">'+ticks+'</g>'+vines+'</g>';
 const panels=ColorSystem.wheel.map((ability,i)=>{
  const center=-Math.PI/2+i*wheelSector,a=center-half+gap,b=center+half-gap,id=ability.id;
  const d=arc(outer,a,b)+' L'+point(inner,b)+' A'+inner+' '+inner+' 0 0 0 '+point(inner,a)+' Z';
  const hue=palette[id]??ability.hex;
  const [gx,gy]=[.5+Math.cos(center)*.48,.5+Math.sin(center)*.48];
  const innerArc=arc(74.6,a+.12,b-.12),lip=arc(147.5,a+.05,b-.05);
  const meniscus='M'+point(128,a+.20)+' C'+point(116,a+.41)+' '+point(140,center-.33)+' '+point(130,center+.06)+' S'+point(116,center+.42)+' '+point(136,b-.22);
  const [lx,ly]=point(117,center).split(' ');
  const armed=id===activeColor;
  return '<g class="wheel-sector'+(armed?' equipped':'')+'" style="--ink:'+hue+';--pop-x:'+(Math.cos(center)*10).toFixed(2)+'px;--pop-y:'+(Math.sin(center)*10).toFixed(2)+'px">'
   +'<defs><radialGradient id="wheel-ink-'+id+'" cx="'+gx+'" cy="'+gy+'" r=".83" fx="'+gx+'" fy="'+gy+'"><stop stop-color="'+hue+'" stop-opacity=".77"/><stop offset=".42" stop-color="'+ability.shades[1]+'" stop-opacity=".72"/><stop offset=".78" stop-color="'+ability.shades[0]+'" stop-opacity=".40"/><stop offset="1" stop-color="'+ability.shades[0]+'" stop-opacity="0"/></radialGradient></defs>'
   +'<path class="wheel-glass-panel" data-color="'+id+'" tabindex="0" role="button" aria-label="'+ability.name+'\u8272 \u00b7 '+ability.skill+'" d="'+d+'"/>'
   +'<path class="wheel-frost-surface" d="'+d+'" aria-hidden="true"/>'
   +'<path class="wheel-liquid" fill="url(#wheel-ink-'+id+')" d="'+d+'" aria-hidden="true"/>'
   +'<path class="wheel-ink-rim" d="'+d+'" aria-hidden="true"/>'
   +'<path class="wheel-glass-lip" d="'+lip+'" aria-hidden="true"/>'
   +'<path class="wheel-wet-reflection" d="'+arc(144,a+.23,b-.43)+'" aria-hidden="true"/>'
   +'<path class="wheel-meniscus" d="'+meniscus+'" aria-hidden="true"/>'
   +'<g class="wheel-emblem" transform="translate('+lx+' '+ly+')" aria-hidden="true"><path class="wheel-emblem-bracket" d="M-28-4v8m56-8v8m-32-23h8m-8 38h8"/>'+emblems[id]+'</g>'
   +'</g><path class="wheel-inner-light" data-rim="'+id+'" style="--ink:'+hue+'" d="'+innerArc+'" aria-hidden="true"/>';
 }).join('');
 $('#wheel-svg').innerHTML=common+rails+panels
  +'<circle id="wheel-time-ring" aria-hidden="true" r="169" pathLength="1" stroke-dasharray="0 1" transform="rotate(-90)"/>'
  +'<g class="wheel-q-mark" aria-hidden="true"><rect x="-8" y="149" width="16" height="15" rx="3"/><text x="0" y="157">Q</text></g>'
  +'<g id="wheel-needle" aria-hidden="true" opacity="0"><line class="needle-halo" x1="0" x2="147"/><line class="needle-core" x1="0" x2="147"/><path class="needle-arrow" d="M147 0l3.7-2.8 3.7 2.8-3.7 2.8z"/><circle r="1.8"/></g>';
 wheelRingVisible=false;
}
const dropCount=5;
const dropFill=Array(dropCount).fill(1);
let lastHP=null,lastMaxHP=null,lastColor=null;
const cooldownEnds=new Map();
$('#ink-drops').innerHTML=Array.from({length:dropCount},(_,i)=>
 `<svg id="ink-drop-${i}" viewBox="0 0 26 32"><use href="#ink-drop" class="drop-shell"/><use href="#ink-drop" class="drop-fill"/><path class="drop-glint" d="M8 22q0-4 5-7" fill="none" stroke="#fff" stroke-linecap="round"/></svg>`
).join('');
function updateHealth(fight){
 if(fight.hp===lastHP&&fight.maxHP===lastMaxHP)return;
 const health=$('#player-health');
 health.setAttribute('aria-valuenow',fight.hp);
 health.setAttribute('aria-valuemax',fight.maxHP);
 const damaged=lastHP!==null&&fight.hp<lastHP;
 const healed=lastHP!==null&&fight.hp>lastHP&&(fight.redHeal||fight.blueHeal);
 const shards=[];
 for(let i=0;i<dropCount;i++){
  const fill=Math.max(0,Math.min(1,fight.hp/fight.maxHP*dropCount-i));
  const drop=$('#ink-drop-'+i);
  drop.style.setProperty('--empty',((1-fill)*100)+'%');
  drop.style.setProperty('--glint',fill>.3?1:0);
  if(healed&&fill>dropFill[i]&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   drop.animate?.([{filter:'brightness(2.1) drop-shadow(0 0 6px '+(finalBlack?'#e0e6ed':fight.blueHeal?'#71e4ff':'#fb5369')+')'},{filter:'brightness(1)'}],{duration:570});
  }
  if(damaged&&fill<dropFill[i]){
   drop.animate?.([{opacity:.25},{opacity:1},{opacity:.55},{opacity:1}],{duration:350});
   for(let j=0;j<5;j++){
    const dx=(j-2)*8,dy=-8-(j%3)*8;
    shards.push(`<i style="--drop:${i};--dx:${dx}px;--dy:${dy}px;--spin:${j*57}deg"></i>`);
   }
  }
  dropFill[i]=fill;
 }
 $('#ink-splash').innerHTML=shards.join('');
 lastHP=fight.hp;
 lastMaxHP=fight.maxHP;
}
const skillPulses=new Map();let vinePulses=[];
function pulseVines(){
 if(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
 vinePulses.forEach(animation=>animation.cancel());
 vinePulses=Array.from(document.querySelectorAll('.hud-vine-pulse'),node=>node.animate?.([
  {strokeDashoffset:'12',opacity:0,offset:0},
  {strokeDashoffset:'-10',opacity:.94,offset:.19},
  {strokeDashoffset:'-72',opacity:.81,offset:.73},
  {strokeDashoffset:'-103',opacity:0,offset:1}
 ],{duration:440,easing:'linear'})).filter(Boolean);
}
function flashReady(hud){
 const glow=hud.querySelector?.('.hud-ready-pulse');
 if(!glow||!globalThis.matchMedia||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 skillPulses.get(hud)?.cancel();
 const anim=glow.animate([{opacity:0,transform:'scale(.68)'},{opacity:.75,transform:'scale(.84)',offset:.23},{opacity:0,transform:'scale(1.02)'}],{duration:410,easing:'ease-out'});
 skillPulses.set(hud,anim);
 anim.onfinish=()=>{if(skillPulses.get(hud)===anim)skillPulses.delete(hud);};
}

let bossHudId=null,bossHudHP=null,bossHudPhase=null;
let bossGhost=1,bossGhostStart=1,bossHitAt=-Infinity;
function updateBossHUD(fight){
 const hud=$('#boss-hud');
 const boss=mode==='lab'&&fight.enemies.find(enemy=>enemy.kind==='boss');
 if(!boss){hud.classList.add('hidden');bossHudId=bossHudHP=bossHudPhase=null;return;}
 const intro=boss.encounter?.cutscene?.kind==='entrance'&&boss.encounter.cutscene.active;
 hud.dataset.intro=String(!!intro);
 hud.setAttribute('aria-hidden',String(!!intro));
 hud.classList.remove('hidden');
 if(bossHudId!==boss.id){
  bossHudId=boss.id;bossHudHP=null;bossHitAt=-Infinity;
  hud.setAttribute('aria-valuemax',boss.maxHP);
 }
 const zone=boss.encounter,phase=zone?.phase??null;
 const color=zone?.color??'', stage=zone?.mode??'', snake=zone?.snake,duel=zone?.finale;
 const labelKey=[phase,stage,color,!!zone?.floorBeamActive,zone?.blueCue,zone?.blueWave?.index,zone?.blueWave?.nextAt!=null,zone?.yellowSweep?.pass,snake?.stage,zone?.overdrive?.stage,duel?.stage,duel?.parry,(duel?.guard??0)>0,bindingLabel('core'),bindingLabel('attack')].join('/');
 const blueTimer=stage==='trial'&&color==='blue'&&zone.floorBeamActive;
 const coilTimer=stage==='snake'&&!!snake;
 const trialLength=GameConfig.bossEncounter.blueTime;
 const countdown=blueTimer?Math.max(0,GameConfig.bossEncounter.blueWarning+trialLength-zone.time)/trialLength:
  coilTimer?(snake.phaseProgress??0):0;
 hud.style.setProperty('--boss-trial-left',countdown);
 hud.dataset.trialTimer=String(!!(blueTimer||coilTimer));hud.dataset.coilTimer=String(!!coilTimer);
 if(labelKey!==bossHudPhase||bossHudHP===null){
  bossHudPhase=labelKey;
  hud.dataset.trialColor=color;
  hud.dataset.phase=phase??'';
  const trial={red:'\u7ea2\u8272\u8bd5\u70bc \u00b7 \u6e05\u7a7a\u519b\u56e2',yellow:'\u9ec4\u8272\u8bd5\u70bc \u00b7 \u8fde\u65a9\u652f\u70b9',blue:zone?.floorBeamActive?'\u84dd\u8272\u8bd5\u70bc \u00b7 \u7a7f\u8d8a\u5149\u9635':'\u84dd\u8272\u8bd5\u70bc \u00b7 \u51c6\u5907\u8d77\u98de'};
  if(stage==='trial'&&color==='yellow')trial.yellow='横扫落雷 '+((zone?.yellowSweep?.pass??0)+1)+'/2 · 右键挂标，指向支点按 E';
  if(stage==='trial'&&color==='blue'&&zone?.floorBeamActive){
   if(zone.blueCue==='heavy-rest')trial.blue='光谱重扫 · 收招，打碎蓝晶回血';
   else if(zone.blueCue==='heavy-tell'||zone.blueCue==='heavy-fire')trial.blue='光谱重扫 · 蓝 E 防反';
   else if(zone.blueWave?.nextAt!=null)trial.blue='蓝晶 · 即将重聚';
   else trial.blue='蓝晶 '+((zone.blueWave?.index??0)+1)+' / '+GameConfig.bossEncounter.blueCrystalWaves+' · 击碎回血';
  }
  const subtitle={ascent:'\u5347\u53f0\u9694\u79bb',trial:trial[color],fall:'\u9694\u79bb\u8231\u8fc7\u8f7d',stagger:'\u53d7\u521b\u50f5\u76f4',ground:'\u5730\u9762\u4ea4\u950b',pending:'\u7b2c\u4e09\u9636\u6bb5\u5f85\u5f00\u653e'};
  if(stage==='ascent'&&color==='blue')subtitle.ascent='\u84dd\u8272\u8bd5\u70bc \u00b7 \u5149\u8c31\u5c01\u9501';
  subtitle.overdriveIntro='三色过载';
  subtitle.overdrive='三色过载 · '+({red:'红 · 重杖横扫',yellow:'黄 · 一闪',blue:'蓝 · 三拍羽针'}[color]??'');
  subtitle.snakeIntro='\u50a8\u8272\u7f50\u89e3\u4f53';
  subtitle.snake=snake?.stage==='rewind'?'轨道回退 · 同色连锁':snake?.stage==='center'?'中心过载 · 破核打断':'螺旋进逼 · 同色破核';
  if(phase==='PHASE_4_PENDING')subtitle.snakeOutro=subtitle.pending='终局转场';
  Object.assign(subtitle,{finalIntro:'万色归黑',finalDuel:duel?.parry?'剑锋弹开 · 趁势追击':duel?.stage==='rest'?'黑白终局 · 收招破绽':duel?.guard>0?'黑白终局 · 横剑封锋':'黑白终局',finalKneel:'以一刀作结 · '+bindingLabel('attack'),finalFinish:'余烬',finalWon:'已击破'});
  $('#boss-hud-name').textContent='\u9996\u5e2d\u8c03\u8272\u5b98'+(subtitle[stage]?' \u00b7 '+subtitle[stage]:'');
  hud.setAttribute('aria-valuetext',Math.round(boss.hp/boss.maxHP*100)+'%'+(subtitle[stage]?' '+subtitle[stage]:''));
  }
 const ward=zone?.ward;
 const shield=ward?.hp>0;
 hud.dataset.shield=String(shield);hud.dataset.shieldBlock=String(shield&&ward.blockCue>0);
 hud.style.setProperty('--boss-shield',shield?ward.hp/ward.max:0);
 const ratio=Math.max(0,Math.min(1,boss.hp/boss.maxHP));
 if(bossHudHP===null||boss.hp>bossHudHP){bossGhost=bossGhostStart=ratio;bossHitAt=-Infinity;}
 else if(boss.hp<bossHudHP){bossGhost=bossGhostStart=Math.max(bossGhost,bossHudHP/boss.maxHP);bossHitAt=uiTime;}
 const age=uiTime-bossHitAt,p=Math.max(0,Math.min(1,(age-.30)/.60));
 bossGhost=ratio+(bossGhostStart-ratio)*(1-p)**3;
 hud.style.setProperty('--boss-fill',ratio);hud.style.setProperty('--boss-ghost',bossGhost);
 hud.style.setProperty('--boss-trail-alpha',bossGhost>ratio?.88*(1-p):0);
 hud.style.setProperty('--boss-cut-alpha',Math.max(0,1-age/.08));
 if(bossHudHP===boss.hp)return;
 hud.setAttribute('aria-valuenow',Math.round(boss.hp));
 hud.setAttribute('aria-valuetext',Math.round(ratio*100)+'% '+$('#boss-hud-name').textContent);
 hud.setAttribute('data-defeated',boss.hp<=0?'true':'false');
 if(boss.hp<=0)$('#boss-hud-name').textContent='首席调色官 · 已击破';
 bossHudHP=boss.hp;
}
function updateColorUI(){
 const ability=activeAbility(),fight=combat.view();
 updateBossHUD(fight);
 const remaining=remainingCooldown(ability.id,fight);
 const core=$('#wheel-touch'),heavyTouch=$('#heavy-touch');
 const sameColor=lastColor===ability.id;
 if(!sameColor){
  $('#game').style.setProperty('--ink',finalBlack?'#7c858c':ability.hex);
  $('#game').setAttribute('data-hud-color',finalBlack?'black':ability.id);
  for(const pulse of skillPulses.values())pulse.cancel();
  skillPulses.clear();

  $('#blink-touch').classList[ability.id==='yellow'?'remove':'add']('hidden');
  $('#guard-touch').classList[ability.id==='red'||ability.id==='blue'?'remove':'add']('hidden');
  lastColor=ability.id;
 }
 const heavyLabel=finalBlack?(fight.counterWindow>0?'黑墨处决':'黑墨突进斩'):ability.id==='red'?(fight.counterWindow>0?'忍杀':'蓄力'):ability.id==='yellow'?'剑气':ability.id==='blue'?'万羽齐发':'技能';
 if(heavyTouch.textContent!==heavyLabel){
  heavyTouch.textContent=heavyLabel;
  heavyTouch.setAttribute('aria-label',heavyLabel);
 }
 // Keep cooldowns independent across the equipped colors.
 for(const entry of ColorSystem.wheel){
  const cooling=remainingCooldown(entry.id,fight)>0;
  if(entry.id===ability.id&&cooldownEnds.get(entry.id)&&!cooling){
   flashReady(core);
  }
  cooldownEnds.set(entry.id,cooling);
 }
 const progress=remaining>0?Math.max(0,1-remaining/ability.cooldown):1;
 core.style.setProperty('--ink-ready',progress);
 const counter=ability.id==='red'&&fight.counterWindow>0;
 const empty=ability.id==='blue'&&fight.blueCharges===0;
 const state=counter?'counter':empty?'empty':remaining>0?'cooldown':'ready';
 const ring=counter?unitClamp(fight.counterWindow/fight.counterSpan):empty?0:remaining>0?1-progress:1;
 const status=counter?(bindingLabel('secondary')+(finalBlack?' · 黑墨处决回血':' · 忍杀回血')):empty?'蓝翼无充能':remaining>0?`冷却 ${remaining.toFixed(1)} 秒`:'就绪';
 core.style.setProperty('--right-ring',(ring*100).toFixed(2));
 core.setAttribute('data-state',state);
 core.setAttribute('data-zero',ring<.001?'true':'false');
 core.setAttribute('data-cooling',remaining>0?'true':'false');
 core.setAttribute('aria-label',finalBlack?heavyLabel+' · 颜色锁定':ability.name+'色 · '+heavyLabel+' · 展开能力轮盘');
 const rightMeter=$('#heavy-skill-meter');
 rightMeter.setAttribute('aria-label',bindingLabel('secondary')+' '+heavyLabel);
 rightMeter.setAttribute('aria-valuenow',Math.round(ring*100));
 rightMeter.setAttribute('aria-valuetext',status);
 updateHealth(fight);
 updateESkill(ability.id,fight,sameColor);
 const blueHUD=$('#blue-charge-hud');
 const showBlue=mode==='lab'&&ability.id==='blue';
 blueHUD.classList[showBlue?'remove':'add']('hidden');
 if(showBlue){
  blueHUD.setAttribute('data-empty',fight.blueEmpty>0?'true':'false');
  for(let i=1;i<=5;i++)$('[data-blue-feather="'+i+'"]').setAttribute('data-lit',i<=fight.blueCharges?'true':'false');
  blueHUD.setAttribute('aria-valuenow',fight.blueCharges);
 }
 const label=fight.sparring?'停止对练':'开始对练';
 if($('#sparring').textContent!==label)$('#sparring').textContent=label;
 const practiceLabel=fight.formation==='guards'?'单卫兵练习':'三卫兵练习';
 if($('#practice-targets').textContent!==practiceLabel)$('#practice-targets').textContent=practiceLabel;
}
function remainingBlinkCooldown(){return Math.max(0,yellowBlinkUntil-time);}
function eSkillStatus(id,fight){
 if(id==='red'){
  const guard=config.red.guard;
  if(fight.pose?.kind==='guard'){const span=fight.pose.duration??guard.duration;return {state:'guard',left:span-fight.pose.t,total:span};}
  if(fight.pose?.kind==='guard-recovery'){const span=fight.pose.duration??guard.recovery;return {state:'recovery',left:span-fight.pose.t,total:span};}
  if(fight.guardCooldown>0)return {state:'cooldown',left:fight.guardCooldown,total:guard.cooldown};
 }else if(id==='yellow'){
  const left=remainingBlinkCooldown();
  if(left>0)return {state:'cooldown',left,total:config.colors.yellow.blinkCooldown};
  if(blinkEffect||fight.pose?.kind==='yellow-blink')return {state:'busy',left:0,total:1};
 }else if(id==='blue'){
  if(fight.blueWindow>0)return {state:'guard',left:fight.blueWindow,total:motion.blueParryWindow};
  if(fight.blueCooldown>0)return {state:'cooldown',left:fight.blueCooldown,total:motion.blueECooldown};
  if(fight.blueGate>0)return {state:'busy',left:0,total:1};
 }
 return {state:'ready',left:0,total:1};
}
const eSkillLabels={ready:'就绪',busy:'施放中',guard:'格挡',recovery:'收招',cooldown:'冷却'};
function updateESkill(id,fight,sameColor){
 const hud=$('#e-skill-hud'),visible=mode==='lab'&&(id==='red'||id==='yellow'||id==='blue');
 hud.classList[visible?'remove':'add']('hidden');
 if(!visible)return;
 const {state,left,total}=eSkillStatus(id,fight);
 const key='e:'+id+(finalBlack?':black':'');
 const wasCooling=cooldownEnds.get(key);
 if(sameColor&&state==='ready'&&wasCooling)flashReady(hud);
 cooldownEnds.set(key,state==='cooldown'||state==='recovery');
 const fraction=Math.max(0,Math.min(1,left/total));
 const fill=left>0?fraction:1;
 const count=left>0?(Math.ceil(Math.min(left,total)*10)/10).toFixed(1):'';
 const output=$('#e-skill-time');
 if(output.textContent!==count)output.textContent=count;
 hud.setAttribute('data-e-color',id);
 hud.setAttribute('data-state',state);
 hud.setAttribute('data-zero',fill<.001?'true':'false');
 hud.setAttribute('aria-valuenow',Math.round(fill*100));
 hud.setAttribute('aria-label',bindingLabel('core')+' '+(finalBlack?'黑墨弹反':id==='red'?'弹反':id==='yellow'?'瞬身':'虚化防反'));
 hud.setAttribute('aria-valuetext',(id==='red'&&state==='guard'?'弹反窗口':eSkillLabels[state])+(count?`剩余 ${count} 秒`:''));
 hud.style.setProperty('--e-fill',(fill*100).toFixed(2));
}
function remainingCooldown(id,fight){
 if(id==='red')return fight.skillCooldown;
 if(id==='yellow')return fight.yellowCooldown;
 if(id==='blue')return 0;
 return Math.max(0,(cooldowns[id]||0)-time);
}
const seenTutorials=new Set();
let tutorialUntil=0;
const bindingCap=id=>'<kbd>'+bindingLabel(id).replace(/[&<>]/g,v=>({'&':'&amp;','<':'&lt;','>':'&gt;'})[v])+'</kbd>';
function showTutorial(lab){
 const key=lab?'lab':'story';
 let seen=seenTutorials.has(key);
 try{seen ||= localStorage.getItem('chroma-ink-tutorial-'+key)==='1';}catch{}
 $('#hint').classList[seen?'add':'remove']('hidden');
 if(seen)return;
 const desktopHint=lab
  ?bindingCap('left')+' '+bindingCap('right')+' 移动 · '+bindingCap('jump')+' 跳跃／二段跳 · '+bindingCap('dash')+' 冲刺 · 按住 '+bindingCap('wheel')+' 指色，松开确认<span>红色 '+bindingCap('core')+' 弹反出红环，'+bindingCap('secondary')+' 处决回血 · 黄色 '+bindingCap('core')+' 追斩，方向 + '+bindingCap('core')+' 自由瞬移</span>'
  :bindingCap('left')+' '+bindingCap('right')+' 移动 · '+bindingCap('jump')+' 跳跃／二段跳 · '+bindingCap('dash')+' 冲刺';
 const touchHint=lab?'再点 <kbd>↑</kbd> 二段跳<span>点右下墨印切色</span>':'再点 <kbd>↑</kbd> 二段跳';
 $('#hint').innerHTML=`<div class="hint-desktop">${desktopHint}</div><div class="hint-touch">${touchHint}</div>`;
 tutorialUntil=uiTime+9;
 seenTutorials.add(key);
 try{localStorage.setItem('chroma-ink-tutorial-'+key,'1');}catch{}
}
function equipColor(id){
 if(finalBlack)return;
 const slot=ColorSystem.wheel.findIndex(ability=>ability.id===id);
 if(id===activeColor||slot<0)return;
 if(activeColor==='red')combat.clearGuard(true);
 if(activeColor==='blue'){stopBlueFlight();blueMotion.strike=null;blueMotion.vortex=0;blueMotion.guardCue=0;}
 combat.setBlueEquipped(id==='blue');
 yellowBlinkBufferUntil=0;
 activeColor=id;
 if(id==='blue'&&combat.takeBlueBuffer(!blinkPending()))presentBlueGuard();
 const ripple=$('#wheel-switch-ripple');
 positionSwitchRipple();
 ripple.style.setProperty('--ripple-ink',activeAbility().hex);
 switchPulse?.cancel();
 switchPulse=ripple.animate?.([{opacity:.60,transform:'translate(-50%,-50%) scale(.38)'},{opacity:0,transform:'translate(-50%,-50%) scale(1.35)'}],{duration:285,easing:'ease-out'});
 updateColorUI();pulseVines();AudioManager.wheelSelect(slot);
}
function combatPointer(cursor){
 if(!cursor)return null;
 const rect=canvas.getBoundingClientRect(),groundPixel=Math.round((GROUND+(height/scale-700)/2)/2);
 let px=(cursor.clientX-rect.left)*canvas.width/rect.width,py=(cursor.clientY-rect.top)*canvas.height/rect.height;
 const lens=lastRender.blueStage;
 if(lens&&(lens.dx||lens.dy||lens.scale!==1)){
  px=lens.x+(px-lens.x-lens.dx)/lens.scale;
  py=lens.y+(py-lens.y-lens.dy)/lens.scale;
 }
 return {x:2*(Math.round(camera/2)+px),y:GROUND+2*(py-groundPixel)};
}
function blinkPending(){return blinkEffect?.phase==='freeze'||blinkEffect?.phase==='vanish';}
function cancelBlink(){
 if(blinkPending())yellowBlinkUntil=0;
 yellowBlinkBufferUntil=0;
 blinkEffect=null;
}
function directionalBlink(){
 const dx=moveDirection();
 const dy=(keys.has('s')||keys.has('arrowdown')?1:0)-(keys.has('w')||keys.has('arrowup')?1:0);
 const length=Math.hypot(dx,dy);
 if(!length)return null;
 const {distance,maxHeight}=config.colors.yellow.freeBlink;
 const nextX=clampX(x+dx*distance/length);
 const nextY=Math.max(Math.min(playerY,GROUND-maxHeight),Math.min(GROUND,playerY+dy*distance/length));
 if(nextX===x&&nextY===playerY)return null;
 return {x:nextX,y:nextY,grounded:nextY===GROUND,facing:dx||facing};
}
let yellowAimCursor=null;
function yellowBlinkTarget(){return combat.yellowTarget(combatBody(),(canvas.getBoundingClientRect?combatPointer(yellowAimCursor):null),moveDirection());}
function blinkInput(bufferDirection=false){
 if(mode!=='lab'||activeColor!=='yellow'||combat.isBossCutscene()||combat.isLocked()||blinkEffect||remainingBlinkCooldown()>0)return;
 const target=yellowBlinkTarget();
 const destination=target===null?directionalBlink():null;
 if(target===null&&!destination){
  if(bufferDirection)yellowBlinkBufferUntil=uiTime+config.colors.yellow.freeBlink.directionBuffer;
  return;
 }
 yellowBlinkBufferUntil=0;
 yellowBlinkUntil=time+config.colors.yellow.blinkCooldown;
 blinkEffect={phase:'freeze',elapsed:0,phaseStart:0,fromCamera:camera,target,destination,queuedAttack:false};
}
function finishBlink(effect){
 const body=effect.destination||combatBody();
 if(effect.target!==null&&!combat.yellowBlink(body,effect.target))return false;
 if(effect.target!==null)yellowBlinkUntil=0;
 x=body.x;playerY=body.y;grounded=body.grounded;facing=body.facing;
 velocityX=0;velocityY=0;moving=false;jumpPreparation=0;jumpRequest=null;landingTimer=0;
 jumpsUsed=grounded?0:Math.max(1,jumpsUsed);
 jumpKind=grounded?'none':jumpKind==='none'?'first':jumpKind;
 if(grounded){lastGroundTime=time;combat.resetAirCombo();}
 if(effect.queuedAttack)combat.attack(body,0,'yellow');
 aimCombat(0);AudioManager.yellowBlink();
 return true;
}
function stepBlink(dt){
 const effect=blinkEffect;
 if(!effect)return false;
 effect.elapsed+=dt;
 const phaseAge=effect.elapsed-effect.phaseStart;
 if(effect.phase==='freeze'){
  if(phaseAge>=blinkFeedback.freezeDuration){
   effect.phase='vanish';
   effect.phaseStart=effect.elapsed;
  }
  return true;
 }
 if(effect.phase==='vanish'){
  if(phaseAge>=blinkFeedback.vanishDuration){
   if(!finishBlink(effect)){cancelBlink();return false;}
   effect.phase='arrival';
   effect.phaseStart=effect.arrivedAt=effect.elapsed;
  }
  return true;
 }
 if(effect.phase==='arrival'){
  if(phaseAge>=blinkFeedback.arrivalDuration){
   effect.phase='camera';
   effect.phaseStart=effect.elapsed;
  }
 }else if(phaseAge>=blinkFeedback.cameraDuration){
  blinkEffect=null;
  updateCamera();
 }
 return false;
}
function drawBlinkFlash(){
 const opacity=blinkEffect?Math.max(0,1-blinkEffect.elapsed/blinkFeedback.flashDuration)**1.4:0;
 if(opacity!==blinkFlashOpacity){
  blinkFlashOpacity=opacity;
  $('#game').style.setProperty('--blink-flash',opacity.toFixed(3));
 }
}
function drawCounterFocus(){
 if(counterFocusAge===null){
  if(counterFocusVisible){
   const style=$('#game').style;
   style.setProperty('--counter-scale','1');
   style.setProperty('--counter-flash','0');
   counterFocusVisible=false;
  }
  return;
 }
 const {insertStop,focus}=counterFeedback;
 const gain=Math.min(1,counterFocusAge/focus.zoomIn);
 const release=Math.max(0,1-(counterFocusAge-insertStop)/focus.zoomOut);
 const zoomPulse=gain*gain*(3-2*gain)*Math.min(1,release)**2;
 const flash=Math.max(0,1-counterFocusAge/focus.flashDuration)**1.6;
 const style=$('#game').style;
 style.setProperty('--counter-scale',(1+(focus.scale-1)*zoomPulse).toFixed(4));
 style.setProperty('--counter-flash',flash.toFixed(3));
 counterFocusVisible=true;
}
function castSkill(cursor=null){
 if(!activePlay()||activeColor==='red'||blinkPending()||(mode==='lab'&&(combat.isBossCutscene()||combat.isLocked())))return;
 if(activeColor==='yellow'){
  if(mode==='lab'&&combat.castYellowWave(combatBody(),combatPointer(cursor))){
   aimCombat(0);AudioManager.swing('yellow',true);updateColorUI();
  }
  return;
 }
 if(activeColor==='blue'){
  if(mode==='lab')castBluePresented(cursor,true);
  updateColorUI();return;
 }
 const s=activeAbility();
 if((cooldowns[s.id]||0)>time)return;
 cooldowns[s.id]=time+s.cooldown;
 effects.push({id:s.id,type:s.effect,x,y:playerY,facing,age:0,duration:s.duration});
 tone(180+ColorSystem.wheel.indexOf(s)*70,.2,'triangle',.035);updateColorUI();
}
function combatBody(){return {x,y:playerY,facing,grounded:grounded||playerY>=GROUND};}
function held(action){for(const v of heldInputs.values())if(v===action)return true;return false;}
function moveDirection(){return (held('right')||keys.has('d')?1:0)-(held('left')||keys.has('a')?1:0);}
function aimCombat(direction=moveDirection()){
 if(mode==='lab')facing=combat.aim(direction)||facing;
}
function setKey(key,pressed){
 if(pressed)keys.add(key);else keys.delete(key);
 aimCombat();
 if(pressed&&uiTime<yellowBlinkBufferUntil&&['w','a','s','d','arrowup','arrowleft','arrowdown','arrowright'].includes(key))blinkInput();
}
function startAttackInput(cursor=null){
 if(finaleEnding||mode==='lab'&&combat.isBossCutscene())return;
 if(blinkPending()){
  if(activeColor==='yellow')blinkEffect.queuedAttack=true;
  return;
 }
 if(activeColor==='blue'){
  castBluePresented(cursor);
  return;
 }
 if(!finalBlack&&activeColor==='red'&&keys.has('w'))combat.uppercut(combatBody(),moveDirection());
 else combat.attack(combatBody(),moveDirection(),activeColor);
 aimCombat(0);
}
function presentBlueGuard(){
 blueMotion.strike=null;blueMotion.guardCue=.20;blueMotion.vortex=.85;
 tone(353,.16,'sine',.056,0,192);tone(835,.122,'triangle',.041,.01,480);cinemaHiss(.145,.074,2900,960);
}
function startGuardInput(){
 if(finaleEnding||mode==='lab'&&combat.isBossCutscene())return;
 if(mode==='lab'&&activeColor==='blue'){
  if(combat.pressBlueParry(blinkPending()))presentBlueGuard();
  return;
 }
 if(mode==='lab'&&activeColor==='red'&&(grounded||finalBlack)&&!blinkPending()&&combat.beginGuard(combatBody())){aimCombat();AudioManager.redGuard();}
}
function startRedSkillInput(){
 if(blinkPending()||finaleEnding||mode==='lab'&&combat.isBossCutscene())return false;
 const body=combatBody();
 if(combat.counterAttack(body)){
  aimCombat(0);AudioManager.swing('red',true);
  return false;
 }
 if(finalBlack&&combat.castBlackDash){combat.castBlackDash(body);aimCombat(0);return false;}
 const started=combat.beginCharge(body);
 if(started){aimCombat();if(finalBlack){combat.releaseCharge();return false;}}
 return started;
}
function setScene(next){
 if(sceneMode==='boss_sanctum'&&next!=='boss_sanctum')bossMusic?.stop();
 sceneMode=next;arena=next==='boss_sanctum'&&globalThis.SanctumGeometry?SanctumGeometry.create(width/scale,GROUND,config.sanctum):null;
 const exit=$('#practice-exit-boss');exit.classList[arena?'remove':'add']('hidden');
 if(next!=='street')guide?.clear();
}
function resetPractice(live,formation){
 if(formation==='boss'||formation===undefined&&arena){start('lab','boss',live??combat.view().sparring);return;}
 if(arena){const prior=streetReturn;start('lab',formation??prior?.formation??'single',live??prior?.sparring??false,prior?.x);return;}
 const current=combat.view();
 if(guide?.room&&formation===undefined&&live===undefined){guide.repeat(guide.room.id);enterLesson(guide.room,true);return;}
 if(guide?.room&&formation===undefined)formation='single';
 if(guide?.room)guide.clear();
 const preset=formation??current.formation;
 cancelBlink();yellowBlinkUntil=0;counterFocusAge=null;chargeInput=null;cooldownEnds.clear();lastHP=null;
 combat.reset(x,live??current.sparring,preset);
 stopBlueFlight();clearBluePresentation();blueFlightUsed=0;combat.setBlueEquipped(activeColor==='blue');
 inkFx.reset();
 $('#practice-mixed').setAttribute('aria-pressed',String(preset==='mixed'));
 resetWheel();updateColorUI();
}
$('#sparring').onclick=()=>{if(mode==='lab')resetPractice(!combat.view().sparring);};
$('#reset-practice').onclick=()=>{if(mode==='lab')resetPractice();};
$('#retry-combat').onclick=()=>{if(guide?.room){mode='lab';$('header').inert=false;$('#defeated').classList.add('hidden');enterLesson(guide.room,true);return;}start('lab',combat.view().formation,true);};
function enterLesson(room,jumpTo=false){
 if(!guide||!room||mode!=='lab'||arena)return;
 guide.enter(room);
 if(jumpTo){
  clearHeldInputs();x=room.x;playerY=GROUND;grounded=true;velocityX=velocityY=0;jumpsUsed=0;
  landingTimer=0;jumpKind='none';jumpPreparation=0;moving=false;facing=1;lastGroundTime=time;
 }
 stopBlueFlight();clearBluePresentation();blueFlightUsed=0;cancelBlink();closeWheel();clearDash();
 yellowBlinkUntil=0;counterFocusAge=null;chargeInput=null;cooldownEnds.clear();lastHP=null;
 combat.reset(x,room.id==='red',room.id,world);combat.setBlueEquipped(activeColor==='blue');
 inkFx.reset();$('#practice-tools').open=false;$('#hint').classList.add('hidden');
 if(jumpTo){updateCamera();canvas.focus?.({preventScroll:true});}
 guideDrawKey='';updateColorUI();
}
function renderPracticeGuide(){
 if(!guide)return;
 const container=$('#practice-guide'),visible=mode==='lab'&&!arena;
 container.classList[visible?'remove':'add']('hidden');
 if(!visible)return;
 const touch=globalThis.matchMedia?.('(pointer: coarse)')?.matches===true;
 const keys=touch?{touch:true,core:'左下核心技能',secondary:'右下副技能区',wheel:'右下墨印',jump:'↑'}:
  Object.fromEntries(['core','secondary','wheel','jump'].map(id=>[id,bindingLabel(id)]));
 const h=guide.room&&guide.hint(activeColor,combat.view(),keys,blueFlying);
 const signature=JSON.stringify(h||null);
 if(signature===guideDrawKey)return;
 guideDrawKey=signature;$('#practice-tour').hidden=!!h;$('#practice-room').hidden=!h;
 if(!h)return;
 $('#practice-room').setAttribute('data-color',h.room);
 for(const id of ['red','yellow','blue']){
  const button=$('#practice-go-'+id);
  if(id===h.room)button.setAttribute('aria-current','step');else button.removeAttribute('aria-current');
  button.setAttribute('data-done',String(h.done.includes(id)));
 }
 for(const [slot,str] of [['title',h.name],['tag',h.tag],['step',h.msg],['flag',h.flag],['flight',h.flight]]){
  const node=$('#practice-'+(slot==='title'||slot==='tag'?'room-':'')+slot);
  if(node.textContent!==str)node.textContent=str;
 }
 $('#practice-flight').hidden=!h.flight;
}
$('#practice-tour').onclick=()=>{if(mode==='lab'&&!arena){guide?.clear();enterLesson(globalThis.PracticeGuide?.rooms[0],true);}};
$('#practice-free').onclick=()=>{if(mode==='lab'&&!arena){guide?.clear();start();}};
$('#practice-repeat').onclick=()=>{if(guide?.room){guide.repeat(guide.room.id);enterLesson(guide.room,true);}};
for(const id of ['red','yellow','blue'])$('#practice-go-'+id).onclick=()=>enterLesson(globalThis.PracticeGuide?.roomBy(id),true);
function togglePractice(formation){
 if(mode!=='lab')return;
 resetPractice(undefined,combat.view().formation===formation?'single':formation);
 $('#practice-tools').open=false;
}
$('#practice-targets').onclick=()=>togglePractice('guards');
$('#practice-mixed').onclick=()=>togglePractice('mixed');
$('#practice-boss').onclick=()=>{if(mode==='lab')start('lab','boss',true);};
$('#practice-exit-boss').onclick=()=>{if(mode==='lab'&&arena){const prior=streetReturn;start('lab',prior?.formation??'single',prior?.sparring??false,prior?.x);}};
const mouseToken=e=>'Mouse'+e.button;
const controlsTarget=e=>e.target?.closest?.('button,a,summary,input,select,textarea,[contenteditable],#character-tuning');
function requestDash(){
 if(!activePlay()||finaleEnding||combat.isBossCutscene()||blinkPending()||wheelVisible||blueFlying)return;
 const c=config.player.shortDash;
 dashBufferUntil=Math.max(time+c.buffer,dashReadyAt+.035);
}
function dashStep(dt,locked){
 if(blueFlying){clearDash();return null;}
 const c=config.player.shortDash;
 if(locked||blinkPending()) {shortDash=null;return null;}
 if(!shortDash&&dashBufferUntil>=time&&time+dt>=dashReadyAt){
  dashBufferUntil=-1;dashReadyAt=time+c.cooldown;
  shortDash={dir:moveDirection()||facing,time:0};facing=shortDash.dir;
  if(grounded)kickFootDust(7,-facing);
  tone(125,.10,'triangle',.027,0,55);
 }
 if(!shortDash)return null;
 const d=shortDash,old=d.time/c.duration;
 d.time=Math.min(c.duration,d.time+dt);
 const q=d.time/c.duration,travel=t=>t+.25*Math.sin(Math.PI*t)/Math.PI;
 if(q>=1)shortDash=null;
 return {direction:d.dir,move:d.dir*c.distance*(travel(q)-travel(old))};
}
function pressBinding(code,e,cursor=null){
 const action=bindings.action(code);
 if(!action)return false;
 e.preventDefault();
 if(e.repeat||heldInputs.has(code))return true;
 if(finaleEnding||mode==='lab'&&combat.isBossCutscene()){
  if(action==='wheel'&&finalBlack)showColorLock();return true;
 }
 heldInputs.set(code,action);
 if(action==='left'||action==='right'){
  aimCombat();if(uiTime<yellowBlinkBufferUntil)blinkInput();
 }else if(action==='jump')jumpDown();
 else if(action==='dash')requestDash();
 else if(action==='wheel'){
  if(finalBlack)showColorLock();else if(!qHeld){qHeld=true;openWheel();}
 }else if(action==='core'){
  if(mode==='lab'&&activeColor!=='blue'&&wheelVisible&&wheelChoice==='blue')combat.pressBlueParry(true);
  else if(activeColor==='red'||activeColor==='blue')startGuardInput();
  else if(activeColor==='yellow')blinkInput(true);else castSkill(cursor);
 }else if(sessionMode==='lab'&&action==='attack'&&!wheelVisible&&!qHeld){
  startAttackInput(cursor);
 }else if(sessionMode==='lab'&&action==='secondary'){
  if(activeColor==='red'){
   if(chargeInput===null&&startRedSkillInput())chargeInput=code;
  }else castSkill(cursor);
 }
 return true;
}
function endChargeInput(release){
 if(release&&activePlay()){aimCombat();combat.releaseCharge();updateColorUI();}
 else combat.cancelPending();
}
function releaseBinding(code){
 const action=heldInputs.get(code);if(!action)return;
 heldInputs.delete(code);
 if(action==='jump'&&!held('jump'))jumpUp();
 if(action==='wheel'&&qHeld&&!held('wheel'))closeWheel(true);
 if(action==='left'||action==='right')aimCombat();
 if(chargeInput===code){chargeInput=null;endChargeInput(true);}
}
// Mouse events retain individual button edges even when other buttons stay held.
$('#game').onmousedown=e=>{
 if(e.sourceCapabilities?.firesTouchEvents||!activePlay()||controlsTarget(e))return;
 pressBinding(mouseToken(e),e,e);
};
$('#game').onpointerdown=e=>{
 if(e.pointerType==='mouse'||mode!=='lab'||controlsTarget(e)||wheelVisible||qHeld||combat.isBossCutscene()||finaleEnding)return;
 if(e.button===0){e.preventDefault();startAttackInput(e);}
 else if(e.button===2){e.preventDefault();if(activeColor==='red')startRedSkillInput();else castSkill(e);}
};
$('#game').oncontextmenu=e=>{if(activePlay()||mode==='pause')e.preventDefault();};
$('#game').onauxclick=e=>{if(activePlay()&&bindings.action(mouseToken(e)))e.preventDefault();};
addEventListener('mouseup',e=>releaseBinding(mouseToken(e)),true);
addEventListener('pointerup',e=>{if(e.pointerType!=='mouse'&&e.button===2)endChargeInput(true);});
addEventListener('pointermove',e=>{
 if(e.pointerType==='mouse'){yellowAimCursor={clientX:e.clientX,clientY:e.clientY};aimWheel(e.clientX,e.clientY);}
});
addEventListener('pointercancel',e=>{
 for(const code of heldInputs.keys())if(code.startsWith('Mouse')){
  const action=heldInputs.get(code);heldInputs.delete(code);
  if(action==='jump'&&!held('jump'))jumpUp();if(action==='wheel'&&qHeld)closeWheel();
 }
 chargeInput=null;combat.cancelPending();
});

function placeWheel(){
 const size=Math.max(36,Math.min(width<650?308:340,width-16,height-82)),radius=size/2;
 if(!wheelAnchor){
  const hero=heroViewport(),lens=wheelLensFor(wheelMotion?.matches?1:wheelFocus.scale);
  wheelAnchor={x:hero.x*lens.scale+lens.dx,y:hero.y*lens.scale+lens.dy};
 }
 const clampCenter=(v,min,max)=>max<min?(min+max)/2:Math.max(min,Math.min(max,v));
 wheelCenter={x:clampCenter(wheelAnchor.x,radius+8,width-radius-8),y:clampCenter(wheelAnchor.y,radius+62,height-radius-12)};
 const style=$('#color-wheel').style;
 style.width=style.height=size+'px';style.left=wheelCenter.x+'px';style.top=wheelCenter.y+'px';
}
const wheelDirection={arrowup:'red',arrowright:'yellow',arrowleft:'blue'};
function updateInterfaceClock(rawDeltaTime){
 uiTime+=rawDeltaTime;
 if(wheelVisible)updateWheelRing();
}
function updateInterface(){
 if(uiTime>tutorialUntil)$('#hint').classList.add('hidden');
 if(activePlay())updateColorUI();else{
  $('#e-skill-hud').classList.add('hidden');$('#blue-charge-hud').classList.add('hidden');$('#boss-hud').classList.add('hidden');
 }
}
$('#color-wheel').onclick=e=>{
 if(!touchWheel||e.button!==0||e.pointerType==='mouse')return;
 const choice=e.target.closest('[data-color]');
 if(choice){e.preventDefault();previewWheel(choice.dataset.color);closeWheel(true);}
};
$('#color-wheel').onkeydown=e=>{
 if(e.key!=='Enter'&&e.key!==' ')return;
 const choice=e.target.closest('[data-color]');
 if(choice){e.preventDefault();e.stopPropagation();previewWheel(choice.dataset.color);if(touchWheel)closeWheel(true);}
};
$('#wheel-touch').onclick=()=>{if(!activePlay())return;if(finalBlack){showColorLock();return;}if(wheelVisible){closeWheel(true);return;}touchWheel=true;openWheel();};
function runFrame(){return moving?Math.floor(gaitDistance/100*8)%8:0;}
let lastRender={heroPose:'stand',frame:0};
const events=[
 {x:180,who:'你',text:'……刚才那些画面，是我的记忆吗？',duration:5},
 {x:730,who:'管线告示',text:'输色管道通往上城区。前方排污口，请勿靠近。',duration:5},
 {x:1340,who:'城邦传令官',text:'奉城邦之令：能源归家族所有，私藏色彩者，捕！',duration:6},
 {x:1980,who:'路人的低语',text:'「别看，也别问。把头低下，继续走。」',duration:5},
 {x:2590,who:'你',text:'压低兜帽。不能让他们看见我的发色……',duration:5},
 {x:3150,who:'你',text:'这些输色管……和我记忆里的一样。',duration:5}
];
const memoryDurations=[1.72,1.64,1.46,2];
const memoryBlackout=.22;
const introLength=memoryDurations.reduce((sum,duration)=>sum+duration,0);
const prologue=$('#prologue');
let memoryIndex=0,memoryAge=0,introAge=0;
for(const frame of document.querySelectorAll('.intro-frame')){
 frame.onerror=()=>frame.classList.add('missing');
 if(frame.complete&&frame.naturalWidth===0)frame.onerror();
}
function resize(){width=innerWidth;height=innerHeight;const zoom=Math.max(1,Math.floor(Math.min(width/550,height/350)));scale=zoom/2;canvas.width=Math.ceil(width/zoom);canvas.height=Math.ceil(height/zoom);canvas.style.width=(canvas.width*zoom)+'px';canvas.style.height=(canvas.height*zoom)+'px';ctx.setTransform(1,0,0,1,0,0);ctx.imageSmoothingEnabled=false;}
addEventListener('resize',()=>{
 resize();
 if(arena){
  const prev=arena;setScene('boss_sanctum');const ratio=arena.length/prev.length;
  x=clampX(x*ratio);camera=Math.max(0,Math.min(arena.length-width/scale,camera*ratio));
  if(jumpRing)jumpRing.x*=ratio;
  cancelBlink();combat.resizeArena(arena,ratio);inkFx.reset();
  for(const p of footDust)p.birth=-Infinity;
 }
 if(wheelVisible){wheelAnchor=null;placeWheel();}
});resize();
function tone(freq=100,duration=.1,type='sine',gain=.025,delay=0,endFreq=Math.max(20,freq*.5)){
 if(sound)sfx?.tone(freq,duration,type,gain,delay,endFreq);
}
function cinemaHiss(duration,level,start,end,delay=0){
 if(sound)sfx?.hiss(duration,level,start,end,delay);
}
const AudioManager={
 sfxMap:globalThis.CombatSampleData??{},
 loadSamples(){return sfx?.loadSamples(this.sfxMap);},
 titleHover(kind){
  const pitch=kind==='boss'?850:1070;
  tone(pitch,.057,'sine',.014,0,pitch*.83);tone(pitch*1.48,.047,'triangle',.005,.009,pitch*1.30);
 },
 wheelOpen(){
  tone(104,.19,'sine',.025,0,43);tone(680,.085,'triangle',.008,.009,330);
 },
 wheelSelect(slot){
  const root=980+slot*110;
  tone(root,.112,'sine',.028,0,root*.86);tone(root*1.5,.10,'triangle',.012,.016,root*1.37);
 },
 swing(color,heavy=false){
  if(!sound||!sfx)return;
  const recorded=color==='red'&&sfx.sample('red_slash',{level:heavy?.365:.275,highpass:315,lowpass:6900,hold:heavy?.081:.065,tail:heavy?.176:.133});
  sfx.swing(color,{heavy,recorded});
 },
 hit(color,options){
  if(!sound||!sfx)return;
  if(options.execution){
   const recorded=sfx.sample('red_execute',{level:.60,variation:.06,highpass:72,hold:.112,tail:.238});
   sfx.hit(color,{...options,recorded});return;
  }
  if(!options.metal&&color!=='blue'&&color!=='yellow'&&sfx.sample('hit_flesh',{level:options.heavy?.47:.37,variation:.06,highpass:98,hold:.047,tail:.145}))return;
  sfx.hit(color,options);
 },
 redGuard(){tone(490,.092,'triangle',.056,0,280);tone(1640,.081,'sine',.039,.005,1290);},
 redParry(stage){
  if(!sound||!sfx)return;
  if(stage&&sfx.chainParry(stage))return;
  const recorded=sfx.sample('red_parry',{level:.66,hold:.088,tail:.28});
  sfx.redParry(undefined,recorded);
 },
 yellowBlink(){
  if(!sound||!sfx)return;
  const recorded=sfx.sample('yellow_blink',{level:.58,highpass:1230,lowpass:8800,hold:.042,tail:.084});
  sfx.yellowBlink(undefined,recorded);
 },
 blueWing(){if(sound)sfx?.blueWing();},
 blueParry(){if(sound&&sfx&&!sfx.sample('blue_parry',{level:.415,variation:.022,highpass:145,hold:.16,tail:.438}))sfx.blueParry(blueFeedback.parry.stop);},
 bossTell(heavy=false){
  // Rising bow scrape, above the music's low pulse and below the yellow blades.
  tone(heavy?620:910,.177,'triangle',.108,0,heavy?1170:1430);
  tone(heavy?978:1440,.145,'sine',.069,.022,heavy?1580:1960);
  cinemaHiss(heavy?.225:.143,.135,940,3120);
 },
 blueVolley(count){if(sound)sfx?.volley(count,{hover:blueFeedback.volley.hover});}
};
globalThis.InkTitle?.setCue(AudioManager.titleHover);
function say(who,text,duration=5){$('#speaker').textContent=who;$('#line').textContent=text;$('#story').classList.add('visible');storyUntil=time+duration;}
function start(playMode='lab',formation='single',live=false,streetX){
 guide?.clear();guideDrawKey='';
 pauseUI?.hide();dashReadyAt=0;
 sfx?.cancelVolley();
 globalThis.InkTitle?.leave();
 clearFinalPresentation();
 const enterBoss=playMode!=='story'&&formation==='boss'&&!!globalThis.SanctumGeometry;
 if(enterBoss&&sceneMode==='street'&&mode==='lab'){
  const previousFight=combat.view(),guided=!!globalThis.PracticeGuide?.roomBy(previousFight.formation);
  streetReturn={x,formation:guided?'single':previousFight.formation,sparring:!guided&&previousFight.sparring};
 }else if(!enterBoss)streetReturn=null;
 setScene(enterBoss?'boss_sanctum':'street');
 if(enterBoss)startBossMusic();
 stopBlueFlight();clearBluePresentation();blueFlightUsed=0;labWorldVisualTime=0;lastFilmInputKind=null;cancelBlink();yellowBlinkUntil=0;counterFocusAge=null;chargeInput=null;inkFx.reset();footDustCursor=0;for(const p of footDust)p.birth=-Infinity;const lab=playMode!=='story';sessionMode=lab?'lab':'story';playerY=GROUND;velocityY=0;grounded=true;jumpsUsed=0;jumpKind='none';jumpAge=0;jumpRequest=null;jumpPreparation=0;landingTimer=0;jumpHeld=false;jumpRing=null;x=arena?.startX??clampX(streetX??world.startX);camera=0;walk=0;velocityX=0;lastGroundTime=0;gaitDistance=0;moving=false;facing=1;animation='idle';time=0;storyIndex=-1;encounter=0;shots=[];sparks=[];effects=[];shotCount=0;hitFlash=0;activeColor='red';resetWheel();for(const id in cooldowns)delete cooldowns[id];clearHeldInputs();mode=lab?'lab':'walk';combat.reset(x,live,formation,bounds());if(arena)updateCamera(1);$('#practice-mixed').setAttribute('aria-pressed',String(lab&&formation==='mixed'));combat.setEnabled(lab);$('#combat-hud').classList[lab?'remove':'add']('hidden');$('#defeated').classList.add('hidden');$('#game').classList[lab?'add':'remove']('lab');$('#practice-tools').classList[lab?'remove':'add']('hidden');$('#practice-tools').open=false;cooldownEnds.clear();lastHP=null;showTutorial(lab);$('#cover').classList.add('hidden');$('#prologue').classList.add('hidden');$('#ending').classList.add('hidden');$('#paused').classList.add('hidden');$('#story').classList.remove('visible');$('#color-hud').classList.remove('hidden');$('#pause').setAttribute('aria-pressed','false');$('#pause').setAttribute('aria-label','暂停游戏');$('header').inert=false;canvas.focus?.({preventScroll:true});updateColorUI();if(audio)audio.resume();}
function showPrologue(){
 pauseUI?.hide();dashReadyAt=0;
 globalThis.InkTitle?.leave();
 clearFinalPresentation();
 setScene('street');streetReturn=null;
 clearHeldInputs();closeWheel();cancelBlink();combat.setEnabled(false);
 sessionMode='story';mode='intro';memoryIndex=0;memoryAge=0;introAge=0;
 $('#cover').classList.add('hidden');$('#paused').classList.add('hidden');$('#ending').classList.add('hidden');
 $('#story').classList.remove('visible');$('#hint').classList.add('hidden');$('#color-hud').classList.add('hidden');$('header').inert=true;
 prologue.setAttribute('data-shot','0');
 prologue.style.setProperty('--intro-light',0);
 prologue.style.setProperty('--intro-saturation',1);
 prologue.style.setProperty('--intro-flash',0);
 prologue.style.setProperty('--intro-progress',0);
 prologue.classList.remove('hidden');
 $('#enter-street').focus?.();
}
function enterStory(){
 if(mode==='intro')start('story');
}
function updatePrologue(dt){
 memoryAge+=dt;introAge+=dt;
 if(memoryAge>=memoryDurations[memoryIndex]){
  memoryAge-=memoryDurations[memoryIndex];
  memoryIndex++;
  if(memoryIndex===memoryDurations.length){enterStory();return;}
  prologue.setAttribute('data-shot',String(memoryIndex));
 }
 const awakening=memoryIndex===3;
 const remaining=memoryDurations[memoryIndex]-memoryAge;
 const fadeIn=awakening?(memoryAge-memoryBlackout)/.34:memoryAge/.11;
 const exposure=Math.max(0,Math.min(1,fadeIn,remaining/(awakening?.28:.16)));
 prologue.style.setProperty('--intro-light',exposure);
 if(memoryIndex===0){
  const drained=Math.max(0,Math.min(1,(memoryAge-.73)/.75));
  prologue.style.setProperty('--intro-saturation',1-.78*drained);
 }
 // One brief overexposure before the cut, followed by a dark gap.
 const flash=memoryIndex===2?Math.max(0,1-Math.abs(remaining-.16)/.11)*.74:0;
 prologue.style.setProperty('--intro-flash',flash);
 prologue.style.setProperty('--intro-progress',introAge/introLength);
}
function pause(){
 if(mode==='title'||mode==='end'||mode==='intro'||mode==='defeated'||mode==='victory')return;
 cancelBlink();counterFocusAge=null;clearHeldInputs();closeWheel();combat.cancelPending();
 if(mode==='pause'){
  mode=previous;bossMusic?.pause(false);$('header').inert=false;pauseUI?.hide();
  $('#paused').classList.add('hidden');$('#pause').setAttribute('aria-pressed','false');$('#pause').setAttribute('aria-label','暂停游戏');
  canvas.focus?.({preventScroll:true});
 }else{
  previous=mode;mode='pause';bossMusic?.pause(true);sfx?.cancelVolley();stopBlueFlight();clearBluePresentation();jumpHeld=false;velocityX=0;
  $('#pause-invincible').hidden=previous!=='lab';
  pauseUI?.show();$('#paused').classList.remove('hidden');$('header').inert=true;
  $('#resume').focus?.({preventScroll:true});$('#pause').setAttribute('aria-pressed','true');$('#pause').setAttribute('aria-label','继续游戏');
 }
}
function showHome(){
 guide?.clear();guideDrawKey='';$('#practice-guide').classList.add('hidden');
 pauseUI?.hide();
 sfx?.cancelVolley();
 clearFinalPresentation();activeColor='red';
 $('#game').setAttribute('data-hud-color','red');$('#game').style.setProperty('--ink',ColorSystem.get('red').hex);
 setScene('street');streetReturn=null;
 mode='title';chargeInput=null;clearHeldInputs();
 cancelBlink();combat.setEnabled(false);closeWheel();inkFx.reset();
 shots=[];sparks=[];effects=[];jumpRing=null;hitFlash=0;
 camera=0;x=world.startX;playerY=GROUND;grounded=true;moving=false;landingTimer=0;facing=1;
 for(const id of ['#hint','#practice-tools','#combat-hud','#defeated','#prologue','#paused','#ending','#color-hud','#location']){
  $(id).classList.add('hidden');
 }
 $('#practice-tools').open=false;
 $('#game').classList.remove('lab');
 $('#story').classList.remove('visible');
 $('header').inert=true;
 $('#cover').classList.remove('hidden');
 $(lastTitleEntry).focus?.({preventScroll:true});
}
let lastTitleEntry='#start';
$('#start').onclick=()=>{if(mode==='title'){lastTitleEntry='#start';start();}};
$('#boss-start').onclick=()=>{if(mode==='title'){lastTitleEntry='#boss-start';start('lab','boss',true);}};
$('#story-start').onclick=()=>{if(mode==='title'&&!$('#story-start').disabled)showPrologue();};
$('#enter-street').onclick=enterStory;
$('#pause').onclick=pause;$('#resume').onclick=pause;
function togglePracticeInvincibility(){
 if(mode!=='lab'&&!(mode==='pause'&&previous==='lab'))return;
 const next=!combat.view().practiceInvincible;
 combat.setPracticeInvincible(next);
 for(const id of ['#practice-invincible','#pause-invincible'])$(id).setAttribute('aria-checked',String(next));
 $('#practice-invincible').textContent=next?'无敌 · 开':'无敌 · 关';
 $('#pause-invincible-state').textContent=next?'开':'关';
 $('#invincible-status').hidden=!next;
}
$('#practice-invincible').onclick=togglePracticeInvincibility;
$('#pause-invincible').onclick=togglePracticeInvincibility;
$('#final-retry').onclick=()=>start('lab','boss',true);
$('#final-home').onclick=showHome;
document.querySelectorAll('.restart').forEach(b=>b.onclick=()=>{if(guide?.room){if(mode==='pause')pause();guide.repeat(guide.room.id);enterLesson(guide.room,true);return;}return sessionMode==='story'?showPrologue():combat.view().formation==='boss'?start('lab','boss',true):start();});
for(const id of ['#pause-home','#defeat-home','#ending-home'])$(id).onclick=showHome;
function clearTuningInput(){
 clearHeldInputs();yellowBlinkBufferUntil=0;velocityX=0;jumpRequest=null;combat.cancelAirJump();combat.clearGuard();jumpUp();closeWheel();
}
$('#character-tuning').onpointerdown=clearTuningInput;
$('#character-tuning').onfocusin=clearTuningInput;
const audioSettingsKey='yise-audio-settings-v1';
function readAudioSettings(){
 try{
  const saved=JSON.parse(localStorage.getItem(audioSettingsKey)||'null');
  if(saved&&typeof saved==='object')return saved;
 }catch{}
 return {};
}
const audioSettings=readAudioSettings();
let manualMute=typeof audioSettings.muted==='boolean'?audioSettings.muted:null;
let masterVolume=Number.isFinite(audioSettings.volume)?Math.max(0,Math.min(1,audioSettings.volume)):1;
sound=manualMute===false;
function syncSound(){
 sfx?.setMuted(!sound,masterVolume);
 bossMusic?.mix(sound,masterVolume);
 for(const id of ['#sound','#title-sound','#pause-mute']){
  $(id).setAttribute('aria-pressed',String(sound));$(id).setAttribute('aria-label',sound?'关闭声音':'开启声音');
 }
 $('#title-sound').textContent=sound?'声音 · 开':'声音 · 关';
 const percent=Math.round(masterVolume*100);
 $('#master-volume').value=String(percent);
 $('#master-volume-value').textContent=percent+'%';
}
function saveAudioSettings(){
 try{localStorage.setItem(audioSettingsKey,JSON.stringify({muted:manualMute,volume:masterVolume}));}catch{}
}
function unlockSound(){
 if(!sound)return;
 const AudioContext=window.AudioContext||window.webkitAudioContext;
 if(!audio&&AudioContext){audio=new AudioContext();sfx=globalThis.InkSfx?.create(audio);AudioManager.loadSamples();syncSound();}
 if(audio&&audio.state==='suspended')audio.resume().catch(()=>{});
 bossMusic?.unlock();
}
function startBossMusic(){
 if(manualMute===null&&!sound){sound=true;syncSound();}
 // Enter/retry are trusted clicks or keyboard edges; do not await before play().
 bossMusic?.start();
 unlockSound();
 if(audio&&sound)globalThis.RedClash?.prime(audio);
}
function toggleSound(){
 const wasSound=sound;
 sound=!sound;manualMute=!sound;
 syncSound();saveAudioSettings();unlockSound();
 if(!wasSound)tone(220,.3);
}
$('#sound').onclick=$('#title-sound').onclick=$('#pause-mute').onclick=toggleSound;
$('#master-volume').oninput=e=>{
 masterVolume=Math.max(0,Math.min(1,Number(e.target.value)/100));
 syncSound();saveAudioSettings();unlockSound();
};
document.addEventListener?.('pointerdown',unlockSound);
syncSound();
function bindingLabel(id){return B.label(bindings.get(id));}
function syncBindingHUD(){
 const core=$('#pause-e-badge'),heavy=$('#pause-heavy-badge');
 core.textContent=B.label(bindings.get('core'),true);
 heavy.textContent=B.label(bindings.get('secondary'),true);
 $('#wheel-touch').setAttribute('title',bindingLabel('wheel')+' · 切色');
 $('#wheel-svg').setAttribute('aria-label','鼠标或方向键选择颜色，松开 '+bindingLabel('wheel')+' 确认');
}
const pauseUI=globalThis.InkPause?.mount(bindings,{onBindings:syncBindingHUD,onHover:()=>AudioManager.titleHover('pause')});
syncBindingHUD();
addEventListener('keydown',e=>{
 unlockSound();
 if(e.target?.closest?.('#character-tuning')||e.isComposing)return;
 if(e.key==='Escape'){
  if(!e.repeat){if(mode==='intro')enterStory();else if(mode==='pause'||activePlay())pause();}
  return;
 }
 if(!activePlay())return;
 const code=B.keyboard(e),k=(e.key??'').toLowerCase();
 if(e.metaKey||e.altKey||(e.ctrlKey&&code!=='Control'))return;
 if(wheelVisible&&wheelDirection[k]&&bindings.action(code)!=='wheel'){e.preventDefault();previewWheel(wheelDirection[k]);return;}
 if(pressBinding(code,e,yellowAimCursor))return;
 if(code==='KeyB'&&mode==='lab'){e.preventDefault();if(!e.repeat&&!wheelVisible)start('lab','boss',true);return;}
 if(finaleEnding||mode==='lab'&&combat.isBossCutscene())return;
 if(['w','s','arrowup','arrowdown'].includes(k)){
  if(k.startsWith('arrow'))e.preventDefault();
  setKey(k,true);
 }
});
addEventListener('keyup',e=>{
 releaseBinding(B.keyboard(e));
 if(['w','s','arrowup','arrowdown'].includes((e.key??'').toLowerCase()))setKey(e.key.toLowerCase(),false);
});
addEventListener('blur',()=>{clearHeldInputs();jumpHeld=false;pauseUI?.blur();closeWheel();if(activePlay())pause();});
for(const [id,key] of [['left','a'],['right','d']]){const b=$('#'+id);b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);setKey(key,true);};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>setKey(key,false);}
$('#jump-touch').onpointerdown=e=>{$('#jump-touch').setPointerCapture(e.pointerId);jumpDown();};$('#jump-touch').onpointerup=$('#jump-touch').onpointercancel=$('#jump-touch').onlostpointercapture=jumpUp;
$('#attack-touch').onpointerdown=()=>{if(mode==='lab'&&(activeColor==='red'||activeColor==='yellow'||activeColor==='blue'))startAttackInput();};$('#heavy-touch').onpointerdown=e=>{if(!activePlay())return;$('#heavy-touch').setPointerCapture(e.pointerId);if(activeColor==='red')startRedSkillInput();else castSkill(null);};
$('#heavy-touch').onpointerup=()=>endChargeInput(true);$('#heavy-touch').onpointercancel=$('#heavy-touch').onlostpointercapture=()=>combat.cancelPending(true);
const blinkTouch=$('#blink-touch');
blinkTouch.onpointerdown=e=>{if(e.button===0)blinkInput(true);};
blinkTouch.onclick=e=>{if(e.detail===0)blinkInput(true);}; // Keyboard and assistive activation.
const guardTouch=$('#guard-touch');
guardTouch.onpointerdown=e=>{guardTouch.setPointerCapture(e.pointerId);startGuardInput();};
guardTouch.onclick=e=>{if(e.detail===0)startGuardInput();};
function draw(dt){
 const fight=combat.view();
 const yellowTarget=blinkPending()?blinkEffect.target
  :activeColor==='yellow'&&mode==='lab'?yellowBlinkTarget():null;
 let blinkCue=null;
 if(blinkEffect){
  const {phase,elapsed,phaseStart,arrivedAt}=blinkEffect;
  const progress=phase==='freeze'?(elapsed-phaseStart)/blinkFeedback.freezeDuration
   :phase==='vanish'?(elapsed-phaseStart)/blinkFeedback.vanishDuration
   :(elapsed-arrivedAt)/(blinkFeedback.arrivalDuration+blinkFeedback.cameraDuration*.65);
  blinkCue={phase,progress:Math.min(1,progress)};
 }
 const scene={sceneMode,arena,practiceGuide:guide?.view(),shortDash,finalBlack,finalDesat:finalDesaturation(),pixelWidth:canvas.width,pixelHeight:canvas.height,pixelZoom:scale*2,offset:(height/scale-700)/2,camera,time,x,playerY,grounded,jumpRing,jumpPose:verticalPose(),jumpFrame:verticalFrame(),moving,facing,frame:runFrame(),encounter,mode,shots,sparks,footDust,hitFlash,activeColor,effects,combat:fight,labWorldVisualTime,blueMotion,blueFlying,blueStamina:blueStamina()/motion.blueFlightTime,yellowTarget,blinkCue,discardSite:sessionMode==='story'&&mode!=='title',inkFx:inkFx.state};
 if(activePlay())inkFx.trace(scene,dt);
 const film=renderedBossFilm();
 const entry=globalThis.PrismBoss?.entranceShot(film,arena);
 lastRender=PixelScene.draw(ctx,entry?{...scene,x:entry.heroX,facing:1,moving:entry.moving,frame:Math.floor(entry.walkDistance/23)%4,entryShot:entry}:scene);
}
function updateCamera(dt=1/60){
 const vw=width/scale,maxCam=Math.max(0,(arena?.length??WORLD)-vw);
 const follow=x-vw*(arena?.50:.34),rail=arena&&combat.onSnakeRail();
 // Keep the perimeter framed until the player actually approaches a screen edge.
 const margin=Math.min(125,vw*.19);
 let wanted=rail?Math.min(x-margin,Math.max(x-vw+margin,maxCam*.5)):follow;
 const scene=arena&&mode==='lab'?combat.bossCutscene():null;
 if(scene?.active&&scene.kind==='entrance'){
  const shot=globalThis.PrismBoss?.entranceShot(scene,arena);
  if(shot){
   const at=focus=>Math.max(0,Math.min(maxCam,focus-vw*.50));
   const left=at(shot.gateX+70),right=at(shot.bossX),middle=at((arena.startX+shot.bossX)*.5);
   const travel=left+(right-left)*shot.pan;
   camera=travel+(middle-travel)*shot.release;
  }
  return;
 }
 if(scene?.active&&filmShots[scene.kind]&&!wheelMotion?.matches){
  const recenter=filmPush(scene),subject=filmSubject(scene);
  wanted+=(subject.x-vw*.50-wanted)*recenter;
 }
 const target=Math.max(0,Math.min(maxCam,wanted));
 if(blinkEffect?.phase==='arrival')return;
 if(blinkEffect?.phase==='camera'){
  const progress=Math.min(1,(blinkEffect.elapsed-blinkEffect.phaseStart)/blinkFeedback.cameraDuration);
  const eased=progress*progress*(3-2*progress);
  camera=Math.max(0,Math.min(maxCam,blinkEffect.fromCamera+(target-blinkEffect.fromCamera)*eased));
 }else if(arena)camera=Math.max(0,Math.min(maxCam,camera+(target-camera)*(1-Math.exp(-8.5*dt))));
 else camera=target;
}
function update(dt,heroDt=dt){const filmLock=mode==='lab'&&combat.isBossCutscene();const oldY=playerY;time+=heroDt;if(mode==='lab')labWorldVisualTime+=dt*(combat.bossCutscene()?.kind==='finalFinish'?.14:1);if(mode==='lab'&&combat.isLocked())jumpRequest=null;updateJump(heroDt);hitFlash=Math.max(0,hitFlash-heroDt*2);if(time>storyUntil)$('#story').classList.remove('visible');
 walk=filmLock||finaleEnding?0:moveDirection();
 if(activePlay()){const locked=filmLock||mode==='lab'&&combat.isLocked();const oldX=x;
  const dash=dashStep(heroDt,locked||finaleEnding||(mode==='lab'&&combat.isHurt()));
  const cap=mode==='encounter'?world.encounterMaxX:bounds().playerMaxX;
  if(dash){
   x=Math.max(bounds().playerMinX,Math.min(cap,combat.dashBodyX(combatBody(),dash.move,config.player.shortDash.playerRadius,oldY)));
   facing=dash.direction;velocityX=0;
   if(Math.abs(x-(oldX+dash.move))>1e-5)shortDash=null;
  }else{
   if(!blueFlying&&!blueSpentStep)updateHorizontal(heroDt,locked);
   x=Math.max(bounds().playerMinX,Math.min(cap,x+velocityX*(blueSpentStep||heroDt)));
  }
 settleSanctum(oldX,oldY);
 const distance=Math.abs(x-oldX);moving=distance>.001;
 if(x===oldX&&heroDt>0)velocityX=0;
 if(!dash&&walk&&!locked&&(blueFlying||grounded||motion.airControl>0))facing=walk;const previousStep=Math.floor(gaitDistance/50);gaitDistance+=distance;animation=verticalPose()||(moving?'run':(encounter>2.2&&encounter<4.3?'react':'idle'));
 if(grounded&&landingTimer===0&&Math.floor(gaitDistance/50)>previousStep){
  kickFootDust(4,-Math.sign(x-oldX));tone(63+Math.random()*10,.045,'triangle',.018);
 }
 updateCamera(heroDt);$('#progress span').style.width=Math.min(100,x/world.playerMaxX*100)+'%';
 if(mode==='walk'){for(let i=storyIndex+1;i<events.length;i++){if(x>=events[i].x){storyIndex=i;say(events[i].who,events[i].text,events[i].duration);}}if(x>storyConfig.locationX)$('#location').textContent='灰石城邦 · 南门关卡';if(x>=storyConfig.encounterX){mode='encounter';encounter=0;walk=0;moving=false;animation='idle';clearHeldInputs();say('城邦卫兵','站住。奉命检查，报上你的名字。',2.3);$('#hint').innerHTML=bindingCap('left')+' / '+bindingCap('right')+' 移动<span>卫兵挡住了城门。</span>';tone(110,.6,'sawtooth',.03);}}
 else if(mode==='encounter'){encounter+=dt;if(encounter>=storyConfig.hoodTime&&encounter-dt<storyConfig.hoodTime)say('一阵穿过柱廊的风','兜帽被风掀起，一缕发丝露了出来。',1.4);if(encounter>=storyConfig.revealTime&&encounter-dt<storyConfig.revealTime)say('城邦卫兵','你的头发……竟然有颜色！是异色者！',3.1);if(encounter>=storyConfig.orderTime&&encounter-dt<storyConfig.orderTime){say('城邦卫兵','封锁城门！别让那个异色者逃走，投矛！',4);$('#hint').innerHTML=bindingCap('left')+' 向后退<span>你还没有反击的能力。</span>';tone(260,.6,'sawtooth',.04);}
 if(encounter>=storyConfig.firstShotTime+shotCount*storyConfig.shotInterval&&shotCount<storyConfig.shotCount){shots.push({x:storyConfig.shotSpawnX,y:GROUND-storyConfig.shotHeight,age:0});shotCount++;tone(85,.2,'sawtooth',.07);}
 for(const s of shots){s.x-=storyConfig.shotSpeed*dt;s.age+=dt;if(!s.hit&&Math.abs(s.x-x)<storyConfig.shotHitWidth&&s.y>playerY-storyConfig.shotHitHeight&&s.y<playerY){s.hit=true;hitFlash=.9;for(let i=0;i<15;i++)sparks.push({x:x+5,y:playerY-35,vx:(Math.random()-.5)*160,vy:-Math.random()*160,age:0,color:i%4===0?'#bc6747':'#c6c6c6'});tone(45,.3,'triangle',.06);}}
 shots=shots.filter(s=>!s.hit&&s.x>camera-100&&s.age<storyConfig.shotLife);if(encounter>storyConfig.endTime){mode='end';closeWheel();$('#story').classList.remove('visible');$('#ending').classList.remove('hidden');$('#progress span').style.width='100%';clearHeldInputs();$('header').inert=true;$('#ending .restart').focus?.();}}
 }
 for(const p of sparks){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=240*dt;p.age+=dt;}sparks=sparks.filter(p=>p.age<.7);
 if(mode==='lab'){
  const body=combatBody();
  const nextRoom=guide?.room&&globalThis.PracticeGuide.roomAt(x);
  if(nextRoom&&nextRoom!==guide.room)enterLesson(nextRoom);
  const finalSlow=combat.bossCutscene()?.kind==='finalFinish'&&combat.isBossCutscene();
  const hooks={
   onSwing(color,heavy){AudioManager.swing(color,heavy);},
   onHit(damage,heavy,enhanced,color,impact,target,firstHit){
    // Hit-stop is set by combat before this synchronous contact callback.
    if(firstHit||impact.execution)AudioManager.hit(color??'red',{heavy:heavy||enhanced,execution:impact.execution,volley:impact.volley});
    inkFx.hit(impact,target,firstHit);
    guide?.hit(impact,target);
   },
   onWardContact(ward,heavy){AudioManager.hit('red',{heavy:ward.broken||heavy,execution:ward.execution,metal:true});},
   onBossWard(event){
    if(event==='tell'){tone(203,.32,'triangle',.055,0,505);tone(520,.18,'square',.014,.29,305);}
    else if(event==='formed'){tone(970,.08,'triangle',.052,0,280);tone(177,.13,'sine',.055);}
    else if(event==='blocked'){tone(470,.091,'triangle',.074,0,221);tone(1250,.075,'sine',.053,.003,928);}
    else if(event==='broken'){tone(2110,.11,'triangle',.056,0,680);tone(1170,.18,'triangle',.045,.04,272);tone(73,.21,'sine',.066,0,36);}
    // Ordinary shield chips obtain their dry hit layer through onWardContact.
   },
   onShieldBlock(){
    tone(1050,.106,'triangle',.089,0,942);tone(368,.078,'square',.025);tone(2420,.072,'sine',.05,.003,2120);
   },
   onSnakeBurst(_unit,_damage,chain){
    tone(chain?460:337,.10,'triangle',.040,0,171);
    tone(97,.16,'sine',.049,0,49);
   },
   onBossPhase(phase){
    if(phase==='FINAL_ENTER'){
     inkFx.reset();beginFinalBlack();
     tone(72,.65,'sine',.082,0,30);cinemaHiss(.75,.072,2680,350);
     tone(690,.35,'triangle',.028,.13,240);return;
    }
    if(phase==='FINAL_LAND'){
     tone(96,.36,'triangle',.084,0,38);tone(1485,.28,'triangle',.038,.04,570);
     cinemaHiss(.33,.079,980,210,.02);return;
    }
    if(phase==='FINAL_KNEEL'){
     bossMusic?.kneel();
     tone(136,.38,'triangle',.064,0,58);tone(779,.22,'sine',.036,0,475);return;
    }
    if(phase==='FINAL_FINISH'){
     bossMusic?.stop(true);
     finaleEnding=true;clearHeldInputs();jumpHeld=false;velocityX=0;
     tone(3120,.13,'triangle',.066,0,590);tone(1760,.29,'triangle',.040,.025,320);
     tone(83,.55,'sine',.098,0,28);cinemaHiss(.78,.086,4900,580,.018);return;
    }
    if(phase==='FINAL_WON'){showFinalVictory();return;}
    if(phase==='CINEMA_entrance'){
     tone(95,.28,'triangle',.088,0,34);tone(312,.15,'triangle',.055,.014,94);
     tone(740,.12,'square',.017,.073,475);cinemaHiss(.19,.045,930,240);
     return;
    }
    if(phase==='CINEMA_blue'){
     tone(122,.38,'triangle',.075,0,42);tone(1740,.17,'triangle',.054,.015,397);tone(457,.44,'sawtooth',.023,.07,94);cinemaHiss(.54,.066,3300,710,.045);
     cinemaHiss(1.38,.055,1700,480,.42);tone(172,.90,'sine',.040,.48,86);return;
    }
    if(phase==='CINEMA_overdrive'){
     tone(80,.56,'triangle',.072,0,38);tone(422,.22,'sine',.037,.05,306);tone(633,.26,'sine',.032,.16,471);
     tone(918,.34,'sine',.032,.3,702);cinemaHiss(.57,.048,2700,470);return;
    }
    if(phase.startsWith('OVERDRIVE_')){
     const color=phase.slice(phase.lastIndexOf('_')+1),key=phase.split('_')[1];
     if(key==='FIRE'){
      if(color==='red'){tone(114,.27,'triangle',.081,0,46);cinemaHiss(.24,.051,1650,350);}
      else if(color==='yellow'){tone(1600,.086,'triangle',.044,0,790);cinemaHiss(.10,.05,4300,1130);}
      else{tone(980,.07,'sine',.027,0,544);cinemaHiss(.082,.024,3900,970);}
     }else if(key==='TELL'){
      tone(color==='red'?174:color==='yellow'?1900:630,color==='red'?.35:.12,'triangle',.032,0,color==='red'?87:color==='yellow'?880:1030);
     }else{const f=color==='red'?285:color==='yellow'?685:960;tone(f,.14,'sine',.035,0,f*.7);}
     return;
    }
    if(phase==='CINEMA_snake'){
     tone(66,.72,'triangle',.095,0,29);tone(413,.64,'sawtooth',.058,.024,71);tone(1560,.24,'triangle',.046,.05,243);
     for(let i=0;i<4;i++){tone(810-i*117,.12,'square',.020,.23+i*.112,210-i*20);}
     tone(264,.40,'sawtooth',.038,.58,82);cinemaHiss(.84,.099,2700,290,.045);
     return;
    }
    if(phase.startsWith('CINEMA_TANK:')){const i=+phase.at(-1);tone(930+i*260,.19,'sine',.017,0,890+i*260);return;}
    if(phase.startsWith('CINEMA_LINK:')){const i=+phase.at(-1);tone(1050+i*66,.085,'triangle',.022,0,430+i*56);return;}
    if(phase==='CINEMA_SNAKE_LOCK'){tone(143,.52,'sine',.073,0,44);cinemaHiss(.61,.055,2370,410,.04);return;}
    if(phase==='CINEMA_finalIntro')return; // FINAL_LAND plays the single synchronized landing.
    if(phase==='SNAKE_APPROACH'){tone(116,.44,'triangle',.047,0,58);tone(465,.13,'triangle',.031,.75,250);return;}
    if(phase==='SNAKE_LOCK'){tone(755,.085,'triangle',.038,0,330);return;}
    if(phase==='SNAKE_LUNGE'){tone(103,.27,'triangle',.068,0,41);cinemaHiss(.20,.053,2360,470);return;}
    if(phase==='SNAKE_PARRIED'){tone(1370,.15,'triangle',.053,0,760);tone(89,.24,'sine',.057,0,50);return;}
    if(phase==='FINAL_CLASH'){tone(1450,.085,'triangle',.050,0,690);tone(630,.12,'sine',.025,.015,440);return;}
    if(phase==='FINAL_RESPONSE'){tone(1050,.060,'triangle',.032,0,567);return;}
    if(phase==='SNAKE_PUSHBACK'){tone(970,.11,'triangle',.044,0,402);return;}
    if(phase==='SNAKE_CENTER_TELL'){tone(217,.44,'triangle',.053,0,387);return;}
    if(phase==='SNAKE_CENTER_PULSE'){tone(86,.30,'sine',.070,0,36);cinemaHiss(.21,.05,1300,520);return;}
    if(phase==='SNAKE_EXPOSED'){tone(169,.24,'sine',.050,0,73);tone(720,.19,'triangle',.039,.045,1170);return;}
    if(phase==='RED_LOCK_TELL'){tone(155,.42,'triangle',.041,0,360);cinemaHiss(.45,.029,540,1700);return;}
    if(phase==='RED_LOCK_HIT'){tone(106,.22,'triangle',.075,0,41);cinemaHiss(.22,.045,1900,450);return;}
    if(phase==='YELLOW_STORM_TELL'){tone(168,.30,'sine',.043,0,415);return;}
    if(phase==='YELLOW_STORM_HIT'){tone(84,.19,'triangle',.056,0,43);tone(980,.065,'triangle',.027,0,297);return;}
    if(phase==='BLUE_CRYSTAL_REFRESH'){tone(528,.17,'sine',.037,0,839);tone(1030,.19,'triangle',.024,.055,1490);return;}
    if(phase==='SPECTRUM_heavy-tell'){tone(119,.72,'sine',.055,0,392);tone(490,.26,'triangle',.036,.94,1080);return;}
    if(phase==='SPECTRUM_heavy-fire'){tone(189,.31,'triangle',.057,0,51);return;}
    if(phase==='SPECTRUM_heavy-rest'){tone(95,.44,'sine',.039,0,49);return;}
    if(phase==='RHYTHM_platform-drop'){tone(110,.18,'triangle',.055,0,47);return;}
    if(phase.startsWith('GROUND_SUIT_'))return;
    if(phase.startsWith('RHYTHM_NEW_')){
     const beat=phase.slice(11),heavy=beat==='impact'||beat==='pillar-fire',laser=beat==='laser-fire',build=beat==='laser-tell'||beat==='deploy';
     if(['brace','brace-heavy','tell-fast','drag','spin-tell','fan-tell','drop-tell','laser-tell','trap-step'].includes(beat)){
      AudioManager.bossTell(beat==='brace-heavy'||beat==='drag'||beat==='drop-tell');
     }
     if(beat==='cut-final'||beat==='cut-slow'){
      tone(134,.19,'triangle',.071,0,41);tone(68,.23,'sine',.068,.015,31);
      cinemaHiss(.093,.050,1980,870);cinemaHiss(.24,.031,810,225,.036);
     }else if(beat==='cut-fast'){
      cinemaHiss(.074,.042,3130,1540);tone(790,.049,'triangle',.022,0,430);
     }else if(beat==='cut-one'||beat==='cut-two'||beat==='spin-hit'){
      tone(116,.12,'triangle',.042,0,54);cinemaHiss(.15,.036,1830,360);
     }else if(heavy){tone(91,.18,'triangle',.052,0,43);cinemaHiss(.13,.025,1050,380);}
     else if(laser){tone(197,.29,'sawtooth',.024,0,85);cinemaHiss(.31,.032,2600,930);}
     else if(build){tone(154,.30,'triangle',.037,0,350);}
     else if(beat==='drag'){cinemaHiss(.44,.027,780,190);}
     else if(beat==='tell-fast'){tone(1490,.053,'triangle',.028,0,800);}
     else if(beat.startsWith('cut')||beat==='spin-hit'||beat==='fan-fire'){cinemaHiss(.10,.023,1950,620);}
     else{tone(360,.10,'triangle',.019,0,190);}
     return;
    }
    if(phase.startsWith('RHYTHM_')){
     const low=phase==='RHYTHM_FLOOR'||phase==='RHYTHM_leap-crush',heavy=phase==='RHYTHM_heavy-cut';
     AudioManager.bossTell(heavy);
     tone(low?235:heavy?415:890,heavy?.24:.13,low?'sine':'triangle',.046,0,low?119:heavy?620:515);
     tone(low?570:1220,.076,'triangle',.025,.045,low?310:760);return;
    }
    if(phase==='BLUE_INTRO'){tone(144,.49,'sine',.07,0,41);tone(910,.28,'triangle',.045,.06,309);return;}
    if(phase==='PHASE_3_PENDING'||phase==='PHASE_4_PENDING'){
     tone(1140,.18,'triangle',.042,0,315);tone(800,.34,'sawtooth',.022,.03,105);tone(77,.43,'sine',.072,0,35);return;
    }
    if(phase==='EXPOSED'){tone(71,.29,'triangle',.09);tone(49,.25,'sine',.07);return;}
    if(phase==='OVERLOAD'){tone(780,.19,'square',.039,0,94);tone(145,.42,'sawtooth',.058,.08,40);return;}
    tone(661,.16,'triangle',.043,0,182);tone(48,.43,'sawtooth',.049,.025,32);
   },
   onBlueGuard:presentBlueGuard,
   onRedGuard(){AudioManager.redGuard();},
   onBlueTrialHeal(){tone(685,.17,'sine',.045,.08,920);tone(1290,.19,'sine',.027,.19,950);},
   onBlueParry(){
    blueFlightUsed=0;
    blueMotion.vortex=0;blueMotion.guardCue=0;blueMotion.strike=null;
    AudioManager.blueParry();
   },
    onHurt(){clearDash();stopBlueFlight();hitFlash=.8;tone(55,.18,'triangle',.06);},
   onBlock(stage){AudioManager.redParry(stage);},
   onRedParryHeal(){
    tone(410,.115,'sine',.052,0,630);tone(740,.14,'triangle',.036,.06,930);
    tone(1130,.16,'sine',.029,.12,1390);
   },
   onCounterContact(targetX){
    const focusX=Math.max(0,Math.min(width,((body.x+targetX)/2-camera)*scale));
    const focusY=(body.y+(height/scale-700)/2-34)*scale;
    canvas.style.transformOrigin=`${focusX}px ${focusY}px`;
    counterFocusAge=0;
    tone(71,.085,'triangle',.062);
   },
   onDefeat(){bossMusic?.stop();stopBlueFlight();clearBluePresentation();mode='defeated';clearHeldInputs();closeWheel();$('#defeated').classList.remove('hidden');$('header').inert=true;$('#retry-combat').focus?.();},
   onBufferedAirJump(){if(canAirJump())beginJump(true);}
  };
  if(guide?.room){
   const state=combat.view();
   if(guide.step(dt,body,state.enemies.find(e=>e.lesson===guide.room.id),combat.blueParryPadding(),
    (damage,direction,source)=>combat.receiveHit(damage,direction,body,hooks,null,source),
    fire=>tone(fire?580:380,fire?.11:.20,'sine',.045,0,fire?240:720))){enterLesson(guide.room,true);return;}
  }
  if(mode==='lab')combat.update(finalSlow?dt*.14:dt,body,hooks,true,dt);
  aimCombat(walk);
  const beforeCombatX=x;x=clampX(body.x);
  if(body.redExecutionDescent){
   if(body.grounded&&!grounded)landPlayer(body.y);
   else{playerY=body.y;grounded=body.grounded;}
   velocityY=0;
  }else if(arena&&x!==beforeCombatX)settleSanctum(beforeCombatX,playerY);
 }
 effects.forEach(e=>e.age+=dt);effects=effects.filter(e=>e.age<e.duration);
}
function frame(now){
 bossMusic?.tick(now);
 const rawDeltaTime=Math.max(0,(now-last)/1000),dt=Math.min(rawDeltaTime,.04);last=now;
 if(mode==='title'&&globalThis.InkTitle){
  InkTitle.frame(now);requestAnimationFrame(frame);return;
 }
 if(mode==='intro'){
  updatePrologue(dt);
  if(mode==='intro'){uiTime+=rawDeltaTime;requestAnimationFrame(frame);return;}
 }
 if(mode!=='lab'){cancelBlink();counterFocusAge=null;}
 if(counterFocusAge!==null&&(counterFocusAge+=dt)>=counterFeedback.insertStop+counterFeedback.focus.zoomOut)counterFocusAge=null;
 const blinkStopped=mode==='lab'&&stepBlink(dt);
 updateInterfaceClock(rawDeltaTime);
 let visualDt=dt;
 activeTimeScale=1;
 if(activePlay()){
  if(mode==='lab'&&combat.isFinale?.()&&!finalBlack)beginFinalBlack();
  const film=mode==='lab'&&combat.isBossCutscene();
  const filmKind=film?combat.bossCutscene()?.kind:null;
  const lastBlow=filmKind==='finalFinish';
  if(filmKind!==lastFilmInputKind){
   if(film&&!lastBlow){clearHeldInputs();chargeInput=null;velocityX=0;jumpRequest=null;jumpPreparation=0;jumpHeld=false;stopBlueFlight();combat.cancelPending();}
   lastFilmInputKind=filmKind;
  }
  if(film){
   if(wheelVisible)closeWheel();
   if(blinkEffect)cancelBlink();
   counterFocusAge=null;
  }
  const wheelScale=film?1:getWheelTimeScale();
  const step=mode==='lab'?combat.advanceBlueReal(rawDeltaTime,dt):{heroDt:dt,slowDt:0};
  if(!film&&mode==='lab'&&combat.takeBlueBuffer(!blinkPending()))presentBlueGuard();
  const heroDt=film?dt*(lastBlow ? .14 : 1):step.heroDt*wheelScale;
  const worldDt=film?dt:(step.heroDt-step.slowDt)*getActiveTimeScale(wheelScale)
   +step.slowDt*getActiveTimeScale(wheelScale,blueFeedback.parry.slowScale);
  activeTimeScale=lastBlow ? .14 : dt>0?worldDt/dt:wheelScale;
  const frozen=mode==='lab'&&!blinkStopped&&combat.freeze(dt);
  visualDt=worldDt*(lastBlow ? .14 : 1);
  inkFx.advance(visualDt);
  if((film||!blinkStopped&&!frozen)&&heroDt>0){
   // Dash stays physical: keep enemy/player collision sampling at 120 Hz during the burst.
   const slices=shortDash||dashBufferUntil>=time?Math.max(1,Math.ceil(heroDt*120)):1;
   for(let i=0;i<slices&&activePlay();i++)update(worldDt/slices,heroDt/slices);
  }
  if(mode==='lab')stepBluePresentation(!blinkStopped&&!frozen?heroDt:0,rawDeltaTime,combat.view());
 }
 if(blinkEffect?.phase==='camera')updateCamera();
 if(finalBlack)$('#game').style.setProperty('--final-desat',finalDesaturation().toFixed(3));
 drawWheelFocus();drawBossSubtitle();updateInterface();renderPracticeGuide();drawBlinkFlash();drawCounterFocus();draw(visualDt);requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
// Read-only inspection for local gameplay verification.
window.demoState=()=>({mode,sceneMode,practiceGuide:guide?.view()??null,bindings:bindings.values(),shortDash:shortDash&&{...shortDash},dashCooldown:Math.max(0,dashReadyAt-time),arena,time,x,camera,storyIndex,encounter,shotCount,shots:shots.length,heroReady:true,idleReady:true,combat:combat.view(),blinkPhase:blinkEffect?.phase??null,yellowBlinkCooldown:remainingBlinkCooldown(),style:'pixel',heroPose:lastRender.heroPose,animation,frame:runFrame(),gaitDistance,facing,moving,activeColor,form:finalBlack?'black':activeColor,skill:activeAbility().skill,wheelVisible,wheelChoice,wheelCenter:wheelCenter&&{...wheelCenter},wheelLens:{...wheelLens},bossCutscene:combat.bossCutscene(),activeTimeScale,wheelTimeScale:getWheelTimeScale(),wheelSlowRemaining:wheelSlowStart===null?0:Math.max(0,wheelSlow.limit-(uiTime-wheelSlowStart)),wheelSlowCooldown:Math.max(0,wheelCooldownUntil-uiTime),playerY,velocityY,grounded,jumpsUsed,maxJumps,blueFlying,blueStamina:blueStamina(),bluePresentation:{...blueMotion,strike:blueMotion.strike&&{...blueMotion.strike},butterflies:lastRender.blueButterflies||0,stage:lastRender.blueStage??null,bodyVisible:lastRender.bodyVisible!==false,heroOpacity:lastRender.heroOpacity,entryPhase:lastRender.entryPhase??null},jumpKind,jumpRing:jumpRing&&{...jumpRing},jumpFrame:verticalFrame(),landingTimer,velocityX,effects:effects.map(e=>({id:e.id,type:e.type,age:e.age,y:e.y})),cooldowns:{...cooldowns}});
})();
