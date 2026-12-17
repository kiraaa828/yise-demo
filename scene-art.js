/* Code-native pixel modules redrawn from the scene-art handoff, not slices of its flattened concept.
 * All module origins are integer, bottom-left. Decorative only; no collision or gameplay state. */
(() => {
'use strict';
const settings=GameConfig.scene,light=settings.lighting,atmosphere=settings.atmosphere,cache=new Map();let c;
const grays=Array.from({length:256},(_,n)=>`rgb(${n},${n},${n})`);
const grayAlpha=(n,alpha)=>`rgba(${n},${n},${n},${alpha})`;
const clamp=value=>Math.max(0,Math.min(1,value));
const wrap=(value,period)=>((value%period)+period)%period;
const grain=i=>((Math.imul(i+17,0x45d9f3b)^Math.imul(i+103,0x119de1f3))>>>0)/4294967296;
const rect=(x,y,w,h,tone)=>{c.fillStyle=grays[tone];c.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));};
function stroke(x,y,x2,y2,color,width=1){x=Math.round(x);y=Math.round(y);x2=Math.round(x2);y2=Math.round(y2);const dx=Math.abs(x2-x),dy=-Math.abs(y2-y),sx=x<x2?1:-1,sy=y<y2?1:-1;let e=dx+dy;for(;;){rect(x,y,width,width,color);if(x===x2&&y===y2)break;const e2=2*e;if(e2>=dy){e+=dy;x+=sx;}if(e2<=dx){e+=dx;y+=sy;}}}
function arch(x,b,w,h,color,pointed=false){const radius=w/2,cap=pointed?w*.8:radius;rect(x,b-h+cap,w,h-cap,color);for(let y=0;y<cap;y++){const p=y/cap,half=pointed?radius*Math.sin(p*Math.PI/2):Math.sqrt(Math.max(0,radius*radius-(radius-y)**2));rect(x+radius-half,b-h+y,half*2,1,color);}}
function roof(x,y,w,h,color){for(let j=0;j<h;j++){const inset=(h-j)*w/(h*2);rect(x+inset,y+j,w-2*inset,1,color);}}
function pillar(x,y,h,edge,face,shadow){
 rect(x-5,y,11,3,edge);
 rect(x-4,y+3,9,h-7,shadow);
 rect(x-4,y+3,6,h-7,face);
 rect(x-3,y+4,1,h-8,edge);
 rect(x-6,y+h-4,13,4,face);
 rect(x-7,y+h-2,15,1,edge);
 rect(x-7,y+h-1,15,1,shadow);
}
const masonryGrid=[[20,32],[23,39],[27,34],[24,38]];
function cornice(w,y,palette,kind){
 rect(0,y,w,2,palette.edge);
 rect(1,y+1,w-2,3,palette.cap);
 rect(w-Math.round(w*.20),y+1,Math.round(w*.20)-1,3,palette.lit);
 rect(2,y+4,w-4,4,palette.shadow);
 const spacing=kind===2?17:14;
 for(let x=7;x<w-6;x+=spacing)rect(x,y+7,kind===0?5:3,2,palette.face);
}
function masonry(w,h,top,palette,kind){
 const [course,block]=masonryGrid[kind],side=Math.round(w*.15);
 rect(2,top,w-4,h-top,palette.wall);
 rect(3,top+4,Math.round(w*.59),h-top-8,palette.face);
 rect(w-side-2,top+2,side,h-top-6,palette.shadow);
 rect(w-3,top+3,1,h-top-7,palette.edge);
 for(let y=top+course,row=0;y<h-11;y+=course,row++){
  rect(6,y,w-side-9,1,palette.joint);
  for(let x=11+(row%2)*Math.floor(block/2);x<w-side-4;x+=block){
   rect(x,y-course+2,1,course-2,palette.joint);
  }
  if((row+kind)%3===0)rect(7,y+1,12,1,palette.lit);
 }
 rect(3,top+9,1,h-top-16,palette.lit);
 rect(3,h-8,w-6,4,palette.shadow);
}
function pipe(x,y,h,p=light.fittings){rect(x,y,5,h,p.shadow);rect(x+1,y+1,1,h-1,p.face);for(let j=8;j<h;j+=24){rect(x-2,y+j,9,3,p.lit);rect(x-1,y+j+1,7,1,p.shadow);}}
function panel(x,y){const p=light.fittings;rect(x,y,14,19,p.shadow);rect(x+1,y+1,12,17,p.face);rect(x+3,y+4,8,1,p.lit);for(let j=0;j<4;j++)rect(x+3+j*2,y+9,1,5,p.shadow);rect(x+2,y+16,1,1,p.rim);}
function facade(w,h,kind){
 const top=kind===0?22:0,p=light.facade[kind];
 masonry(w,h,top,p,kind);
 if(kind===0){
  const r=light.roof,center=w/2;
  roof(0,0,w,23,r.shade);
  for(let row=1;row<22;row++){
   const left=Math.round(center*(1-row/22));
   rect(left,row,Math.max(1,center-left),1,r.face);
  }
  stroke(1,22,center,0,r.lit);
  stroke(center,0,w-1,22,r.edge);
 }
 cornice(w,top,p,kind);
 const arches=kind===1?3:kind===3?2:1,aw=kind===2?21:kind===0?32:25;
 for(let i=0;i<arches;i++){
  const ax=Math.round((i+.5)*w/arches-aw/2),height=h-top-24;
  arch(ax-4,h-5,aw+8,height+1,p.shadow,kind===2);
  arch(ax-3,h-5,aw+6,height,p.cap,kind===2);
  arch(ax,h-5,aw,height-4,p.recess,kind===2);
  // The crown stays shaded; reflected light fills the opening at street level.
  rect(ax,h-60,aw,55,p.bounce);
  rect(ax+aw-3,h-80,3,75,p.reveal);
  rect(ax,h-59,1,54,p.lit);
  rect(ax+2,h-49,aw-4,42,p.lower);
  if(kind===2){
   // Sealed pointed window with broad stone infill.
   for(let y=h-42;y<h-10;y+=9)rect(ax+2,y,aw-4,1,p.joint);
   rect(ax+Math.floor(aw/2),h-45,1,35,p.shadow);
  }else if(kind===1){
   rect(ax+1,h-49,aw-2,2,p.cap);
   rect(ax+aw-4,h-46,2,38,p.shadow);
  }else{
   rect(ax+3,h-46,aw-6,1,p.lit);
  }
 }
 const columns=[9,w-10];
 if(kind===1||kind===3)for(let i=1;i<arches;i++)columns.push(Math.round(w*i/arches));
 for(const x of columns){
  const y=top+(kind===2?14:11);
  pillar(x,y,h-y-3,p.cap,p.columns,p.shadow);
 }
 if(kind===3){
  pipe(w-18,top+12,62);
  rect(w-29,top+13,13,4,light.fittings.shadow);
  panel(w-25,top+77);
 }
 rect(0,h-4,w,1,p.cap);
 rect(0,h-3,w,2,p.shadow);
 rect(0,h-1,w,1,p.edge);
}
// Wear belongs to selected placements, so repeated facade modules don't repeat damage.
function facadeWear(x,ground,wear){
 if(wear==='stain'){
  const p=light.facade[3];
  rect(x+17,ground-30,2,16,p.joint);
  rect(x+19,ground-24,3,11,p.wall);
  return;
 }
 const sealed=wear==='sealed-crack';
 const px=x+(sealed?17:89),py=ground-(sealed?97:100);
 const p=light.facade[sealed?2:0];
 stroke(px,py,px+3,py+4,p.shadow);
 stroke(px+3,py+4,px+2,py+8,p.shadow);
 stroke(px+2,py+8,px+6,py+12,p.shadow);
 rect(px+6,py+12,3,1,p.lit);
}
function skyline(w,h,variant){
 const b=h-8,p=light.city;
 for(let i=0;i<12;i++){
  const x=i*27+(i%3)*4,hh=30+(i*17+variant*23)%58;
  rect(x,b-hh,24,hh,p.wall);
  roof(x-2,b-hh-12,28,12,p.roof);
  if(i%4===0){
   rect(x+8,b-hh-24,7,25,p.roof);
   roof(x+7,b-hh-38,9,15,p.roof);
  }
 }
 const cluster=variant?172:90;
 for(let i=0;i<5;i++){
  const hh=52+(2-Math.abs(2-i))*24,x=cluster+i*15;
  rect(x,b-hh,12,hh,p.spire);
  roof(x-1,b-hh-18,14,19,p.spire);
  rect(x+5,b-hh-27,2,11,p.spire);
 }
 rect(0,h-29,w,8,p.haze);
 rect(0,h-21,w,21,p.foot);
}
function bridge(){
 const p=light.bridge;
 rect(0,17,288,99,p.wall);
 for(let i=0;i<4;i++){
  const x=13+i*69;
  arch(x,116,46,81,p.arch);
  c.globalCompositeOperation='destination-out';
  arch(x+3,116,40,77,0);
  c.globalCompositeOperation='source-over';
  rect(x-2,70,2,44,p.soffit);
 }
 rect(0,15,288,3,p.cap);
 rect(0,20,288,2,p.soffit);
 for(let x=6;x<288;x+=13)rect(x,8,4,7,p.rail);
 rect(0,6,288,2,p.arch);
}
const modules={
 city_a:{w:352,h:170,layer:'city',draw(){skyline(352,170,0);}},city_b:{w:352,h:170,layer:'city',draw(){skyline(352,170,1);}},
 bridge:{w:288,h:116,layer:'bridge',draw:bridge},
 bridge_tower:{w:38,h:157,layer:'bridge',draw(){const p=light.bridge;rect(5,9,28,148,p.tower);rect(7,11,10,146,p.lit);rect(0,6,38,4,p.cap);for(let x=2;x<38;x+=8)rect(x,0,5,7,p.rail);arch(17,121,7,94,p.window,true);}},
 facade_temple:{w:116,h:184,layer:'facade',draw(){facade(116,184,0);}},facade_arcade:{w:142,h:139,layer:'facade',draw(){facade(142,139,1);}},facade_sealed:{w:74,h:207,layer:'facade',draw(){facade(74,207,2);}},facade_industrial:{w:112,h:160,layer:'facade',draw(){facade(112,160,3);}},
 street:{w:32,h:17,layer:'street',repeat:'x',draw(){const p=light.street;rect(0,0,32,1,p.edge);rect(0,1,32,2,p.tread);rect(0,3,32,2,p.lip);rect(0,5,32,7,p.slab);rect(0,6,1,5,p.joint);rect(0,12,32,3,p.lower);rect(0,15,32,2,p.foot);}},
 utility:{w:26,h:46,layer:'street',draw(){pipe(6,0,27);panel(1,26);rect(15,30,10,3,light.fittings.shadow);pipe(21,32,14);}},
 pillar:{w:42,h:260,layer:'foreground',draw(){const p=light.foreground;rect(0,0,13,260,p.shadow);rect(13,0,5,260,p.face);rect(18,0,2,260,p.rim);pillar(24,0,260,p.columnEdge,p.column,p.columnShade);rect(0,39,42,5,p.trim);rect(0,44,38,3,p.side);}},
 pipe:{w:12,h:220,layer:'foreground',draw(){const p=light.foreground;pipe(4,0,220,{shadow:p.shadow,face:p.face,lit:p.rim});}}
};
function texture(id,w,h,paint){
 if(cache.has(id))return cache.get(id);
 const canvas=document.createElement('canvas');
 canvas.width=w;canvas.height=h;
 const previous=c;c=canvas.getContext('2d');c.imageSmoothingEnabled=false;
 paint(c);c=previous;
 cache.set(id,canvas);
 return canvas;
}
function moduleCanvas(id){const m=modules[id];return texture(id,m.w,m.h,m.draw);}
function sprite(target,id,x,bottom){const m=modules[id];target.drawImage(moduleCanvas(id),Math.round(x),Math.round(bottom-m.h));}
function verticalGradient(id,stops){
 return texture(id,1,128,ctx=>{
  const ramp=ctx.createLinearGradient(0,0,0,128);
  for(const [stop,color] of stops)ramp.addColorStop(stop,color);
  ctx.fillStyle=ramp;ctx.fillRect(0,0,1,128);
 });
}
const skyStops=[[0,grays[light.sky.upper]],[.55,grays[light.sky.base-17]],[1,grays[light.sky.base]]];
const hazeLayers=Object.fromEntries(Object.entries(atmosphere.haze).map(([name,{top,bottom,tone,opacity}])=>[name,{
 top,height:bottom-top,stops:[[0,grayAlpha(tone,0)],[.36,grayAlpha(tone,opacity*.21)],
  [.73,grayAlpha(tone,opacity)],[.91,grayAlpha(tone,opacity*.88)],[1,grayAlpha(tone,0)]]
}]));
function haze(target,id,w,g){
 const layer=hazeLayers[id];
 target.drawImage(verticalGradient('haze-'+id,layer.stops),0,g+layer.top,w,layer.height);
}
function middleBuilding(index,height){
 const p=light.middle;
 return texture('middle-'+index,103,height+13,()=>{
  rect(3,13,97,height,index%2?p.wall:p.alternate);
  roof(0,1,103,13,p.roof);
  rect(89,15,11,height-2,p.side);
  arch(30,height+13,28,height-14,p.opening,index%3===0);
 });
}
function background(target,{w,h,g,cam}){
 c=target;const sky=light.sky;
 rect(0,0,w,h,sky.base);
 target.drawImage(verticalGradient('sky-gradient',skyStops),0,0,w,Math.max(1,g));
 target.save();target.globalAlpha=.20;
 const cloudShift=Math.round(cam*.025);
 for(const [x,y,cw] of [[-28,57,98],[202,38,139],[492,71,123],[811,43,111]]){
  rect(x-cloudShift,y,cw,6,sky.cloud);
  rect(x+17-cloudShift,y-5,cw-37,5,sky.cloud);
  rect(x+31-cloudShift,y-9,cw-65,4,sky.cloud);
 }
 target.restore();
 for(let y=-16;y<=16;y++){const span=Math.floor(Math.sqrt(256-y*y));rect(w*.78-span,g-222+y,span*2,1,sky.moon);}
 for(let i=-1;i<Math.ceil(w/352)+3;i++)sprite(target,i%2?'city_a':'city_b',i*352-Math.round(cam*settings.parallax.city),g-86+(i%3)*7);
 haze(target,'city',w,g);
 for(let i=-1;i<Math.ceil(w/288)+4;i++){const x=i*288-Math.round(cam*settings.parallax.bridge);sprite(target,'bridge',x,g-57);if(i%2===0)sprite(target,'bridge_tower',x+272,g-57);}
 haze(target,'bridge',w,g);
 // Midground keeps its roof line and broad window silhouettes, with fewer seams than the street.
 const p=light.middle;
 for(let i=-1;i<18;i++){
  const x=i*157-Math.round(cam*settings.parallax.middle),height=60+(i*23+91)%67;
  if(x+100>=0&&x-3<w)target.drawImage(middleBuilding(i,height),x-3,g-height-13);
 }
 rect(0,g-27,w,27,p.foot);
 rect(0,g-27,w,1,p.edge);
 haze(target,'middle',w,g);

 const sequence=[['facade_sealed',8,'sealed-crack'],['facade_arcade',111],['facade_temple',294,'temple-crack'],['facade_industrial',467,'stain'],['facade_sealed',624],['facade_temple',746],['facade_arcade',906],['facade_industrial',1106]];
 const shift=Math.round(cam*settings.parallax.facade),period=1264;
 for(let repeat=-1;repeat<4;repeat++)for(const [id,offset,wear] of sequence){
  const x=repeat*period+offset-shift,{w:width}=modules[id];
  if(x+width<-12||x>=w+20)continue;
  // Short stepped shadows at the wall's foot and right edge, behind the facade.
  target.save();
  target.globalAlpha=.26;
  rect(x+width-1,g-69,4,69,light.contact);
  rect(x+width+3,g-35,4,35,light.contact);
  rect(x-2,g-3,width+11,3,light.contact);
  target.restore();
  sprite(target,id,x,g);
  if(wear&&repeat===0)facadeWear(x,g,wear);
 }

}
const streetTileWidth=192,streetTileHeight=96;
function streetTexture(){
 return texture('street-weathering',streetTileWidth,streetTileHeight,ctx=>{
  const p=light.street,w=streetTileWidth,h=streetTileHeight;
  rect(0,0,w,h,p.under);
  for(let row=0;row<6;row++){
   const y=17+row*13;
   for(let col=-1;col<4;col++){
    const x=col*48+(row%2)*24;
    const shade=Math.round((p.brick-p.under+grain(row*7+col)*6)*(1-row*.145)+p.under);
    rect(x+1,y,w/4-1,12,shade);
    rect(x+2,y+1,19+Math.round(grain(row*13+col)*22),1,shade+5);
    rect(x+3,y+11,43,1,shade-5);
   }
  }
  for(let x=0;x<w;x+=32)ctx.drawImage(moduleCanvas('street'),x,0);
  for(let i=0;i<1120;i++){
   const x=Math.floor(grain(i*3)*w),y=1+Math.floor(grain(i*3+1)*(h-1));
   ctx.globalAlpha=(y<17?.15:.11)*(1-y/h);
   rect(x,y,grain(i*3+2)>.94?3:1,1,i%3?92:12);
  }
  ctx.globalAlpha=1;
  const falloff=ctx.createLinearGradient(0,20,0,h);
  falloff.addColorStop(0,grayAlpha(p.under,0));
  falloff.addColorStop(1,grays[p.under]);
  ctx.fillStyle=falloff;ctx.fillRect(0,20,w,h-20);
 });
}
function street(target,{w,h,g,cam}){
 c=target;rect(0,g,w,h-g,light.street.under);
 const tile=streetTexture();
 for(let x=-wrap(cam,streetTileWidth);x<w;x+=streetTileWidth)target.drawImage(tile,x,g);
 for(const x of [312,817,1410,1772,2256]){const sx=x-cam;if(sx>-30&&sx<w+30)sprite(target,'utility',sx,g);}}
function foreground(target,{w,g,cam,heroX}){
 // Foreground structures are restricted to the outer margin and never cover the player.
 const shift=Math.round(cam*settings.parallax.foreground),edge=Math.round(w*settings.foregroundEdge);
 for(let i=-1;i<8;i++){const x=i*479-shift-20;if((x<edge||x>w-edge)&&Math.abs(x+21-heroX)>settings.heroClearance&&x>-42&&x<w)sprite(target,'pillar',x,g);}
 const x=w-12-(Math.round(cam*.08)%31);if(x>w-edge&&Math.abs(x-heroX)>settings.heroClearance)sprite(target,'pipe',x,g-1);
}
function lightStamp(color){
 return texture('light-'+color,64,64,ctx=>{
  const glow=ctx.createRadialGradient(32,32,0,32,32,32);
  glow.addColorStop(0,color);
  glow.addColorStop(.27,color+'99');
  glow.addColorStop(.58,color+'41');
  glow.addColorStop(.82,color+'12');
  glow.addColorStop(1,color+'00');
  ctx.fillStyle=glow;ctx.fillRect(0,0,64,64);
 });
}
function glow(target,color,x,y,rx,ry,opacity){
 target.globalAlpha=opacity;
 target.drawImage(lightStamp(color),Math.round(x-rx),Math.round(y-ry),Math.round(rx*2),Math.round(ry*2));
}
const abilityColor=id=>globalThis.ColorSystem?.get(id).hex??'#ed5268';
function localLights(target,{w,g,cam,hx,hy,time,activeColor,pose,waves,vanished,lit}){
 const lamp=atmosphere.torchGlow,player=atmosphere.playerGlow;
 target.save();target.globalCompositeOperation='screen';
 // Only the soft cached light is interpolated; the world and its sprites keep hard pixels.
 target.imageSmoothingEnabled=true;
 for(const wx of settings.braziers){
  const x=Math.round(wx/2)-cam;
  if(x<-lamp.radius||x>w+lamp.radius)continue;
  const flicker=.88+.09*Math.sin(time*6.7+wx)+.035*Math.sin(time*13.8-wx);
  glow(target,'#dedede',x+Math.sin(time*4+wx),g-64,lamp.radius*flicker,lamp.radius*flicker,lamp.intensity*flicker);
 }
 if(lit&&!vanished){
  const color=abilityColor(activeColor),air=Math.max(0,g-hy);
  const charge=pose?.kind==='charge'?pose.charge:0;
  const radius=player.radius*(1+.17*charge);
  glow(target,color,hx,hy-28,radius,radius*.91,player.intensity*(1+.37*charge));
  glow(target,color,hx,g+4,radius*.73,12,player.groundIntensity*clamp(1-air/124));
  if(pose?.slash&&Number.isFinite(pose.windup)){
   const age=pose.t-pose.windup;
   const pulse=clamp(1-Math.abs(age-.022)/(pose.kind==='skill'?.145:.091));
   if(pulse>0){
    const span=Math.min(23,(pose.range??44)*.19);
    const strike=abilityColor(pose.color??'red');
    glow(target,strike,hx+pose.facing*span,hy-27,radius*.89,55,pulse*(.36+.16*(pose.power??0)));
   }
  }
 }
 for(const wave of waves??[]){
  const x=Math.round(wave.x/2)-cam;
  if(x>-45&&x<w+45)glow(target,abilityColor('yellow'),x,g+Math.round((wave.y-GameConfig.world.ground)/2),45,33,.34);
 }
 target.restore();
}
const dustSeeds=Array.from({length:atmosphere.ambientDust},(_,i)=>({
 x:grain(i*4),y:grain(i*4+1),speed:4+grain(i*4+2)*12,phase:grain(i*4+3)*Math.PI*2
}));
function particles(target,{w,h,g,cam,time,feet}){
 c=target;target.save();
 const ceiling=Math.max(3,g-228),band=Math.max(14,Math.min(h,g)-ceiling-2);
 const count=Math.min(dustSeeds.length,Math.round(w/12));
 for(let i=0;i<count;i++){
  const seed=dustSeeds[i],bob=Math.sin(time*.72+seed.phase);
  const x=wrap(seed.x*w+time*seed.speed-cam*(.18+i%3*.12)+bob*5,w);
  const y=ceiling+wrap(seed.y*band+time*(i%2?-2:3.1)+bob*5,band);
  target.globalAlpha=(.13+.16*(.5+.5*bob))*(i%7===0?1:.78);
  rect(x,y,i%11===0?2:1,1,i%6===0?192:244);
 }
 for(const p of feet??[]){
  const age=time-p.birth;
  if(age<0||age>=atmosphere.footDustLife)continue;
  const fade=1-age/atmosphere.footDustLife;
  const x=p.x/2-cam+p.vx*age,y=g+(p.y-GameConfig.world.ground)/2+p.vy*age+age*age*50;
  target.globalAlpha=fade*p.opacity;
  rect(x,y,p.size,1,15);
 }
 target.restore();
}
const nearWidth=154,nearHeight=51;
function nearTexture(kind){
 const hollow=kind==='rubble';
 const source=texture('silhouette-source-'+kind,nearWidth,nearHeight,ctx=>{
  ctx.fillStyle='#090909';ctx.strokeStyle='#080808';ctx.lineWidth=hollow?5:3;
  if(hollow){
   ctx.beginPath();ctx.moveTo(4,51);ctx.lineTo(16,40);ctx.lineTo(28,41);ctx.lineTo(38,32);ctx.lineTo(56,34);
   ctx.lineTo(63,23);ctx.lineTo(77,26);ctx.lineTo(86,39);ctx.lineTo(106,44);ctx.lineTo(141,46);ctx.lineTo(149,51);ctx.fill();
   ctx.beginPath();ctx.moveTo(13,51);ctx.lineTo(25,16);ctx.moveTo(21,32);ctx.lineTo(94,45);ctx.stroke();
  }else{
   ctx.fillRect(9,0,12,18);ctx.fillRect(127,0,10,22);
   ctx.beginPath();ctx.moveTo(11,3);ctx.bezierCurveTo(37,41,91,45,141,5);
   ctx.moveTo(4,9);ctx.bezierCurveTo(47,51,91,36,146,14);ctx.stroke();
  }
 });
 return texture('silhouette-blur-'+kind,nearWidth,nearHeight,ctx=>{
  ctx.filter='blur(2px)';ctx.drawImage(source,0,0);
 });
}
function nearSilhouettes(target,{w,h,cam,g}){
 const phase=wrap(Math.round(cam*settings.parallax.near),360);
 target.save();
 target.globalAlpha=.28;
 const overhang=nearTexture('cables');
 for(let x=-phase-28;x<w;x+=360)target.drawImage(overhang,x,-14);
 if(g+28<h){
  target.globalAlpha=.38;
  const rubble=nearTexture('rubble');
  for(let x=-phase+72-360;x<w;x+=360)target.drawImage(rubble,x,h-39);
 }
 target.restore();
}
function vignette(target,w,h){
 const mask=texture('vignette',160,112,ctx=>{
  const gradient=ctx.createRadialGradient(80,64,21,80,62,94);
  const opacity=atmosphere.vignette;
  gradient.addColorStop(0,grayAlpha(8,0));
  gradient.addColorStop(.42,grayAlpha(8,.025));
  gradient.addColorStop(.68,grayAlpha(8,opacity*.48));
  gradient.addColorStop(1,grayAlpha(8,opacity));
  ctx.fillStyle=gradient;ctx.fillRect(0,0,160,112);
 });
 target.save();target.imageSmoothingEnabled=true;
 target.drawImage(mask,0,0,w,h);
 target.restore();
}
globalThis.SceneArt={background,street,foreground,localLights,particles,nearSilhouettes,vignette,modules,exportModules(){return Object.entries(modules).map(([id,m])=>({id,width:m.w,height:m.h,pivot:[0,m.h],layer:m.layer,repeat:m.repeat||'none',data:moduleCanvas(id).toDataURL('image/png')}));}};
})();
