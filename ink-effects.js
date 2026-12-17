/* Canvas ink feedback. Gameplay supplies positions and completed hits; these pools use visual time only. */
(() => {
'use strict';
const floor=GameConfig.world.ground-2;
const red={edge:'#390e22',body:'#9f2042',wet:'#e94267',tip:'#ffc4cb'};
const yellow={edge:'#67491d',body:'#bf8a2d',wet:'#ffd46b',tip:'#fffbea'};
const blue={edge:'#102254',body:'#2355ac',wet:'#45d5ff',tip:'#ddfbff'};
const colorOf=id=>id==='yellow'?yellow:id==='red'?red:id==='blue'?blue:otherColors[id]??red;
const otherColors=Object.fromEntries(ColorSystem.wheel.filter(ability=>!['red','yellow'].includes(ability.id)).map(ability=>[
 ability.id,{edge:ability.shades[0],body:ability.shades[1],wet:ability.hex,tip:ability.shades[3]}
]));
const clamp=t=>Math.min(1,Math.max(0,t));
const ease=t=>{const p=clamp(t);return p*p*(3-2*p);};
const seed=i=>((Math.imul(i+16,0x7feb352d)>>>0)%4093)/4093;
const flashLife=.074;
function pool(size){
 const items=Array.from({length:size},()=>({live:false}));
 let cursor=0;
 return {items,take(){const item=items[cursor];cursor=(cursor+1)%size;item.live=true;return item;}};
}
function chip(hit,time){
 const p=ease((time-hit.born-.105)/.32);
 return hit.hp+(hit.from-hit.hp)*(1-p);
}
function create(){
 const drops=pool(128),stains=pool(48),trails=pool(24);
 const state={time:0,drops:drops.items,stains:stains.items,trails:trails.items,
  hits:new Map(),contact:null};
 const pools=[drops,stains,trails];
 let serial=0,trailSerial=0,lastStamp=-1,connected=false,before=null;
 function reset(){
  for(const entries of pools)for(const item of entries.items)item.live=false;
  state.time=0;state.hits.clear();state.contact=null;
  serial=0;trailSerial=0;lastStamp=-1;connected=false;before=null;
 }
 function stain(drop){
  const item=stains.take();
  item.x=drop.x;item.color=drop.color;item.gold=drop.gold;item.born=state.time;
  item.size=drop.size*(drop.gold?1.3:2.25)+drop.seed*1.8;item.seed=drop.seed;
  item.life=drop.gold?.43+.33*drop.seed:2.05+.79*drop.seed;
 }
 function spawn(x,y,vx,vy,size,palette,gold,ash,leaveStain){
  const p=drops.take();
  p.x=x;p.y=y;p.vx=vx;p.vy=vy;p.size=size;
  p.color=palette;p.gold=gold;p.ash=ash;p.leaveStain=leaveStain;
  p.seed=seed(++serial);p.age=0;p.life=ash?.45+p.seed*.29:gold?.38+p.seed*.32:.65+p.seed*.38;
 }
 function hit(impact,target,first){
  const {id,hp,previousHP,maxHP}=target;
  const prev=state.hits.get(id);
  const from=Math.max(previousHP/maxHP,prev?chip(prev,state.time):0);
  state.hits.set(id,{born:state.time,hp:hp/maxHP,from,facing:impact.facing,dead:hp===0});
  const gold=impact.color==='yellow',azure=impact.color==='blue',palette=azure?blue:gold?yellow:red,dir=impact.facing;
  if(first)state.contact={born:state.time,gold,dir,heavy:impact.heavy};
  const count=azure?(impact.volley?3:impact.heavy?8:4):gold?(impact.heavy?12:8):(impact.heavy?17:11);
  for(let i=0;i<count;i++){
   const spread=seed(serial+i*3+17),force=seed(serial+i*7+13);
   const vx=dir*(gold?160+force*365:84+force*294)*(i%7===0?-.46:1);
   const vy=gold?-52-spread*213:(impact.slash==='uppercut'?-145:-55)-spread*232;
   const size=gold?1.0+force*2.05:1.25+spread*3.9;
   spawn(impact.x+dir*(6+i%3)*2,impact.y+(spread-.5)*15,vx,vy,size,palette,gold,false,i%3!==1);
  }
  if(hp>0)return;
  for(let i=0;i<18;i++){
   const spread=seed(serial+i+11),height=seed(serial+i+31);
   const width=target.kind==='bat'?73:33;
   spawn(target.x+(spread-.5)*width,target.y-height*target.height,
    (spread-.5)*163,-32-height*71,1.6+height*3.6,palette,false,true,false);
  }
 }
 function advance(dt){
  state.time+=dt;
  for(const p of state.drops){
   if(!p.live)continue;
   p.age+=dt;
   if(p.age>=p.life){p.live=false;continue;}
   p.vy+=(p.gold?1470:p.ash?470:1060)*dt;
   p.vx*=1-(p.gold?2.6:1.95)*dt;
   p.x+=p.vx*dt;p.y+=p.vy*dt;
   if(p.y>=floor){
    if(p.leaveStain)stain(p);
    p.live=false;
   }
  }
  for(const [id,p] of state.hits)if(state.time-p.born>(p.dead?GameConfig.red.feedback.deathFade+.04:.59))state.hits.delete(id);
 }
 function stamp(s,x,y,color,join,ghost){
  const item=trails.take();
  item.x=x;item.y=y;item.born=state.time;item.serial=++trailSerial;item.join=join;item.ghost=ghost;
  item.color=colorOf(color);item.facing=s.facing;item.frame=s.frame;
  item.moving=s.moving;item.jumpPose=s.jumpPose;item.jumpFrame=s.jumpFrame;
  item.pose=s.combat?.pose;item.time=s.time;
 }
 function trace(s,dt){
  const vanishPhase=s.blinkCue?.phase;
  const blink=vanishPhase==='arrival'&&before&&before.phase!=='arrival';
  const speed=before&&dt>0?Math.hypot(s.x-before.x,s.playerY-before.y)/dt:0;
  const dashing=s.combat?.pose?.kind==='dash';
  const quick=s.moving&&speed>=215;
  const rising=s.jumpPose==='jump-second'&&before&&s.playerY<before.y&&speed>178;
  if(blink){
   for(let i=0;i<=6;i++){
    const t=i/6;
    stamp(s,before.x+(s.x-before.x)*t,before.y+(s.playerY-before.y)*t,'yellow',i>0,i%2===0&&i<6);
   }
   lastStamp=state.time;connected=false;
  }else if(!vanishPhase&&(dashing||quick||rising)){
   if(state.time-lastStamp>=.024&&(!before||speed>26)){
    stamp(s,s.x,s.playerY,dashing?'red':s.activeColor,connected,trailSerial%2===0);
    lastStamp=state.time;
   }
   connected=true;
  }else connected=false;
  if(!before)before={};
  before.x=s.x;before.y=s.playerY;before.phase=vanishPhase;
 }
 return {state,reset,hit,advance,trace};
}

function fragment(ctx,x,y,dx,dy,width,color){
 ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(Math.round(x-dx),Math.round(y-dy));
 ctx.lineTo(Math.round(x-width),Math.round(y+.4*width));ctx.lineTo(Math.round(x),Math.round(y+width));
 ctx.lineTo(Math.round(x+width),Math.round(y-width*.60));ctx.closePath();ctx.fill();
}
function blot(ctx,x,y,w,h,roughness){
 ctx.beginPath();ctx.moveTo(Math.round(x-w),Math.round(y+h*.18));
 ctx.lineTo(Math.round(x-w*.78),Math.round(y-h*.62));
 ctx.lineTo(Math.round(x-w*.28),Math.round(y-h*.58));
 ctx.lineTo(Math.round(x-w*(.16-roughness*.23)),Math.round(y-h));
 ctx.lineTo(Math.round(x+w*.54),Math.round(y-h*.79));
 ctx.lineTo(Math.round(x+w),Math.round(y+h*.08));
 ctx.lineTo(Math.round(x+w*.73),Math.round(y+h*.62));
 ctx.lineTo(Math.round(x+w*.21),Math.round(y+h*.48));
 ctx.lineTo(Math.round(x-w*.36),Math.round(y+h*.82));
 ctx.lineTo(Math.round(x-w*.71),Math.round(y+h*.48));ctx.closePath();ctx.fill();
}
function liquidOnStone(ctx,x,y,width,depth,palette,salt,alpha){
 ctx.globalAlpha=alpha*.83;ctx.fillStyle=palette.edge;blot(ctx,x,y,width,depth,salt);
 ctx.globalAlpha=alpha*.76;ctx.fillStyle=palette.body;blot(ctx,x-width*.06,y-1,width*.87,depth*.73,1-salt);
 ctx.globalAlpha=alpha*.50;ctx.fillStyle=palette.wet;
 ctx.fillRect(Math.round(x-width*.58),Math.round(y-1-depth*.23),Math.max(1,Math.round(width*.31)),1);
}
function ground(ctx,state,{g,cam,w}){
 ctx.save();
 for(const s of state.stains){
  const age=state.time-s.born;
  if(!s.live||age>=s.life)continue;
  const x=Math.round(s.x/2)-cam;
  if(x<-24||x>w+24)continue;
  const expand=ease(age/.10),dry=ease((age-s.life*.63)/(s.life*.37));
  const spread=s.size*(.38+.62*expand)*(1-dry*.43);
  liquidOnStone(ctx,x,g-1,spread,s.gold?1.1:1.6+spread*.12,s.color,s.seed,(s.gold?.84:.91)*(1-dry));
  if(s.gold&&dry>.05){
   ctx.fillStyle=s.color.tip;ctx.globalAlpha=(1-dry)*dry*.45;
   ctx.fillRect(Math.round(x+spread*.37),Math.round(g-2-dry*6),1,1);
  }
 }
 ctx.restore();
}
function motion(ctx,state,{g,cam,w},drawGhost){
 ctx.save();
 const life=.24;
 for(let i=0;i<state.trails.length;i++){
  const p=state.trails[i],age=state.time-p.born;
  if(!p.live||age>=life)continue;
  const x=Math.round(p.x/2)-cam,y=g+(p.y-GameConfig.world.ground)/2;
  const fade=1-age/life;
  if(p.ghost&&x>-75&&x<w+75)drawGhost(p,x,Math.round(y),fade*.29);
  const prev=state.trails[(i+state.trails.length-1)%state.trails.length];
  if(!p.join||!prev.live||p.serial!==prev.serial+1||state.time-prev.born>=life)continue;
  const sx=prev.x/2-cam,sy=g+(prev.y-GameConfig.world.ground)/2;
  const dx=x-sx,dy=y-sy,length=Math.hypot(dx,dy);
  if(length<1||(sx<-10&&x<-10)||(sx>w+10&&x>w+10))continue;
  const width=(2.1+Math.min(3,length*.10))*fade;
  ctx.save();ctx.translate(Math.round(sx),Math.round(sy-21));ctx.rotate(Math.atan2(dy,dx));
  ctx.globalAlpha=fade*.71;ctx.fillStyle=p.color.edge;blot(ctx,length*.45,.8,length*.61,width,fade);
  ctx.globalAlpha=fade*.68;ctx.fillStyle=p.color.wet;blot(ctx,length*.51,-1,length*.52,width*.57,1-fade);
  ctx.globalAlpha=fade*.58;ctx.fillStyle=p.color.tip;
  ctx.fillRect(Math.round(length*.56),-1,Math.max(1,Math.round(length*.32)),1);
  ctx.restore();
 }
 ctx.restore();
}
function airborne(ctx,state,{g,cam,w}){
 ctx.save();
 for(const p of state.drops){
  if(!p.live)continue;
  const x=Math.round(p.x/2)-cam;
  if(x<-50||x>w+50)continue;
  const y=g+(p.y-GameConfig.world.ground)/2,fade=1-p.age/p.life;
  if(p.ash){
   ctx.globalAlpha=fade*.87;ctx.fillStyle=p.seed>.71?'#f7f7f7':p.seed>.34?'#d5d5d5':'#999999';
   const width=Math.max(1,Math.round(p.size*fade));
   ctx.fillRect(Math.round(x),Math.round(y),width,Math.max(1,width-1));continue;
  }
  const dx=p.vx*(p.gold?.040:.018)*fade,dy=p.vy*(p.gold?.037:.017)*fade;
  const size=Math.max(.6,p.size*(p.gold?.55:.93)*fade);
  ctx.globalAlpha=fade*.89;
  fragment(ctx,x,y,dx,dy,size+(p.gold?1.0:.7),p.color.edge);
  fragment(ctx,x,y,dx*.78,dy*.78,size,p.gold?p.color.tip:p.color.body);
  if(!p.gold&&size>2){
   ctx.fillStyle=p.color.wet;ctx.fillRect(x-1,Math.round(y-size*.39),2,1);
  }else if(p.gold&&fade>.48){
   ctx.strokeStyle=p.color.wet;ctx.lineWidth=1;ctx.beginPath();
   ctx.moveTo(x,Math.round(y));ctx.lineTo(Math.round(x-dx*1.6),Math.round(y-dy*1.4));ctx.stroke();
  }
 }
 ctx.restore();
}
function enemyFeedback(state,enemy){
 const hit=state?.hits.get(enemy.id);
 if(!hit)return null;
 const age=state.time-hit.born;
 const flash=age<flashLife?(.53+.45*(1-age/flashLife)):0;
 return {flash,shake:age<flashLife?(Math.floor(age/.014)%2?-1:1)*hit.facing:0,
  chip:chip(hit,state.time),death:hit.dead?clamp(1-age/.19):null};
}
function cameraKick(state){
 const hit=state?.contact;
 if(!hit)return 0;
 const life=hit.gold?.032:.048,age=state.time-hit.born;
 if(age>=life)return 0;
 const phase=age/life,strength=hit.gold?1:hit.heavy?3:2;
 return Math.round(Math.cos(phase*Math.PI*1.62)*strength*(1-phase))*hit.dir;
}
globalThis.InkEffects={create,ground,motion,airborne,enemyFeedback,cameraKick};
})();
