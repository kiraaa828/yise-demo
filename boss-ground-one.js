/* Shared ground-suit state machine for all sanctum ground exchanges. */
(() => {
'use strict';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),u=t=>clamp(t,0,1),mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>t*t*(3-2*t),dir=(n,f=1)=>Math.sign(n)||f;
const airSuits=new Set(['rig-sweep','platform-salvo']);
const melee=new Set(['light','yellow-light','yellow-blink','air','uppercut','skill','counter']);
const profiles={
 // Contact gates sum to 0.60/0.94/1.36 and 0.60/1.30/1.66 seconds.
 // Actual damage still requires the visible weapon to touch the player.
 'chain-run':[['brace',.57],['cut-one',.17],['chase',.17],['cut-two',.16],['brace-heavy',.23],['cut-final',.23],['rest',.80]],
 'delay-cut':[['brace',.57],['cut-one',.17],['drag',.49],['cut-slow',.26],['tell-fast',.15],['cut-fast',.12],['rest',.88]],
 'rig-sweep':[['deploy',.42],['laser-tell',.65],['laser-fire',.34],['coil',.16],['laser-tell',.65],['laser-fire',.34],['coil',.16],['laser-tell',.65],['laser-fire',.34],['hover',.20],['land',.36],['rest',.58]],
 'pressure-sweep':[['spin-tell',.34],['spin-hit',.19],['rest',.66]],
 'platform-salvo':[['coil-jump',.36],['jump',.46],['fan-tell',.55],['fan-fire',.18],['fan-tell',.55],['fan-fire',.18],['drop-tell',.48],['drop',.34],['impact',.20],['rest',.73]],
 'pillar-trap':[['trap',1.65],['rest',.68]]
};
const weights={
 'chain-run':[4,6,7], 'delay-cut':[7,5,1], 'rig-sweep':[2,5,7],
 'pressure-sweep':[3,.9,.12], 'platform-salvo':[2,4,6], 'pillar-trap':[2,5,6]
};
// Staff contact starts when the swing reaches its leading edge, not on the first animation frame.
const cuts={
 'cut-one':{at:.030,height:92,damage:15},'cut-two':{at:.030,height:94,damage:15},
 'cut-final':{at:.060,height:95,damage:23},'cut-fast':{at:.020,height:62,damage:12},
 'cut-slow':{at:.070,height:89,damage:23},'spin-hit':{at:.036,height:92,damage:18}
};
// Each mark sets the earliest contact. Reuse the original active swings
// and derive the anticipation between them instead of maintaining two clocks.
const combos=GameConfig.groundCombos;
const durationOf=Object.fromEntries([...profiles['chain-run'],...profiles['delay-cut']]);
for(const [kind,spec] of Object.entries(combos)){
 const seq=[];
 let elapsed=0;
 for(const [tell,cut,at] of spec.marks){
  const start=at-cuts[cut].at;
  if(!(start>elapsed&&durationOf[cut]>0))throw Error('Invalid ground timing '+kind+' '+cut);
  seq.push([tell,start-elapsed],[cut,durationOf[cut]]);
  elapsed=start+durationOf[cut];
 }
 profiles[kind]=[...seq,['rest',spec.rest]];
 weights[kind]=spec.weights;
}
// Warden-local artwork pixels (two world units). Each mark gives time, hip,
// compression, lean, shoulder turn, foot spread, fist, blade tip, coat lag and second grip.
// A shared end mark keeps the following beat attached even on a skipped frame.
const neutral=[0,0,0,0,0,18,-37,25.54,-99.55,0,0];
const drawn=[-7,6,-4,-10,7,-21,-35,-81,-44,8,0];
const sweep=[7,8,10,7,9,20,-27,48,-13,15,0];
const high=[-7,2,-8,-4,9,8,-89,-46,-122,4,1];
const low=[9,13,12,5,11,25,-20,87,-4,17,1];
const point=[-9,18,13,-6,13,-15,-21,37,-22,13,0];
const jab=[6,10,12,6,9,15,-24,45,-24,18,0];
const spinEnd=[5,10,8,7,10,18,-26,49,-12,20,1];
function hew(radius){
 return [[0,...high],[.13,0,3,1,0,10,15,-83,58,-135,7,1],
  [.21,4,6,7,3,11,23,-50,radius-8,-72,12,1],
  [.26,7,10,11,5,11,23,-30,radius,-29,17,1],
  [.46,11,15,14,7,12,26,-18,radius,-3,28,1],
  [.78,10,14,13,6,12,25,-19,radius,-3,22,1],[1,...low]];
}
const swings={
 brace:[[0,...neutral],[.28,-3,3,-1,-4,3,3,-46,-34,-94,2,0],
  [.72,-8,7,-6,-11,7,-24,-37,-85,-54,4,0],[1,...drawn]],
 'cut-one':[[0,...drawn],[.075,-1,7,3,-5,9,-8,-32,-29,-38,4,0],
  [.14,4,8,8,3,10,12,-30,41,-29,10,0],[.32,7,8,12,8,11,22,-26,51,-24,20,0],
  [.74,9,9,12,9,10,23,-24,51,-16,23,0],[1,...sweep]],
 chase:[[0,...sweep],[.4,1,4,5,-3,2,6,-26,-24,-16,20,0],[.82,...drawn],[1,...drawn]],
 'cut-two':[[0,...drawn],[.09,-2,7,4,-5,8,-6,-29,-27,-22,7,0],
  [.16,3,8,9,3,10,13,-29,42,-24,11,0],[.34,8,7,13,8,11,23,-31,54,-32,21,0],
  [.75,9,7,12,8,10,24,-32,54,-31,22,0],[1,...sweep]],
 'brace-heavy':[[0,...sweep],[.23,0,8,1,1,7,18,-44,69,-77,8,1],
  [.64,-6,3,-6,-3,9,12,-87,-16,-143,3,1],[.88,-9,1,-10,-5,9,5,-91,-52,-117,1,1],[1,...high]],
 'cut-final':hew(89.5),
 'tell-fast':[[0,...low],[.36,-4,8,6,-3,7,7,-29,48,-49,5,0],
  [.70,-8,17,12,-5,12,-11,-21,39,-22,10,0],[1,...point]],
 'cut-fast':[[0,...point],[.16,-2,13,14,0,12,4,-23,40,-23,15,0],
  [.38,7,11,16,8,13,14,-23,47,-23,25,0],[.8,8,11,15,7,11,15,-23,47,-23,23,0],[1,...jab]],
 drag:[[0,...sweep],[.19,0,9,3,1,8,17,-37,73,-64,10,1],
  [.46,...high],[.85,...high],[1,...high]],
 'cut-slow':hew(109.5),
 'spin-tell':[[0,...neutral],[.38,-4,4,-4,-6,7,0,-44,-46,-83,2,1],
  [.76,-7,8,-7,-12,9,-19,-35,-79,-47,5,1],[1,-6,9,-5,-11,10,-19,-30,-73,-34,9,1]],
 'spin-hit':[[0,-6,9,-5,-11,10,-19,-30,-73,-34,9,1],
  [.19,-3,10,0,-8,11,-14,-28,-60.5,-26,12,1],[.28,0,11,4,-3,12,-5,-26,-25,-22,15,1],
  [.44,5,9,9,6,11,17,-27,60.5,-25,21,1],[.69,9,10,11,10,11,24,-25,60.5,-19,27,1],[1,...spinEnd]]
};
// The standalone hew rises from idle. Drive the shoulders back, hold
// the crest, then release into the exact two-hand contact path.
const chargedLift=[[0,...neutral],[.18,0,6,3,1,6,23,-43,69,-85,6,1],
 [.44,...high],[.70,-10,0,-11,-6,11,3,-93,-54,-120,3,1],
 [.88,-10,1,-12,-6,11,2,-94,-56,-119,2,1],[1,...high]];
const rushLoad=[[0,...neutral],[.28,-6,9,4,-2,7,4,-31,53,-48,5,0],
 [.56,-12,18,13,-7,12,-16,-21,36,-23,9,0],
 [.68,-8,16,15,-5,13,-10,-24,39,-24,14,0],
 [.86,1,10,16,-2,12,0,-27,44,-28,26,0],[1,...point]];
const fromJab=[[0,...jab],...swings.chase.slice(1)];
const raiseAfterJab=[[0,...jab],...swings['brace-heavy'].slice(1)];
const returnFrom={ 'cut-final':low,'cut-slow':low,'cut-fast':jab,'spin-hit':spinEnd };
function meleePose(b,q=b?.progress){
 if(!b||b.dropped)return null;
 const end=b.interrupted?b.contactPose:returnFrom[b.fromVisualBeat];
 const marks=b.beat==='rest'?(end&&[[0,...end],[b.interrupted ? .12 : .18,...end],
  [.54,1,7,4,1,6,19,-33,76,-52,8,.4],[.90,...neutral],[1,...neutral]]):
  b.kind==='charged-hew'&&b.beat==='drag'?chargedLift:
  b.kind==='rush-chain'&&b.beat==='tell-fast'?rushLoad:
  b.kind==='rush-chain'&&b.beat==='chase'?fromJab:
  b.kind==='cadence-five'&&b.beat==='brace-heavy'?raiseAfterJab:swings[b.beat];
 if(!marks)return null;
 let j=1;while(j<marks.length-1&&q>marks[j][0])j++;
 const a=marks[j-1],z=marks[j],k=smooth(u((q-a[0])/(z[0]-a[0])));
 const values=z.slice(1).map((v,i)=>mix(a[i+1],v,k));
 const [hip,sink,lean,turn,spread,wx,wy,tx,ty,tail,grip]=values;
 const pose={values,hip,sink,lean,turn,spread,wx,wy,tx,ty,tail,grip,angle:Math.atan2(tx-wx,wy-ty)};
 if(marks===rushLoad){
  const push=Math.PI*u(1-(1-q)*b.duration/combos[b.kind].pushDuration);
  pose.rear=-10*Math.sin(push);pose.rearUp=5*Math.max(0,-Math.sin(2*push));
  pose.front=9*Math.sin(push);pose.frontUp=7*Math.max(0,Math.sin(2*push));
 }
 return pose;
}
// Head and haft sweep the same path the renderer uses. Keep the original
// reach, strike gates, red guard rules and low-attack jump clearance.
function bladeAt(b,q){
 const pose=meleePose(b,q),spin=b.beat==='spin-hit',x=spin?b.x:mix(b.fromX,b.landX,1-(1-q)**2);
 const {wx,wy,tx,ty,angle}=pose,d=b.dir;
 return {x,pose,ax:x+2*d*(wx-16*Math.sin(angle)),ay:2*(wy+16*Math.cos(angle)),bx:x+2*d*tx,by:2*ty};
}
function bladeContact(e,b,p,receive,old,stepLeft=b.age-old){
 const strike=cuts[b.beat],spin=b.beat==='spin-hit',pad=receive.bluePadding?.()??0;
 const stop=Math.min(b.age,b.duration*(spin ? .71 : .78));
 if(b.hit||strike.at>stop+1e-8||old>stop||p.y<e.y-strike.height-pad||p.y-65>e.y+pad)return;
 const start=Math.max(old,Math.min(strike.at,stop));
 // Include the first legal instant and subdivide fast arcs between updates.
 const n=Math.max(1,Math.ceil((stop-start)/.002));
 for(let i=0;i<=n;i++){
  const age=mix(start,stop,i/n),blade=bladeAt(b,age/b.duration);
  const dx=(p.x-blade.x)*b.dir,r=14+pad;
  if(dx>b.reach+r||dx<(spin?-b.reach-r:-12-pad))continue;
  const left=p.x-r,right=p.x+r,top=p.y-e.y-65-pad-4,bottom=p.y-e.y+4+pad;
  const vx=blade.bx-blade.ax,vy=blade.by-blade.ay;
  let lo=0,hi=1;
  if(Math.abs(vx)<1e-8){if(blade.ax<left||blade.ax>right)continue;}
  else{
   const a=(left-blade.ax)/vx,z=(right-blade.ax)/vx;
   lo=Math.max(0,Math.min(a,z));hi=Math.min(1,Math.max(a,z));
  }
  const y0=blade.ay+lo*vy,y1=blade.ay+hi*vy;
  if(lo>hi||Math.min(y0,y1)>bottom||Math.max(y0,y1)<top)continue;
  b.hit=true;
  receive(strike.damage,dir(p.x-e.x,b.dir),{kind:'boss-melee',owner:'boss',move:b.kind,beat:b.beat,
   originX:blade.x,redBlade:true,parryable:true,secondsBeforeStepEnd:Math.max(0,stepLeft-(age-old))});
  if(e.stun>0)b.contactPose=blade.pose.values;
  return;
 }
}
const costs=Object.fromEntries(Object.entries(profiles).map(([k,v])=>[k,v.reduce((s,[,t])=>s+t,0)]));
const edge=(e,x)=>clamp(x,e.arena.playerMinX,e.arena.playerMaxX);
const active=e=>e?.encounter?.mode==='ground'&&!!e.arena?.gates;
function memory(e){return e.encounter.groundOne??=( {clock:0,since:[],behind:0,lastFace:e.facing||1,ready:0});}
function noteHit(e,attack,p){
 if(!active(e))return false;
 const b=e.encounter.rhythm;
 if(b?.kind==='rig-sweep'&&attack?.kind==='blue-feather'&&attack.volley&&e.y<e.arena.ground-18&&!b.dropped){
  if(++b.volleyHits>=3) knockOff(e,attack,true);
  return true;
 }
 if(!p||!melee.has(attack?.kind)||Math.abs(p.x-e.x)>146||Math.abs(p.y-e.y)>96)return false;
 const g=memory(e);g.since=g.since.filter(t=>g.clock-t<=2.35);
 g.since.push(g.clock);return true;
}
function select(e,p,remaining,random=Math.random){
 const g=memory(e),d=Math.abs(p.x-e.x),n=d<=142?0:d<=400?1:2,ward=e.encounter.ward?.hp>0;
 const behindOrCrowd=d<=174&&Math.abs(e.y-p.y)<100&&g.clock>=g.ready&&(g.behind>=.67||g.since.filter(t=>g.clock-t<=2.35).length>=4);
 const options=Object.keys(profiles).filter(k=>k!==e.lastGroundSuit&&costs[k]<=remaining+.0001&&
  (e.encounter.round??0)>=(combos[k]?.minRound??0)&&d<=(combos[k]?.maxGap??Infinity)&&
  (k!=='platform-salvo'||e.arena.platforms?.length)&&(!ward||['chain-run','delay-cut','pressure-sweep'].includes(k)));
 if(!options.length)return null;
 if(behindOrCrowd&&options.includes('pressure-sweep'))return 'pressure-sweep';
 const weight=k=>weights[k][n]*(k==='pressure-sweep'&&g.clock<g.ready?.25:1);
 let roll=clamp(random(),0,.999999999)*options.reduce((sum,k)=>sum+weight(k),0);
 for(const k of options){roll-=weight(k);if(roll<0)return k;}
 return options.at(-1);
}
function anchor(e,b,p,travel,reach){
 b.dir=dir(p.x-e.x,e.facing);e.facing=b.dir;
 b.fromX=e.x;b.landX=edge(e,e.x+b.dir*clamp(Math.abs(p.x-e.x)-(reach*.76),0,travel));
 b.x=e.x;b.y=e.y-49;b.reach=reach;b.endX=edge(e,b.landX+b.dir*reach);b.endY=b.y;
}
function prepareRay(e,b,p){
 const a=e.arena,g=a.ground,index=b.wave,sgn=index%2===0?-1:1;
 e.facing=dir(p.x-e.x,e.facing);
 b.x=edge(e,e.x+e.facing*54);b.y=e.y-72;
 const target=clamp(p.x,a.gates[0]+53,a.gates[1]-53),spread=index===1?210:178;
 b.laserEndY=index===1?g-92:g+2;
 b.rayFrom=edge(e,target+sgn*spread);b.rayTo=edge(e,target-sgn*spread*.94);
 // If the lock is by a wall the sweep still travels across a visible lane.
 if(Math.abs(b.rayTo-b.rayFrom)<95)b.rayTo=edge(e,b.rayFrom-sgn*110);
 b.endX=b.rayFrom;b.endY=b.laserEndY;
}
function aimFan(e,b,p){
 b.dir=dir(p.x-e.x,e.facing);e.facing=b.dir;
 b.x=edge(e,e.x+b.dir*28);b.y=e.y-65;
 const angle=clamp(Math.atan2(Math.max(50,p.y-23-b.y),p.x-b.x)+(b.wave?b.dir*.12:0),.22,Math.PI-.22);
 const angles=[angle-.18,angle,angle+.18],a=e.arena;
 b.rays=angles.map(v=>{
  const dx=Math.cos(v),dy=Math.sin(v);
  const t=Math.min((a.ground+17-b.y)/dy,dx<0?(a.gates[0]+8-b.x)/dx:(a.gates[1]-8-b.x)/dx);
  return {x:b.x+dx*t,y:b.y+dy*t,angle:v};
 });
}
function waves(e,b,speed,ttl,damage,color){
 for(const d of [-1,1])e.projectiles.push({kind:'prism-shock',move:b.kind,x:edge(e,e.x+d*13),y:e.arena.ground-11,vx:speed*d,vy:0,
  radius:9,damage,age:0,ttl,done:false,visualColor:color});
}
function fireFan(e,b){
 for(const r of b.rays){
  const speed=820;
  e.projectiles.push({kind:'prism-blade',move:b.kind,color:b.wave?'white':'blue',x:b.x,y:b.y,vx:Math.cos(r.angle)*speed,vy:Math.sin(r.angle)*speed,
   radius:9,damage:12,age:0,ttl:Math.min(.76,Math.hypot(r.x-b.x,r.y-b.y)/speed+.06),done:false});
 }
}
function describe(e,b){
 const warning=['brace','brace-heavy','tell-fast','drag','deploy','laser-tell','spin-tell','coil-jump','fan-tell','drop-tell'].includes(b.beat)||(b.beat==='trap'&&b.age<.85);
 const hitting=b.beat.startsWith('cut')||['spin-hit','laser-fire','fan-fire','impact'].includes(b.beat)||b.beat==='trap'&&b.age>=.85;
 b.stage=b.beat==='rest'?'rest':warning?'warning':hitting?'active':'travel';
 e.state=b.dropped||b.interrupted?'stunned':b.beat==='chase'?'walk':warning?'windup':hitting?'active':'recovery';
 // Only the pose renderer reads attackKind; new suits provide their own silhouettes.
 e.attackKind=null;e.phaseProgress=b.progress;
}
function setup(e,b,p,hooks,index){
 const [beat,duration]=profiles[b.kind][index],a=e.arena,g=a.ground;
 Object.assign(b,{index,fromVisualBeat:b.beat,beat,duration,age:0,progress:0,hit:false});
 if(b.kind==='rush-chain'){
  // Only the initial load reads player position. The three swings share
  // a fixed facing and stop, even if the player crosses behind us.
  if(index===0){
   const {travel,stopGap}=combos[b.kind];
   anchor(e,b,p,travel,94);
   b.landX=edge(e,e.x+b.dir*clamp(Math.abs(p.x-e.x)-stopGap,0,travel));
   b.endX=edge(e,b.landX+b.dir*b.reach);
  }else{
   b.x=b.fromX=b.landX=e.x;
   if(beat==='chase')b.reach=108;
   if(beat==='brace-heavy')b.reach=179;
   b.endX=edge(e,e.x+b.dir*b.reach);
  }
 }else if(beat==='brace')anchor(e,b,p,144,102);
 else if(beat==='chase')anchor(e,b,p,130,89);
 else if(beat==='brace-heavy')anchor(e,b,p,81,179);
 else if(beat==='tell-fast')anchor(e,b,p,80,94);
 else if(beat==='drag')anchor(e,b,p,72,219);
 b.strikeAt=cuts[beat]?.at??null;
 if(beat.startsWith('cut'))b.fromX=e.x;
 if(beat==='spin-tell'){
  b.x=e.x;b.y=g;b.reach=121;b.waveFired=false;b.dir=e.facing;
 }
 if(beat==='deploy'){b.x=e.x;b.fromY=e.y;b.landY=g-179;b.support=0;b.wave=-1;}
 if(beat==='laser-tell'){b.wave++;prepareRay(e,b,p);}
 if(beat==='laser-fire'){b.endX=b.rayFrom;}
 if(beat==='land'){b.fromY=e.y;b.fromX=b.landX=e.x;b.letDown=b.support??0;}
 if(beat==='coil-jump'){
  const target=a.platforms.map((pl,i)=>({x:(pl.left+pl.right)*.5,y:pl.y,i}))
   .sort((l,r)=>(Math.abs(l.x-e.x)+.28*Math.abs(l.x-p.x))-(Math.abs(r.x-e.x)+.28*Math.abs(r.x-p.x)))[0];
  b.platform=target.i;b.landX=target.x;b.landY=target.y;b.fromX=e.x;b.fromY=e.y;b.wave=-1;
  e.facing=dir(b.landX-e.x,e.facing);
 }
 if(beat==='fan-tell'){b.wave++;aimFan(e,b,p);}
 if(beat==='fan-fire')fireFan(e,b);
 if(beat==='drop-tell'){
  b.fromX=e.x;b.fromY=e.y;b.landX=edge(e,e.x+clamp(p.x-e.x,-192,192));b.landY=g;b.reach=72;
  e.facing=dir(b.landX-e.x,e.facing);
 }
 if(beat==='impact'){b.x=e.x;b.y=g;waves(e,b,625,.40,13,'yellow');}
 if(beat==='trap'){
  const space=Math.min(152,(a.gates[1]-a.gates[0]-124)/2),middle=clamp(p.x,a.gates[0]+62+space,a.gates[1]-62-space);
  b.columns=[-1,0,1].map((v,i)=>({x:middle+space*v,at:.85+.30*i,width:86,hit:false}));
  b.trapAim=false;b.dir=dir(p.x-e.x,e.facing);
 }
 describe(e,b);
 if(beat!=='rest'&&beat!=='chase'&&beat!=='coil'&&beat!=='hover'&&beat!=='land')hooks.onBossPhase?.('RHYTHM_NEW_'+beat);
}
function rest(e,b,duration){
 Object.assign(b,{beat:'rest',stage:'rest',duration,age:0,progress:0,support:0});describe(e,b);
}
function knockOff(e,attack,blue=false){
 const b=e?.encounter?.rhythm,g=e?.arena?.ground;
 if(!active(e)||!b||!airSuits.has(b.kind)||b.dropped||e.y>=g-18||(!blue&&attack?.kind!=='yellow-blink'))return false;
 Object.assign(b,{beat:'knockdown',duration:.34,age:0,progress:0,dropped:true,fromY:e.y,fromX:e.x,
  landX:edge(e,e.x+dir((e.arena.playerMinX+e.arena.playerMaxX)*.5-e.x)*54),letDown:b.support??0});
 e.projectiles=e.projectiles.filter(shot=>shot.move!==b.kind);e.vx=e.vy=0;e.flash=Math.max(e.flash??0,.18);
 describe(e,b);return true;
}
function contact(e,b,p,receive,prev,damage,reach,opts={}){
 const pad=receive.bluePadding?.()??0,g=e.arena.ground;
 const h=opts.height??95,pl=p.y;
 if(b.hit||pl<g-h-pad||pl-65>g+pad)return;
 const dx=(p.x-e.x)*b.dir,old=(p.x-prev)*b.dir;
 if(opts.radial?Math.abs(p.x-e.x)>reach+pad+14:Math.min(dx,old)>reach+pad+14||Math.max(dx,old)<-12-pad)return;
 b.hit=true;
 receive(damage,dir(p.x-e.x,b.dir),{kind:opts.radial&&opts.parryable===false?'boss-crush':'boss-melee',owner:'boss',
  move:b.kind,beat:b.beat,originX:prev,redBlade:opts.redBlade===true,parryable:opts.parryable??true});
}
function laser(e,b,p,receive,sweepsBox,old){
 const pad=receive.bluePadding?.()??0,r=12+pad;
 const x=b.x,y=b.y,low=p.y+3+r,high=p.y-65-r,l=p.x-16-r,right=p.x+16+r;
 // Subdivide by endpoint displacement, tighter than the smallest physical beam width.
 const next=mix(b.rayFrom,b.rayTo,smooth(b.progress)),samples=Math.max(1,Math.ceil(Math.abs(next-old)/10));
 b.endX=next;
 if(b.hit)return;
 for(let i=0;i<=samples;i++){
  if(sweepsBox(x,y,mix(old,next,i/samples),b.endY,l,high,right,low)){
   b.hit=true;receive(16,dir(p.x-x,e.facing),{kind:'prism-laser',owner:'boss',move:b.kind,parryable:false,blueOnly:true,originX:x});break;
  }
 }
}
function trap(e,b,p,receive,hooks,previous,dt){
 const t=b.age,g=e.arena.ground,pad=receive.bluePadding?.()??0;
 if(!b.trapAim&&t>=.58){anchor(e,b,p,236,111);b.trapAim=true;hooks.onBossPhase?.('RHYTHM_NEW_trap-step');}
 for(const col of b.columns){
  if(previous<col.at&&t>=col.at)hooks.onBossPhase?.('RHYTHM_NEW_pillar-fire');
  if(!col.hit&&t>=col.at&&previous<=col.at+.18&&Math.abs(p.x-col.x)<=col.width*.5+16+pad&&p.y-65<=g-5+pad&&p.y>=g-214-pad){
   col.hit=true;receive(15,dir(p.x-col.x,e.facing),{kind:'prism-pillar',owner:'boss',move:b.kind,parryable:false,blueOnly:true,originX:col.x});
   if(e.stun>0)return;
  }
 }
 if(t>=.86&&b.trapAim){
  const old=e.x;e.x=mix(b.fromX,b.landX,smooth(u((t-.86)/.26)));
  if(t>=1.06&&previous<=1.30)contact(e,b,p,receive,old,19,b.reach);
 }
}
function animate(e,b,p,receive,hooks,helpers,old,dt,stepLeft){
 const q=b.progress,g=e.arena.ground;
 const cut=b.beat.startsWith('cut'),prev=e.x;
 if(cut){
  e.x=mix(b.fromX,b.landX,1-(1-q)**2);
  bladeContact(e,b,p,receive,old,stepLeft);
 }else if(b.kind==='rush-chain'&&b.beat==='tell-fast'){
  const push=u(1-(b.duration-b.age)/combos[b.kind].pushDuration);
  e.x=mix(b.fromX,b.landX,smooth(push));
 }else if(b.beat==='chase'){
  e.x=mix(b.fromX,b.landX,q);
  // Second slash chooses a new locked direction once the step finishes.
  if(q===1&&b.kind!=='rush-chain')anchor(e,b,p,121,108);
 }else if(b.beat==='spin-hit'){
  bladeContact(e,b,p,receive,old);
  if(e.stun<=0&&!b.waveFired&&q>=.49){waves(e,b,530,.32,11,'red');b.waveFired=true;}
 }else if(b.beat==='deploy'){
  b.support=smooth(q);e.y=mix(b.fromY,b.landY,b.support);
 }else if(b.beat==='laser-fire'){
  laser(e,b,p,receive,helpers.sweepsBox??fallbackSweep,b.endX);
 }else if(b.beat==='land'||b.beat==='knockdown'){
  e.y=mix(b.fromY,g,q*q);e.x=mix(b.fromX,b.landX,smooth(q));b.support=(1-q)*b.letDown;
 }else if(b.beat==='jump'){
  e.x=mix(b.fromX,b.landX,smooth(q));e.y=mix(b.fromY,b.landY,smooth(q))-Math.sin(Math.PI*q)*72;
 }else if(b.beat==='drop'){
  e.x=mix(b.fromX,b.landX,smooth(q));e.y=mix(b.fromY,g,q*q);
 }else if(b.beat==='impact'){
  contact(e,b,p,receive,prev,21,b.reach,{radial:true,height:86,parryable:false});
 }else if(b.beat==='trap')trap(e,b,p,receive,hooks,old,dt);
}
// Standalone fixtures may omit the shared segment test.
function fallbackSweep(x,y,X,Y,l,t,r,b){
 const step=Math.max(1,Math.ceil(Math.hypot(X-x,Y-y)/7));
 for(let i=0;i<=step;i++){const q=i/step,xx=mix(x,X,q),yy=mix(y,Y,q);if(xx>=l&&xx<=r&&yy>=t&&yy<=b)return true;}
 return false;
}
function step(e,dt,p,hooks,receive,helpers={}){
 const s=e.encounter,g=memory(e),ground=e.arena.ground;
 let b=s.rhythm;
 e.clock+=dt;helpers.advanceShots?.(e,dt,p,receive);
 const hold=helpers.tickRedFlinch?.(e,dt)??0;
 s.time-=hold;dt-=hold;if(dt<=1e-8)return;
 g.clock+=dt;
 const dx=p.x-e.x,close=Math.abs(dx)<=112&&Math.abs(p.y-e.y)<91;
 g.behind=close&&dx*(b?.dir??g.lastFace)<-10?Math.min(1.4,g.behind+dt):Math.max(0,g.behind-dt*1.5);
 if(e.stun>0){
  if(e.y<ground-18&&airSuits.has(b?.kind)&&!b.dropped)knockOff(e,{kind:'yellow-blink'});
  else if(!b?.dropped){
   if(!b||b.beat!=='rest'){b=s.rhythm={kind:b?.kind??'interrupted',interrupted:true};rest(e,b,.55);e.projectiles.length=0;}
   e.state='stunned';e.attackKind=null;return;
  }
 }
 if(!b){
  const base=helpers.groundTime??13.5;
  if(s.time>=base-.45)return;
  if(s.ward?.hp>0&&Math.abs(dx)>199&&e.lastGroundSuit==='chain-run'){
   e.facing=dir(dx,e.facing);e.state='walk';e.attackKind=null;e.x=edge(e,e.x+e.facing*Math.min(Math.abs(dx)-191,360*dt));return;
  }
  const kind=select(e,p,base+.91-s.time,helpers.random);
  if(!kind){e.state='idle';return;}
  if(kind==='pressure-sweep'){g.since.length=0;g.behind=0;g.ready=g.clock+2.35;}
  e.lastGroundSuit=kind;g.lastFace=dir(p.x-e.x,e.facing);
  b=s.rhythm={kind,dir:g.lastFace,volleyHits:0};
  hooks.onBossPhase?.('GROUND_SUIT_'+kind);
  setup(e,b,p,hooks,0);
  return;
 }
 if(b.beat==='rest'){
  b.age+=dt;b.progress=u(b.age/b.duration);describe(e,b);
  if(b.progress===1&&!e.projectiles.length){s.rhythm=null;e.state='idle';}
  return;
 }
 let remaining=dt;
 for(let i=0;i<12&&remaining>1e-8;i++){
  const old=b.age,chunk=Math.min(remaining,b.duration-b.age);
  b.age=Math.min(b.duration,b.age+chunk);b.progress=u(b.age/b.duration);
  animate(e,b,p,receive,hooks,helpers,old,chunk,remaining);
  if(!active(e)||s.rhythm!==b)return;
  if(e.stun>0&&!b.dropped){
   if(e.y<ground-18&&airSuits.has(b.kind))knockOff(e,{kind:'yellow-blink'});
   else{e.projectiles.length=0;b.interrupted=true;rest(e,b,.60);}
   return;
  }
  describe(e,b);
  if(b.progress<1)return;
  if(b.dropped){e.y=ground;rest(e,b,1.05);return;}
  setup(e,b,p,hooks,b.index+1);
  if(b.beat==='rest')return;
  remaining-=chunk;
 }
}
function resize(e,ratio){
 const b=e.encounter.rhythm;if(!active(e)||!profiles[b?.kind])return;
 for(const k of ['rayFrom','rayTo'])if(Number.isFinite(b[k]))b[k]*=ratio;
 for(const n of [...(b.rays??[]),...(b.columns??[])])n.x*=ratio;
 const pl=e.arena.platforms?.[b.platform];
 if(pl&&['coil-jump','jump'].includes(b.beat))b.landX=(pl.left+pl.right)*.5;
}
globalThis.PrismGroundOne={active,step,noteHit,knockOff,resize,select,profiles,meleePose,bladeAt};
})();
