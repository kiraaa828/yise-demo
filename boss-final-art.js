/* The Achromatic Duel: Canvas-only silhouette, choreography, and ash. */
(()=>{
'use strict';
const PI=Math.PI, clamp=(x)=>Math.max(0,Math.min(1,Number(x)||0)), ease=p=>1-(1-p)**3, mix=(a,b,p)=>a+(b-a)*p;
const pos=(x,y,v)=>[x/2-v.cam,v.g+(y-(globalThis.GameConfig?.world?.ground??550))/2];
const chroma={red:'240,84,109',yellow:'251,204,120',blue:'95,188,255'};
const path=(c,pts)=>{c.beginPath();c.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)c.lineTo(...pts[i]);};
const fill=(c,pts,t)=>{path(c,pts);c.closePath();c.fillStyle=t;c.fill();};
const line=(c,pts,t,w=1)=>{path(c,pts);c.strokeStyle=t;c.lineWidth=w;c.stroke();};
function oval(c,x,y,rx,ry,color,width=1,a=0,b=2*PI){
 c.beginPath();c.ellipse(x,y,rx,ry,0,a,b);c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function rgba(rgb,a){return 'rgba('+rgb+','+clamp(a)+')';}
function tnk(c,x,y,n){
 c.save();c.translate(x,y);c.rotate(-.18+n*.1);
 fill(c,[[-3,-11],[2,-11],[4,-8],[4,7],[2,10],[-3,10],[-5,7],[-5,-7]],'#302e30');
 const g=c.createLinearGradient(-4,0,3,0);
 g.addColorStop(0,'#bbbabe');g.addColorStop(.25,'#6d6d73');g.addColorStop(.58,'#3b3b42');g.addColorStop(1,'#a09fa4');
 c.fillStyle=g;c.fillRect(-4,-8,7,15);
 c.fillStyle='#222227';c.fillRect(-4,-10,8,3);c.fillRect(-4,7,8,3);
 line(c,[[-3,-5],[-3,4]],'#bfc0c5',.75);
 line(c,[[1,-3],[-1,-1],[2,3]],'#c1c1c6',.55);
 c.restore();
}
function blade(c,x,y,a){
 c.save();c.translate(x,y);c.rotate(a);
 const metal=c.createLinearGradient(0,-4,0,4);
 metal.addColorStop(0,'#9f9ea4');metal.addColorStop(.45,'#bcbcc1');metal.addColorStop(.58,'#737378');metal.addColorStop(1,'#e5e5e5');
 fill(c,[[2,-3],[10,-4],[22,-3.5],[24,-1.1],[27,-3.1],[37,-2.8],[42,-1],[38,1.1],[31,2.4],[30,.6],[27,2.7],[3,3.35]],metal);
 c.shadowColor='#dedee7';c.shadowBlur=3;line(c,[[5,2.7],[25,2.25],[29,.32],[31,1.9],[38,.7]],'#f0f0f0',.76);c.shadowBlur=0;
 line(c,[[-9,0],[3,0]],'#2c2c31',4);line(c,[[2,-5],[0,0],[2,5]],'#696970',2);
 line(c,[[-7,-1.5],[-6,1.4],[-4,-1],[-3,1.2]],'#c0bfc4',.65);
 c.restore();
}
function actor(c,b,f,x,y,time,flash){
 const p=clamp(f.progress),tell=f.stage==='tell',active=f.stage==='active',kneel=['kneel','finish','won'].includes(f.stage),plunge=f.move==='leap';
 const beat=f.beat??0, lunge=f.move==='lunge', slashes=f.move==='slashes';
 const fallAlpha=f.stage==='intro'?clamp(((f.introProgress??p)-.17)*4):1, ash=f.stage==='finish'?clamp(f.finishProgress??p):f.stage==='won'?1:0;
 if(ash>=1||fallAlpha<=0)return;
 const guarded=f.guard>0&&(f.stage==='idle'||(f.stage==='tell'||f.stage==='link')&&f.duration-f.age>.16);
 const swing=guarded?mix(-1.36,-1.13,1-clamp(f.clash/.17)):tell?(plunge?.92:lunge?-.23:-1.83):active?(plunge?1.36:lunge?-.13:mix(beat?-2.35:-1.94,beat?1.02:.77,ease(p))):f.stage==='link'&&lunge?mix(.17,-2.18,ease(p)):f.stage==='link'&&slashes?mix(.65,-2.27,ease(p)):.36;
 const lean=guarded?-5:tell?(lunge?-5:slashes?-3:1):active?(lunge?9:slashes?5:0):0;
 const intro=f.stage==='intro'?clamp(f.introProgress):0;
 const stagger=f.stage==='intro'?(f.landed?1-ease(clamp((intro-.56)/.17)):.25):0;
 const raise=f.stage==='intro'?ease(clamp((intro-.67)/.18)):1;
 const pulse=Math.sin(time*3.1)*1.5, tear=pulse-(active?2:0), drop=kneel?18:stagger*13, flinch=flash>0?Math.sin(time*92)*flash*1.6:0;
 c.save();c.translate(x,y);c.scale(b.facing||f.facing||1,1);c.globalAlpha*=fallAlpha*(1-ease(ash)**2);
 const coat=c.createLinearGradient(-22,-48,20,-4);
 coat.addColorStop(0,'#a4a4aa');coat.addColorStop(.38,'#e5e3e1');coat.addColorStop(.63,'#bfbec2');coat.addColorStop(1,'#808086');
 const skin=c.createLinearGradient(0,-71+drop,8,-51+drop);
 skin.addColorStop(0,'#edebeb');skin.addColorStop(.55,'#cbcbce');skin.addColorStop(1,'#797981');
 // Hanging layers, a torn hem, and shins show under the coat.
 fill(c,kneel?[[-11,-19],[-3,-10],[7,-8],[14,-2],[12,0],[0,0],[-7,-4],[-13,-1],[-20,-1],[-18,-5]]:[[-9,-25],[9,-25],[12,-4],[18,-2],[17,0],[5,0],[3,-3],[0,-19],[-3,-7],[-4,-1],[-17,-1],[-17,-4],[-11,-5]],'#343439');
 const torso=lean+flinch+stagger*6, base=-52+drop;
 fill(c,[[torso-14,base-1],[torso+7,base-3],[torso+15,base+11],[torso+9,base+23],[torso+14,-3],[torso+6,-6],[torso+4,-3],[torso,-9],[-2,-2],[-9,-5],[-12,-2],[-13,-8],[-19,-2+tear],[-25,-8+tear],[-19,base+16],[-19,base+7]],'#26262b');
 fill(c,[[torso-13,base+1],[torso+7,base],[torso+13,base+10],[torso+7,base+20],[torso+11,-6],[torso+6,-8],[torso+3,-5],[torso,-11],[-4,-5],[-9,-7],[-12,-4],[-14,-10],[-21,-5+tear],[-23,-8+tear],[-17,base+15],[-17,base+8]],coat);
 fill(c,[[torso-12,base+2],[torso-4,base+4],[torso-7,base+21],[-12,-9],[-18,-7+tear],[-15,base+17]],'#797981');
 line(c,[[torso+6,base+2],[torso+1,base+14],[torso+4,base+19],[torso+3,-10]],'#f8f4ef',1.05);
 line(c,[[torso-2,base+20],[torso-5,base+24],[torso-4,-12],[-9,-8]],'#4d4c54',.95);
 for(let j=0;j<3;j++){
  const xx=-15+j*6+torso*.48,yy=base+12+j*6;tnk(c,xx,yy,j);
 }
 // Chipped porcelain faceplate, dark fracture and almost extinguished visor.
 const h=torso+(kneel?5:0), at=base+(kneel?0:-4);
 fill(c,[[h-11,at-2],[h-10,at-11],[h-4,at-16],[h+6,at-16],[h+12,at-11],[h+12,at-3],[h+7,at+5],[h-1,at+5]],'#303034');
 fill(c,[[h-9,at-3],[h-8,at-11],[h-3,at-14],[h+6,at-14],[h+10,at-10],[h+10,at-3],[h+6,at+3],[h,at+4]],skin);
 line(c,[[h+6,at-14],[h+3,at-10],[h+7,at-8],[h+4,at-3],[h+5,at+1]],'#494950',1.1);
 line(c,[[h+7,at-11],[h+10,at-8]],'#5a5a64',.65);
 line(c,[[h+3,at-7],[h+8,at-7]],'#3a393d',1.45);
 line(c,[[h+5,at-7],[h+8,at-7]],'#f1eeee',.65);
 const gripX=kneel?25:torso+(guarded?11:active&&lunge?24:tell&&!lunge?5:15);
 const gripY=kneel?-20:base+(guarded?15:active&&plunge?19:active&&lunge?18:tell&&!lunge?8:21)-(f.stage==='intro'?raise*10:0);
 line(c,[[torso+7,base+4],[gripX-5,gripY+1],[gripX,gripY]],'#343438',7);
 line(c,[[torso+8,base+4],[gripX-4,gripY],[gripX,gripY-1]],'#b6b4b7',3.3);
 if(kneel){
  // Flip the planted sword so the visible tip meets the floor.
  c.save();c.translate(gripX,gripY);c.scale(.75,.52);blade(c,0,0,1.53);c.restore();
 }else{
  const angle=f.stage==='intro'?mix(1.05,-.16,raise)+.52*stagger:swing;
  blade(c,gripX,gripY,angle);
  if(guarded){
   line(c,[[torso-8,base+7],[torso-3,base+15],[gripX-4,gripY+4]],'#3d3d46',5);
   line(c,[[torso-7,base+8],[torso-2,base+14],[gripX-4,gripY+3]],'#a3a5ac',1.8);
  }
  if(tell&&!guarded&&p>.66){
   const q=clamp((p-.66)/.34),xx=gripX+37*Math.cos(angle),yy=gripY+37*Math.sin(angle);
   c.save();c.globalAlpha*=q*.85;c.shadowColor='#f2f6ff';c.shadowBlur=6;
   line(c,[[xx-5,yy],[xx+5,yy]],'#f6f7ff',1.05);line(c,[[xx,yy-3],[xx,yy+3]],'#f6f7ff',.75);c.restore();
  }
  if(f.stage==='intro'&&intro>.76&&intro<.95){
   const shimmer=clamp((intro-.76)/.19),d=8+30*shimmer,xx=gripX+d*Math.cos(angle),yy=gripY+d*Math.sin(angle);
   c.save();c.globalAlpha*=.73*Math.sin(shimmer*PI);c.shadowColor='#e4eef5';c.shadowBlur=6;
   line(c,[[xx-4,yy],[xx+4,yy]],'#f5f8fc',1);line(c,[[xx,yy-2.5],[xx,yy+2.5]],'#f5f8fc',.8);c.restore();
  }
 }
 if(flash>0){c.globalAlpha*=clamp(flash)*.30;oval(c,h,at-4,10,10,'#fff',1.4);}
 c.restore();
}
function crescent(c,x,y,dir,angle,r,q,opacity=1){
 c.save();c.translate(x,y);c.scale(dir,1);c.rotate(angle);c.globalAlpha*=opacity;
 const span=1.48,start=-.86+(q-.5)*.75, end=start+span;
 const g=c.createRadialGradient(0,0,r*.38,0,0,r);
 g.addColorStop(0,'rgba(228,228,235,0)');g.addColorStop(.82,'rgba(224,224,231,.11)');g.addColorStop(.97,'rgba(235,235,240,.52)');g.addColorStop(1,'rgba(248,248,251,.85)');
 c.beginPath();c.arc(0,0,r,start,end);c.arc(r*.135,0,r*.77,end,start,true);c.closePath();c.fillStyle=g;c.fill();
 c.globalCompositeOperation='lighter';oval(c,0,0,r,r,'rgba(214,214,219,.16)',3,start,end);
 oval(c,0,0,r,r,'rgba(252,252,252,.71)',.72,start+.28,end-.05);
 for(let i=0;i<4;i++){
  const a=mix(start,end,(i+.27)/4)+q*.13,s=r+2+i%3*2;
  const x=Math.cos(a)*s,y=Math.sin(a)*s;
  line(c,[[x,y],[x+Math.cos(a)*3,y+Math.sin(a)*3]],'rgba(231,231,236,.49)',.7);
 }
 c.restore();
}
function ashes(c,x,y,w,h,progress,time,count,burst=false){
 for(let i=0;i<count;i++){
  const roll=(i*.61803399)%1,q=burst?clamp(progress*1.65-roll*.58):((time*(.17+i%3*.011)+roll)%1+1)%1;
  if(q<=0||q>=1)continue;
  const bx=x+((i*.7548776)%1-.5)*w+(burst?Math.cos(i*2.4)*q*58:Math.sin(i*4.9+q*6)*6);
  const by=y-((i*.5698403)%1)*h-(burst?q*42:q*35);
  const a=Math.sin(q*PI)*(.28+(i%4)*.105);
  c.fillStyle=rgba('231,233,235',a);c.fillRect(Math.round(bx),Math.round(by),i%8===0?1.6:.8,i%5===0?1.3:.75);
 }
}
function stream(c,x,y,tx,ty,p,tone,index){
 const q=ease(clamp(p)), spread=Math.sin(q*PI)*(26+index%5*8), flip=index%2?1:-1;
 const curve=(n)=>{
  const u=clamp(n), arch=Math.sin(u*PI)*spread;
  return [mix(x,tx,u)+arch*.37*flip,mix(y,ty,u)-arch*(.75+(index%3)*.20)];
 };
 const nodes=[];for(let i=0;i<=10;i++)nodes.push(curve(q-i*.032));
 c.save();c.globalCompositeOperation='lighter';
 line(c,nodes,rgba(tone,(1-q*.45)*.18),4.4);
 line(c,nodes,rgba(tone,(1-q*.45)*.77),1.1);
 const [cx,cy]=nodes[0];c.fillStyle=rgba(tone,1-q*.34);c.fillRect(cx-1,cy-1,2,2);
 c.restore();
}
function effects(c,b,f,v,x,y,t){
 const p=clamp(f.progress),rem=(f.duration??.55)*(1-p),tell=f.stage==='tell'||f.stage==='link'&&f.move==='slashes';
 const dir=f.facing||b.facing||1, gx=v.g;
 const ox=Number.isFinite(f.originX)?pos(f.originX,f.originY,v)[0]:x, sx=Number.isFinite(f.landingX)?pos(f.landingX,550,v)[0]:x;
 const fx=globalThis.PrismCombatFX;
 if(tell){
  if(f.move==='leap'){
   fx?.groundMark(c,sx,gx-1,27,'white',p,rem,t);
   fx?.warning(c,sx,gx-112,sx,gx,'white',9,p,rem,t);
  }else if(f.move==='lunge'){
   line(c,[[ox+dir*13,gx-5],[sx+dir*38,gx-5]],rgba('225,226,235',.18+.58*p),.8);
  }else if(f.move==='slashes'){
   const big=f.stage==='link';
   if(big)crescent(c,x,y-27,dir,.02,75,.35+p*.13,.12+p*.27+(rem<=.15?.19:0));
  }
 }
 if(f.stage==='active'){
  if(f.move==='slashes')crescent(c,x,y-27,dir,f.beat?.02:-.44,f.beat?75:52,p,1-p*.64);
  if(f.move==='lunge')fx?.beam(c,[[x-dir*23,y-22],[x,y-23],[x+dir*39,y-23]],'white',9,t,1-p*.72);
  if(f.move==='leap'){
   fx?.beam(c,[[x,Math.min(y-23,gx-75)],[x-2,y-40],[x,y-6]],'white',13,t,.92);
  }
 }
 if(f.clash>0){
  const q=1-clamp(f.clash/.17),cx=x+dir*12,cy=y-30;
  c.save();c.globalAlpha*=1-q;c.globalCompositeOperation='lighter';
  for(let j=0;j<7;j++){
   const ang=(j-3)*.45,dist=(4+q*(14+j%3*6)),dx=dir*Math.cos(ang),dy=Math.sin(ang);
   line(c,[[cx+dx*dist*.48,cy+dy*dist*.48],[cx+dx*dist,cy+dy*dist]],j%2?'#b1b4c0':'#fff',j%3?.65:1.4);
  }
  c.restore();
 }
 if(f.move==='leap'&&f.stage==='rest'&&!f.parry&&p<.34){
  const q=clamp(p/.34);oval(c,sx,gx-2,17+q*40,3+q*7,rgba('226,225,229',.76*(1-q)),1.2);
  for(let i=0;i<9;i++){const h=(i%4+1)*Math.sin(q*PI)*6,f=(i%2?1:-1)*(10+i*5)*(1+.35*q);fill(c,[[sx+f,gx-h],[sx+f+3,gx-h-2.2],[sx+f+4,gx-h+1]],i%2?'#828287':'#c9c9cc');}
 }
}
function draw(c,b,v,t,flash=0){
 const f=b.encounter?.finale;if(!f)return;
 const [x,y]=pos(b.x,b.y,v);
 c.save();
 if(f.stage==='intro'){
  const p=clamp(f.introProgress??f.progress);
  if(f.landed&&p<.78){const q=clamp((p-.58)/.22);oval(c,x,v.g-1,12+q*28,3+q*4,rgba('228,228,237',.45*(1-q)),1.25);}
 }else effects(c,b,f,v,x,y,t);
 if(f.stage!=='won')actor(c,b,f,x,y,t,flash);
 if(f.stage==='finish')ashes(c,x,y,43,59,clamp(f.finishProgress??f.progress),t,39,true);
 c.restore();
}
function overlay(c,b,v,hx,hy,t,desat=1){
 const f=b?.encounter?.finale;if(!f)return;
 const [x,y]=pos(b.x,b.y,v), intro=clamp(f.introProgress),finish=clamp(f.finishProgress);
 c.save();
 ashes(c,v.w*.5,v.g+8,v.w,v.h*.86,intro,t,33);
 if(f.stage==='kneel'){
  const size=9+2.1*Math.sin(t*4.1),a=.48+.21*Math.sin(t*4.1);
  c.save();c.shadowColor='#eeeeee';c.shadowBlur=4;
  oval(c,x+3*(b.facing||f.facing||1),y-31,size,size,rgba('240,240,242',a),1);c.shadowBlur=0;
  oval(c,x+3*(b.facing||f.facing||1),y-31,size-3,size-3,rgba('219,218,223',a*.62),.7,t*.9,t*.9+4.8);c.restore();
 }
 if(f.stage==='intro'){
  for(const [i,s] of (f.remnants??[]).entries()){
   if(!Number.isFinite(s.x)||!Number.isFinite(s.y))continue;
   const [xx,yy]=pos(s.x,s.y,v), tilt=(s.angle??0)+intro*.32, q=clamp((intro-.06-i*.011)/.59);
   const tone=chroma[s.color]??'185,183,186',weight=s.head?14:s.armor?8:7;
   if(q<.85){
    c.save();c.translate(xx,yy+q*18);c.rotate(tilt);c.globalAlpha*=1-ease(q);
    fill(c,[[-weight,-3],[-weight*.52,-5],[weight,-3],[weight*.57,3],[-weight*.23,5]],'#252529');
    line(c,[[-weight*.89,-1],[-weight*.52,-4],[weight*.8,-2]],rgba(tone,.8),1.05);c.restore();
   }
   if(!s.armor&&q>0&&q<1)stream(c,xx,yy,hx,hy-27,q,tone,i);
  }
  if(intro>.18&&intro<.78){const q=(intro-.18)/.60;
   c.globalAlpha=Math.sin(q*PI)*.77;
   oval(c,hx,hy-28,8+q*19,12+q*19,'#adadb3',1.1,t,t+4.75);
  }
 }else if(f.stage==='finish'&&finish>.55){
  const q=clamp((finish-.55)/.45);
  stream(c,x,y-24,hx,hy-28,q,'255,255,255',2);
  if(q>.68)oval(c,hx,hy-28,5+(q-.68)*31,8+(q-.68)*31,rgba('244,244,244',(1-q)*2.1),.95);
 }
 c.restore();
}
globalThis.PrismFinalArt=Object.freeze({draw,overlay});
})();
