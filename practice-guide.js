/* Street practice route; uses live combat rules, not tutorial-only skill shortcuts. */
(() => {
'use strict';
const ground=GameConfig.world.ground;
const rooms=[
 {id:'red', name:'赤 · 锻刃场', short:'赤 · 弹反', tag:'01 / 近身反制', x:456, foe:677, floor:108, ceil:1120, tint:[199,64,78], kind:'prism-shield', life:64, height:98, altitude:0},
 {id:'yellow',name:'金 · 巡哨廊', short:'金 · 追斩', tag:'02 / 跨距离追击', x:1460, foe:1850, floor:1120, ceil:2320, tint:[214,167,76], kind:'guard', life:52, height:72, altitude:0},
 {id:'blue', name:'蓝 · 风羽台', short:'蓝 · 化蝶', tag:'03 / 将远程攻击变成反击', x:2670, foe:2970, floor:2320, ceil:3991, tint:[79,148,208], kind:'bat', life:36, height:44, altitude:125}
];
const roomAt=x=>rooms.find(r=>x<r.ceil)??rooms.at(-1);
const roomBy=id=>rooms.find(r=>r.id===id);
const color=(r,a)=>'rgba('+r.tint.join(',')+','+a+')';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const warning=.82,speed=470,radius=9;
function spawn(id,room){
 return {id,kind:room.kind,lesson:room.id,x:room.foe,y:ground-room.altitude,homeY:ground-room.altitude,
  height:room.height,hp:room.life,maxHP:room.life,vx:0,vy:0,stun:0,flash:0,timer:0,state:'idle',facing:-1,attackHit:false,
  yellowMark:0,firstDuel:room.id==='red',windupDuration:.72,flightTime:0,flightOffset:0};
}
function create(){
 let state=null;
 const cleared=new Set();
 function enter(room){
  state={room,shot:null,clock:0,volleyArmed:false,completed:cleared.has(room.id),missTime:0,failed:false};
 }
 function clear(){state=null;cleared.clear();}
 function finish(){
  if(!state||state.completed)return;
  state.completed=true;state.shot=null;cleared.add(state.room.id);
 }
 function hit(impact,target){
  if(!state||target.lesson!==state.room.id)return;
  if(state.room.id==='red'&&impact.execution)finish();
  if(state.room.id==='yellow'&&impact.slash==='yellowCross')finish();
  if(state.room.id==='blue'&&impact.volley&&state.volleyArmed)finish();
 }
 function cast(blueCharges){
  if(state?.room.id==='blue'&&blueCharges>0)state.volleyArmed=true;
 }
 function step(dt,body,foe,pad,receive,sound){
  if(!state||state.completed)return false;
  if(!foe||foe.hp<=0){
   state.shot=null;state.failed=true;state.missTime+=dt;
   return state.missTime>1.5;
  }
  if(state.room.id!=='blue')return false;
  const s=state;
  if(!s.shot){
   s.clock=Math.abs(body.x-foe.x)>470?0:s.clock+dt;
   if(s.clock>.72){
    s.shot={mode:'tell',age:0,x:foe.x-10,y:foe.y-23,tx:body.x,ty:body.y-35};
    sound(false);
   }
   return false;
  }
  const p=s.shot;p.age+=dt;
  if(p.mode==='tell'){
   // Track early, then lock the flight path for the last 0.26 seconds.
   if(p.age<warning-.26){p.tx=body.x;p.ty=body.y-35;}
   if(p.age>=warning){
    const dx=p.tx-p.x,dy=p.ty-p.y,n=Math.hypot(dx,dy)||1;
    Object.assign(p,{mode:'flight',age:0,vx:dx*speed/n,vy:dy*speed/n});sound(true);
   }
   return false;
  }
  const nx=p.x+p.vx*dt,ny=p.y+p.vy*dt;
  if(crossBox(p.x,p.y,nx,ny,body.x-15-pad-radius,body.y-63-pad-radius,body.x+15+pad+radius,body.y+pad+radius)){
   receive(8,Math.sign(p.vx)||1,{kind:'projectile',originX:p.x,owner:'practice'});
   s.shot=null;s.clock=-.70;
  }else if(p.age>1.22||ny>ground+14||nx<s.room.floor-25||nx>s.room.ceil+25){
   s.shot=null;s.clock=-.62;
  }else{p.x=nx;p.y=ny;}
  return false;
 }
 function view(){return state?{id:state.room.id,shot:state.shot,completed:state.completed,cleared:[...cleared],failed:state.failed}:null;}
 function hint(active,combat,keys,flying){
  if(!state)return null;
  const {room:r}=state,foe=combat.enemies.find(e=>e.lesson===r.id),k=keys;
  let msg,flag='';
  if(state.completed){
   const learned={red:'弹反让重盾露出破绽，处决还能回血。',yellow:'金印让你瞬间追上远处的目标。',blue:'接住光弹，才能把防守变成万羽反击。'}[r.id];
   msg=cleared.size===rooms.length?'三色都试过了。可以重练，或返回自由练习。':learned+' 向右进入下一区。';flag='已掌握';
  }
  else if(state.failed){msg='靶手即将复位。试试用这一区的技巧击中它。';flag='正在复位';}
  else if(active!==r.id){msg=k.touch?'点 '+k.wheel+'，选'+({red:'红色',yellow:'黄色',blue:'蓝色'})[r.id]+'。':'按住 '+k.wheel+'，指向'+({red:'红色',yellow:'黄色',blue:'蓝色'})[r.id]+'再松开。';flag='切换形态';}
  else if(r.id==='red'){
   msg=combat.counterWindow>0?'红环亮了！按 '+k.secondary+' 处决，可回一滴血。':'靠近重盾兵。等它挥棍时，点按 '+k.core+' 弹反。';
   flag=combat.counterWindow>0?'处决机会':foe?.state==='windup'?'注意抬棍':'正面交锋';
  }else if(r.id==='yellow'){
   msg=foe?.yellowMark>0?'金印已亮。点按 '+k.core+'，瞬身贴到哨卫身前。':'瞄准远处哨卫，按 '+k.secondary+' 发剑气挂印，不必跑过去。';
   flag=foe?.yellowMark>0?'金印已挂':'远处哨卫';
  }else{
   msg=combat.blueCharges>0?'攒到羽毛了。瞄准飞行敌人，按 '+k.secondary+' 发射万羽。':
    state.volleyArmed?'等万羽命中。打偏了就再接一颗光弹。':'光弹快碰到你时，点按 '+k.core+' 化蝶接弹。';
   flag=combat.blueCharges>0?'可反击':flying?'正在飞翔':'远程攻防';
  }
  return {name:r.name,tag:r.tag,msg,flag,room:r.id,flight:r.id==='blue'&&!state.completed?'飞翔：第二次按住 '+k.jump+' 不松手。':'',done:[...cleared]};
 }
 return {enter,clear,step,hit,cast,view,hint,repeat:id=>cleared.delete(id),get room(){return state?.room;}};
}
function crossBox(x,y,xx,yy,l,t,r,b){
 let lo=0,hi=1;
 for(const [p,d,min,max] of [[x,xx-x,l,r],[y,yy-y,t,b]]){
  if(Math.abs(d)<1e-8){if(p<min||p>max)return false;continue;}
  let a=(min-p)/d,c=(max-p)/d;
  if(a>c)[a,c]=[c,a];
  lo=Math.max(lo,a);hi=Math.min(hi,c);
  if(lo>hi)return false;
 }
 return true;
}
function line(c,points,width,stroke){
 c.strokeStyle=stroke;c.lineWidth=width;c.beginPath();
 points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();
}
function halo(c,x,y,w,h,r,alpha){
 c.save();c.translate(x,y);c.scale(w,h);
 const g=c.createRadialGradient(0,0,0,0,0,1);
 g.addColorStop(0,color(r,alpha));g.addColorStop(.54,color(r,alpha*.56));g.addColorStop(1,color(r,0));
 c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
}
function motif(c,r,x,g,time){
 const sign=(x,y,k=1)=>{
  c.fillStyle='#15151b';c.fillRect(x-22*k,y-12*k,44*k,21*k);
  line(c,[[x-24*k,y+8*k],[x-24*k,y-9*k],[x-17*k,y-15*k],[x+17*k,y-15*k],[x+24*k,y-9*k],[x+24*k,y+8*k]],1,color(r,.78));
 };
 if(r.id==='red'){
  for(const d of [-1,1]){
   const xx=x+d*105;
   c.fillStyle='#181519';c.fillRect(xx-11,g-80,22,80);
   c.fillStyle='#38272b';c.fillRect(xx-14,g-68,28,6);c.fillRect(xx-14,g-6,28,6);
   halo(c,xx,g-54,58,88,r,.33);
   c.fillStyle=color(r,.65);c.fillRect(xx-7,g-48,14,2);c.fillRect(xx-5,g-42,10,2);
   for(let i=0;i<7;i++){
    const age=(time*(.42+i%3*.08)+i*.167)%1;
    const sx=xx+(i%4-1.5)*5+Math.sin(time*2+i)*age*11,sy=g-49-age*(24+i*3);
    c.fillStyle=color(r,(1-age)*.56);c.fillRect(Math.round(sx),Math.round(sy),i%2?1:2,1);
   }
  }
  sign(x,g-110);line(c,[[x-10,g-112],[x+9,g-102]],1.4,color(r,.86));line(c,[[x+8,g-112],[x-9,g-102]],1.4,'#dae0e4');
 }else if(r.id==='yellow'){
  for(const d of [-1,0,1]){
   const xx=x+d*88,y=g-67-Math.abs(d)*23;
   c.fillStyle='#1d1b19';c.fillRect(xx-2,y,4,g-y);
   c.fillStyle='#322b21';c.fillRect(xx-20,y-2,40,4);
   halo(c,xx,y,42,60,r,.25);
   line(c,[[xx,y-12],[xx+5,y-7],[xx,y-2],[xx-5,y-7],[xx,y-12]],1.3,color(r,.84));
  }
  for(let j=0;j<3;j++)line(c,[[x-69+j*12,g-13],[x-64+j*12,g-10],[x-69+j*12,g-7]],1,color(r,.55));
 }else{
  for(const d of [-1,1]){
   const xx=x+d*99;
   c.fillStyle='#171b24';c.fillRect(xx-5,g-128,10,128);
   for(let n=0;n<4;n++)line(c,[[xx-19,g-39-n*23],[xx+10,g-39-n*23]],1,color(r,.38));
   for(let n=0;n<3;n++){
    const rise=(time*.36+n*.34)%1,yy=g-24-rise*111;
    line(c,[[xx-17,yy],[xx-11,yy-3],[xx,yy-4],[xx+19,yy-8]],1,color(r,.34*Math.sin(Math.PI*rise)));
   }
   halo(c,xx,g-113,54,96,r,.25);
  }
  const a=x-85,y=g-65;
  for(let i=0;i<9;i++){
   const d=(time*9+i*12)%121;
   line(c,[[a+i*19,y-d],[a+i*19+5,y-d-3]],.8,color(r,.26*(1-d/121)));
  }
 }
}
function scenery(c,view,time){
 const {cam,g,w}=view;
 c.save();
 for(const r of rooms){
  const center=(r.x+r.foe)*.25-cam;
  if(center<-400||center>w+400)continue;
  const left=Math.max(0,r.floor*.5-cam),right=Math.min(w,r.ceil*.5-cam);
  if(right<=left)continue;
  c.save();c.beginPath();c.rect(left,0,right-left,g+9);c.clip();
  halo(c,center,g-58,r.id==='blue'?350:270,r.id==='blue'?265:145,r,.15);
  motif(c,r,center,g,time);
  const marker=r.floor*.5-cam+10;
  if(r.id!=='red'){
   c.fillStyle='#21242a';c.fillRect(marker,g-61,3,61);halo(c,marker+2,g-53,32,41,r,.22);
   c.fillStyle=color(r,.8);c.fillRect(marker,g-54,6,3);
  }
  c.restore();
 }
 c.restore();
}
function projectile(c,view,shot){
 if(!shot)return;
 const {cam,g}=view,r=rooms[2],x=shot.x*.5-cam,y=g+(shot.y-ground)*.5;
 c.save();
 if(shot.mode==='tell'){
  const q=clamp(shot.age/warning),tx=shot.tx*.5-cam,ty=g+(shot.ty-ground)*.5;
  halo(c,x,y,29-q*12,29-q*12,r,.38+q*.38);
  line(c,[[x,y],[tx,ty]],q>.82?1.25:.58,q>.82?'#bfe9ff':color(r,.28+q*.48));
  c.strokeStyle=color(r,.48+q*.30);c.lineWidth=.8;c.beginPath();c.arc(x,y,17-12*q,0,Math.PI*2);c.stroke();
 }else{
  const a=Math.atan2(shot.vy,shot.vx),dx=Math.cos(a),dy=Math.sin(a);
  halo(c,x,y,23,23,r,.76);
  line(c,[[x-dx*22,y-dy*22],[x,y]],5,color(r,.45));
  line(c,[[x-dx*13,y-dy*13],[x+dx*5,y+dy*5]],2.5,'#68c3ff');
  line(c,[[x-dx*7,y-dy*7],[x+dx*4,y+dy*4]],1.35,'#f4fbff');
 }
 c.restore();
}
globalThis.PracticeGuide={rooms,roomAt,roomBy,spawn,create,scenery,projectile};
})();