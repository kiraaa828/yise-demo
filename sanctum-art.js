/* The Prism Sanctum: procedural backdrop and telegraphable arena geometry. */
(() => {
'use strict';
const tints={
 red:{ink:'#c74a60',bright:'#f68b93'},
 yellow:{ink:'#b39951',bright:'#ead184'},
 blue:{ink:'#4e8eaa',bright:'#8bc8de'},
 neutral:{ink:'#76868a',bright:'#a5b4b5'}
};
const PI=Math.PI;
const box=(c,x,y,w,h,k)=>{c.fillStyle=k;c.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));};
const local=(x,w,r)=>x>=-r&&x<=w+r;
function shape(c,pts,k){
 c.fillStyle=k;c.beginPath();c.moveTo(pts[0][0],pts[0][1]);
 for(let i=1;i<pts.length;i++)c.lineTo(pts[i][0],pts[i][1]);c.closePath();c.fill();
}
function line(c,pts,k,width=1){
 c.strokeStyle=k;c.lineWidth=width;c.beginPath();c.moveTo(pts[0][0]+.5,pts[0][1]+.5);
 for(let i=1;i<pts.length;i++)c.lineTo(pts[i][0]+.5,pts[i][1]+.5);c.stroke();
}
function band(c,x,y,rx,ry,k,width=1,from=0,to=PI*2){
 c.strokeStyle=k;c.lineWidth=width;c.beginPath();c.ellipse(x,y,rx,ry,0,from,to);c.stroke();
}
function fillGradient(c,x,y,w,h,stops,horizontal=false){
 const f=c.createLinearGradient(x,y,horizontal?x+w:x,horizontal?y:y+h);
 for(const [at,color] of stops)f.addColorStop(at,color);
 c.fillStyle=f;c.fillRect(x,y,w,h);
}
// The far arcade and side machinery share one overscanned layer. Keep movement
// below the character layer in world space, including during the entrance pan.
let arcadeCache;
function glow(c,x,y,rx,ry,color){
 c.save();c.translate(x,y);c.scale(rx,ry);
 const f=c.createRadialGradient(0,0,0,0,0,1);
 f.addColorStop(0,color);f.addColorStop(1,'transparent');
 c.fillStyle=f;c.fillRect(-1,-1,2,2);c.restore();
}
function lancet(c,x,y,r,g){
 c.beginPath();c.moveTo(x-r,g);c.lineTo(x-r,y+1.8*r);
 c.quadraticCurveTo(x-r,y+.8*r,x,y);
 c.quadraticCurveTo(x+r,y+.8*r,x+r,y+1.8*r);c.lineTo(x+r,g);
}
function windowBay(c,x,y,s,g){
 const r=s*.39;
 lancet(c,x,y,r,g);
 const glass=c.createLinearGradient(0,y,0,g);
 glass.addColorStop(0,'#354957');glass.addColorStop(.43,'#597483');glass.addColorStop(1,'#202d3a');
 c.fillStyle=glass;c.fill();
 for(const [size,width,color] of [[1.17,3,'#25323f'],[1.07,1,'#40505b'],[1,3,'#111d29'],[.93,1,'#2c3a48']]){
  lancet(c,x,y+(1-size)*2*r,r*size,g);c.strokeStyle=color;c.lineWidth=width;c.stroke();
 }
 for(const sign of [-1,1]){
  const dx=x+sign*r*.47;
  lancet(c,dx,y+1.52*r,r*.46,g);c.strokeStyle='#1e303e';c.lineWidth=2;c.stroke();
  box(c,dx,y+2.38*r,1,g-y-2.38*r,'#324553');
  const pier=x+sign*s*.5;
  box(c,pier-s*.04,0,s*.08,g,'#0f1a25');
  box(c,pier-sign*s*.037,0,1,g,'#40505b');
  for(const k of [1.85,2,4.6])box(c,pier-.08*s,y+k*r,.16*s,2,'#293946');
 }
 band(c,x,y+r*1.24,r*.35,r*.35,'#20313e',2);
 for(let a=0;a<4;a++){
  const k=a*PI/2;
  band(c,x+Math.cos(k)*r*.15,y+r*1.24+Math.sin(k)*r*.15,r*.14,r*.14,'#253946',.9);
 }
 for(let t=y+2.5*r;t<g;t+=r*1.36)box(c,x-r,t,2*r,1,'#293b49');
}
function rimPath(r,n,depth){
 const path=new Path2D();
 for(let i=0;i<n;i++){
  const a=i*2*PI/n,da=2*PI/n;
  for(const [fraction,length] of [[0,r],[.12,r+depth],[.56,r+depth],[.68,r]]){
   const b=a+da*fraction;path.lineTo(length*Math.cos(b),length*Math.sin(b));
  }
 }
 path.closePath();path.moveTo(r-4,0);path.arc(0,0,r-4,0,PI*2);
 return path;
}
function sideWheel(c,x,y,r){
 c.save();c.translate(x,y);c.rotate(.31);
 const iron='#101b26';
 c.fillStyle=iron;c.fill(rimPath(r,Math.round(r*.48),r*.093),'evenodd');
 band(c,0,0,r*.87,r*.87,iron,r*.105);
 band(c,0,0,r*.76,r*.76,'#17232e',1.5);
 for(let i=0;i<8;i++){
  c.rotate(PI/4);
  shape(c,[[-r*.14,0],[-r*.045,-r*.69],[-r*.12,-r*.88],[r*.12,-r*.88],[r*.045,-r*.69],[r*.14,0]],iron);
 }
 band(c,0,0,r*.24,r*.24,iron,r*.12);
 band(c,0,0,r*.15,r*.15,'#30404a',1);
 c.restore();
}
function paintArcade(c,w,g,r){
 const mid=w*.5,step=Math.round(r*.445);
 fillGradient(c,0,0,w,g,[[0,'#0a131e'],[.48,'#203340'],[1,'#111d28']]);
 const count=Math.ceil(mid/step)+1;
 for(let i=-count;i<=count;i++){
  windowBay(c,mid+i*step,Math.min(g*.24,g-r*(1.47-.16*(Math.abs(i)%2))),step,g);
 }
 for(const side of [-1,1]){
  const at=k=>mid+side*k*r;
  sideWheel(c,at(1.58),g-r*(side===1?.93:.83),.46*r);
  sideWheel(c,at(1.11),g-r*(side===1?1.48:1.38),.21*r);
  sideWheel(c,at(2.17),g-r*1.44,.29*r);
  for(let k=1.28;k*r<mid+step;k+=.89){
   const x=at(k);
   box(c,x-5,0,10,g,'#0d1822');
   for(const dx of [-8,-3,5,9])box(c,x+dx,0,1,g,dx===-3?'#32404d':'#182733');
   for(const h of [.43,1.25,1.29]){
    box(c,x-8,g-r*h,16,4,'#0f1923');box(c,x-7,g-r*h,14,1,'#273540');
   }
  }
 }
 // Light breaking through the tracery. The centre is hazier than the wings.
 glow(c,mid,g-r,1.52*r,1.6*r,'#6789a3ce');
 for(const j of [-3,-2,1,2,3]){
  const x=mid+step*j,dx=-j*r*.136;
  const f=c.createLinearGradient(0,0,0,g);
  f.addColorStop(0,'#9fc5df12');f.addColorStop(1,'#b2cfe000');
  shape(c,[[x,0],[x+step*.31,0],[x+dx+r*.44,g],[x+dx,g]],f);
 }
 fillGradient(c,0,0,w,g,[[0,'#080e18ea'],[.31,'#0e19253a'],[.5,'#20344210'],[.69,'#0e19253a'],[1,'#080e18ea']],true);
 fillGradient(c,0,0,w,g,[[0,'#06101cc2'],[.43,'#101b2800'],[.72,'#273b4b60'],[1,'#1f2c38']]);
}
function arcade(c,w,g,r,shift){
 const width=w+2*Math.ceil(w*.08);
 if(!arcadeCache||arcadeCache.width!==width||arcadeCache.height!==g||arcadeCache.radius!==r){
  const layer=document.createElement('canvas');
  layer.width=width;layer.height=g;
  paintArcade(layer.getContext('2d'),width,g,r);
  arcadeCache={width,height:g,radius:r,layer,rim:rimPath(r,96,Math.max(4,r*.042))};
 }
 c.drawImage(arcadeCache.layer,Math.round((w-width)/2+shift*.2),0);
}
function crystal(c,x,y,r,time){
 c.save();c.translate(x,y+Math.sin(time*1.18)*2);c.scale(r/197,r/197);
 glow(c,0,0,82,90,'#a4c4d451');
 const top=[0,-53],l=[-22,-8],m=[0,55],b=[15,25],a=[-15,25],d=[22,-8],p=[-5,-16],q=[6,14];
 shape(c,[top,l,a,m,b,d],'#0a111c');
 shape(c,[top,l,p],'#415363');shape(c,[top,p,q],'#202c3a');
 shape(c,[l,p,a],'#1d2936');shape(c,[p,q,a],'#101a25');
 shape(c,[top,q,d],'#101824');shape(c,[d,q,b],'#2f404e');
 shape(c,[a,q,m],'#26323c');shape(c,[m,b,q],'#131b26');
 line(c,[a,l,top,d,b,m,a],'#0e1621',1.4);
 line(c,[l,top,p],'#667685',.8);line(c,[m,b,d],'#516479',.7);
 glow(c,0,1,9,52,'#dfa86637');
 line(c,[[0,-37],[-2,-6],[1,7],[0,43]],'#d1a971',.8);
 line(c,[[-2,-6],[1,7],[0,15]],'#efd5a2',.7);
 c.restore();
}
function dial(c,x,y,r,time,off){
 c.save();c.translate(x,y);c.globalAlpha*=1-off*.76;
 const iron='#0e1924',steel='#243544';
 c.save();c.rotate(-time*.009);
 c.fillStyle=iron;c.fill(arcadeCache.rim,'evenodd');
 band(c,0,0,r*.956,r*.956,iron,r*.076);
 band(c,0,0,r*.975,r*.975,'#374653',1);
 band(c,0,0,r*.924,r*.924,steel,1.3);
 for(let i=0;i<96;i++){
  c.rotate(PI/48);
  const major=i%4===0;
  box(c,-1,-r*.974,major?2:1,major?r*.057:r*.024,major?'#57616a':'#384857');
  if(major)shape(c,[[-4,-r*.92],[0,-r*.857],[4,-r*.92]],iron);
 }
 c.restore();
 for(const [f,width,color] of [[.86,2.3,iron],[.845,.75,steel],[.705,1.3,steel],[.51,1,steel]]){
  band(c,0,0,r*f,r*f,color,width);
 }
 c.save();c.rotate(time*.026+.19);
 const point=(i,radius)=>[Math.cos(i*PI/6)*r*radius,Math.sin(i*PI/6)*r*radius];
 for(let i=0;i<12;i++){
  line(c,[point(i,.86),point(i+3,.705),point(i+5,.86)],'#1c2b3899',.75);
  c.save();c.rotate(i*PI/6);c.translate(0,-r*.86);
  shape(c,[[0,-10],[5,0],[0,10],[-5,0]],iron);
  shape(c,[[0,-6],[2,0],[0,6],[-2,0]],i%3===0?'#978469':'#49606d');
  c.restore();
 }
 c.rotate(-time*.043);
 for(let i=0;i<6;i++){
  c.rotate(PI/3);
  band(c,0,0,.705*r,.705*r,iron,3,0,.25);
  shape(c,[[0,-r*.51-6],[3,-r*.51],[0,-r*.51+6],[-3,-r*.51]],steel);
 }
 c.restore();
 crystal(c,0,0,r,time);c.restore();
}
function gallery(c,w,g,r,shift,time){
 // Fade the bottom of the wheel behind the playable space. The filigree is
 // deliberately thinner and dimmer than the platforms and warning strokes.
 const y=g-24;
 fillGradient(c,0,g-108,w,108,[[0,'#33485800'],[.63,'#334656bf'],[1,'#24323ef5']]);
 const dx=Math.round(shift*.57);
 for(let x=dx%16-16;x<w+16;x+=16){
  box(c,x,y,1,24,'#172430');
  shape(c,[[x,y+5],[x+4,y+11],[x,y+17],[x-4,y+11]],'#192632');
  box(c,x+8,y+5,1,19,'#1a2935');
 }
 box(c,0,y,w,2,'#162431');box(c,0,y-1,w,1,'#4b5b64');box(c,0,g-6,w,6,'#172430');
 for(let i=-3;i<=3;i++){
  if(!i)continue;
  const x=Math.round(w*.5+dx+i*r*1.09);
  if(!local(x,w,35))continue;
  box(c,x-3,y-13,7,37,'#111c27');box(c,x-4,y-13,9,2,'#30414e');
  shape(c,[[x-5,y-15],[x,y-23],[x+5,y-15]],'#111c27');
  glow(c,x,y-11,25,25,'#cd935356');
  box(c,x-1,y-14,3,6,'#b89159');box(c,x,y-13,1,4,'#f5d193');
 }
 c.save();const opacity=c.globalAlpha;
 for(let i=0;i<48;i++){
  const x=(w*(i*.618034%1)+shift*.32+Math.sin(time*.42+i)*6+w)%w;
  const p=(i*.383+time*(.015+.003*(i%5)))%1;
  c.globalAlpha=opacity*Math.sin(p*PI)*.32;
  box(c,x,y*(1-p),1,1,i%5?'#9abccd':'#f2cf8f');
 }
 c.restore();
}
function floor(c,w,h,g,cam,center,r){
 const depth=Math.max(1,h-g);
 fillGradient(c,0,g,w,depth,[[0,'#344352'],[.19,'#1f303f'],[.68,'#121f2c'],[1,'#0c1420']]);
 c.save();c.beginPath();c.rect(0,g,w,depth);c.clip();
 glow(c,center,g,r*1.21,depth*1.36,'#7696a732');
 const step=69;
 for(let i=0;i<5;i++){
  const p=i/5,q=(i+1)/5;
  const y=g+depth*p*p,end=g+depth*q*q;
  const tilt=t=>1+(t-g)/depth*1.24;
  const shift=(cam+i%2*step*.5)%step;
  for(let x=-step-shift;x<w+step;x+=step){
   const edge=t=>center+(x-center)*tilt(t);
   line(c,[[edge(y),y],[edge(end),end]],'#0b141fa8',1);
  }
  box(c,0,y,w,1,'#0d1621');box(c,0,y+1,w,1,'#899aa216');
 }
 for(let i=0;i<32;i++){
  const x=center+Math.sin(i*91)*r*.21;
  box(c,x,g+2+(i*13)%depth,Math.max(2,r*.18*Math.sin(i*5)),1,'#8dafc315');
 }
 box(c,0,g,w,1,'#60717b');c.restore();
}
function gate(c,x,g,w){
 if(!local(x,w,32))return;
 const y=g-224;
 shape(c,[[x-19,g],[x-19,y+15],[x-9,y],[x+9,y],[x+19,y+15],[x+19,g]],'#121922');
 shape(c,[[x-12,g-4],[x-12,y+16],[x-5,y+8],[x+5,y+8],[x+12,y+16],[x+12,g-4]],'#26303b');
 c.save();c.beginPath();c.rect(x-21,y+11,42,213);c.clip();
 for(const dx of [-10,-3,3,10])box(c,x+dx,y+17,2,202,'#1a222b');
 for(const dy of [23,101,194])box(c,x-17,y+dy,34,3,'#303a43');
 box(c,x-21,g-6,42,2,'#384451');c.restore();
}
function sideGate(c,x,g,w,entry){
 if(!local(x,w,91))return;
 const y=g-222,open=entry?.gateOpen??0,lock=entry?.lock??1;
 // This is the left combat boundary itself, in profile: vertical rails and one thick descending slab.
 box(c,x-13,g-1,28,4,'#28323b');box(c,x-11,g-2,23,2,'#69727a');
 const steel=c.createLinearGradient(x-12,0,x+13,0);
 steel.addColorStop(0,'#0b1017');steel.addColorStop(.45,'#26313a');steel.addColorStop(.76,'#181f27');steel.addColorStop(1,'#58636a');
 c.save();c.beginPath();c.rect(x-19,y,38,g-y);c.clip();
 const base=g-Math.round(open*102),top=base-211;
 shape(c,[[x-11,top],[x+11,top],[x+11,base-7],[x+7,base],[x-9,base],[x-13,base-5],[x-13,top+4]],steel);
 line(c,[[x+11,top],[x+11,base-7],[x+7,base]],'#606e77',1.15);
 for(const d of [14,54,94,134,174]){
  box(c,x-14,base-d,27,5,'#141b23');box(c,x-12,base-d,24,1,'#58626c');box(c,x+6,base-d+2,2,2,'#394955');
 }
 box(c,x-12,base-7,22,3,'#434c53');box(c,x-11,base-3,19,1,'#767a7d');
 c.restore();
 // The upper guide is keyed into the ceiling. Its floor path stays clear until the slab falls.
 if(y>13){box(c,x-10,0,21,y,'#19242e');box(c,x-7,0,2,y,'#384550');box(c,x+5,0,2,y,'#101822');}
 box(c,x-19,g-104,3,101,'rgba(67,81,90,.48)');box(c,x+15,g-104,3,101,'rgba(81,98,108,.50)');
 for(let k=0;k<4;k++){const yy=g-13-k*26;box(c,x-19,yy,4,1,'#53616b');box(c,x+15,yy,3,1,'#5b676e');}
 shape(c,[[x-24,y+16],[x-21,y-4],[x-13,y-12],[x+14,y-12],[x+21,y-5],[x+23,y+18],[x+15,y+27],[x-14,y+27]],'#202632');
 line(c,[[x-23,y+17],[x-19,y-5],[x-12,y-11],[x+13,y-11],[x+19,y-4],[x+22,y+17]],'#5b6873',1.6);
 for(const d of [-12,0,12])box(c,x+d-1,y+18,2,3,'#6b7074');
 if(lock>0){
  c.save();c.globalAlpha*=lock;
  box(c,x-16,g-16,31,6,'#2e373e');box(c,x-17,g-17,33,2,'#798189');
  box(c,x+8,g-14,3,2,'#bd7265');c.restore();
 }
 const age=entry?.dustAge??1;
 if(age<0||age>=.48)return;
 const life=1-age/.48;
 c.save();
 for(let i=0;i<8;i++){
  const dir=i%2?1:-1,d=(18+i*9)*age,yy=g-2-age*(8+i%3*7),r=3+age*(18+i%4*8);
  const dust=c.createRadialGradient(x+d*dir,yy,0,x+d*dir,yy,r);
  dust.addColorStop(0,'rgba(165,164,151,'+life*.21+')');dust.addColorStop(1,'rgba(165,164,151,0)');
  c.fillStyle=dust;c.fillRect(x+d*dir-r,yy-r,r*2,r*2);
 }
 c.globalAlpha*=life;
 for(let i=0;i<18;i++){
  const dir=i%2?1:-1,d=dir*(2+age*(16+(i*17)%99));
  const dy=age*(30+i%5*12)-age*age*91;
  box(c,x+d,g-2-Math.max(0,dy),i%5?1:2,1,i%4?'#85878a':'#b9af9a');
 }
 c.restore();
}
function platform(c,x0,x1,y,w){
 if(x1<-38||x0>w+38||x1<=x0)return;
 const span=x1-x0;
 shape(c,[[x0+4,y+7],[x1-4,y+7],[x1-16,y+17],[x0+16,y+17]],'#171e26');
 box(c,x0,y+1,span,8,'#222c36');
 box(c,x0,y,span,2,'#4b5a68');
 for(const x of [x0+7,(x0+x1)*.5,x1-9])box(c,x,y+4,2,2,'#41505e');
}
const chamberLight={
 neutral:[197,218,236],red:[255,147,157],yellow:[255,216,137],blue:[139,207,255]
};
function podiumShadow(c,x,y){
 // Local projected penumbra. Scale a radial gradient instead of filtering the scene.
 c.save();c.translate(x+12,y-29);c.scale(1,1.16);
 const shade=c.createRadialGradient(0,0,16,0,0,77);
 shade.addColorStop(0,'rgba(2,4,8,.84)');shade.addColorStop(.57,'rgba(2,4,8,.59)');
 shade.addColorStop(.80,'rgba(3,5,9,.27)');shade.addColorStop(1,'rgba(3,5,9,0)');
 c.fillStyle=shade;c.fillRect(-77,-77,154,154);c.restore();
}
function podiumBacklight(c,arch,x,y,rgb,active){
 const f=c.createRadialGradient(x-1,y-57,2,x,y-43,61);
 const tint=(a)=>'rgba('+rgb.join(',')+','+a+')';
 f.addColorStop(0,tint(active?.66:.34));f.addColorStop(.36,tint(active?.46:.23));
 f.addColorStop(.7,tint(active?.20:.11));f.addColorStop(1,tint(0));
 shape(c,arch,f);
}
function wallAtmosphere(c,w,h,g){
 const bottom=Math.min(h,Math.max(1,g));
 const veil=c.createLinearGradient(0,0,0,bottom);
 veil.addColorStop(0,'rgba(12,16,23,.30)');
 veil.addColorStop(.41,'rgba(17,21,28,.30)');
 veil.addColorStop(.77,'rgba(27,33,42,.23)');
 veil.addColorStop(1,'rgba(19,25,34,.23)');
 c.fillStyle=veil;c.fillRect(0,0,w,bottom);
}
function drawPodium(c,v,a,s,time,front=false){
 if(!a.podium)return;
 const x=Math.round(a.podium.x/2)-v.cam,y=v.g+Math.round((a.podium.y-a.ground)/2),p=tints[s?.color]??tints.neutral;
 if(!local(x,v.w,85))return;
 const arch=[[x-40,y+1],[x-40,y-65],[x-31,y-83],[x-17,y-93],[x+17,y-93],[x+31,y-83],[x+40,y-65],[x+40,y+1]];
 const shield=s?.mode==='trial',spark=s?.overload??0, dark=!!s?.finale;
 c.save();
 const f=s?.cutscene;if(f?.kind==='entrance'&&f.active)c.globalAlpha*=.17+.83*Math.max(0,Math.min(1,(f.time-2.8)/.70));
 if(!front){
  podiumShadow(c,x,y);
  const roof=Math.min(y-101,12);
  box(c,x-10,roof,20,y-72-roof,'#20252b');
  box(c,x-8,roof,4,y-71-roof,'#504939');
  box(c,x+4,roof,3,y-71-roof,'#47433d');
  for(let yy=roof;yy<y-92;yy+=10)box(c,x-12,yy,24,2,'#343840');
  shape(c,arch,'#151c25');
  if(!dark)podiumBacklight(c,arch,x,y,chamberLight[shield?s?.color:'neutral']??chamberLight.neutral,shield);
  line(c,arch,'#262027',8);line(c,arch,'#785b39',5);line(c,arch,'#a38660',2);
  line(c,[[x-42,y-5],[x-42,y-65],[x-33,y-84],[x-18,y-95],[x+17,y-95],[x+31,y-85]],'#bfaa82',1);
  line(c,[[x+43,y-39],[x+43,y-1],[x+30,y+2]],'#9d754d',1);
  box(c,x-12,y-91,24,4,'#2e302f');box(c,x-9,y-89,18,1,shield?p.bright:dark?'#515154':'#dce6ed');
  box(c,x-6,y-88,12,1,shield?p.bright:dark?'#444447':'#a9beca');
  box(c,x-43,y+2,86,12,'#171c21');box(c,x-44,y,88,3,'#ae926b');box(c,x-36,y+9,72,3,'#776244');
  for(let i=-4;i<=4;i++){box(c,x+i*8-1,y+5,2,2,'#85796a');}
  shape(c,[[x-34,y+13],[x-24,y+23],[x+24,y+23],[x+34,y+13]],'#262930');
  line(c,[[x-26,y+20],[x-15,y+22],[x+16,y+22],[x+26,y+20]],'#7c6c57');
  for(const dir of [-1,1]){
   line(c,[[x+dir*55,y-49],[x+dir*55,y-12],[x+dir*47,y+7],[x+dir*42,y+7]],'#3b3432',6);
   line(c,[[x+dir*55,y-49],[x+dir*55,y-12],[x+dir*47,y+7],[x+dir*42,y+7]],'#7b6b53',2);
   box(c,x+dir*55-3,y-44,6,3,'#877858');
   box(c,x+dir*39-4,y-65,8,4,shield?p.bright:'#746951');
  }
 }else if(shield){
  // Specular marks stay close to the edges so they never veil the mask.
  line(c,arch,p.bright,1);
  shape(c,[[x-35,y-60],[x-26,y-79],[x-17,y-85],[x-9,y-85],[x-25,y-74],[x-35,y-53]],'rgba(244,251,253,.27)');
  line(c,[[x-34,y-61],[x-24,y-79],[x-15,y-85]],'rgba(254,250,235,.82)',1);
  line(c,[[x-34,y-54],[x-29,y-62]],'rgba(227,239,244,.45)',1);
  shape(c,[[x+25,y-22],[x+36,y-34],[x+36,y-27],[x+26,y-14]],'rgba(218,239,247,.20)');
  line(c,[[x+30,y-23],[x+36,y-30]],'rgba(234,250,253,.49)',1);
  for(let i=0;i<5;i++)box(c,x-26+i*12,y-2,3,1,i%2?p.ink:p.bright);
 }
 if(front&&spark>0){
  const t=1-spark;
  for(let i=0;i<18;i++){
   const d=i%2?-1:1,dx=16+i%5*5+(20+i%4*8)*t,dy=-14-i%6*10+(i%3?59*t*t:-27*t),xx=x+d*dx;
   c.globalAlpha=spark*(.62+.37*Math.sin(i+time*28)**2);
   const xx2=xx+d*(3+i%4);
   if(i%3===0)shape(c,[[xx,y+dy],[xx2,y+dy+2],[xx2-d*2,y+dy+9]],p.bright);
   else line(c,[[xx,y+dy],[xx2,y+dy-4]],i%4?'#f9d68e':'#f0f8ff',1);
  }
  for(let i=0;i<7;i++){
   c.fillStyle='rgba(206,218,219,'+(spark*.22)+')';c.beginPath();
   c.ellipse(x+(i%2?1:-1)*(42+8*t),y-65-t*38-(i%4)*7,2+5*t,1+3*t,0,0,2*PI);c.fill();
  }
 }
 c.restore();
}

function drawTrialGuide(c,v,a,s){
 if(s?.mode!=='trial'||s.color!=='yellow'||!s.yellowSweep||!s.nodes.length)return;
 const x=w=>Math.round(w/2)-v.cam,y=v.g-6;
 c.save();c.globalAlpha=.38;
 for(let i=0;i<s.nodes.length;i++){
  const xx=x(s.nodes[i].x);
  line(c,[[xx-10,y],[xx-4,y-2],[xx+4,y-2],[xx+10,y]],'#d9a85c',1);
  if(i>0){const prev=x(s.nodes[i-1].x);c.setLineDash([2,7]);line(c,[[prev+11,y],[xx-11,y]],'#796043',1);c.setLineDash([]);}
 }
 c.restore();
}
// Original Yise-Finale renderer, loaded as a classic script for file:// play.
// Its own sky, hall, clock and floor are generated once, with the film's seeds.
let film, filmLayer, filmFailed=false, lastFrame;
function loadFilm(){
 if(typeof document==='undefined'||!document.currentScript)return;
 const script=document.createElement('script');
 script.src=new URL('assets/yise-boss-background.js',document.currentScript.src).href;
 script.onload=()=>{
  try{film=globalThis.YiseBossBackground.create();}
  catch(error){console.warn('Sanctum fallback: film initialization failed',error);}
 };
 script.onerror=()=>console.warn('Sanctum fallback: film script unavailable');
 document.head.append(script);
}
loadFilm();

function attachFilmLayer(scene){
 const layer=document.createElement('canvas');
 layer.id='sanctum-film';
 layer.setAttribute('aria-hidden','true');
 layer.style.cssText='pointer-events:none;image-rendering:auto;transform:translate(-50%,-50%) scale(var(--counter-scale,1))';
 scene.before(layer);
 // setScene toggles this control on every street / sanctum transition.
 const exit=document.getElementById('practice-exit-boss');
 if(exit){
  const observer=new MutationObserver(()=>{
   if(!exit.classList.contains('hidden'))return;
   layer.remove();observer.disconnect();filmLayer=null;lastFrame=null;
  });
  observer.observe(exit,{attributes:true,attributeFilter:['class']});
 }
 return layer.getContext('2d');
}
function drawFilm(ctx,{w,h,g,cam},seconds){
 if(!film||filmFailed)return false;
 const scene=ctx.canvas;
 if(scene?.id!=='scene'||!scene.parentElement)return false;
 try{
  // Keep the 1280 x 720 artwork at film resolution. Crop the sides or top
  // instead of stretching the clock to the aspect ratio of the pixel canvas.
  const {width,height}=globalThis.YiseBossBackground;
  const scale=Math.max(w/width,h/height);
  const fw=Math.round(w/scale),fh=Math.round(h/scale);
  const camera=616+cam*.5/scale;
  // The original floor starts at 560+35*(zoom-1). On portrait screens,
  // fit the suspended crystal while keeping all 354 floor units in reach.
  const ground=height/2+(g-h/2)/scale;
  const zoom=w<h?Math.max((height-ground+2)/354,Math.min(1.13,(ground-140)/405)):1.13;
  const offsetY=ground-(560+35*(zoom-1));
  const bg=filmLayer??(filmLayer=attachFilmLayer(scene)),layer=bg.canvas;
  if(layer.width!==fw||layer.height!==fh){
   layer.width=fw;layer.height=fh;lastFrame=null;
  }
  if(layer.style.width!==scene.style.width)layer.style.width=scene.style.width;
  if(layer.style.height!==scene.style.height)layer.style.height=scene.style.height;
  if(layer.style.transformOrigin!==scene.style.transformOrigin)layer.style.transformOrigin=scene.style.transformOrigin;
  const {a,b,c,d,e,f}=ctx.getTransform();
  if(!lastFrame||lastFrame.seconds!==seconds||lastFrame.camera!==camera||lastFrame.offsetY!==offsetY||lastFrame.zoom!==zoom||
     a!==lastFrame.a||b!==lastFrame.b||c!==lastFrame.c||d!==lastFrame.d||e!==lastFrame.e||f!==lastFrame.f){
   // Share only the current impact shake. The wheel and entrance lens already
   // apply once to both siblings on their common parent.
   bg.resetTransform();
   bg.fillStyle='#060922';bg.fillRect(0,0,fw,fh);
   bg.setTransform(a,b,c,d,e/scale,f/scale);
   bg.translate((fw-width)/2,(fh-height)/2);
   film.draw(bg,seconds,{cam:camera,zoom,offsetY});
   lastFrame={seconds,camera,offsetY,zoom,a,b,c,d,e,f};
  }
  ctx.clearRect(0,0,w,h);
  return true;
 }catch(error){
  filmFailed=true;
  filmLayer?.canvas.remove();
  console.warn('Sanctum fallback: film unavailable',error);
  return false;
 }
}
function draw(ctx,view,arena,time=0,_bossColor,encounter,entry){
 if(!view||!arena)return;
 const {w,h,g,cam}=view;
 if(![w,h,g,cam].every(Number.isFinite)||w<=0||h<=0)return;
 time=Number(time)||0;
 const blue=encounter?.color==='blue'&&['ascent','trial'].includes(encounter.mode);
 const length=arena.length??(arena.playerMaxX??2400);
 const clip=encounter?.cutscene,snake=clip?.kind==='snake'&&clip.active;
 const gearTime=time*(blue?2.25:1)+(encounter?.cinemaRotor??0);
 const x=worldX=>Math.round(worldX/2)-cam;
 const y=worldY=>g+Math.round((worldY-(arena.ground??550))/2);
 ctx.save();
 if(!drawFilm(ctx,view,time)){
  const shift=length/4-cam-w/2;
  const r=Math.max(56,Math.round(Math.min(h*.455,w*.37,g*.65)));
  const center=Math.round(w/2+shift*.35),cy=Math.round(Math.min(g-r+4,h*.29));
  arcade(ctx,w,g,r,shift);
  const finale=encounter?.finale,off=finale?(encounter.mode==='finalIntro'?Math.min(1,(finale.introProgress??0)*2.6):1):0;
  const rotor=gearTime*(1-off);
  glow(ctx,center,cy,r*1.26,r*1.12,'rgba(135,170,195,'+(.14+.028*Math.sin(time*.76))+')');
  dial(ctx,center,cy,r,rotor,off);
  if(snake&&clip.time>=clip.cue){
   const p=Math.min(1,(clip.time-clip.cue)/.25)*Math.min(1,(clip.duration-clip.time)/.34);
   ctx.save();ctx.globalAlpha=.50*p;
   ['#96424b','#9c8150','#4a739e'].forEach((color,i)=>{
    const angle=gearTime*.04+i*2*PI/3;
    band(ctx,center,cy,r*.51,r*.51,color,2,angle,angle+.95);
   });
   ctx.restore();
  }
  if(blue){
   const k=encounter.mode==='ascent'?Math.min(1,encounter.time/GameConfig.bossEncounter.blueRiseTime):1;
   ctx.save();ctx.globalAlpha=.12+.53*k;
   band(ctx,center,cy,r*.705,r*.705,'#345e9c',2,-PI/2,-PI/2+2*PI*k);
   band(ctx,center,cy,r*.51,r*.51,'#456ba6',1,-PI/2,-PI/2+2*PI*k);
   ctx.restore();
  }
  gallery(ctx,w,g,r,shift,time);
  wallAtmosphere(ctx,w,h,g);
  floor(ctx,w,h,g,cam,center,r);
 }
 if(entry?.entryLight>.005){
  const at=x(entry.gateX)+34,light=ctx.createRadialGradient(at,g-42,5,at,g-42,211);
  light.addColorStop(0,'rgba(159,187,199,'+(entry.entryLight*.13)+')');
  light.addColorStop(1,'rgba(159,187,199,0)');
  ctx.fillStyle=light;ctx.fillRect(at-211,g-253,422,344);
 }
 const gates=arena.gates??[arena.playerMinX??0,arena.playerMaxX??length];
 for(let i=0;i<gates.length;i++){
  const X=typeof gates[i]==='number'?gates[i]:gates[i]?.x;
  if(Number.isFinite(X)){if(i===0)sideGate(ctx,x(X),g,w,entry);else gate(ctx,x(X),g,w);}
 }
 for(const ledge of arena.platforms??[]){
  if([ledge.left,ledge.right,ledge.y].every(Number.isFinite))platform(ctx,x(ledge.left),x(ledge.right),y(ledge.y),w);
 }
 drawPodium(ctx,view,arena,encounter,time);
 drawTrialGuide(ctx,view,arena,encounter);
 ctx.restore();
}



function inkTrack(c,x,y,ex,ey,key,w,q,remaining,time){
 globalThis.PrismCombatFX.warning(c,x,y,ex,ey,key,w,q,remaining,time);
}
function prismColumn(c,l,r,top,bottom,warning,q,remaining,time){
 const mid=(l+r)/2,w=r-l,height=bottom-top;
 if(!(w>0&&height>0))return;
 c.save();
 if(warning){
  // Condensation occupies the attack's full width; the bright vein is the timing cue.
  const mist=c.createLinearGradient(l,0,r,0);
  mist.addColorStop(0,'rgba(58,152,222,.03)');mist.addColorStop(.20,'rgba(77,173,242,'+(.13+.17*q)+')');
  mist.addColorStop(.5,'rgba(112,195,249,'+(.17+.16*q)+')');mist.addColorStop(.8,'rgba(77,173,242,'+(.13+.17*q)+')');
  mist.addColorStop(1,'rgba(58,152,222,.03)');c.fillStyle=mist;c.fillRect(l,top,w,height);
  c.beginPath();c.rect(l,top,w,height);c.clip();
  globalThis.PrismCombatFX.warning(c,mid,top,mid,bottom,'blue',Math.min(10,w*.4),q,remaining,time);
  for(let i=0;i<7;i++){
   const u=(time*(.47+i*.015)+i*.143)%1,xx=l+w*(.13+(i%5)*.18),yy=top+u*height;
   c.fillStyle=i%3===0?'rgba(181,232,252,.61)':'rgba(112,197,238,.39)';
   c.fillRect(xx,yy,.8,Math.min(height,2+i%4));
  }
 }else{
  // Fill the collision envelope with an opaque white core and blue shoulders.
  const glass=c.createLinearGradient(l,0,r,0);
  for(const [at,tone] of [[0,'#66b4f1'],[.13,'#9edbff'],[.32,'#d2edff'],[.40,'#fff'],[.60,'#fff'],[.68,'#d2edff'],[.87,'#9edbff'],[1,'#66b4f1']])glass.addColorStop(at,tone);
  c.fillStyle=glass;c.fillRect(l,top,w,height);
  c.beginPath();c.rect(l,top,w,height);c.clip();
  c.globalCompositeOperation='lighter';
  c.fillStyle='rgba(97,154,203,.19)';
  for(let i=0;i<7;i++){
   const u=((time*146+i*53)%211+211)%211,y=top+u/211*height;
   c.fillRect(l+w*(i%2?.14:.77),y,Math.max(1,w*.055),Math.min(height,2+i%4));
  }
  c.globalCompositeOperation='source-over';
  c.fillStyle='rgba(241,250,255,.82)';
  c.fillRect(l,top,w,1);c.fillRect(l,bottom-1,w,1);
 }
 c.restore();
}

function amberStrike(c,l,r,x,bottom,warning,q,remaining,time){
 const span=r-l,hot=remaining<=.15,amber='255,177,65';
 if(!(span>0&&bottom>0))return;
 const tint=(a)=>'rgba('+amber+','+a+')',fx=globalThis.PrismCombatFX;
 c.save();c.beginPath();c.rect(l,0,span,bottom+2);c.clip();
 // Light pools on the stone along the exact full hazard interval; the arena outside stays dark.
 const haze=c.createLinearGradient(0,0,0,bottom);
 haze.addColorStop(0,tint(warning?.012:.06));haze.addColorStop(.55,tint(warning?.025+.025*q:.11*(1-q)));
 haze.addColorStop(.91,tint(warning?.075+.09*q:.18*(1-q)));haze.addColorStop(1,tint(warning?.24+.21*q:.29*(1-q)));
 c.fillStyle=haze;c.fillRect(l,0,span,bottom);
 const seam=[[l,bottom-1]];
 for(let i=1;i<23;i++)seam.push([l+span*i/23,bottom-1-(i*13%7)*.64]);
 seam.push([r,bottom-1]);
 if(warning){
  line(c,seam,tint(.37+.43*q),1.2);
  fx.groundMark(c,x,bottom-3,span*.485,'yellow',q,remaining,time);
  for(const side of [-1,1]){
   const edge=side<0?l:r;
   shape(c,[[edge,bottom],[edge-side*3,bottom-10-q*5],[edge-side*7,bottom-4],[edge-side*15,bottom]],hot?'#ffecca':'#d79b4e');
  }
  for(let i=0;i<5;i++){
   const xx=l+span*(i+1)/6,yy=bottom*(.50+(i%3)*.115);
   fx.warning(c,xx+(i%2?10:-8),yy,xx,bottom-4,'yellow',6,q,remaining,time+i*.43);
  }
 }else{
  const f=1-q;
  for(let j=0;j<5;j++){
   const u=(j+.5)/5,xx=l+span*u,k=span*(j===2?.095:.045),pts=[[xx+k,0]];
   for(let i=1;i<7;i++)pts.push([xx+Math.sin(i*2.5+j*2.17)*k,bottom*i/7]);
   pts.push([xx,bottom-2]);fx.beam(c,pts,'yellow',j===2?34:15,time, f*(j===2?1:.61));
   const fork=pts[2+j%3];
   fx.beam(c,[fork,[fork[0]+(j%2?-1:1)*k*.9,fork[1]+bottom*.10],[fork[0]+(j%2?-1:1)*k*1.35,fork[1]+bottom*.15]],'yellow',7,time,f*.63);
  }
  fx.groundBurst(c,x,bottom-1,span*.5,'yellow',q,time);
  c.globalAlpha=f*.75;line(c,seam,'#ffe5ac',1.2);
 }
 c.restore();
}

function sixSuitFX(c,b,xOf,yOf,time,left,right,a){
 if(!b?.beat)return false;
 const fx=globalThis.PrismCombatFX,k=b.progress,g=yOf(a.ground),remain=Math.max(0,b.duration-b.age),side=b.dir??1;
 const x=xOf(b.x??b.fromX??b.landX??0),y=yOf(b.y??a.ground-53),land=xOf(b.landX??b.x??0);
 const lineTo=(x,y,xx,yy,key,w=6,q=k,t=remain)=>fx.warning(c,x,y,xx,yy,key,w,q,t,time);
 c.save();
 switch(b.beat){
 // The warden draws these attacks and their blade trails from the same
 // marks as ground collision. Leave independent arena hazards below intact.
 case 'brace':case 'brace-heavy':case 'chase':case 'tell-fast':case 'drag':case 'spin-tell':
 case 'cut-one':case 'cut-two':case 'cut-final':case 'cut-fast':case 'cut-slow':case 'spin-hit':
  break;
 case 'rest':
  if(!b.interrupted&&!b.dropped&&['cut-final','cut-fast','spin-hit'].includes(b.fromVisualBeat)&&k<.48){
   const d=b.fromVisualBeat==='spin-hit'?0:side;
   fx.inkScuff(c,land+d*b.reach*.37,g-1,b.reach*.5,'red',.44+k*1.15,d);
  }
  break;
 case 'laser-tell':{
  const lo=xOf(b.rayFrom),hi=xOf(b.rayTo),bottom=yOf(b.endY);
  c.save();c.globalAlpha=.34;
  const wash=c.createLinearGradient(0,y,0,bottom);wash.addColorStop(0,'rgba(65,159,242,0)');wash.addColorStop(1,'rgba(65,159,242,.42)');
  shape(c,[[x,y],[lo,bottom],[hi,bottom]],wash);
  lineTo(x,y,hi,bottom,'blue',3,k,.3);lineTo(lo,bottom,hi,bottom,'blue',3,k,.3);c.restore();
  lineTo(x,y,lo,bottom,'blue',4,k,remain);
  break;}
 case 'laser-fire':
  fx.beam(c,[[x,y],[xOf(b.endX),yOf(b.endY)]],'blue',14,time,1-k*.13);
  break;
 case 'coil-jump':
  fx.groundMark(c,land,yOf(b.landY)-1,24,'yellow',k,remain,time);
  break;
 case 'fan-tell':
  for(const r of b.rays??[])lineTo(x,y,xOf(r.x),yOf(r.y),b.wave?'white':'blue',4);
  break;
 case 'drop-tell':case 'drop':
  fx.groundMark(c,land,g-1,b.reach*.5,'yellow',b.beat==='drop'?1:k,b.beat==='drop'?0:remain,time);
  break;
 case 'impact':
  fx.groundBurst(c,x,g-1,b.reach*.53,'yellow',k,time);
  break;
 case 'trap':{
  for(const s of b.columns??[]){
   const rest=s.at-b.age,px=xOf(s.x),r=s.width*.25;
   if(rest>0&&rest<=.85){
    fx.groundMark(c,px,g-1,r,'yellow',1-rest/.85,rest,time);
   }else if(rest<=0&&rest>=-.24){
    const alpha=rest>=-.18?1:1-(Math.abs(rest)-.18)/.06,top=g-107;
    c.save();c.globalAlpha*=alpha;
    const grad=c.createLinearGradient(px-r,0,px+r,0);
    grad.addColorStop(0,'rgba(234,129,60,.20)');grad.addColorStop(.26,'rgba(247,160,67,.67)');grad.addColorStop(.50,'#ffeead');grad.addColorStop(.76,'rgba(255,164,78,.66)');grad.addColorStop(1,'rgba(246,136,61,.22)');
    shape(c,[[px-r,g],[px-r,top],[px+r,top],[px+r,g]],grad);
    fx.beam(c,[[px,g],[px,top]],'yellow',r*.75,time);
    fx.groundBurst(c,px,g-1,r*1.3,'yellow',Math.abs(rest)/.24,time);c.restore();
   }
  }
  if(b.trapAim&&b.age<.86)lineTo(x,g-8,xOf(b.endX),g-8,'red',5,(b.age-.58)/.28,.86-b.age);
  if(b.trapAim&&b.age>=1.06&&b.age<=1.30){
   const f=Math.min(1,(b.age-.86)/.26);
   const px=xOf(b.fromX+(b.landX-b.fromX)*f*f*(3-2*f)),r=b.reach*.5;
   fx.beam(c,[[px-side*7,g-21],[px+side*r*.28,g-39],[px+side*r*.64,g-37],[px+side*r,g-17]],'red',13,time,1-.57*k);
  }
  break;}
 }
 c.restore();return true;
}
function phaseOneGroundFX(c,action,xOf,yOf,time,left,right,arena){
 if(!action||!['pressure-sweep','ward-cut','platform-hop','platform-blade'].includes(action.kind))return false;
 const fx=globalThis.PrismCombatFX,k=Number(action.progress)||0,remaining=action.duration*(1-k);
 const dir=action.dir??1, x=xOf(action.x),y=yOf(action.y),endX=xOf(action.endX),endY=yOf(action.endY);
 const at=Number.isFinite(action.landX)?xOf(action.landX):x,g=yOf(arena.ground),white=remaining<=.15;
 const key=action.index===1?'white':'red';
 c.save();
 if(action.kind==='pressure-sweep'){
  const r=(action.reach??115)/2;
  if(action.stage==='warning'){
   fx.groundMark(c,x,g-1,r,'red',k,remaining,time);
   fx.warning(c,Math.max(left,x-r),g-3,Math.min(right,x+r),g-3,'red',7,k,remaining,time);
   const rightTip=Math.min(right,x+r),leftTip=Math.max(left,x-r),tone=white?'#fff':'rgba(255,116,138,.79)';
   for(const [px,side] of [[leftTip,-1],[rightTip,1]])line(c,[[px-side*6,g-9],[px,g-3],[px-side*6,g+1]],tone,1.3);
  }else if(action.stage==='active'){
   const stretch=r*(.66+.34*Math.sqrt(k)),alpha=1-k*.77;
   for(const sign of [-1,1]){
    c.save();c.translate(x,g-2);c.scale(sign,1);c.globalAlpha*=alpha;
    const tail=c.createLinearGradient(0,0,stretch,0);
    tail.addColorStop(0,'rgba(92,16,30,0)');tail.addColorStop(.53,'rgba(162,33,58,.41)');tail.addColorStop(1,'rgba(255,92,120,.82)');
    c.fillStyle=tail;c.beginPath();c.moveTo(0,-5);c.quadraticCurveTo(stretch*.65,-8,stretch*.84,-23);
    c.quadraticCurveTo(stretch,-16,stretch,0);c.quadraticCurveTo(stretch*.65,3,0,-5);c.fill();
    fx.beam(c,[[stretch*.28,-5],[stretch*.61,-11],[stretch*.84,-22],[stretch*.95,-13],[stretch,0]],'red',13,time);
    for(let i=0;i<4;i++){
     const dx=stretch*(.42+i*.16),yy=-Math.sin(k*Math.PI)*(5+i%3*6);
     shape(c,[[dx-2,yy],[dx,yy-1.8],[dx+1,yy+1]],i%2?'#aa5364':'#dfbbbf');
    }
    c.restore();
   }
  }
 }else if(action.kind==='ward-cut'){
  if(action.stage==='warning'){
   fx.warning(c,x,y,endX,endY,'red',10,k,remaining,time);
   const tone=white?'#fff':'rgba(255,116,138,.84)';
   for(let i=1;i<=3;i++){
    const q=(i/4+k*.14)%1,xx=x+(endX-x)*q,yy=y+(endY-y)*q;
    line(c,[[xx-dir*4,yy-4],[xx+dir*2,yy],[xx-dir*4,yy+4]],tone,1);
   }
   fx.groundMark(c,at,g-1,17,'red',k,remaining,time);
  }else if(action.stage==='active'){
   const x0=Number.isFinite(action.fromX)?xOf(action.fromX):x;
   const core=x0+(at-x0)*k*k*(3-2*k),r=(action.reach??133)/2;
   fx.beam(c,[[core-dir*8,g-12],[core+dir*r*.25,g-35],[core+dir*r*.63,g-33],[core+dir*r,g-12]],'red',16,time,1-k*.6);
  }
 }else if(action.kind==='platform-hop'){
  const py=yOf(action.landY??action.platformY??action.endY??action.y);
  if(Number.isFinite(py)&&(action.stage==='warning'||action.stage==='active')){
   c.globalAlpha*=action.stage==='warning'?.64:.47;
   fx.groundMark(c,at,py-1,20,'white',k,.3,time);
   line(c,[[at-5,py-17],[at,py-22],[at+5,py-17]],'rgba(215,218,224,.76)',1);
  }
 }else if(action.kind==='platform-blade'&&[x,y,endX,endY].every(Number.isFinite)){
  if(action.stage==='warning'){
   fx.warning(c,x,y,endX,endY,key,13,k,remaining,time);
   const r=4.5+k*3.5,tone=white?'#fff':key==='red'?'#ffd3d6':'#d3d7df';
   line(c,[[x-r,y],[x,y-r],[x+r,y],[x,y+r],[x-r,y]],tone,1.1);
   const dot=Math.max(4,12-k*7);c.fillStyle=tone;c.fillRect(x-.5,y-dot,1,dot*2);
  }else if(action.stage==='active'&&k<.35){
   const end=.12+k*.33;
   fx.beam(c,[[x,y],[x+(endX-x)*end,y+(endY-y)*end]],key,15,time,1-k/.36);
  }
 }
 c.restore();return true;
}
function drawHazards(c,view,arena,encounter,time=0){
 if(!encounter||!arena)return;
 const {w,h,g,cam}=view;
 const xOf=x=>Math.round(x/2)-cam,yOf=y=>g+(y-(arena.ground??550))/2;
 const gx=(arena.gates??[arena.playerMinX??0,arena.playerMaxX??arena.length]).map(v=>typeof v==='number'?v:v?.x).filter(Number.isFinite);
 const left=gx.length?Math.max(0,xOf(Math.min(...gx))):0;
 const right=gx.length?Math.min(w,xOf(Math.max(...gx))):w;
 if(right<=left)return;
 time=Number(time)||0;
 c.save();c.beginPath();c.rect(left,0,right-left,h);c.clip();
 const cfg=GameConfig.bossEncounter;
 const blue=encounter.color==='blue',moving=encounter.mode==='ascent';
 const warming=blue&&encounter.mode==='trial'&&!encounter.floorBeamActive;
 if(moving||warming){
  const duration=moving?(blue?cfg.blueRiseTime:cfg.riseTime):cfg.blueWarning;
  const p=Math.max(0,Math.min(1,encounter.time/duration));
  const px=xOf(arena.podium.x),py=yOf(arena.podium.y)-43;
  const inks={red:'#f77479',yellow:'#f8cb76',blue:'#84d6ff'},ink=inks[encounter.color]??inks.blue;
  c.save();c.globalAlpha=moving?.17+.62*p:(1-p)*.65;
  band(c,px,py,31+7*(1-p),55+9*(1-p),ink,1,-PI/2,-PI/2+PI*2*p);
  band(c,px,py,36,59,ink,1,PI*.16,PI*.68);
  if(blue&&encounter.cutscene?.kind!=='blue'){
   // A blue wave charges the whole chamber before any damaging hazard exists.
   const alpha=moving?.12*p:.18*(1-.55*p),yy=h*(.90-.77*p);
   const wash=c.createLinearGradient(0,yy-28,0,yy+28);
   wash.addColorStop(0,'rgba(69,141,231,0)');wash.addColorStop(.48,'rgba(102,184,255,'+alpha+')');wash.addColorStop(1,'rgba(69,141,231,0)');
   c.globalAlpha=1;c.fillStyle=wash;c.fillRect(left,yy-28,right-left,56);
   c.globalAlpha=.25*(1-.55*p);line(c,[[left,yy],[right,yy]],ink,1);
  }
  c.restore();
 }
 const story=encounter.cutscene;
 if(story?.kind==='blue'&&story.active&&story.time>=story.cue){
  const wait=story.duration>=5?.36:0,span=story.duration>=5?1.74:.76;
  const p=Math.max(0,Math.min(1,(story.time-story.cue-wait)/span)),xx=right-(right-left)*p;
  const alpha=.33*Math.sin(PI*p)**.65;
  if(alpha>.002){
   const wash=c.createLinearGradient(xx-50,0,xx+122,0);
   wash.addColorStop(0,'rgba(60,123,245,0)');wash.addColorStop(.28,'rgba(112,185,255,'+alpha+')');wash.addColorStop(1,'rgba(49,101,230,0)');
   c.fillStyle=wash;c.fillRect(xx-50,0,172,h);
   c.save();c.globalAlpha=alpha;line(c,[[xx-5,0],[xx+10,h]],'#9cdcff',1.15);
   c.globalAlpha=alpha*.35;line(c,[[xx+24,0],[xx+35,h]],'#8fc7ff',2.2);c.restore();
  }
 }
 if(blue&&encounter.mode==='trial'&&Number.isFinite(encounter.floorBeamY)){
  const top=yOf(encounter.floorBeamY),bottom=yOf(arena.ground),charge=encounter.floorBeamCharge??0;
  // Turn the same prism profile sideways for a continuous floor beam.
  c.save();c.translate(right,top);c.rotate(PI/2);
  prismColumn(c,0,bottom-top,0,right-left,!encounter.floorBeamActive,charge,cfg.blueWarning*(1-charge),time*.7);
  c.restore();
 }
 const fx=globalThis.PrismCombatFX,action=encounter.pair??encounter.rhythm;
 const drawn=sixSuitFX(c,action,xOf,yOf,time,left,right,arena)||phaseOneGroundFX(c,action,xOf,yOf,time,left,right,arena);
 if(!drawn&&action?.stage==='warning'){
  const k=action.progress,remaining=action.duration*(1-k),kind=action.kind,gold='#ffe6a1',ice='#82e3ff',red='#ff7791';
  const sx=xOf(action.x),sy=yOf(action.y),ex=xOf(action.endX),ey=yOf(action.endY);
  const y=yOf(arena.ground),f=action.dir??Math.sign(ex-sx);
  const tint=kind==='high-blade'||kind==='retreat-fan'||kind==='razor-wave'?ice:kind==='high-floor'||kind==='leap-crush'?gold:red;
  c.save();
  if(kind==='leap-crush'){
   c.globalAlpha=.83;
   const cx=xOf(action.landX),r=35;
   globalThis.PrismCombatFX.groundMark(c,cx,y-1,r,'yellow',k,remaining,time);
   line(c,[[cx-6,y-38],[cx,y-26],[cx+6,y-38]],tint,2);
   const hurt=165+135*k;
   inkTrack(c,Math.max(left,cx-hurt),y-4,Math.min(right,cx+hurt),y-4,'yellow',6,k,remaining,time);
  }else{
   inkTrack(c,sx,sy,ex,ey,tint===ice?'blue':tint===gold?'yellow':'red',kind==='heavy-cut'?15:8,k,remaining,time);
   c.globalAlpha=.72+k*.22;
   if(kind==='high-floor'||kind==='heavy-cut'||kind==='dash-cut'){
    const n=Math.min(8,Math.max(1,Math.round(Math.abs(ex-sx)/51)));
    for(let i=1;i<=n;i++){
     const x=sx+(ex-sx)*i/(n+1);
     line(c,[[x-f*4,sy-4],[x+f*3,sy],[x-f*4,sy+4]],tint,1);
    }
   }else if(kind==='retreat-fan'){
    const d=Math.min(170,Math.hypot(ex-sx,ey-sy));
    const angle=Math.atan2(ey-sy,ex-sx);c.globalAlpha=.4+k*.3;
    for(const extra of [-.19,.19])inkTrack(c,sx,sy,sx+Math.cos(angle+extra)*d,sy+Math.sin(angle+extra)*d,'blue',5,k,remaining,time);
   }
  }
  c.restore();
 }
 if(action?.stage==='active'&&(action.kind==='dash-cut'||action.kind==='heavy-cut')){
  const q=action.progress,dir=action.dir,dash=action.kind==='dash-cut';
  const first=Number.isFinite(action.reach),blend=first?q*q*(3-2*q):1-(1-q)**2;
  const ox=xOf(dash||first?action.fromX+(action.landX-action.fromX)*blend:action.landX);
  const oy=yOf(arena.ground),r=first?action.reach/2:dash?46:83,fade=1-.62*q;
  fx.beam(c,[[ox-dir*7,oy-12],[ox+dir*r*.23,oy-30],[ox+dir*r*.64,oy-35],[ox+dir*r*.88,oy-26],[ox+dir*r,oy-14]],'red',dash?13:19,time,fade);
 }
 if(action?.kind==='leap-crush'&&action.stage==='active'){
  const x=xOf(action.landX),y=yOf(arena.ground),q=action.progress,fade=1-q;
  fx.beam(c,[[x-46,y],[x-29,y-9],[x-14,y-5],[x,y-19],[x+15,y-7],[x+31,y-11],[x+47,y]],'yellow',15,time,fade);
  fx.groundMark(c,x,y,35+q*12,'yellow',0,.5,time);
 }
 const shot=encounter.command;
 if(shot?.kind==='red'){
  const x=xOf(shot.x),half=shot.half/2,bottom=yOf(arena.ground);
  if(shot.stage==='warning')fx.groundMark(c,x,bottom-2,half,'red',shot.progress,shot.at-encounter.time,time);
  else fx.groundBurst(c,x,bottom-1,half,'red',1-Math.max(0,(shot.end-encounter.time)/cfg.command.red.recovery),time);
 }

 if(encounter.yellowSweep){
  const active=encounter.yellowSweep.active;
  for(const bolt of [...active.filter(k=>k.warning),...active.filter(k=>!k.warning)]){
   const l=xOf(bolt.l),r=xOf(bolt.r);
   if(r<left||l>right)continue;
   amberStrike(c,l,r,xOf(bolt.x),yOf(arena.ground),bolt.warning,bolt.progress,cfg.command.yellow.warning*(1-bolt.progress),time);
  }
 }
 for(const hazard of encounter.hazards??[]){
  if(!Number.isFinite(hazard.x)||!Number.isFinite(hazard.width))continue;
  if(hazard.kind!=='sweep'&&hazard.kind!=='pillar')continue;
  const x=xOf(hazard.x),half=Math.max(2,hazard.width/4),l=x-half,r=x+half;
  if(r<left-3||l>right+3)continue;
  const sweep=hazard.kind==='sweep',warning=Number(hazard.telegraph)>0;
  const remaining=Number(hazard.telegraph)||0,q=1-remaining/Math.max(.001,hazard.warningTime??remaining);
  const segments=sweep||!Number.isFinite(hazard.gapY)||!(hazard.gapHeight>0)?
   [[0,h]]:[[0,yOf(hazard.gapY-hazard.gapHeight*.5)],[yOf(hazard.gapY+hazard.gapHeight*.5),h]];
  for(const [a,b] of segments){
   const top=Math.max(0,a),bottom=Math.min(h,b);
   if(top>=bottom)continue;
   prismColumn(c,l,r,top,bottom,warning,q,remaining,time);
  }
 }
 c.restore();
}
globalThis.SanctumArt=Object.freeze({draw,drawHazards,drawPodium});
})();

