/* Native pixel artwork. All scenery and characters share one integer grid. */
(() => {
'use strict';
const C={ink:'#171717',deep:'#262626',dark:'#3b3b3b',mid:'#5a5a5a',stone:'#8c8c8c',light:'#bbbbbb',white:'#dedede',sky:'#bbbbbb',red:'#ac3b50',pink:'#d35a63'};
const gateLight=Object.fromEntries(Object.entries(GameConfig.scene.lighting.gate).map(([key,n])=>[key,`rgb(${n},${n},${n})`]));
let ctx;
const GROUND=GameConfig.world.ground;
function loadHeroSheet(source,rows,heightRatio=.67){
const sheet={image:new Image(),source,ready:false,frames:[],unit:1,tints:{}};
sheet.image.onload=()=>{
 const measured=globalThis.HeroAtlasMetrics?.[source];if(measured){sheet.frames=measured.frames;sheet.unit=measured.unit;sheet.ready=true;return;}
 const image=sheet.image,cw=image.naturalWidth/4,ch=image.naturalHeight/rows;
 sheet.unit=47/(ch*heightRatio);let baseline=ch*.88;
 for(let i=0;i<rows*4;i++)sheet.frames.push({x:Math.floor(i%4*cw),y:Math.floor(Math.floor(i/4)*ch),w:Math.floor(cw),h:Math.floor(ch),dx:-Math.round(cw*.55*sheet.unit),dy:-Math.round(baseline*sheet.unit)});
 try{const c=document.createElement('canvas');c.width=image.naturalWidth;c.height=image.naturalHeight;const a=c.getContext('2d');a.drawImage(image,0,0);const data=a.getImageData(0,0,c.width,c.height).data,boxes=[];
 for(let i=0;i<rows*4;i++){const ox=Math.floor(i%4*cw),oy=Math.floor(Math.floor(i/4)*ch),fw=Math.floor((i%4+1)*cw)-ox,fh=Math.floor((Math.floor(i/4)+1)*ch)-oy;let l=fw,r=0,t=fh,b=0;for(let y=0;y<fh;y++)for(let x=0;x<fw;x++)if(data[((oy+y)*c.width+ox+x)*4+3]>170){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);}if(r<=l||b<=t)throw new Error('Empty hero frame');boxes.push({l,r,t,b,ox,oy});}
 sheet.unit=47/Math.max(...boxes.slice(0,4).map(b=>b.b-b.t+1));baseline=Math.max(...boxes.map(b=>b.b));sheet.frames=boxes.map(b=>({x:b.ox+b.l,y:b.oy+b.t,w:b.r-b.l+1,h:b.b-b.t+1,dx:Math.round((b.l-cw*.55)*sheet.unit),dy:Math.round((b.t-baseline-1)*sheet.unit)}));
 }catch(e){/* Uniform source grid also works with restricted local-file pixel reads. */}
 sheet.ready=true;
};
sheet.image.src=source;return sheet;
}
const heroSheet=loadHeroSheet('assets/hero-pixel-assassin-v1.png',3),idleSheet=loadHeroSheet('assets/hero-idle-hidden-v4.png',1,.74);
const jumpSheet=loadHeroSheet('assets/hero-jump-v1.png',3);
const combatSheet=loadHeroSheet('assets/hero-red-combat-v1.png',4,.70);
// Coordinates in a 900px-wide reference of the combat atlas. The first two
// points mark the blade root and tip; the polygon removes the painted blade.
const inkSockets=[
 [84,83,25,63,[14,56,49,48,94,74,81,98,32,82]],
 [371,135,442,133,[381,114,449,120,456,138,429,154,362,151,357,141]],
 [606,127,673,128,[604,111,673,112,686,130,670,144,603,140]],
 [800,151,858,188,[805,134,853,163,868,194,846,198,790,157]],
 [99,368,28,406,[100,354,108,375,55,416,21,416,18,393]],
 [377,325,428,278,[368,318,416,276,439,270,432,295,386,337]],
 [592,293,640,245,[582,289,610,245,647,238,649,254,601,303]],
 [806,362,870,395,[811,345,863,374,881,402,858,407,799,371]],
 [143,510,159,452,[133,504,144,450,172,444,172,474,152,517]],
 [338,483,275,455,[335,493,292,480,266,457,270,447,307,446,346,476]],
 [583,593,640,631,[591,576,634,606,652,633,629,642,575,600]],
 [803,608,870,633,[811,594,862,608,880,636,852,644,796,617]],
 [96,736,42,690,[87,745,47,715,30,689,46,676,70,682,109,731]],
 [325,699,247,682,[317,713,252,703,235,685,253,669,294,673,334,692]],
 [585,807,661,842,[593,790,651,819,672,849,639,854,576,816]],
 [801,821,871,845,[808,804,856,817,881,851,845,857,796,830]]
];
function unarmedCombatAtlas(sheet){
 if(sheet.unarmed)return sheet.unarmed;
 const c=document.createElement('canvas');c.width=sheet.image.naturalWidth;c.height=sheet.image.naturalHeight;c.source=sheet.source;
 const a=c.getContext('2d');a.drawImage(sheet.image,0,0);a.globalCompositeOperation='destination-out';
 a.scale(c.width/900,c.width/900);
 for(const [,,,,mask] of inkSockets){a.beginPath();a.moveTo(mask[0],mask[1]);for(let i=2;i<mask.length;i+=2)a.lineTo(mask[i],mask[i+1]);a.closePath();a.fill();}
 sheet.unarmed=c;return c;
}

function blackHeroAtlas(sheet,body){
 const c=document.createElement('canvas');c.width=sheet.image.naturalWidth;c.height=sheet.image.naturalHeight;
 c.source=sheet.source;c.colorId='black';
 const a=c.getContext('2d',{willReadFrequently:true});a.drawImage(body,0,0);
 try{
  const im=a.getImageData(0,0,c.width,c.height),d=im.data;
  for(let i=0;i<d.length;i+=4){
   if(!d[i+3])continue;
   const r=d[i],g=d[i+1],b=d[i+2],l=r*.2126+g*.7152+b*.0722;
   const face=r>146&&g>112&&r-b>8&&g>b*.94;
   const cream=l>187&&g>165&&r-g<63;
   const value=face||cream?Math.round(l*.92):Math.min(67,Math.round(l*.56+1));
   d[i]=value;d[i+1]=value;d[i+2]=Math.min(255,value+(face||cream?0:2));
  }
  a.putImageData(im,0,0);
 }catch(e){
  // file:// may forbid pixel reads. Keep that direct-open path usable as well.
  a.globalCompositeOperation='source-atop';a.fillStyle='rgba(5,5,7,.32)';a.fillRect(0,0,c.width,c.height);
 }
 return c;
}
function tintedHero(sheet,id='red'){
 const body=sheet===combatSheet?unarmedCombatAtlas(sheet):sheet.image;
 if(id==='red')return body;if(sheet.tints[id])return sheet.tints[id];
 if(id==='black')return sheet.tints[id]=blackHeroAtlas(sheet,body);
 const spans=globalThis.HeroHairMasks?.[sheet.source],stone=globalThis.ColorSystem?.get(id);if(!spans||!stone)return body;
 const c=document.createElement('canvas');c.width=sheet.image.naturalWidth;c.height=sheet.image.naturalHeight;c.source=sheet.source;c.colorId=id;const a=c.getContext('2d');a.imageSmoothingEnabled=false;a.drawImage(body,0,0);
 // Only recolor the measured red hair pixels; hood, skin and clothing stay intact.
 a.globalCompositeOperation='source-atop';for(const [x,y,w,shade] of spans){a.fillStyle=stone.shades[shade];a.fillRect(x,y,w,1);}sheet.tints[id]=c;return c;
}
function box(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));}
function steppedOval(x,y,rx,ry,c){for(let j=-ry;j<=ry;j++){const span=Math.floor(rx*Math.sqrt(Math.max(0,1-j*j/(ry*ry))));box(x-span,y+j,span*2+1,1,c);}}
function line(x,y,x2,y2,c,thickness=1){x=Math.round(x);y=Math.round(y);x2=Math.round(x2);y2=Math.round(y2);const dx=Math.abs(x2-x),sx=x<x2?1:-1,dy=-Math.abs(y2-y),sy=y<y2?1:-1;let err=dx+dy;for(;;){box(x,y,thickness,thickness,c);if(x===x2&&y===y2)break;const e=2*err;if(e>=dy){err+=dy;x+=sx;}if(e<=dx){err+=dx;y+=sy;}}}
function arch(x,base,w,h,c){const r=Math.floor(w/2);box(x,base-h+r,w,h-r,c);for(let j=0;j<r;j++){const span=Math.floor(Math.sqrt(r*r-(r-j)*(r-j)));box(x+r-span,base-h+j,span*2+1,1,c);}}
function label(t,x,y,color=C.mid,size=6){ctx.fillStyle=color;ctx.font=`${size}px monospace`;ctx.textAlign='center';ctx.fillText(t,Math.round(x),Math.round(y));}
function stoneWall(x,y,w,h){
 const p=gateLight,side=Math.round(w*.16);
 box(x,y,w,h,p.wall);box(x,y,w-side,h,p.face);box(x+w-side,y,side,h,p.shadow);
 for(let row=20;row<h;row+=20){
  box(x+2,y+row,w-side-2,1,p.joint);
  const shift=Math.floor(row/20)%2*16;
  for(let col=4+shift;col<w-side;col+=32)box(x+col,y+row-18,1,18,p.joint);
 }
}
function column(x,top,h){
 const p=gateLight;
 box(x-6,top,13,2,p.trim);box(x-5,top+2,11,3,p.face);
 box(x-4,top+5,9,h-9,p.shadow);box(x-4,top+5,6,h-9,p.face);
 box(x-3,top+6,1,h-12,p.trim);
 box(x-5,top+h-4,11,2,p.face);box(x-7,top+h-2,15,2,p.trim);
}
function masonryArch(x,base,w,h){
 const p=gateLight,r=w/2,center=base-h+r;
 arch(x-4,base,w+8,h+4,p.trim);
 arch(x-2,base,w+4,h+2,p.shadow);
 arch(x,base,w,h,p.soffit);
 for(let y=base-58;y<base;y++){
  const inset=Math.max(0,center-y),span=Math.floor(Math.sqrt(r*r-inset*inset));
  box(x+r-span,y,2*span,1,y<base-46?p.inset:p.bounce);
 }
 box(x+2,center,2,base-center,p.inset);
}
function building(x,g,w,h,v){stoneWall(x,g-h,w,h,v%2?'#7d7d7d':'#929292');box(x-4,g-h-5,w+8,3,C.light);box(x-2,g-h-2,w+4,2,C.mid);
 if(v%3===0){for(let row=0;row<22;row++){const inset=Math.floor((22-row)*w/44);box(x+inset-7,g-h-27+row,w-inset*2+14,1,row<3?C.mid:C.light);}line(x-7,g-h-5,x+w/2,g-h-27,C.white);line(x+w/2,g-h-27,x+w+6,g-h-5,C.white);box(x+8,g-h-6,w-16,2,C.mid);masonryArch(x+w/2-13,g-3,26,h-28);for(let j=0;j<4;j++)column(x+5+j*(w-10)/3,g-h+5,h-8);}
 else{for(let j=0;j<3;j++){const ax=x+9+j*39;masonryArch(ax,g-4,27,h-24);column(ax-4,g-h+15,h-19);}box(x-2,g-5,w+4,4,C.light);if(v%3===1){box(x+25,g-60,73,12,C.ink);box(x+26,g-59,71,10,C.light);label('PANIS · VASA',x+61,g-52,C.dark,6);}}
 box(x-6,g-2,w+12,2,C.white);box(x-8,g,w+16,3,C.mid);
 // Small restrained ivy clusters soften stone edges without hiding the architecture.
 if(v%4===2){for(let k=0;k<13;k++){const xx=x+w-7+(k%3)*2,yy=g-h+11+k*4;box(xx,yy,3,3,C.dark);box(xx-2,yy+1,2,1,C.mid);}}
}
function pot(x,g,s=1){const r=(v)=>Math.round(v*s);box(x-r(6),g-r(32),r(12),r(2),C.light);box(x-r(4),g-r(30),r(8),r(7),C.stone);for(let j=0;j<23;j++){const half=Math.round((4+Math.sin(j/23*Math.PI)*7)*s);box(x-half,g-r(23)+r(j),half*2,r(1),C.stone);box(x-half+1,g-r(23)+r(j),r(2),r(1),C.light);box(x+half-r(3),g-r(23)+r(j),r(2),r(1),C.mid);}box(x-r(4),g-1,r(8),1,C.mid);line(x-r(5),g-r(27),x-r(12),g-r(25),C.mid);line(x-r(12),g-r(25),x-r(11),g-r(16),C.mid);line(x-r(11),g-r(16),x-r(8),g-r(14),C.mid);line(x+r(5),g-r(27),x+r(12),g-r(25),C.light);line(x+r(12),g-r(25),x+r(11),g-r(16),C.light);}
function brazier(x,g,t){box(x-2,g-45,5,44,C.dark);box(x-1,g-44,1,40,C.stone);box(x-7,g-2,15,2,C.ink);box(x-10,g-53,21,2,C.light);box(x-9,g-51,19,3,C.mid);box(x-6,g-48,13,3,C.dark);const f=Math.floor(t*8)%3;box(x-4,g-58,9,5,C.white);box(x-2,g-64-f,5,8,C.light);box(x+2,g-67+f,2,6,C.white);box(x-5,g-61+f,2,5,C.stone);}
const HOOD=[
'.........444444.........',
'.......443333344.......',
'......43333333334......',
'.....4333222222334.....',
'....433222222222334....',
'....432222222222234....',
'...43222222221111234...',
'...43222222116666124...',
'...43222221166556124...',
'...43222211665555124...',
'....432221155555124....',
'....43222115555124.....',
'.....432221155124......',
'.....44322211124.......',
'......443222224........',
'.....44333333344.......',
'....4333333222234......',
'....43222222222234.....'];
const PAL={'1':C.ink,'2':C.deep,'3':C.dark,'4':C.mid,'5':'#bebebe','6':C.red};
function pixels(rows,x,y,palette=PAL,mirror=false){for(let yy=0;yy<rows.length;yy++)for(let xx=0;xx<rows[yy].length;xx++){const c=palette[rows[yy][xx]];if(c)box(x+(mirror?rows[yy].length-1-xx:xx),y+yy,1,1,c);}}
const redInk={edge:'#29121c',shade:'#751f37',body:'#c4314c',wet:'#f15c68',glint:'#ffcfab'};
const redKatanaInk={edge:'#311321',shade:'#74192f',body:'#be2648',wet:'#eb4e6c',rose:'#ff91a5',glint:'#ffdae2'};
const yellowInk={edge:'#372610',shade:'#81551d',body:'#d69830',wet:'#ffdb60',glint:'#fff3bb'};
const blackInk={edge:'#060608',shade:'#111115',body:'#17171c',wet:'#616167',rose:'#919199',glint:'#e4e4e8'};
let ink=redInk,katanaInk=redKatanaInk;
const inkFor=color=>color==='yellow'?yellowInk:ink;
const clampInk=value=>Math.max(0,Math.min(1,value));
function easeInk(value){
 const t=clampInk(value);
 return t*t*(3-2*t);
}
function inkShape(points,color){
 ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(Math.round(points[0][0]),Math.round(points[0][1]));
 for(const [x,y] of points.slice(1))ctx.lineTo(Math.round(x),Math.round(y));
 ctx.closePath();ctx.fill();
}
function inkDrop(x,y,dx,dy,r,color){
 inkShape([[x-dx,y-dy],[x+dy*.15-r,y-dx*.15],[x,y+r],[x+r,y-r*.3]],color);
}
function inkSpark(x,y,dx,dy,r,palette=ink){
 // A soft rim made from stepped marks keeps individual sparks crisp on the pixel grid.
 ctx.save();
 ctx.globalAlpha*=.30;
 inkDrop(x,y,dx*1.2,dy*1.2,r+1.35,palette.body);
 ctx.restore();
 inkDrop(x,y,dx,dy,r,palette.wet);
 box(x,y,1,1,palette.glint);
}
function inkThread(point,start,end,offset,color){
 let [x,y]=point(start,offset);
 for(let i=1;i<=5;i++){
  const [nextX,nextY]=point(start+(end-start)*i/5,offset+Math.sin(i*1.6)*.27);
  line(x,y,nextX,nextY,color);
  x=nextX;y=nextY;
 }
}
function inkBladeAxis(frame,pose){
 const [rootX,rootY,tipX,tipY]=inkSockets[pose.frame],atlasScale=combatSheet.image.naturalWidth/900;
 const sx=Math.round(frame.w*combatSheet.unit)/frame.w,sy=Math.round(frame.h*combatSheet.unit)/frame.h;
 return {
  x:frame.dx+(rootX*atlasScale-frame.x)*sx,y:frame.dy+(rootY*atlasScale-frame.y)*sy,
  vx:(tipX-rootX)*atlasScale*sx,vy:(tipY-rootY)*atlasScale*sy
 };
}
function airRollRig(p){
 return {tilt:easeInk(p)*2*Math.PI,tuck:1-Math.sin(p*Math.PI)*.19};
}
function airRig(pose){
 if(pose.kind==='charge')return {tilt:-.06,tuck:.89};
 if(pose.kind==='dash')return {tilt:.23,tuck:.84};
 const t=easeInk((pose.t-pose.windup*.45)/(pose.windup*.55+pose.active));
 if(pose.slash==='airHover')return {tilt:-.15+t*.24,tuck:.91+Math.sin(t*Math.PI)*.07};
 if(pose.slash==='airRoll')return airRollRig(pose.roll);
 return {tilt:0,tuck:.93+t*.07};
}
const redGroundLight=pose=>pose.kind==='light'&&pose.color!=='yellow'&&!pose.airborne;
function redContactPose(s){
 const combat=s.combat,pose=combat?.pose;
 if(!pose||s.finalBlack||!redGroundLight(pose)||pose.phase!=='active')return pose;
 const contact=combat.impacts.some(i=>groundRedHit(i)&&i.combo===pose.combo&&i.facing===pose.facing&&!i.skill&&i.age<.09);
 const strike=pose.windup+pose.active*(pose.combo===3?.38:.28);
 // Draw the blade on contact during hit-stop instead of freezing in anticipation.
 return contact&&pose.t<strike?{...pose,t:strike}:pose;
}
function redGroundRig(pose){
 const finishing=pose.combo===3,dir=pose.slash==='reverse'?-1:1;
 const gather=pose.phase==='windup'?easeInk(pose.t/pose.windup):1;
 const q=clampInk((pose.t-pose.windup)/pose.active);
 const settle=easeInk((pose.t-pose.windup-pose.active)/pose.recovery);
 const snap=easeInk(q/(finishing?.36:.27));
 return {
  tilt:(-dir*(finishing?.16:.085)*(1-snap)+(finishing?.30:.16)*snap)*gather*(1-settle),
  tuck:1-(finishing?.16:.07)*Math.max(gather*(1-snap),snap*.85)*(1-settle)
 };
}
function cutTravel(progress,quick){
 const q=clampInk(progress);
 return quick?1-(1-q)**2.45:easeInk(q);
}
function cutAngle(cut,progress,quick){
 const angle=cut.from+(cut.to-cut.from)*cutTravel(progress,quick);
 return Math.atan2(Math.sin(angle)*cut.height,Math.cos(angle));
}
function inkSweepTime(pose,finalBlack=false){
 const lead=!finalBlack&&redGroundLight(pose)?0:Math.min(.032,pose.windup*.6);
 return {elapsed:pose.t-pose.windup+lead,duration:pose.active+lead};
}
function blendInkAngle(from,to,amount){
 const difference=Math.atan2(Math.sin(to-from),Math.cos(to-from));
 return from+difference*amount;
}
// Each hand has a ready angle, drawn-back angle, follow-through, stowed angle and swing delay.
const yellowBladeMoves={
 yellowSweep:{main:[-1.55,-2.25,.50,.26,0],off:[.78,.62,.13,.62,.32]},
 yellowReturn:{main:[.28,.55,.04,.35,.32],off:[.74,2.15,-1.28,-.58,0]},
 yellowFinish:{main:[-.78,-2.05,.57,.23,0],off:[-.40,-1.49,.70,.54,.25]},
 yellowWave:{main:[.64,.64,-.78,.23,0],off:[-1.15,-1.15,.65,.50,.20]},
 yellowCross:{main:[.48,-.90,.65,.31,0],off:[-.48,1.05,-.88,.40,.18]}
};
function yellowBladeAngle(pose,motion,time){
 const [ready,start,follow,settle,delay]=motion;
 if(time<pose.windup)return ready+(start-ready)*easeInk(time/pose.windup);
 const age=time-pose.windup;
 if(age<=pose.active){
  const swing=(age/pose.active-delay)/(1-delay);
  return start+(follow-start)*easeInk(swing);
 }
 return follow+(settle-follow)*easeInk((age-pose.active)/pose.recovery);
}
function yellowBladeGrips(frame,pose){
 const {x,y}=inkBladeAxis(frame,pose);
 const move=yellowBladeMoves[pose.slash];
 return [
  {x:x-8,y:y+5,length:23,motion:move.off},
  {x,y,length:28,motion:move.main}
 ];
}
function yellowBladePoint(blade,angle,distance,edge){
 const dx=Math.cos(angle),dy=Math.sin(angle);
 return [blade.x+dx*distance-dy*edge,blade.y+dy*distance+dx*edge];
}
function drawYellowBlades(frame,pose){
 for(const blade of yellowBladeGrips(frame,pose)){
  const angle=yellowBladeAngle(pose,blade.motion,pose.t);
  const p=(along,edge)=>yellowBladePoint(blade,angle,along*blade.length,edge);
  const steel=(points,color)=>inkShape(points.map(([along,edge])=>p(along,edge)),color);
  steel([[-.26,-1.7],[.14,-1.7],[.14,1.7],[-.26,1.7]],'#21191a');
  steel([[-.27,-2],[-.19,-2],[-.19,2],[-.27,2]],'#a78a55');
  steel([[.025,-2.9],[.76,-2.7],[1,-1.9],[.85,.45],[.64,2.8],[.16,3.25],[.025,2.45]],'#36251e');
  steel([[.06,-1.9],[.76,-1.75],[.94,-1.78],[.73,.85],[.58,2],[.06,2.4]],'#b8813b');
  steel([[.10,-.15],[.66,-.47],[.94,-1.78],[.73,1],[.55,2.15],[.08,2.3]],'#ffe49a');
  line(...p(.14,2.1),...p(.56,1.77),'#fffbe7');
  line(...p(.62,1.45),...p(.94,-1.78),'#fffef7');
  steel([[-.01,-3.9],[.07,-3.75],[.10,3.40],[.035,3.72]],'#5c4333');
  line(...p(.055,-2.65),...p(.078,1.8),'#edbd69');
 }
}
const counterWoundOffset=-18;
const counterStanceSetback=14;
function counterSetback(pose){
 if(pose?.kind!=='counter')return 0;
 if(pose.phase==='approach')return Math.round(counterStanceSetback*easeInk((pose.progress-.35)/.65));
 if(pose.phase==='recovery')return Math.round(counterStanceSetback*(1-easeInk(pose.progress)));
 return counterStanceSetback;
}
function counterBladePoint(frame,pose,contactX){
 const grip=inkBladeAxis(frame,pose);
 const withdrawing=pose.phase==='withdraw';
 const inserted=withdrawing?inkBladeAxis(combatSheet.frames[pose.startFrame],{frame:pose.startFrame}):grip;
 const pull=withdrawing?easeInk(pose.progress):0;
 const x=inserted.x+(grip.x-inserted.x)*pull;
 const y=inserted.y+(grip.y-inserted.y)*pull;
 const retract=withdrawing?easeInk(pose.progress/.35):0;
 const dx=contactX-x-5*retract,dy=counterWoundOffset-y-2*retract;
 const contactAngle=Math.atan2(dy,dx);
 const contactLength=Math.hypot(dx,dy);
 const angle=withdrawing?blendInkAngle(contactAngle,-2.54,easeInk((pose.progress-.08)/.92)):contactAngle;
 const length=withdrawing?contactLength+(Math.hypot(grip.vx,grip.vy)*1.32-contactLength)*easeInk((pose.progress-.22)/.78)
  :contactLength*(pose.phase==='hold'?1:.66+.34*easeInk(pose.progress));
 const ux=Math.cos(angle),uy=Math.sin(angle);
 // The curve ends at the tip, so the held blade and the first trail sample share the wound position.
 return (p,edge)=>{
  const bend=edge-5*p*(1-p);
  return [x+ux*p*length-uy*bend,y+uy*p*length+ux*bend];
 };
}
function katanaPhase(pose,queued){
 if(pose.kind==='charge')return {form:easeInk(pose.t/.19),collapse:0};
 if(pose.kind==='guard')return {form:easeInk(pose.t/.095),collapse:0};
 if(pose.kind==='guard-recovery'){
  const collapse=clampInk(pose.t/GameConfig.red.guard.recovery);
  return {form:1-easeInk(collapse),collapse};
 }
 if(pose.kind==='dash')return {form:1,collapse:0};
 if(pose.kind==='counter'){
  const collapse=pose.phase==='recovery'?pose.progress:0;
  const form=pose.phase==='approach'?easeInk(pose.progress/.64):1-easeInk(collapse);
  return {form,collapse};
 }
 if(pose.slash==='airRoll'){
  const collapse=clampInk((pose.roll-.78)/.22);
  return {form:1-easeInk(collapse),collapse};
 }
 if(pose.phase==='recovery'){
  const links=queued||(pose.kind==='skill'&&['horizontal','airHover','airCleave'].includes(pose.slash));
  const progress=clampInk((pose.t-pose.windup-pose.active)/pose.recovery);
  return links?{form:1-.17*easeInk(progress),collapse:0}:{form:1-easeInk((progress-.08)/.88),collapse:progress};
 }
 const carry=pose.kind==='skill'?.86:pose.combo>1?.48:0;
 return {form:carry+(1-carry)*easeInk(pose.t/(pose.windup+.018)),collapse:0};
}
function collectKatanaInk(point,clock,charge,form,palette){
 const count=5+Math.ceil(charge*15);
 for(let i=0;i<count;i++){
  const flow=(clock*(1.65+i%4*.18)+i*.618)%1;
  const side=i%2===0?-1:1;
  const end=.11+(i*17%31)/40*Math.max(.25,form);
  const span=(1-flow)**1.55*(7+i%5*2.6+charge*19);
  const [px,py]=point(end+(1-flow)*((i%3)-1)*.16,side*span);
  const [tx,ty]=point(end,0);
  const opacity=easeInk(flow*6)*easeInk((1-flow)*10)*(.56+charge*.34);
  const size=(.77+i%3*.34+charge*.67)*(.75+flow*.25);
  ctx.save();ctx.globalAlpha*=opacity;
  inkDrop(px,py,(px-tx)*.44,(py-ty)*.44,size,i%3===0?palette.shade:palette.body);
  if(size>1.3)box(px,py,1,1,palette.wet);
  ctx.restore();
 }
}
function renderLiquidKatana(point,clock,form,collapse,charge,palette){
 const mass=(.66+.34*form)*(1+.07*charge);
 const span=.09+form*.91,base=.065;
 const blade=(p,u)=>point(base+(span-base)*p,u*mass);
 const shape=(points,color,project=blade)=>inkShape(points.map(([p,u])=>project(p,u)),color);
 // A fixed wrapped grip and guard sit beneath the growing liquid.
 ctx.save();ctx.globalAlpha*=collapse?Math.min(1,form*1.8):Math.min(1,.24+form*1.6);
 shape([[-.25,-1.9],[.09,-1.85],[.09,1.85],[-.25,1.9]],'#1c151c',point);
 shape([[-.251,-1.95],[-.219,-1.95],[-.215,1.95],[-.251,1.95]],palette.shade,point);
 for(let i=0;i<4;i++){
  const p=-.20+i*.049;
  line(...point(p,-1.5),...point(p+.038,1.5),i%2?palette.shade:'#997384');
 }
 shape([[.005,-4.5],[.065,-4.35],[.092,-3.1],[.084,3.4],[.02,4.45],[-.025,3.5]],palette.edge,point);
 line(...point(.048,-3.25),...point(.047,3.2),palette.wet);
 ctx.restore();

 if(form>.075){
  const ripple=(p,depth)=>Math.sin(clock*15-p*18)*depth*Math.sin(p*Math.PI);
  // Taper gently to the angled tip, keeping both sides of the main blade nearly parallel.
  shape([[0,-1.99],[.28,-1.79+ripple(.28,.21)],[.60,-1.53+ripple(.60,.23)],
   [.86,-1.27],[1,-1.03],[.962,-.18],[.898,.93],[.75,1.51],[.36,1.81],[0,1.98]],palette.edge);
  shape([[.025,-1.31],[.31,-1.27+ripple(.31,.27)],[.61,-1.04+ripple(.61,.29)],
   [.855,-.86],[.978,-.94],[.90,.64],[.75,1.26],[.36,1.51],[.025,1.61]],palette.shade);
  shape([[.03,.26],[.18,.08],[.35,.32+ripple(.35,.37)],[.54,-.28+ripple(.54,.36)],
   [.69,.11],[.83,-.28],[.978,-.94],[.90,.57],[.75,1.22],[.36,1.41],[.03,1.53]],palette.body);
  shape([[.035,1.17],[.36,1.02],[.74,.82],[.89,.34],[.983,-.97],
   [.896,.74],[.75,1.30],[.36,1.60],[.035,1.76]],palette.wet);
  for(const [a,b,u,v,color] of [
   [.08,.35,1.55,1.40,palette.wet],[.35,.74,1.40,1.13,palette.rose],
   [.74,.89,1.13,.62,palette.rose],[.89,.98,.62,-.95,palette.glint]
  ])line(...blade(a,u),...blade(b,v),color);

  for(let i=0;i<3;i++){
   // Specular streaks travel through the wet interior toward the tip.
   const flow=(clock*(1.3+i*.14)+i*.237)%1;
   const p=.09+flow*.76,run=(.10+i*.032)*Math.sin(flow*Math.PI);
   ctx.save();ctx.globalAlpha*=Math.sin(flow*Math.PI)*(.68+charge*.22);
   inkThread(blade,p,Math.min(.92,p+run),-.48+ripple(p,.43),i%2?palette.wet:palette.body);
   ctx.restore();
  }
  // Small surface-tension bridges pull away from the spine beside the guard.
  for(let i=0;i<2;i++){
   const pull=(clock*(1.08+i*.28)+i*.43)%1;
   const from=.06+i*.13+pull*.18,end=Math.min(.79,from+.20+charge*.09);
   ctx.save();ctx.globalAlpha*=Math.sin(pull*Math.PI)*form*(.61+charge*.22);
   shape([[from,-1.1],[from+.07,-(2.2+charge*.30)],[from+.14,-(3.55+charge*.72)],
    [end,-1.45],[end-.065,-(3+charge*.39)],[from+.06,-1.64]],i?palette.body:palette.shade);
   ctx.restore();
  }
 }
 if(collapse>0){
  for(let i=0;i<6;i++){
   const birth=i*.105,age=clampInk((collapse-birth)/(1-birth));
   if(!age||age>=1)continue;
   const side=i%2?-1:1,p=(.24+i*.133)*(1-easeInk(age));
   const drift=side*(3+i%3*1.8)*Math.sin(age*Math.PI);
   const [dx,dy]=point(p,drift),[tx,ty]=point(p+.09,drift*.82);
   ctx.save();ctx.globalAlpha*=Math.sin(age*Math.PI)*.88;
   inkDrop(dx,dy,(dx-tx)*1.24,(dy-ty)*1.24,(.75+i%3*.4)*(1-age*.5),i%3===1?palette.rose:palette.body);
   ctx.restore();
  }
 }else if(form<.92){
  const [px,py]=point(span,.55),[hx,hy]=point(.01,-.65);
  ctx.save();ctx.globalAlpha*=.30+form*.58;
  inkDrop(px,py,(px-hx)*.55,(py-hy)*.55,1.7+form*.6,palette.wet);
  box(px,py,1,1,palette.rose);
  ctx.restore();
 }
}
function drawKatanaHandInk({point,form,collapse,clock}){
 const gathering=collapse===0?1-easeInk(form):0;
 const draining=collapse>0?Math.sin(Math.PI*collapse):0;
 const gain=Math.max(gathering,draining);
 if(gain<.08)return;
 const bend=Math.sin(clock*21)*1.15;
 const center=point(.035,0),near=point(.13,2.2+bend),curl=point(.22+.10*form,4.6+bend);
 const [x,y]=point(.09+.11*form,-2.1-bend);
 ctx.save();ctx.globalAlpha*=gain*.91;
 inkShape([point(-.045,.9),point(.045,-1.4),point(.128,.2+bend*.5),curl,near,center],katanaInk.shade);
 inkShape([center,point(.11,.5+bend*.65),curl,point(.124,1.48+bend*.65)],katanaInk.wet);
 inkDrop(x,y,x-center[0],y-center[1],1.05,katanaInk.rose);
 ctx.restore();
}
function drawInkBlade(frame,pose,tilt,contactX,queued,clock){
 if(pose.color==='yellow'){drawYellowBlades(frame,pose);return;}
 const {x,y,vx,vy}=inkBladeAxis(frame,pose);
 const length=Math.hypot(vx,vy),restAngle=Math.atan2(vy,vx);
 const cut=inkCuts[pose.slash];
 let angle=pose.kind==='guard'?blendInkAngle(restAngle,-1.08,easeInk(pose.t/GameConfig.red.guard.startup)):restAngle;
 if(pose.kind==='guard-recovery')angle=blendInkAngle(-1.08,restAngle,easeInk(pose.t/GameConfig.red.guard.recovery));
 if(cut){
  const finalBlack=katanaInk===blackInk,{elapsed,duration}=inkSweepTime(pose,finalBlack),quick=!finalBlack&&redGroundLight(pose);
  if(elapsed<0)angle=blendInkAngle(restAngle,cutAngle(cut,0)-(quick?tilt:0),easeInk(pose.t/(pose.t-elapsed)));
  else if(elapsed<=duration)angle=cutAngle(cut,elapsed/duration,quick)-tilt;
  else angle=blendInkAngle(cutAngle(cut,1)-(quick?tilt:0),restAngle,easeInk((elapsed-duration)/(quick?pose.recovery:.09)));
 }
 const ux=Math.cos(angle),uy=Math.sin(angle),charge=pose.charge??(pose.power||0)*.76;
 const bladeLength=length*(1.46+charge*.13);
 const standardPoint=(p,offset)=>{
  const bend=-4.3*p*p+offset;
  return [x+ux*p*bladeLength-uy*bend,y+uy*p*bladeLength+ux*bend];
 };
 const followsContact=contactX!==null&&(pose.phase==='insert'||pose.phase==='hold'||pose.phase==='withdraw');
 const point=followsContact?counterBladePoint(frame,pose,contactX):standardPoint;
 const {form,collapse}=katanaPhase(pose,queued);
 if(pose.kind==='charge')collectKatanaInk(point,clock,charge,form,katanaInk);
 renderLiquidKatana(point,clock,form,collapse,charge,katanaInk);
 if(form<.91||collapse>0)return {point,form,collapse,clock};
}

// Shape, thickness and lifetime are visual only; reach still comes from the current attack.
const inkCuts={
 sweep:{from:-.65,to:1.04,height:.35,width:10.5,life:.175,threads:2},
 reverse:{from:1.15,to:-1.14,height:.43,width:5.1,life:.12,threads:1},
 finisher:{from:-1.53,to:1.12,height:.66,width:16,life:.218,threads:2},
 horizontal:{from:-.8,to:1.15,height:.34,width:13,life:.188,threads:2},
 vertical:{from:-1.6,to:1.24,height:.66,width:17.5,life:.219,threads:2},
 airHover:{from:-.86,to:.96,height:.35,width:9,life:.15,threads:1},
 airCleave:{from:-1.78,to:1.62,height:1.06,width:14,life:.195,threads:2},
 uppercut:{from:1.26,to:-1.70,height:1.13,width:11,life:.169,threads:2}
};
function drawYellowWaves(waves,ground,cam){
 ctx.save();
 for(const {x,y,dx,dy} of waves){
  const cx=Math.round(x/2)-cam,cy=ground+Math.round((y-GROUND)/2);
  const point=(forward,side)=>[cx+forward*dx-side*dy,cy+forward*dy+side*dx];
  for(const side of [-1,1]){
   const body=points=>points.map(([u,v])=>point(u,v*side));
   ctx.globalAlpha=.96;
   inkShape(body([[1,0],[-7,7],[-31,19],[-22,9],[-44,13],[-18,4],[-4,0]]),yellowInk.edge);
   inkShape(body([[0,0],[-11,8],[-31,18],[-20,9],[-7,2]]),yellowInk.wet);
   line(...point(-23,12*side),...point(-8,4*side),'#fff8d6');
   line(...point(-8,4*side),...point(0,0),'#fffdf0');
   ctx.globalAlpha=.50;
   line(...point(-48,13*side),...point(-27,9*side),'#f6cf68');
   line(...point(-33,5*side),...point(-15,2*side),'#ffde8e');
  }
 }
 ctx.restore();
}
function drawYellowCross(x,y,pose){
 const reach=pose.range/2+15,speed=pose.active*.72,life=.12;
 ctx.save();
 for(const side of [-1,1]){
  const elapsed=pose.t-pose.windup+.016-(side===1?.019:0);
  const p=clampInk(elapsed/speed);
  const point=(u,width=0)=>[
   x+pose.facing*(3+reach*u),
   y-24+side*(20-42*u+8*u*(1-u))+width
  ];
  for(let i=0;i<12;i++){
   const u=i/12,v=Math.min(p,(i+1)/12);
   if(v<=u)break;
   const fade=clampInk(1-(elapsed-(u+v)*.5*speed)/life);
   const width=fade*(1.5+Math.sin(u*Math.PI)*4.5);
   if(fade<=0)continue;
   ctx.globalAlpha=fade*.8;
   inkShape([point(u,-width),point(v,-width),point(v,width),point(u,width)],'#694027');
   ctx.globalAlpha=fade;
   inkShape([point(u,-width*.45),point(v,-width*.4),point(v,width*.43),point(u,width*.51)],side===1?'#ffd777':'#e9a743');
   if(fade>.32)line(...point(u),...point(v),'#fffdf0');
  }
  if(elapsed>speed*.2&&elapsed<speed*1.45){
   const [px,py]=point(p);
   inkSpark(px,py,pose.facing*(4+p*4),-side*3,1.6,yellowInk);
  }
 }
 ctx.restore();
}
function drawYellowBladeTrails(x,y,pose){
 if(!combatSheet.ready||pose.kind!=='yellow-light')return;
 const grips=yellowBladeGrips(combatSheet.frames[pose.frame],pose);
 const life=pose.combo===3?.105:.080;
 ctx.save();ctx.translate(x,y);ctx.scale(pose.facing,1);
 for(const blade of grips){
  const end=Math.min(pose.t,pose.windup+pose.active);
  const start=Math.max(pose.windup,pose.t-life);
  if(end<=start)continue;
  const point=(time,reach)=>yellowBladePoint(blade,yellowBladeAngle(pose,blade.motion,time),reach,0);
  const step=(end-start)/10;
  for(let i=0;i<10;i++){
   const a=start+i*step,b=a+step;
   if(Math.abs(yellowBladeAngle(pose,blade.motion,b)-yellowBladeAngle(pose,blade.motion,a))<.013)continue;
   const alpha=clampInk(1-(pose.t-a)/life);
   const tip=blade.length+2+alpha*5;
   ctx.globalAlpha=alpha*.77;
   inkShape([point(a,tip),point(b,tip),point(b,tip-3-alpha*5),point(a,tip-1-alpha*4)],yellowInk.body);
   if(i%3!==0){
    ctx.globalAlpha=alpha*.42;
    line(...point(a,tip-4-alpha*5),...point(b,tip-4-alpha*5),'#ffce6d');
   }
   ctx.globalAlpha=alpha*.93;
   line(...point(a,tip-1),...point(b,tip-1),alpha>.52?'#fffdf0':yellowInk.wet);
  }
 }
 ctx.restore();
}
function drawYellowBlinkCue(x,y,cue){
 const {phase,progress}=cue,center=y-24;
 ctx.save();
 if(phase==='vanish'){
  const half=23-progress*11;
  inkShape([[x,center-half],[x+4,center],[x,center+half],[x-4,center]],yellowInk.edge);
  inkShape([[x,center-half+2],[x+2,center],[x,center+half-2],[x-2,center]],yellowInk.wet);
  line(x,center-half*.55,x,center+half*.55,yellowInk.glint);
 }else if(progress<1){
  const departure=phase==='freeze';
  const spread=departure?32-17*progress:13+21*progress;
  ctx.globalAlpha=departure?.55+.43*progress:1-progress;
  for(const side of [-1,1]){
   const edge=x+side*spread;
   line(edge-side*5,center-12,edge,center-7,yellowInk.edge,3);
   line(edge,center-7,edge,center+7,yellowInk.edge,3);
   line(edge,center+7,edge-side*5,center+12,yellowInk.edge,3);
   line(edge-side*5,center-12,edge,center-7,yellowInk.glint);
   line(edge,center-7,edge,center+7,yellowInk.wet);
   line(edge,center+7,edge-side*5,center+12,yellowInk.glint);
   box(edge+side*5,center+(side<0?10:-11),2,2,yellowInk.wet);
  }
 }
 ctx.restore();
}
function drawInkSweep(x,y,pose,ground,finalBlack=false){
 const cut=inkCuts[pose.slash];
 if(!cut)return;
 const {elapsed,duration}=inkSweepTime(pose,finalBlack);
 const power=pose.power||0,enhanced=pose.kind==='skill'&&pose.airborne;
 const quick=!finalBlack&&redGroundLight(pose),trailLife=cut.life*(quick?(pose.combo===3?.66:.55):1)+(enhanced?.054:0);
 if(elapsed<=0||elapsed>duration+trailLife)return;

 const radius=pose.range/2*(1.12+power*.05);
 const frame=combatSheet.ready?combatSheet.frames[pose.frame]:null;
 const grip=frame?inkBladeAxis(frame,pose):{x:7,y:-23};
 const air=pose.kind==='air'||pose.airborne;
 if(air||quick){
  const {tilt,tuck}=air?airRig(pose):redGroundRig(pose),gx=grip.x,gy=(grip.y+19)*tuck;
  grip.x=gx*Math.cos(tilt)-gy*Math.sin(tilt);
  grip.y=gx*Math.sin(tilt)+gy*Math.cos(tilt)-19;
 }
 const gripY=y+grip.y,floor=(air?ground:y)-1;
 const point=(p,reach,age=0)=>{
  const a=cut.from+(cut.to-cut.from)*cutTravel(p,quick),r=radius*reach;
  const wave=Math.sin(p*26-reach*9+age*25)*age*12;
  return [grip.x+Math.cos(a)*r,Math.min(floor,gripY+Math.sin(a)*r*cut.height+wave+age*age*114)];
 };
 const first=Math.max(0,(elapsed-trailLife)/duration);
 const head=clampInk(elapsed/duration),step=(head-first)/20;
 const width=cut.width*(1.14+power*.23+(enhanced?.22:0))/radius;
 const palette=katanaInk;
 ctx.save();ctx.translate(x,0);ctx.scale(pose.facing,1);
 for(let p=first;step>0&&p<head-.00001;p+=step){
  const q=Math.min(head,p+step*1.09);
  const ageA=elapsed-p*duration,ageB=elapsed-q*duration;
  const lifeA=clampInk(1-ageA/trailLife),lifeB=clampInk(1-ageB/trailLife);
  const life=(lifeA+lifeB)*.5;
  const outerA=.995+(1-lifeA)*.065,outerB=.995+(1-lifeB)*.065;
  const mass=u=>(.22+.78*Math.sin(Math.PI*u*.92)**.7)*(.80+.20*Math.sin(u*25)**2);
  const wa=width*mass(p)*(.23+.77*lifeA),wb=width*mass(q)*(.23+.77*lifeB);
  const band=(edge,inner,color)=>inkShape([
   point(p,outerA-wa*edge,ageA),point(q,outerB-wb*edge,ageB),
   point(q,outerB-wb*inner,ageB),point(p,outerA-wa*inner,ageA)
  ],color);
  const fade=easeInk(life*1.22)**1.15*easeInk(q*8);
  ctx.globalAlpha=fade*.93;band(.03,1,palette.shade);
  ctx.globalAlpha=fade*.87;band(.06,.78,palette.body);
  ctx.globalAlpha=fade*.78;band(.055,.26+.10*Math.sin(p*33),palette.wet);
  if(cut.threads>1&&life>.28&&Math.sin(p*47-.8)>.05){
   ctx.globalAlpha=fade*.57;
   const filament=.37+.17*Math.sin(p*25+.4);
   band(filament,filament+.14,palette.wet);
  }
  if(life>.35&&q>.1){
   ctx.globalAlpha=easeInk((life-.35)/.65)*.75;
   line(...point(p,outerA-wa*.08,ageA),...point(q,outerB-wb*.08,ageB),life>.77?palette.rose:palette.wet);
  }
  for(let i=0;i<cut.threads;i++){
   const pull=easeInk((.72-life)*1.8)*(.055+i*.035);
   const stretch=1.18+i*.6+pull/width;
   if(Math.sin(p*(24+i*9)+i*2.1)<-.04)continue;
   ctx.globalAlpha=fade*(.67-i*.17);
   band(stretch,stretch+.19+i*.09,i?palette.body:palette.shade);
  }
 }
 // Wet ink streams outward from the blade tip before joining the outer edge.
 const tipLife=easeInk(elapsed/.021)*easeInk((duration+.042-elapsed)/.042);
 if(tipLife>0){
  const start=frame?Math.min(.94,Math.hypot(grip.vx,grip.vy)*(1.46+power*.10)/radius):.48;
  const tip=(p,u)=>point(p,u,0);
  const [sx,sy]=tip(head,start),[ex,ey]=tip(head,1);
  if(radius*(1-start)>12){
   const wake=(p,offset=0)=>[
    sx+(ex-sx)*p,Math.min(floor,sy+(ey-sy)*p-Math.sin(p*Math.PI)*(3+cut.width*.43)+offset)
   ];
   ctx.globalAlpha=tipLife*.79;
   inkShape([wake(0),wake(.22,-.9),wake(.50,-1.65),wake(.79,-.32),wake(1),
    wake(.77,1.28),wake(.51,1.35),wake(.24,.61)],palette.body);
   ctx.globalAlpha=tipLife*.61;
   line(...wake(.12),...wake(.34,-.60),palette.rose);
  }
  ctx.globalAlpha=tipLife*.78;
  inkShape([tip(head,start*.89),tip(head-.039,(start+1)*.49),tip(head,1),
   tip(head-.049,1-width*.26),tip(head-.103,.83),tip(head-.061,start*.84)],palette.shade);
  ctx.globalAlpha=tipLife*.83;
  inkShape([tip(head-.012,start),tip(head,1),tip(head-.039,.96),tip(head-.053,(start+1)*.46)],palette.wet);
 }

 const drops=6+cut.threads*4+(enhanced?3:0);
 for(let i=0;i<drops;i++){
  const birth=(i+.35)/drops,age=elapsed-birth*duration;
  if(age<=0||age>=trailLife)continue;
  const life=1-age/trailLife,travel=birth+age*(.62+i%3*.22);
  const reach=.70+(i*11%15)*.022+age*(.55+power*.42);
  const [px,py]=point(travel,reach,age);
  const [tx,ty]=point(travel-.042,reach-.024,age);
  ctx.globalAlpha=easeInk(age/.027)*life**1.3*.84;
  inkDrop(px,py,(px-tx)*life*1.46,(py-ty)*life*1.46,(.79+i%4*.35)*life*(1+width*1.18),
   i%4===0?palette.rose:i%3===0?palette.shade:palette.body);
 }
 ctx.restore();
}

const groundRedHit=i=>(i.color??'red')==='red'&&!i.kind&&!i.skill&&!i.execution&&i.damage>0&&i.combo>0;
function drawRedStrikeContact(i,x,y){
 // The white edge appears only on confirmed damage, not on the painted swing.
 const heavy=i.combo===3,age=i.age,duration=heavy?.12:.083;
 if(age>=duration)return;
 const q=age/duration,dir=i.facing,angle=i.slash==='reverse'?-.69:heavy?.96:.32;
 const ux=Math.cos(angle)*dir,uy=Math.sin(angle),span=(heavy?22:15)*(1+q*.50),fade=1-q;
 const xy=(along,across)=>[x+ux*along-uy*across,y+uy*along+ux*across];
 ctx.save();ctx.globalAlpha=fade*.92;
 inkShape([xy(-span*.74,0),xy(-4,-3.2),xy(span*.22,-1.2),xy(span,0),xy(3,3.5),xy(-2,1.1)],'#34111f');
 ctx.globalAlpha=fade**2;line(...xy(-span*.62,0),...xy(span*.78,0),'#ffadb3',heavy?2.6:1.65);
 if(q<.72)line(...xy(-span*.35,0),...xy(span*.34,0),'#fff8ee',1);
 for(let j=0;j<(heavy?7:5);j++){
  const side=j%2?1:-1,across=side*(4+j%3*3)*(1+q),f=(j*.23-.48)*span+q*3;
  ctx.globalAlpha=fade**1.5;
  line(...xy(f-2,across*.68),...xy(f+1,across),j%3===0?'#fff2e9':'#ee6680');
 }
 ctx.restore();
}
function drawHitFlare(i,x,y){
 const duration=i.enhanced?.18:i.skill||i.heavy?.15:.12;
 const progress=i.age/duration;
 if(progress>=1)return;
 const expand=easeInk(progress/.76);
 const fade=(1-progress)**1.35;
 const size=i.enhanced?1.23+(i.power||0)*.16:i.skill?1.08+(i.power||0)*.13:i.heavy?.95:.78;
 const center=(4.5+expand*2)*size;
 ctx.save();
 ctx.translate(Math.round(x),Math.round(y));
 const turn=(i.damage%7)*.085;
 for(let n=0;n<9;n++){
  const angle=n*Math.PI*2/9+turn+(n%3-1)*.11;
  const ux=Math.cos(angle),uy=Math.sin(angle);
  const inner=(3+expand*(7+n%3))*size;
  const reach=(13+(n*7%11))*(.72+expand*.47)*size;
  const width=(1.1+(n*3%5)*.46)*size*(1-progress*.68);
  ctx.globalAlpha=fade*(.72+(n%3)*.11);
  inkShape([[ux*inner-uy*width,uy*inner+ux*width],[ux*reach,uy*reach],
   [ux*inner+uy*width,uy*inner-ux*width],[ux*inner*.58,uy*inner*.58]],n%3===0?'#fff4d8':'#ffbe7b');
  if(n%2===0&&progress>.16){
   const r=reach+expand*4*size;
   ctx.globalAlpha=fade*.82;
   inkSpark(ux*r,uy*r,ux*3*size,uy*3*size,.8*size);
  }
 }
 ctx.globalAlpha=fade*.82;
 steppedOval(0,0,center+2.6*size,center*.71+size,'#ffc38b');
 ctx.globalAlpha=(1-easeInk(progress/.69))*.98;
 inkShape([[-center*1.58,-center*.25],[-center*.45,-center*.58],[-center*.16,-center],
  [center*.20,-center*.46],[center*1.45,-center*.14],[center*.43,center*.20],
  [center*.10,center*.87],[-center*.32,center*.44],[-center*.77,center*.46]],'#fff8e8');
 box(-1,-1,3,2,'#fffdf7');
 ctx.restore();
}
function drawYellowDamageNumber(i,digits,x,y){
 const size=i.skill?15:i.heavy?14:12;
 const pop=(1-clampInk(i.age/.105))**2;
 ctx.translate(Math.round(x+i.facing*(13+i.age*8)),Math.round(y-20-i.age*65));
 ctx.scale(1+pop*.14,1+pop*.16);
 const half=Math.ceil(size*digits.length*.33);
 const gold=i.skill?'#ffda68':'#fff0ac';
 if(i.skill){
  inkShape([[-half-7,-3],[-half-1,-size+1],[half+5,-size+1],
   [half+8,-size+5],[half+3,3],[-half-4,3]],'#291b15');
  line(-half-5,-3,-half-1,-size+1,'#b37a37');
  line(half+7,-size+4,half+2,2,'#e5ab4e');
 }
 if(i.age<.19){
  ctx.save();ctx.globalAlpha*=1-i.age/.19;
  line(-half-7,-1,-half-5,-5,'#facf66');
  line(half+4,-size+3,half+7,-size-1,'#ffe999');
  ctx.restore();
 }
 ctx.font=`italic bold ${size}px monospace`;
 ctx.textAlign='center';ctx.lineJoin='round';ctx.lineWidth=2.5;ctx.strokeStyle='#291b15';
 ctx.strokeText(digits,0,0);ctx.fillStyle=gold;ctx.fillText(digits,0,0);
}
function drawDamageNumber(i,x,y){
 const digits=i.executed?'忍杀':String(i.color==='blue'?Math.round(i.damage*10)/10:i.damage);
 ctx.save();ctx.globalAlpha=Math.min(1,(GameConfig.red.feedback.impactDuration-i.age)*6);
 if(i.color==='yellow')drawYellowDamageNumber(i,digits,x,y);
 else if(i.skill){
  const size=i.enhanced?14:13,half=Math.ceil(digits.length*size*(i.executed?.55:.33))+3;
  ctx.translate(Math.round(x+i.facing*13),Math.round(y-18-i.age*62));
  inkShape([[-half-3,-2],[-half,-5],[-half-1,-9],[-half+4,-9],[-half+6,-size+1],
   [half-4,-size+2],[half-1,-9],[half+2,-8],[half,-5],[half+3,-2],
   [half-2,-1],[half-4,2],[4,1],[-1,3],[-5,1],[-half+2,1]],'#130c10');
  ctx.fillStyle='#ff5467';ctx.font=`bold ${size}px monospace`;ctx.textAlign='center';
  ctx.fillText(digits,0,0);
 }else{
  const size=i.heavy?14:12;
  const pop=(1-clampInk(i.age/.135))**2;
  const lift=i.age*57+4*easeInk(i.age/.105);
  ctx.translate(Math.round(x+i.facing*(11+5*easeInk(i.age/.35))),Math.round(y-19-lift));
  ctx.scale(1+pop*.18,1+pop*.23);
  ctx.font=`bold ${size}px monospace`;ctx.textAlign='center';
  ctx.lineJoin='round';ctx.lineWidth=i.heavy?3:2.5;ctx.strokeStyle=i.color==='blue'?'#122042':'#271721';
  ctx.strokeText(digits,0,0);
  ctx.fillStyle=i.color==='blue'?'#b9f5ff':i.heavy?'#ffe0a8':'#fff4df';
  ctx.fillText(digits,0,0);
 }
 ctx.restore();
}
function drawCounterInk(impact,ground,cam){
 const age=impact.age,dir=impact.facing;
 const {segmentLife,widthSpread,lengthSpread}=GameConfig.red.guard.withdrawInk;
 const swingTime=GameConfig.red.guard.counter.withdraw;
 if(age>=swingTime+segmentLife||!impact.withdrawal||!combatSheet.ready)return;
 const {x,y,targetX,frame,startFrame}=impact.withdrawal;
 const bladeFrame=combatSheet.frames[frame];
 const bodyX=Math.round(x/2)-cam,feet=ground+Math.round((y-GROUND)/2);
 const contactX=(targetX-x)*dir/2;
 const tip=progress=>{
  const pose={kind:'counter',frame,startFrame,phase:'withdraw',progress};
  const setback=counterSetback(pose);
  const point=counterBladePoint(bladeFrame,pose,contactX+setback);
  const [tipX,tipY]=point(1,0);
  return [bodyX+dir*(tipX-setback),feet+tipY];
 };
 const count=28,head=impact.withdrawal.progress;
 const path=Array.from({length:count+1},(_,i)=>tip(i/count));
 const [woundX,woundY]=path[0];
 const station=(index,progress,position)=>{
  const prior=path[Math.max(0,index-1)],next=path[Math.min(count,index+1)];
  const dx=next[0]-prior[0],dy=next[1]-prior[1],length=Math.hypot(dx,dy)||1;
  const nx=-dy/length*dir,ny=dx/length*dir;
  const elapsed=Math.max(0,age-progress*swingTime);
  const spread=easeInk(elapsed/.17);
  const opacity=1-easeInk((elapsed-.035)/(segmentLife-.035));
  const stroke=2.5+3.3*Math.sin(progress*Math.PI);
  const reach=widthSpread*spread*(.55+.45*progress);
  const extension=lengthSpread*easeInk(elapsed/.14);
  const ox=position[0]+(position[0]-woundX)*extension;
  const oy=position[1]+(position[1]-woundY)*extension;
  const edge=width=>{
   const depth=width*(stroke+reach*(width<0?.36:1))*Math.sqrt(opacity);
   return [ox+nx*depth,oy+ny*depth];
  };
  return {edge,opacity,spread};
 };
 ctx.save();
 ctx.beginPath();ctx.rect(bodyX-135,feet-145,270,ground-feet+145);ctx.clip();
 let a=station(0,0,path[0]);
 for(let i=0;i<count&&i/count<head;i++){
  const progress=Math.min(head,(i+1)/count);
  const b=station(i+1,progress,progress===(i+1)/count?path[i+1]:tip(progress));
  const opacity=(a.opacity+b.opacity)/2;
  if(opacity>0){
   ctx.globalAlpha=opacity*.68;
   inkShape([a.edge(-.74),b.edge(-.74),b.edge(1),a.edge(1)],ink.shade);
   ctx.globalAlpha=opacity*.83;
   inkShape([a.edge(-.32),b.edge(-.32),b.edge(.77),a.edge(.77)],ink.body);
   ctx.globalAlpha=opacity*(.95-b.spread*.42);
   line(...a.edge(.39),...b.edge(.39),ink.wet,2);
   if(b.spread<.48)line(...a.edge(.58),...b.edge(.58),ink.glint);
  }
  a=b;
 }
 if(age<.13){
  ctx.globalAlpha=1-easeInk(age/.13);
  inkSpark(woundX,woundY,dir*(2+age*36),-1,2.1,ink);
 }
 for(let i=0;i<count&&i/count<=head;i++){
  const elapsed=age-(i/count)*swingTime-i%3*.012;
  if(elapsed<0||elapsed>=segmentLife-.025)continue;
  const life=1-easeInk(elapsed/(segmentLife-.025));
  const [ox,oy]=path[i],next=path[i+1];
  const dx=next[0]-ox,dy=next[1]-oy,length=Math.hypot(dx,dy)||1;
  const side=i%3===0?-1:1;
  const vx=(dx*.64-dy*side*.60)/length*(58+i*17%96);
  const vy=(dy*.64+dx*side*.60)/length*(58+i*17%96);
  const push=elapsed*(1-elapsed*.9);
  const px=ox+vx*push,py=Math.min(ground-1,oy+vy*push+106*elapsed*elapsed);
  ctx.globalAlpha=life**1.32;
  const radius=(.65+i%4*.43)*(.4+life*.6);
  inkDrop(px,py,vx*.056*life,vy*.056*life,radius,i%6===0?ink.glint:i%3===0?ink.wet:ink.body);
 }
 ctx.restore();
}
function drawContactInk(x,y,floor,dir,down,strength,age,heavy){
 const progress=clampInk(age/(heavy?.245:.17));
 if(progress>=1)return;
 const palette=katanaInk;
 const reach=(heavy?29:19)*strength*(.44+.56*easeInk(progress/.68));
 const opacity=(1-progress)**1.34;
 const count=heavy?4:2;
 ctx.save();
 for(let i=0;i<count;i++){
  const s=(i-(count-1)/2)*.39,spread=reach*(.63+(i*7%5)*.089);
  const weight=(heavy?4.4:2.45)*(1-progress*.74)*(1-i*.10);
  const point=(p,width=0)=>[
   x+dir*(p*spread+progress*3),
   Math.min(floor,y+(down*.48+s)*spread*p-12*Math.sin(p*Math.PI)*progress+width)
  ];
  ctx.globalAlpha=opacity*.87;
  inkShape([point(0),point(.20,-weight),point(.52,-weight*.93),point(.78,-weight*.38),point(1.17),
   point(.82,weight*.14),point(.60,weight*.69),point(.28,weight*.94)],palette.shade);
  ctx.globalAlpha=opacity*.91;
  inkShape([point(.06),point(.29,-weight*.64),point(.63,-weight*.59),point(1.05),
   point(.62,weight*.27),point(.31,weight*.54)],palette.body);
  ctx.globalAlpha=opacity*.82;
  line(...point(.21,-weight*.46),...point(.66,-weight*.39),i%2===0?palette.rose:palette.wet);
 }
 if(progress>.22){
  const [px,py]=[x+dir*reach*.84,Math.min(floor,y+down*reach*.37+progress*8)];
  ctx.globalAlpha=opacity*.79;
  inkDrop(px,py,dir*reach*.105,down*3,heavy?1.9:1.2,palette.wet);
 }
 ctx.restore();
}
function drawInkImpact(i,g,cam){
 const groundStrike=katanaInk===redKatanaInk&&groundRedHit(i),red=i.color==='red'||groundStrike;
 const x=Math.round(i.x/2)-cam,y=g+(i.y-GROUND)/2;
 if(i.kind==='snake-mismatch'){
  if(i.age<.22){ctx.save();ctx.globalAlpha=.48*(1-i.age/.22);
   const k=3+i.age*31;
   if(i.metal){
    ctx.globalCompositeOperation='lighter';
    for(let j=0;j<5;j++){const a=(j-2)*.55,dx=Math.cos(a)*k*i.facing,dy=Math.sin(a)*k;
     line(x+dx*.35,y+dy*.35,x+dx,y+dy,j%2?'#ecc486':'#c6e4f4',j===2?1.3:.7);}
    box(x-1,y-1,2,2,'#eaffff');ctx.globalCompositeOperation='source-over';
   }else for(const d of [-1,1])line(x,y,x+i.facing*k,y+d*k*.53,'#c3c9cf',1);
   label('0',x,y-6-i.age*15,'#c3c9cf',6);ctx.restore();}
  return;
 }
 if(i.guard===true){
  if(i.age<.16){
   const p=clampInk(i.age/.16),reach=4+p*19;
   ctx.save();ctx.globalAlpha=1-p;
   for(let n=0;n<6;n++){
    const a=(n-2.5)*.52,dx=Math.cos(a)*reach*(i.facing||1),dy=Math.sin(a)*reach;
    line(x+dx*.38,y+dy*.38,x+dx,y+dy,n%3===0?'#fff3c9':'#bdcbd1',n%3===0?2:1);
   }
   box(x-1,y-1,2,2,'#f5fbff');
   ctx.restore();
  }
  if(i.age<.38){
   ctx.save();ctx.globalAlpha*=1-clampInk((i.age-.13)/.25);
   const dy=Math.round(9+i.age*32);
   label('0',x+1,y-dy+1,'#192229',8);label('0',x,y-dy,'#d5d9d8',8);
   ctx.restore();
  }
  return;
 }
 if(i.color==='blue'){
  if(i.age<.105){
   const p=clampInk(i.age/.105);
   ctx.save();ctx.globalAlpha=1-p;
   for(let n=0;n<3;n++){const d=5+p*12+n*2;inkShape([[x,y],[x+i.facing*d*.55,y-3+n*3],[x+i.facing*d,y-6+n*6],[x+i.facing*d*.61,y+1+n*3]],n===1?'#e0faff':'#57bdff');}
   ctx.restore();
  }
  drawDamageNumber(i,x,y);return;
 }
 const dir=i.facing,down=i.slash==='uppercut'?-1.25:i.heavy?1:i.slash==='reverse'?-.65:.15;
 const strength=(i.heavy?1.68:1.12)+(i.power||0)*.46+(i.enhanced?.40:0);
 if(i.slash==='counter')drawCounterInk(i,g,cam);
 else if(red)drawContactInk(x,y,g-2,dir,down,strength,i.age,i.heavy);
 if(groundStrike)drawRedStrikeContact(i,x,y);
 else if(red)drawHitFlare(i,x,y);
 else if(i.age<.104){
  const fade=1-i.age/.104,span=13+strength*9+i.age*107;
  ctx.save();ctx.globalAlpha=fade*.85;
  for(const angle of [-.86,-.36,.29]){
   const dx=Math.cos(angle)*span*dir,dy=Math.sin(angle)*span;
   inkShape([[x-dir*4,y],[x+dx*.55,y+dy*.56-1.7],[x+dx,y+dy],[x+dx*.54,y+dy*.54+1.5]],yellowInk.wet);
   ctx.globalAlpha=fade*.95;
   line(x,y,x+dx*.69,y+dy*.69,'#fffdf3');
  }
  ctx.restore();
 }
 drawDamageNumber(i,x,y);
}
function drawGuardClash(clash,ground,cam){
 const x=Math.round(clash.x/2)-cam,y=ground+Math.round((clash.y-GROUND)/2);
 if(clash.chainBeat&&globalThis.RedParryFX){globalThis.RedParryFX.draw(ctx,x,y,clash.facing,clash.chainBeat,clash.age,.44);return;}
 const p=clampInk(clash.age/GameConfig.red.guard.clashDuration),life=1-p;
 ctx.save();
 const waveX=Math.round(clash.waveX/2)-cam,waveY=ground+Math.round((clash.waveY-GROUND)/2);
 const radius=(.2+.8*easeInk(p))*clash.radius/2;
 const ring=Array.from({length:24},(_,i)=>{
  const a=i*Math.PI/12;
  return [Math.round(waveX+Math.cos(a)*radius),Math.round(waveY+Math.sin(a)*radius*.6)];
 });
 ctx.globalAlpha=life*.9;
 for(let i=0;i<ring.length;i++){
  const start=ring[i],end=ring[(i+1)%ring.length];
  line(...start,...end,'#380b17',4);
  if(i%4!==3)line(...start,...end,i%4===0?'#ee5366':'#9d253f',2);
 }
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6+.16,dx=Math.cos(a),dy=Math.sin(a);
  const d=radius*(.8+(i%3)*.13);
  inkSpark(waveX+dx*d,waveY+dy*d*.6,dx*(2+life*4),dy*(2+life*2),.5+(i%3)*.35,ink);
 }
 ctx.globalAlpha=life;
 for(let i=0;i<8;i++){
  const angle=i*Math.PI/4+.18,dx=Math.cos(angle),dy=Math.sin(angle);
  const distance=(5+i%3*4)*(1+p*1.8);
  inkSpark(x+dx*distance,y+dy*distance,dx*(3+life*3),dy*(3+life*3),.7+life*.5,ink);
 }
 const bright=easeInk(life*1.45);
 ctx.globalAlpha=bright;
 line(x-9*bright,y,x+9*bright,y,'#dc7272');
 line(x,y-6*bright,x,y+6*bright,'#ffd0a7');
 box(x-1,y-1,3,3,'#fff5e4');
 ctx.restore();
}
function drawCounterRing(x,y,remaining,clock,total=GameConfig.red.guard.counterWindow){
 const time=clampInk(remaining/total);
 const radius=11+5*time+1.5*(.5+.5*Math.sin(clock*16));
 const points=Array.from({length:32},(_,i)=>{
  const angle=i*Math.PI/16;
  return [Math.round(x+radius*Math.cos(angle)),Math.round(y+radius*Math.sin(angle))];
 });
 for(let i=0;i<points.length;i++)line(...points[i],...points[(i+1)%points.length],'#430a1b',4);
 for(let i=0;i<points.length;i++){
  line(...points[i],...points[(i+1)%points.length],'#e03954',1.5);
  if(i<Math.ceil(time*points.length))line(...points[i],...points[(i+1)%points.length],'#ff9b97',1);
 }
}
function drawRedHeal(cue,heroX,heroY,g,cam){
 const phase=clampInk(cue.age/GameConfig.red.guard.healLife);
 const fromX=Math.round(cue.x/2)-cam,fromY=g+Math.round((cue.y-GROUND)/2);
 const toX=heroX,toY=heroY-22,fade=1-easeInk((phase-.74)/.26);
 ctx.save();
 for(let strand=0;strand<5;strand++){
  const q=clampInk((phase-strand*.047)/.65);
  if(q<=0||q>=1)continue;
  const path=p=>[fromX+(toX-fromX)*p+Math.sin(p*Math.PI)*(strand-2)*8,
   fromY+(toY-fromY)*p-Math.sin(p*Math.PI)*(13+strand*6)];
  for(let i=0;i<8;i++){
   ctx.globalAlpha=(i+1)/8*fade;
   line(...path(Math.max(0,q-.28*(1-i/8))),...path(Math.max(0,q-.28*(1-(i+1)/8))),i<5?'#9d1736':'#f63b59',i>5?2:1);
  }
  const [x,y]=path(q);box(x-1,y-1,2,2,'#ffc5a3');
 }
 if(phase>.48){
  ctx.globalAlpha=fade*.82;
  const r=4+10*easeInk((phase-.48)/.33);
  for(let i=0;i<8;i++){
   const a=i*Math.PI/4;box(toX+Math.cos(a)*r,toY+Math.sin(a)*r,2,2,i%2?'#f6506b':'#ffb89b');
  }
 }
 ctx.restore();
}
function drawCounterMotion(x,y,pose,cam){
 const {facing,phase,progress}=pose;
 ctx.save();
 if(phase==='approach'&&progress>0){
  ctx.globalAlpha=Math.sin(progress*Math.PI)*.68;
  for(let i=0;i<4;i++){
   const tail=x-facing*(counterSetback(pose)+13+i*5),row=y-3-i*2;
   line(tail,row,tail-facing*(9+i*3),row,i%2?ink.body:ink.edge);
  }
 }else if(phase==='hold'){
  const contact=Math.round(pose.targetX/2)-cam,belly=y+counterWoundOffset;
  const fade=1-progress;
  ctx.globalAlpha=fade*fade;
  for(let i=0;i<5;i++){
   const angle=i*Math.PI*2/5;
   const dx=Math.cos(angle),dy=Math.sin(angle);
   const reach=4+progress*11;
   inkSpark(contact+dx*reach,belly+dy*reach,dx*4,dy*4,1,ink);
  }
  box(contact-1,belly-1,3,3,ink.glint);
 }else if(phase==='withdraw'&&progress<.8){
  const reach=(GameConfig.red.guard.counter.range+GameConfig.red.hitbox.forwardPadding)/2;
  const radius=reach*(.82+.18*easeInk(progress/.8));
  const sweep=Array.from({length:12},(_,i)=>{
   const a=(i/11-.5)*1.46;
   return [x+facing*Math.cos(a)*radius,y+counterWoundOffset+Math.sin(a)*12];
  });
  ctx.globalAlpha=(1-progress/.8)*.76;
  for(let i=1;i<sweep.length;i++){
   line(...sweep[i-1],...sweep[i],ink.edge,4);
   line(...sweep[i-1],...sweep[i],i%4===1?ink.wet:ink.body,2);
  }
 }
 ctx.restore();
}

// Save the dash's path in world coordinates so its wake can settle into the first slash.
const dashInk=[];
let previousDash=null,previousInkTime=-1,previousInkEnemy=null;
function drawInkDash(scene,g,cam,pose){
 const time=scene.time,enemy=scene.combat?.enemies[0]?.id;
 if(!scene.combat?.enabled||scene.mode==='title'||time<previousInkTime||enemy!==previousInkEnemy){
  dashInk.length=0;
  previousDash=null;
 }
 previousInkTime=time;
 previousInkEnemy=enemy;
 if(pose?.kind==='dash'&&scene.mode!=='title'){
  const current={x:scene.x/2,y:((scene.playerY??GROUND)-GROUND)/2,time,dir:pose.facing,t:pose.t,enhanced:pose.airborne,color:pose.color};
  if(!previousDash||current.t<previousDash.t)dashInk.push(current);
  else if(time>previousDash.time&&Math.abs(current.x-previousDash.x)>.5){
   const steps=Math.min(5,Math.ceil(Math.abs(current.x-previousDash.x)/8));
   for(let i=1;i<=steps;i++){
    const mix=i/steps;
    dashInk.push({
     x:previousDash.x+(current.x-previousDash.x)*mix,
     y:previousDash.y+(current.y-previousDash.y)*mix,
     time:previousDash.time+(time-previousDash.time)*mix,dir:current.dir,t:current.t,enhanced:current.enhanced,color:current.color
    });
   }
  }
  previousDash=current;
 }else previousDash=null;

 while(dashInk.length&&(time-dashInk[0].time>(dashInk[0].enhanced?.245:.18)||dashInk.length>32))dashInk.shift();
 if(!dashInk.length)return;
 ctx.save();
 for(const sample of dashInk){
  const ink=inkFor(sample.color),quick=sample.color==='yellow';
  const age=time-sample.time,life=1-age/(sample.enhanced?.245:.18);
  if(life<=0)continue;
  const tail=sample.x-cam-sample.dir*(9+age*(sample.enhanced?75:40));
  ctx.globalAlpha=life*life*(sample.enhanced?.82:.66);
  for(let i=0;i<(sample.enhanced?5:3);i++){
   const y=g+sample.y-10-i*7+Math.sin(sample.x*.24+i)*4+age*(i-1)*24;
   const length=(10+i*2+(quick?16:sample.enhanced?11:0))*life;
   if(i===1&&life>.6)inkSpark(tail+i*1.5,y,sample.dir*length,-life,1.25,ink);
   else inkDrop(tail+i*1.5,y,sample.dir*length,-i*life,
    1+life*.75,i===0?ink.shade:ink.body);
  }
 }
 ctx.restore();
}

function drawAirRollTrail(trail,ground,cam){
 const x=Math.round(trail.x/2)-cam,y=ground+Math.round((trail.y-GROUND)/2);
 const age=clampInk(trail.age/trail.duration);
 const fan=easeInk(age/.17);
 if(fan<1)drawAirRollArc(trail,x,y,ground,1-fan);
 if(fan>0)drawOuterInkArc(x,y,ground,trail,age,fan);
}
function drawAirRollArc(trail,x,y,ground,opacity){
 if(!combatSheet.ready||trail.roll<=0)return;
 const {active,range,backReach,stepDistance,enhanced}=trail;
 const grip=inkBladeAxis(combatSheet.frames[trail.frame],trail);
 const length=Math.hypot(grip.vx,grip.vy);
 const ux=grip.vx/length,uy=grip.vy/length;
 const head=trail.roll,tail=Math.max(0,head-.76);
 const bladeReach=length*1.43;
 const frontReach=Math.max(1.18,range/(2*bladeReach));
 const rearReach=Math.min(.94,backReach/(2*bladeReach));
 const release=easeInk(trail.age/trail.duration);
 const fade=(1-release)*opacity;
 const sample=p=>{
  const {tilt,tuck}=airRollRig(p);
  const cosine=Math.cos(tilt),sine=Math.sin(tilt);
  // Local positive X is the direction of the attack. The canvas mirrors it with the pose.
  const front=easeInk((ux*cosine-uy*sine+.34)/1.13);
  const start=rearReach*.7+(1-rearReach*.7)*front;
  const outer=rearReach+(frontReach-rearReach)*front;
  const age=(head-p)*active+trail.age;
  const radius=start+(outer-start)*easeInk(age/.135)+release*(.035+.12*front);
  const rise=trail.dropDistance*(head*head-p*p)/2;
  const trailX=stepDistance*(head-p)/2;
  const point=reach=>{
   const px=grip.x+ux*bladeReach*reach+uy*3.2*reach*reach;
   const py=(grip.y+uy*bladeReach*reach-ux*3.2*reach*reach+19)*tuck;
   return [px*cosine-py*sine-trailX+release*front*7,y-19-rise+px*sine+py*cosine+release*1.8];
  };
  return {front,radius,point,bodyReach:.79+.21*front};
 };
 ctx.save();
 const limit=enhanced?Math.max(170,Math.ceil(range*.8)):170;
 ctx.beginPath();ctx.rect(x-limit,y-240,limit*2,ground-y+240);ctx.clip();
 ctx.translate(x,0);ctx.scale(trail.facing,1);
 for(let i=0;i<26;i++){
  const a=tail+(head-tail)*i/26,b=Math.min(head,tail+(head-tail)*(i+1.1)/26);
  const distance=head-(a+b)/2,age=distance*active+trail.age;
  const from=sample(a),to=sample(b);
  const front=(from.front+to.front)/2;
  const body=clampInk(1-age/.085)*(.5+.5*front)*opacity;
  const wave=easeInk(age/.035)*(1-.54*distance/.76)*fade*(.39+.61*front);
  const ra=from.radius,rb=to.radius,wa=from.bodyReach,wb=to.bodyReach;
  const width=(.085+.18*front)*(1-release*.24)*(enhanced?1.52:1);
  if(body>0){
   ctx.globalAlpha=body*.86;
   inkShape([from.point(wa),to.point(wb+.03),to.point(wb-width),from.point(wa-width*.7)],ink.body);
   ctx.globalAlpha=body*.84;
   inkShape([from.point(wa-.02),to.point(wb+.02),to.point(wb-.07),from.point(wa-.045)],ink.wet);
  }
  if(i%5!==1||age<.085){
   ctx.globalAlpha=wave*.57;
   inkShape([from.point(ra+.028),to.point(rb+.04),to.point(rb-width*1.23),from.point(ra-width)],ink.shade);
   ctx.globalAlpha=wave;
   inkShape([from.point(ra),to.point(rb+.02),to.point(rb-width),from.point(ra-width*.7)],ink.body);
   ctx.globalAlpha=wave*.96;
   inkShape([from.point(ra+.02),to.point(rb+.03),to.point(rb-.024-.019*front),from.point(ra-.02)],ink.wet);
  }
  if(i%3===1&&(front>.28||i%2===0)){
   const [px,py]=from.point(ra+.045+i%4*.028*front+release*.095*front);
   const [nextX,nextY]=to.point(rb+.04+.07*front+release*.095*front);
   const size=(1+.56*front)*(1-.55*release)*(enhanced?1.37:1);
   ctx.globalAlpha=wave*.91;
   inkSpark(px,py,(nextX-px)*.8,(nextY-py)*.8,size);
  }
 }
 ctx.restore();
}
function drawOuterInkArc(x,y,ground,trail,age,blend){
 const {range,facing,enhanced}=trail;
 const outward=1-(1-age)**2;
 const fade=blend*(1-easeInk((age-.14)/.86));
 const separation=easeInk((age-.23)/.75);
 const spread=.69+outward*.18;
 const pitch=-.25-clampInk((26-(ground-y))/26)*.24;
 const radius=range/2;
 const point=(u,reach)=>{
  const angle=pitch+(u*2-1)*spread;
  return [Math.cos(angle)*reach,Math.sin(angle)*reach*.89];
 };
 const reachAt=u=>radius*(.81+outward*.32+.068*Math.sin(u*Math.PI)+.015*Math.sin(u*35));
 const thicknessAt=u=>(1.4+7.6*Math.sin(u*Math.PI)**.72)*(1-separation*.57)*(enhanced?1.46:1);

 ctx.save();
 const limit=enhanced?Math.ceil(radius*1.72):150;
 ctx.beginPath();ctx.rect(x-limit,y-limit,limit*2,ground-y+limit);ctx.clip();
 ctx.translate(x+facing*3,y-23);ctx.scale(facing,1);
 for(let i=0;i<24;i++){
  const u=(i+.5)/24;
  const grain=(i*13%23)/23;
  const taper=.24+.76*Math.sin(u*Math.PI)**.47;
  const gap=.025+separation*(.12+grain*.28);
  const a=(i+gap)/24,b=Math.min(1,(i+1.12-gap)/24);
  const drift=separation*(2+grain*13);
  const aReach=reachAt(a)+drift,bReach=reachAt(b)+drift;
  const aWidth=thicknessAt(a),bWidth=thicknessAt(b);
  ctx.globalAlpha=fade*taper*.60;
  inkShape([point(a,aReach),point(b,bReach),point(b,bReach-bWidth*1.27),point(a,aReach-aWidth*1.27)],ink.shade);
  ctx.globalAlpha=fade*taper*(.73+.22*grain);
  inkShape([point(a,aReach+.65),point(b,bReach+.65),point(b,bReach-bWidth*.80),point(a,aReach-aWidth*.80)],ink.body);
  ctx.globalAlpha=fade*taper*(.56+.37*grain);
  inkShape([point(a,aReach),point(b,bReach),point(b,bReach-bWidth*.30),point(a,aReach-aWidth*.30)],i%7===2?ink.glint:ink.wet);
 }

 const particles=enhanced?39:27;
 for(let i=0;i<particles;i++){
  const start=.15+(i%7)*.046;
  const flight=clampInk((age-start)/(1-start));
  if(flight<=0)continue;
  const u=(i+.5)/particles+(i%3-1)*flight*.077;
  const reach=reachAt(u)*(.99+(i%5)*.018+flight*(.19+(i%4)*.064));
  const [px,py]=point(u,reach);
  const [tailX,tailY]=point(u,reach-(3+i%4*1.5)*(1-flight*.64));
  const size=(.78+(i%4)*.28)*(1-flight*.61);
  ctx.globalAlpha=blend*easeInk(flight/.20)*(1-flight)**1.5;
  if(i%5===0)inkSpark(px,py,px-tailX,py-tailY,size);
  else inkDrop(px,py,px-tailX,py-tailY,size,i%3?ink.wet:ink.body);
 }
 ctx.restore();
}
function drawAirWake(x,y,ground,pose){
 const dive=pose.slash==='airRoll';
 const flow=clampInk((pose.t-pose.windup)/pose.active);
 const fade=easeInk(flow*5)*easeInk((pose.windup+pose.active+.085-pose.t)/.085);
 if(fade<=0)return;
 ctx.save();
 ctx.globalAlpha=fade*(dive?.31:.48);
 for(let i=0;i<8;i++){
  const age=(pose.t*2.8+i*.173)%1;
  const px=x-pose.facing*(10+age*(dive?17:39)+i%3*(dive?3:5));
  const py=Math.min(ground-1,y-12+((i*13)%19)-age*(dive?33:7));
  inkDrop(px,py,pose.facing*(3+age*6),dive?-5-age*7:0,1.35-age*.65,i%3?ink.body:ink.wet);
 }
 ctx.restore();
}
function drawAirLanding(landing,g,cam){
 const life=1-landing.age/landing.duration;
 const x=Math.round(landing.x/2)-cam,travel=1-life;
 ctx.save();
 for(let i=0;i<(landing.enhanced?19:11);i++){
  const side=i<3?-landing.facing:landing.facing;
  const reach=(5+i*3.5)*(1+travel*.8);
  ctx.globalAlpha=life*life*(i%3===0?.78:.55);
  const py=g-1-Math.sin(travel*Math.PI)*(i%4)*(landing.enhanced?3.5:2);
  if(landing.enhanced&&i%4===1)inkSpark(x+side*reach,py,side*(4+i%4),-1.2,2*life);
  else inkDrop(x+side*reach,py,side*(3+i%4),-.7,1.4*life,i%3?ink.body:ink.wet);
 }
 ctx.restore();
}
function drawAirCharge(x,y,ground,pose){
 const charge=pose.charge,formed=easeInk(pose.t/.13);
 const radius=17+charge*17,depth=4+charge*3,center=Math.min(ground-2,y+2);
 const point=(a,reach)=>[Math.cos(a)*radius*reach,Math.sin(a)*depth*reach];
 ctx.save();ctx.translate(x,center);ctx.scale(pose.facing,1);
 for(let i=0;i<14;i++){
  if(i%6===4)continue;
  const a=(i/14+pose.t*.42)*Math.PI*2,b=a+.36;
  const light=.55+.45*Math.sin(a+pose.t*7)**2;
  ctx.globalAlpha=formed*light*(.35+charge*.43);
  inkShape([point(a,1),point(b,1.03),point(b,.78),point(a,.84)],i%3?ink.body:ink.wet);
 }
 for(let i=0;i<16;i++){
  const p=(pose.t*(1.35+i%3*.15)+i*.371)%1;
  const side=i%2===0?-1:1;
  const px=side*(7+i%6*4)*(1-p*.49);
  const py=4-p*(23+i%4*9+charge*13);
  ctx.globalAlpha=formed*Math.sin(p*Math.PI)*(.43+charge*.54);
  if(i%5===0)inkSpark(px,py,-side*2,-5,1.3+charge*.6);
  else inkDrop(px,py,-side*2,-4,1.1+charge*.31,ink.body);
 }
 ctx.restore();
}
function drawJumpRing(ring,g,cam){
 const p=ring.age/GameConfig.player.jump.secondRingDuration,life=1-p;
 const x=Math.round(ring.x/2)-cam,y=g+(ring.y-GROUND)/2-2+p*3;
 const radius=6+easeInk(p)*25,depth=2+p*5;
 const point=a=>[x+Math.cos(a)*radius,y+Math.sin(a)*depth];
 ctx.save();
 for(let i=0;i<24;i++){
  if((i+1)%9===0||(p>.48&&i%4===1))continue;
  const a=i*Math.PI/12,b=(i+1)*Math.PI/12;
  const [x1,y1]=point(a),[x2,y2]=point(b);
  ctx.globalAlpha=life*.48;
  line(x1,y1+1,x2,y2+1,C.dark);
  ctx.globalAlpha=life*(.66+Math.sin(a)*.23);
  line(x1,y1,x2,y2,'#f5f5f5');
 }
 ctx.restore();
}
function heroSprite(s,pose){
 const sheet=pose&&combatSheet.ready?combatSheet:s.jumpPose&&jumpSheet.ready?jumpSheet:!s.moving&&idleSheet.ready?idleSheet:heroSheet;
 if(!sheet.ready)return null;
 const index=sheet===combatSheet?pose.frame:sheet===jumpSheet?s.jumpFrame:s.moving?4+s.frame:Math.floor(s.time*3)%4;
 return {sheet,index,frame:sheet.frames[index],unit:sheet.unit};
}
function heroMask({sheet,index,frame,unit}){
 sheet.masks??=new Map();
 if(sheet.masks.has(index))return sheet.masks.get(index);
 const silhouette=document.createElement('canvas'),border=document.createElement('canvas');
 silhouette.width=border.width=Math.round(frame.w*unit)+2;
 silhouette.height=border.height=Math.round(frame.h*unit)+2;
 const shape=silhouette.getContext('2d');
 shape.imageSmoothingEnabled=false;
 shape.drawImage(tintedHero(sheet),frame.x,frame.y,frame.w,frame.h,1,1,silhouette.width-2,silhouette.height-2);
 shape.globalCompositeOperation='source-in';shape.fillStyle='#0c0c0c';shape.fillRect(0,0,silhouette.width,silhouette.height);
 const rim=border.getContext('2d');
 for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]])rim.drawImage(silhouette,dx,dy);
 rim.globalCompositeOperation='destination-out';rim.drawImage(silhouette,0,0);
 const drawn={silhouette,border,rims:new Map()};
 sheet.masks.set(index,drawn);return drawn;
}
function drawHeroRim(sprite,id){
 const mask=heroMask(sprite);
 if(!mask.rims.has(id)){
  const rim=document.createElement('canvas');rim.width=mask.border.width;rim.height=mask.border.height;
  const light=rim.getContext('2d');
  light.drawImage(mask.border,0,0);light.globalCompositeOperation='source-in';
  light.fillStyle=ColorSystem.get(id).hex;light.fillRect(0,0,rim.width,rim.height);
  mask.rims.set(id,rim);
 }
 ctx.save();ctx.globalAlpha*=.39;
 ctx.drawImage(mask.rims.get(id),sprite.frame.dx-1,sprite.frame.dy-1);
 ctx.restore();
}
function drawHeroGhost(sample,x,y,opacity){
 const pose=sample.pose,sprite=heroSprite(sample,pose);
 if(!sprite)return;
 ctx.save();
 ctx.translate(x-(pose?.facing??sample.facing)*counterSetback(pose),y);
 ctx.scale(pose?.facing??sample.facing,1);
 if(sprite.sheet===combatSheet&&(pose.kind==='air'||pose.airborne)){
  const rig=airRig(pose);
  ctx.translate(0,-19);ctx.rotate(rig.tilt);ctx.scale(1,rig.tuck);ctx.translate(0,19);
 }
 ctx.globalAlpha*=opacity;
 ctx.drawImage(heroMask(sprite).silhouette,sprite.frame.dx-1,sprite.frame.dy-1);
 ctx.restore();
}
// Both roots share one upper-back socket in the character's facing/pose space.
function heroTransform(x,y,s,pose,sheet){
 const strike=s.activeColor==='blue'?s.blueMotion?.strike:null;
 const direction=strike&&strike.age<(strike.volley?.25:.17)?strike.dir:(pose?.facing??s.facing),setback=counterSetback(pose);
 ctx.translate(Math.round(x)-direction*setback,Math.round(y));ctx.scale(direction,1);
 let tilt=0;
 if(sheet===combatSheet&&(pose.kind==='air'||pose.airborne)){
  const rig=airRig(pose);tilt=rig.tilt;
  ctx.translate(0,-19);ctx.rotate(tilt);ctx.scale(1,rig.tuck);ctx.translate(0,19);
 }
 if(sheet===combatSheet&&!s.finalBlack&&redGroundLight(pose)){
  const rig=redGroundRig(pose);tilt=rig.tilt;
  ctx.translate(0,-19);ctx.rotate(tilt);ctx.scale(1,rig.tuck);ctx.translate(0,19);
 }
 if(strike){
  const age=strike.age;
  const twist=strike.volley?.16*blueBurstBeat(age):.24*Math.exp(-age*15)*(Math.cos(age*28)>.0?1:-.24);
  const aimTilt=-strike.dy*.19;
  ctx.translate(-twist*8,-20);ctx.rotate(-twist+aimTilt*Math.exp(-age*12));ctx.translate(0,20);
 }
 return {direction,setback,tilt};
}
function blueBurstBeat(age){
 if(age<.035)return -.27*clampInk(age/.035);
 if(age<.076)return -.27+1.27*clampInk((age-.035)/.041);
 return Math.exp(-(age-.076)*8.8);
}
function drawBlueWings(x,y,s){
 const c=s.combat,charges=c?.blueCharges||0,m=s.blueMotion;
 const clock=m?.clock??s.time,wingAge=m?.wingAge??10,strike=m?.strike,vortex=m?.vortex||0;
 const pose=c?.enabled?c.pose:null,sprite=heroSprite(s,pose);
 const natural=m?.open??(s.blueFlying?1:.63);
 const lift=s.blueFlying?Math.sin(Math.min(1,wingAge/.29)*Math.PI)*Math.exp(-wingAge*1.1):0;
 const land=m?.wing==='perch'?Math.exp(-wingAge*12):0;
 ctx.save();
 heroTransform(x,y,s,pose,sprite?.sheet);
 const leaning=!!s.jumpPose||s.moving;
 ctx.translate(leaning?-8:-5,leaning?-33:-32);
 // Draw the foreshortened far wing first. Both roots still share the upper-back socket.
 for(const side of [1,-1]){
  const far=side===1,phase=clock*(s.blueFlying?12:6)+(far?.52:0),flap=Math.sin(phase);
  const volley=strike?.volley?blueBurstBeat(strike.age):0;
  const flick=strike&&!strike.volley?(far?.27:1)*Math.exp(-strike.age*17)*Math.cos(strike.age*25):0;
  const chatter=strike?.volley&&strike.age>.075&&strike.age<strike.life-.11
   ?Math.sin(strike.age*40+(far?1.65:0))*.10:0;
  const spread=clampInk((natural+.088*flap+.23*lift-.11*land+.31*volley+.22*flick-.14*vortex)/1.34)*1.34;
  const angle=(s.blueFlying?.26:.17)*flap+.63*lift+.19*land-.37*volley-.40*flick+.28*vortex+chatter;
  ctx.save();ctx.scale(side*(far?.74:1),far?.88:1);ctx.rotate(angle+(far?-.055:0));
  // Secondary feathers carry the lower silhouette from the shoulder to the train.
  inkShape([[0,0],[12*spread,-1],[30*spread,5],[34*spread,11],[28*spread,13],[28*spread,20],[21*spread,18],[20*spread,24],[13*spread,18],[9*spread,24],[6*spread,13],[2,8]],'#060b19');
  for(let j=0;j<4;j++){
   const tipX=(34-j*7)*spread,tipY=11+j*4;
   inkShape([[5+j*.7,2+j*1.7],[(22-j*4)*spread,6+j*4],[tipX,tipY],[tipX-4*spread,tipY+3],[tipX-8*spread,tipY-1],[5+j*.7,8+j*1.3]],j%2?'#172846':'#203757');
   inkShape([[(17-j*3)*spread,9+j*3],[tipX,tipY],[tipX-4*spread,tipY+2],[tipX-8*spread,tipY]],j<2?'#4e83ba':'#365a8a');
  }
  inkShape([[0,0],[8,-7],[22*spread,-18],[33*spread,-23],[29*spread,-14],[37*spread,-17],[31*spread,-8],[35*spread,-9],[25*spread,2],[21*spread,7],[12*spread,5],[6,5],[0,3]],'#050811');
  inkShape([[3,4],[9,-8],[32*spread,-24],[27*spread,-16],[16*spread,-9]],'#183574');
  for(let i=0;i<5;i++){
   const t=i*.2,fx=(29+t*11)*spread,fy=-21+t*29;
   const lit=i<charges;
   inkShape([[8+t*8,-4+t*11],[fx,fy],[fx-3*spread,fy+5],[fx-9*spread,fy+8],[11+t*7,5+t*3]],lit?'#1245a4':'#12192f');
   if(lit){
    inkShape([[fx-12*spread,fy+7],[fx,fy],[fx-2*spread,fy+4],[fx-8*spread,fy+5]],'#5adfff');
    box(Math.round(fx-2),Math.round(fy+1),2,1,'#dbffff');
   }else if(i===0)inkShape([[fx-8*spread,fy+4],[fx,fy],[fx-3*spread,fy+4]],'#244fa5');
   const gleam=Math.max(0,.78*volley+.56*flick+.29*lift);
   if(gleam>.06){
    ctx.save();ctx.globalAlpha=Math.min(.85,gleam);
    inkShape([[fx-14*spread,fy+6],[fx,fy],[fx-4*spread,fy+4],[fx-12*spread,fy+7]],'#75e9ff');
    ctx.restore();
   }
  }
  ctx.restore();
 }
 ctx.restore();
 if(!s.grounded&&s.jumpKind!=='none'&&(s.blueFlying||s.blueStamina<.999)){
  const p=clampInk(s.blueStamina);
  ctx.save();ctx.lineCap='round';ctx.lineWidth=1.4;
  ctx.strokeStyle='#112747';ctx.beginPath();ctx.arc(x,y+1,13,.10*Math.PI,.90*Math.PI);ctx.stroke();
  if(p>0){ctx.strokeStyle='#5ee4ff';ctx.beginPath();ctx.arc(x,y+1,13,.10*Math.PI,(.10+.8*p)*Math.PI);ctx.stroke();}
  ctx.restore();
 }
}
function drawBlueCombat(c,g,cam){
 for(const a of c.blueFeathers||[]){
  if(a.stage==='queued')continue;
  const x=a.x/2-cam,y=g+(a.y-GROUND)/2,tail=a.volley?(a.stage==='hover'?7:21):10,d=a.volley?3:2;
  ctx.save();
  ctx.strokeStyle='#2254b4';ctx.lineWidth=d;ctx.beginPath();ctx.moveTo(x,y);
  ctx.quadraticCurveTo(x-a.dx*tail*.48-a.dy*2,y-a.dy*tail*.48+a.dx*2,x-a.dx*tail,y-a.dy*tail);ctx.stroke();
  ctx.strokeStyle='#5cedff';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-a.dx*tail*.78,y-a.dy*tail*.78);ctx.stroke();
  if(a.volley){
   inkShape([[x+a.dx*4,y+a.dy*4],[x-a.dy*2,y+a.dx*2],[x-a.dx*4,y-a.dy*4],[x+a.dy*2,y-a.dx*2]],'#89eeff');
  }
  box(Math.round(x),Math.round(y),2,1,'#e3fcff');
  ctx.restore();
 }
}
// Butterfly shape in local space, with independently projected wing halves.
const blueButterfliesSpec=[
 [-2.63,178,.82,1.10,.72],[-2.02,141,.66,.91,1.91],[-1.40,170,.91,1.28,4.51],
 [-.76,181,1.07,1.62,2.61],[-.26,152,.82,1.04,5.65],[.54,134,1.10,1.49,3.47]
];
function inkButterfly(x,y,size,heading,phase,alpha){
 ctx.save();ctx.translate(x,y);ctx.rotate(heading);ctx.scale(size,size);ctx.globalAlpha*=alpha;
 for(const side of [-1,1]){
  const span=.20+.80*Math.abs(Math.cos(phase+side*.22));
  ctx.save();ctx.scale(side*span,1);
  ctx.beginPath();ctx.moveTo(.4,-1);
  ctx.bezierCurveTo(3.2,-6.8,7.4,-8.8,9.1,-6.6);
  ctx.bezierCurveTo(10.1,-4.2,8,-.8,4.3,.3);
  ctx.bezierCurveTo(7.1,1.0,6.1,5.5,4.2,5.5);
  ctx.quadraticCurveTo(2.5,4.1,.4,1.2);ctx.closePath();
  ctx.fillStyle='#000';ctx.fill();
  ctx.lineWidth=.48;ctx.strokeStyle='#398cea';ctx.stroke();
  ctx.lineWidth=.38;ctx.strokeStyle='#4cbded';
  ctx.beginPath();ctx.moveTo(.5,.5);ctx.quadraticCurveTo(3.3,-2.7,7.8,-6.3);
  ctx.moveTo(3,-2);ctx.quadraticCurveTo(4.9,-2.0,7.6,-2.8);
  ctx.moveTo(.6,.7);ctx.quadraticCurveTo(3.5,1.5,4.7,4.2);ctx.stroke();
  ctx.restore();
 }
 ctx.lineCap='round';ctx.lineWidth=1.32;ctx.strokeStyle='#000';ctx.beginPath();ctx.moveTo(0,-2.9);ctx.lineTo(0,3.3);ctx.stroke();
 ctx.lineWidth=.44;ctx.strokeStyle='#2c83d5';ctx.beginPath();ctx.moveTo(0,-2.2);ctx.lineTo(0,2.5);
 ctx.moveTo(0,-2);ctx.quadraticCurveTo(-.7,-4,-2.3,-4.7);
 ctx.moveTo(0,-2);ctx.quadraticCurveTo(.7,-4,2.3,-4.7);ctx.stroke();
 ctx.restore();
}
function drawBlueVortex(x,y,s){
 const m=s.blueMotion;if(!m?.vortex&&!m?.guardCue)return;
 const spin=(m.clock??s.time)*10,power=m.vortex,entry=(m.guardCue||0)/.2;
 ctx.save();ctx.translate(x-2*s.facing,y-25);
 if(entry>0){
  const spread=1-entry,rx=20+30*spread;
  ctx.globalAlpha=.86*entry;ctx.strokeStyle='#4a9af7';ctx.lineWidth=3;
  ctx.beginPath();ctx.ellipse(0,2,rx,rx*.69,-.32*s.facing,.13,Math.PI*2-.30);ctx.stroke();
  ctx.strokeStyle='#b5f5ff';ctx.lineWidth=1.45;
  ctx.beginPath();ctx.ellipse(0,2,rx,rx*.69,-.32*s.facing,.2,2.8);ctx.stroke();
 }
 for(let i=0;i<3;i++){
  const begin=spin*(i===1?-.77:1)+i*Math.PI*2/3,extent=1.36+i*.16,r=20+i*7;
  const rotation=i===1?.72:-.32*s.facing;
  ctx.save();ctx.rotate(rotation);
  ctx.globalAlpha=power*(.64+i*.11);ctx.strokeStyle='#14345e';ctx.lineWidth=5-i*.5;
  ctx.beginPath();ctx.ellipse(0,0,r,r*.56,0,begin,begin+extent);ctx.stroke();
  ctx.strokeStyle=i===1?'#55c4f7':'#a8f4ff';ctx.lineWidth=i===1?2.05:1.55;
  ctx.beginPath();ctx.ellipse(0,0,r,r*.56,0,begin+.14,begin+extent);ctx.stroke();
  const a=begin+extent,fx=Math.cos(a)*r,fy=Math.sin(a)*r*.56;
  inkShape([[fx-5,fy+2],[fx-1,fy-3],[fx+5,fy-1],[fx,fy+2]],i===1?'#71d4ff':'#c4f8ff');
  ctx.restore();
 }
 ctx.restore();
}
function drawBlueRelease(x,y,strike){
 if(!strike)return;
 const {age,volley,dx,dy,charges,dir}=strike;
 if(age>(volley?.23:.105))return;
 const ink=volley?clampInk((age-.018)/.038)*Math.exp(-Math.max(0,age-.059)*14):Math.exp(-age*19);
 if(ink<.03)return;
 ctx.save();ctx.translate(x-dir*3,y-28);ctx.rotate(Math.atan2(dy,dx||dir));
 ctx.globalAlpha=Math.min(.93,ink);
 const length=(volley?31+charges*2:17)+age*(volley?104:60);
 const spread=volley?17+charges*.9:6;
 ctx.strokeStyle=volley?'#5298ef':'#4595df';ctx.lineWidth=volley?3:1.7;
 ctx.beginPath();ctx.moveTo(-11,-spread*.65);ctx.quadraticCurveTo(length*.34,-spread*1.65,length,0);
 ctx.quadraticCurveTo(length*.19,spread*1.25,-10,spread*.64);ctx.stroke();
 ctx.strokeStyle='#c4fbff';ctx.lineWidth=volley?1.45:1;ctx.beginPath();ctx.moveTo(-5,-spread*.28);
 ctx.quadraticCurveTo(length*.41,-spread*.89,length*.83,0);ctx.stroke();
 if(volley){
  for(let i=0;i<12;i++){
   const radial=i%2?-1:1,step=(i%6)/5,px=-14+length*step,py=radial*(.42+step*.81)*spread;
   inkShape([[px-4-step*3,py+radial*3],[px+5,py],[px,py+radial*4]],i%3===0?'#d6fbff':'#367dcd');
  }
 }
 ctx.restore();
}
function blueImpactStage(c,g,cam,zoom){
 const hit=c?.blueWave;if(!hit)return null;
 const {age,x,y}=hit,fx=GameConfig.colors.blue.parry.presentation;
 const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches===true;
 const shakeT=clampInk(age/fx.shakeTime);
 const amplitude=reduced||shakeT>=1?0:fx.shakePx*(Math.exp(-5.8*shakeT)-Math.exp(-5.8))/(1-Math.exp(-5.8));
 const seq=Math.floor(age*120)+1;
 const angle=seq*2.39996+(hit.seed||0);
 const zoomT=clampInk(age/fx.zoomTime),punchAt=.20;
 const envelope=zoomT<punchAt?1-(1-zoomT/punchAt)**2:(1-clampInk((zoomT-punchAt)/(1-punchAt)))**2;
 const scale=1+(reduced?0:fx.zoomAmount*envelope);
 return {x:Math.round(x/2)-cam,y:g+Math.round((y-GROUND)/2),age,reduced,amplitude,scale,
  dx:Math.round(Math.cos(angle)*amplitude/zoom)||0,dy:Math.round(Math.sin(angle)*amplitude/zoom)||0,
  flash:reduced?0:1-clampInk(age/fx.flashTime),tint:1-clampInk(age/.31)};
}
function drawBlueImpactGrade(w,h,stage){
 if(!stage||stage.tint<=0)return;
 ctx.save();ctx.setTransform(1,0,0,1,0,0);
 const glass=ctx.createRadialGradient(stage.x,stage.y,11,stage.x,stage.y,Math.max(30,w*.58));
 glass.addColorStop(0,'#1a79af12');glass.addColorStop(.28,'#12334b76');
 glass.addColorStop(.75,'#081a35be');glass.addColorStop(1,'#030916dd');
 ctx.globalAlpha=stage.tint*(stage.reduced?.29:.84);ctx.fillStyle=glass;ctx.fillRect(0,0,w,h);
 if(stage.flash>0){
  ctx.globalAlpha=stage.flash*.65;ctx.fillStyle='#02070f';ctx.fillRect(0,0,w,h);
  const pulse=ctx.createRadialGradient(stage.x,stage.y,5,stage.x,stage.y,Math.max(35,w*.21));
  pulse.addColorStop(0,'#88e9ffaf');pulse.addColorStop(.22,'#1665b9a0');pulse.addColorStop(1,'#04112700');
  ctx.globalAlpha=stage.flash*.88;ctx.fillStyle=pulse;ctx.fillRect(0,0,w,h);
 }
 ctx.restore();
}
function drawBlueFracture(hx,hy,s,stage){
 const age=stage.age,fx=GameConfig.colors.blue.parry.presentation;
 const dissolve=1-clampInk(age/.045),returning=clampInk((age-.207)/.043);
 const ghost=age<.045?dissolve*.88:age>=.207&&age<fx.reform?returning*.90:0;
 if(ghost>0){
  const pose=s.combat?.pose,sprite=heroSprite(s,pose);
  if(sprite){
   ctx.save();heroTransform(hx,hy,s,pose,sprite.sheet);
   ctx.globalAlpha=ghost;drawHeroRim(sprite,'blue');
   ctx.drawImage(heroMask(sprite).silhouette,sprite.frame.dx-1,sprite.frame.dy-1);
   ctx.restore();
  }
 }
 if(age>=fx.reform)return;
 ctx.save();ctx.globalAlpha=.75*Math.max(dissolve,returning);
 for(let i=0;i<12;i++){
  const x=hx+(i*13%25)-12,y=hy-40+(i*11%38);
  const drift=(age<.045?1-dissolve:1-returning)*(i%3+3);
  inkShape([[x-drift,y],[x-drift+3,y-2],[x-drift+5,y+1],[x-drift+1,y+2]],i%4?'#030a16':'#1d659c');
 }
 ctx.restore();
}
function drawBlueParry(c,g,cam,zoom){
 const hit=c.blueWave;if(!hit)return 0;
 const fx=GameConfig.colors.blue.parry.presentation;
 const {x,y,age}=hit,cx=Math.round(x/2)-cam,cy=g+Math.round((y-GROUND)/2);
 const pulse=clampInk(age/fx.ringTime),ringLimit=fx.ringPx/zoom;
 if(pulse<1){
  const radius=12+(ringLimit-12)*(1-(1-pulse)**3),alpha=1-pulse*pulse;
  ctx.save();ctx.translate(cx,cy);
  for(const [m,ink,width,alphaMul] of [[1,'#061938',8,1],[1,'#164fac',5.2,1],[1,'#8aecff',1.8,1],[.81,'#448de2',2.7,.86]]){
   ctx.strokeStyle=ink;ctx.globalAlpha=alpha*alphaMul;ctx.lineWidth=width;
   ctx.beginPath();ctx.ellipse(0,0,m*radius,m*radius*.62,-.08,0,Math.PI*2);ctx.stroke();
  }
  for(let i=0;i<13;i++){
   const a=i*2.39996,dx=Math.cos(a),dy=Math.sin(a),rx=radius*(.85+(i%4)*.079),px=dx*rx,py=dy*rx*.62;
   ctx.globalAlpha=alpha*(.50+(i%3)*.14);
   inkShape([[px-3,py-2],[px+dx*(8+i%4),py+dy*7],[px+2,py+2],[px-3,py+1]],i%3?'#2376d0':'#b9f8ff');
  }
  ctx.restore();
 }
 const t=age,scatter=1-Math.exp(-t*9),breakup=clampInk((age-fx.breakupStart)/(GameConfig.colors.blue.parry.waveLife-fx.breakupStart));
 for(const [i,[angle,speed,depth,size,phase]] of blueButterfliesSpec.entries()){
  const a=angle+(hit.flip?-Math.PI-2*angle:0),dir=Math.cos(a),rise=Math.sin(a);
  const range=9+(speed/3.05)*scatter+speed*t*.27;
  const bx=cx+dir*range*depth+Math.sin(t*15+phase)*4*scatter;
  const by=cy+rise*range*.82-21*t+Math.sin(t*17+i)*3*scatter;
  const wing=age*(33+i*4.7)+phase,heading=dir*.56+Math.sin(age*8+phase)*.22;
  const grow=.49+.51*clampInk(age/.045),scale=size*grow*(1+.12*scatter);
  if(breakup>0){
   ctx.save();ctx.globalAlpha=(1-breakup)*.89;
   for(let j=0;j<8;j++){
    const a2=j*2.39996+phase,fan=breakup*(5+j*1.8),px=bx+Math.cos(a2)*(4+fan)-dir*10*breakup;
    const py=by+Math.sin(a2)*(3+fan*.72)+(j%3-1)*breakup*5;
    inkShape([[px-1,py],[px+.9,py-1],[px+2.3,py+.4],[px-.4,py+1.35]],j%3?'#020913':'#47a7e3');
   }
   ctx.restore();
  }
  inkButterfly(bx,by,scale,heading,wing,1-breakup);
 }
 return blueButterfliesSpec.length;
}
const heroHitOpacity=s=>s.combat?.hurtIFrames>0&&!(s.combat.blueIFrames>0)&&Math.floor(s.time*20)%2?.45:1;
function hero(x,g,s,ground){
 const pose=s.combat?.enabled?redContactPose(s):null;
 const sprite=heroSprite(s,pose);
 const sheet=sprite?.sheet;
 if(sprite){
  const {frame:f,unit:u}=sprite;
  ctx.save();
  if(pose?.slash==='airRoll'){
   ctx.beginPath();ctx.rect(x-100,g-100,200,ground-g+100);ctx.clip();
  }
  const {direction,setback,tilt}=heroTransform(x,g,s,pose,sheet);
  ctx.globalAlpha*=heroHitOpacity(s);
  ctx.imageSmoothingEnabled=false;
  let handInk;
  if(sheet===combatSheet){
   const contactX=pose.kind==='counter'&&Number.isFinite(s.x)?(pose.targetX-s.x)*direction/2+setback:null;
   handInk=drawInkBlade(f,pose,tilt,contactX,s.combat.queued,s.time);
  }
  if(!s.finalBlack&&s.inkFx&&(s.activeColor==='red'||s.activeColor==='yellow'))drawHeroRim(sprite,s.activeColor);
  if(s.finalBlack){ctx.shadowColor='rgba(185,189,197,.42)';ctx.shadowOffsetX=-.45;ctx.shadowOffsetY=-.65;ctx.shadowBlur=1.3;}
  ctx.drawImage(tintedHero(sheet,s.finalBlack?'black':s.activeColor),f.x,f.y,f.w,f.h,f.dx,f.dy,Math.round(f.w*u),Math.round(f.h*u));
  if(s.finalBlack){ctx.shadowBlur=0;ctx.shadowOffsetX=ctx.shadowOffsetY=0;}
  if(handInk)drawKatanaHandInk(handInk);
  ctx.restore();return;
 }
 // Small neutral loading silhouette; the finished movement always uses the atlas.
 box(x-5,g-15,4,15,C.ink);box(x+1,g-15,4,15,C.ink);box(x-8,g-34,17,22,C.deep);steppedOval(x+1,g-40,9,8,C.dark);box(x+5,g-42,3,3,C.red);
}

function npc(x,g,guard,t){const p=guard?{robe:C.stone,fold:C.mid,head:C.light}:{robe:'#a8a8a8',fold:'#7b7b7b',head:'#bababa'};
 box(x-4,g-5,3,5,C.dark);box(x+2,g-5,3,5,C.dark);box(x-5,g-1,5,1,C.ink);box(x+2,g-1,5,1,C.ink);
 for(let j=0;j<20;j++){const half=4+Math.floor(j/7);box(x-half,g-25+j,half*2+1,1,p.robe);box(x-half,g-25+j,2,1,p.fold);if(j>5)box(x+1,g-25+j,1,1,C.light);}
 box(x-2,g-29,4,5,p.head);steppedOval(x,g-33,5,6,p.head);
 if(guard){box(x-6,g-39,13,5,C.stone);box(x-7,g-35,15,2,C.white);box(x-3,g-43,7,3,C.dark);box(x-5,g-42,3,3,C.dark);box(x-4,g-33,2,5,C.mid);box(x-7,g-26,15,3,C.light);box(x-5,g-16,11,2,C.dark);box(x-11,g-27,10,17,C.mid);box(x-10,g-26,8,15,C.light);box(x-7,g-24,1,11,C.mid);box(x-8,g-20,3,3,C.stone);if(t){box(x-30,g-24,32,1,C.stone);box(x-34,g-24,5,1,C.white);box(x-31,g-25,3,3,C.light);}else{box(x+10,g-43,1,43,C.stone);box(x+9,g-47,3,5,C.white);}}
 else{box(x-5,g-38,10,3,C.dark);box(x-5,g-35,3,3,C.mid);for(let j=0;j<15;j++)box(x+4-Math.floor(j*.45),g-24+j,3,1,p.fold);box(x+4,g-23,2,10,C.stone);}
}
// Cache a one-pixel silhouette and the same pose's yellow mark outline.
function outlineEnemyFrame(width,height,paint){
 const sprite=document.createElement('canvas'),outlined=document.createElement('canvas'),goldOutline=document.createElement('canvas'),hitMask=document.createElement('canvas');
 sprite.width=outlined.width=goldOutline.width=hitMask.width=width;
 sprite.height=outlined.height=goldOutline.height=hitMask.height=height;
 const target=ctx;
 ctx=sprite.getContext('2d');
 paint();
 ctx=target;

 const art=outlined.getContext('2d');
 for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]])art.drawImage(sprite,dx,dy);
 const gold=goldOutline.getContext('2d');
 gold.drawImage(outlined,0,0);
 gold.globalCompositeOperation='source-in';
 gold.fillStyle=yellowInk.wet;
 gold.fillRect(0,0,width,height);
 gold.globalCompositeOperation='destination-out';
 gold.drawImage(sprite,0,0);

 art.globalCompositeOperation='source-in';
 art.fillStyle='#151515';
 art.fillRect(0,0,width,height);
 art.globalCompositeOperation='source-over';
 art.drawImage(sprite,0,0);
 const flash=hitMask.getContext('2d');
 flash.drawImage(sprite,0,0);
 flash.globalCompositeOperation='source-in';
 flash.fillStyle='#ffe5e7';
 flash.fillRect(0,0,width,height);
 return {outlined,goldOutline,hitMask};
}
function drawEnemyFrame(frame,x,y,glow,flash){
 ctx.drawImage(frame.outlined,x,y);
 if(flash>0){
  ctx.save();ctx.globalAlpha*=flash;
  ctx.drawImage(frame.hitMask,x,y);
  ctx.restore();
 }
 if(glow>0){
  ctx.save();ctx.globalAlpha*=glow;
  ctx.drawImage(frame.goldOutline,x,y);
  ctx.restore();
 }
}
const guardFrames=new Map();
function outlinedGuard(x,ground,attacking,glow=0,flash=0){
 const originX=36,originY=49;
 if(!guardFrames.has(attacking))guardFrames.set(attacking,outlineEnemyFrame(50,51,()=>npc(originX,originY,true,attacking)));
 drawEnemyFrame(guardFrames.get(attacking),x-originX,ground-originY,glow,flash);
}


// Large blocks on the native pixel grid; gear stays attached across the combat poses.
const retainerFrames=new Map();
function retainerCoat(heavy,shift,down,foot){
 const w=heavy?15:9,hip=heavy?10:6;
 inkShape([[-hip-2,-20],[-6,-12],[-7-foot,-3],[-13-foot,-2],[-13-foot,0],[-3-foot,0],[1,-12],[5,-9],[5,-2],[13+foot,0],[15+foot,0],[12+foot,-5],[hip,-21]],'#141922');
 line(-6,-13,-8-foot,-4,'#46515d',2);line(7,-13,10+foot,-4,'#46515d',2);
 ctx.save();ctx.translate(shift,down);
 inkShape([[-w-2,-34],[-w+1,-42],[-5,-46],[6,-46],[w,-41],[w+2,-34],[w-2,-28],[w-3,-20],[w,-14],[4,-12],[0,-16],[-5,-12],[-w-3,-15],[-w,-25]],'#181d26');
 inkShape([[-w,-34],[-w+2,-41],[-4,-44],[5,-44],[w-2,-40],[w,-34],[w-4,-26],[w-3,-20],[w-1,-15],[4,-14],[0,-18],[-5,-14],[-w-1,-16],[-w+1,-27]],'#c7cbce');
 inkShape([[-w+2,-34],[-w+4,-40],[-5,-43],[-2,-42],[-4,-18],[-7,-15],[-w-1,-16]],'#747f8c');
 inkShape([[-3,-44],[6,-44],[w-2,-39],[w-2,-34],[3,-35],[0,-39]],'#e3e4df');
 line(-w+2,-28,w-3,-28,'#494e57',2);
 ctx.restore();
}
function towerShield(x,y,phase,f){
 ctx.save();ctx.translate(x,y);ctx.rotate(phase==='active'?-.29:phase==='windup'?.09*f:phase==='stunned'?.19:0);
 const wide=28,high=42;
 box(-wide/2-1,-high/2-1,wide+2,high+2,'#0b0f16');
 box(-wide/2,-high/2,wide,high,'#202631');
 ctx.lineWidth=.8;ctx.strokeStyle=phase==='windup'?'#cb4d62':'#903044';
 ctx.shadowColor=phase==='windup'?'rgba(227,42,74,.68)':'rgba(153,23,48,.31)';ctx.shadowBlur=phase==='windup'?3:1.2;
 ctx.strokeRect(-wide/2+.5,-high/2+.5,wide-1,high-1);ctx.restore();
}
function paintRetainer(heavy,phase,cadence,charge){
 const wind=phase==='windup',strike=phase==='active',stunned=phase==='stunned',recover=phase==='recovery',hop=phase==='hop';
 const shift=stunned?-4:wind?-3:strike?5:recover?2:0,down=stunned?5:wind?2:recover?3:hop?3:0;
 const foot=wind?-2:strike?5:stunned?1:hop?-3:cadence;
 if(!heavy){
  ctx.save();ctx.translate(shift,down);
  // One round-ended glass vial angled off the far shoulder. The dark neck separates it from the coat.
  ctx.save();ctx.translate(-10,-36);ctx.rotate(-.47);
  box(-4,-12,7,21,'#202733');box(-3,-10,5,17,'rgba(109,165,174,.61)');
  box(-2,-3,3,8,'rgba(153,205,196,.69)');box(-3,-8,1,12,'rgba(219,239,232,.73)');box(-4,-12,7,3,'#777f81');
  ctx.restore();ctx.restore();
 }
 retainerCoat(heavy,shift,down,foot);
 ctx.save();ctx.translate(shift,down);
 if(heavy){
  inkShape([[-11,-47],[-11,-53],[-7,-58],[4,-59],[9,-56],[12,-51],[12,-44],[7,-40],[-6,-41],[-10,-44]],'#121820');
  inkShape([[-9,-51],[-6,-56],[3,-57],[8,-54],[10,-50],[9,-45],[-8,-45]],'#323b48');
  inkShape([[-7,-52],[-5,-55],[1,-56],[7,-54],[-1,-52]],'#626d79');
  line(-5,-49,-1,-49,'#bfc8c7');line(3,-49,7,-49,wind&&charge>.62?'#fff0e5':'#d7d7cc');
  const gx=strike?14:wind?2:-9,gy=-30,angle=stunned?2.16:wind?-1.49:strike?-.55:-1.91;
  ctx.save();ctx.translate(gx,gy);ctx.rotate(angle);
  box(-5,-2,31,4,'#111720');box(1,-1,24,2,'#444d59');box(21,-2,5,3,'#616b74');ctx.restore();
  box(gx-2,gy-2,4,4,'#3c4652');
  ctx.restore();towerShield(shift+(strike?19:15),-24+down,phase,charge);return;
 }
 // Round mask with two pale lenses; no secondary buckles or trim.
 inkShape([[-8,-50],[-7,-55],[-3,-59],[4,-59],[9,-55],[10,-48],[8,-43],[4,-41],[-4,-42],[-8,-46]],'#1a212b');
 inkShape([[-6,-52],[-3,-57],[3,-57],[7,-54],[8,-50],[7,-46],[-5,-46]],'#4f5967');
 for(const x of [-3,4]){
  ctx.fillStyle='#131a22';ctx.beginPath();ctx.arc(x,-50,3.3,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#c2d0d4';ctx.beginPath();ctx.arc(x,-50,2.45,0,Math.PI*2);ctx.fill();
 }
 box(0,-44,5,2,'#809099');
 const gx=strike?9:wind?5:8,gy=strike?-27:wind?-28:-25;
 line(3,-37,gx,gy,'#818a95',4);box(gx-2,gy-2,4,4,'#35404c');
 ctx.translate(gx,gy);ctx.rotate(stunned?.52:wind?-.10:strike?0:recover?.21:hop?-.43:-.42);
 const reach=strike?35:wind?31:32;
 box(-19,-1,reach+20,3,'#1e2833');box(-19,-1,reach+18,1,'#9dabb8');
 inkShape([[reach-4,-3.4],[reach+5,0],[reach-4,3.1],[reach-8,.7]],'#a5b3c0');line(reach-4,-2,reach+4,0,'#eef6f8');
 if(wind){
  ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.42+.50*charge;
  const gx=reach+4,r=charge>.65?7:4;
  ctx.shadowColor='#badcf2';ctx.shadowBlur=4;
  line(gx-r,0,gx+r,0,'#f2fcff');line(gx,-r*.55,gx,r*.55,'#e4f5ff');box(gx-1,-1,2,2,'#fff');ctx.restore();
 }
 if(strike){
  const g=ctx.createLinearGradient(reach-22,0,reach+6,0);g.addColorStop(0,'rgba(194,223,231,0)');g.addColorStop(1,'rgba(246,253,255,.86)');
  inkShape([[reach-22,0],[reach-7,-2.3],[reach+5,0],[reach-7,2.1]],g);
 }
 ctx.restore();
}
function outlinedRetainer(enemy,time,glow,flash){
 const heavy=enemy.kind==='prism-shield';
 const phase=enemy.stun>0||enemy.state==='stunned'?'stunned':enemy.state;
 const stride=phase==='idle'?[-1,0,2,0][Math.floor(time*(heavy?5:8)+enemy.id)%4]:0;
 const duration=enemy.windupDuration??(heavy?.6:.5);
 const charge=phase==='windup'?clampInk(1-(enemy.timer??0)/duration):0;
 const frame=phase==='windup'?Math.min(5,Math.floor(charge*6)):0;
 const key=[heavy,phase,stride,frame].join('/'),originX=38,originY=70;
 if(!retainerFrames.has(key))retainerFrames.set(key,outlineEnemyFrame(111,75,()=>{
  ctx.translate(originX,originY);ctx.scale(1,.86);paintRetainer(heavy,phase,stride,frame/5);
 }));
 drawEnemyFrame(retainerFrames.get(key),-originX,-originY,glow,flash);
}

const batPalette={'1':'#393940','2':'#59595f','3':'#939399','4':'#d5d5d8'};
const batBody=[
 '11......11','121....121','1231111321','1233223321','.23222232.',
 '.21422412.','.22233222.','..233332..','..122221..','...2222...',
 '...2332...','....22....','...1..1...'
];
const batWings=[
 {top:-25,rows:[
  '............33333',
  '........3333222223333',
  '.......322222222233223',
  '......322222223332221',
  '.....322222333222222',
  '....3222233222322222',
  '...32222322222322221',
  '...2222322222223222',
  '..32223222222222322',
  '.322232232222211231',
  '.2223222232222..13',
  '32232222232221...1',
  '2232222211322',
  '23222221..132',
  '2222222....11',
  '2112221',
  '1..121',
  '....1'
 ]},
 {top:-20,rows:[
  '...........3333',
  '.......3333222233333',
  '....333222222222222233',
  '...32222222223222222223',
  '..322222233333333333332',
  '.32222233222223222221113',
  '32222333222222232221',
  '2223322232222223222',
  '2332222232222222321',
  '222222223222211232',
  '2222212223221..121',
  '12221.122322....1',
  '.121...12321',
  '..1.....121',
  '.........1'
 ]},
 {top:-16,rows:[
  '...33',
  '..32233',
  '.32222233',
  '32222222233',
  '233333333223',
  '21222222333233',
  '1.1222223223323',
  '...1222123223323',
  '....121.132223323',
  '.....1...232113323',
  '.........132..13323',
  '..........23...13333',
  '..........11....12233',
  '.................1221',
  '..................12',
  '...................1'
 ]}
];
const batCycle=[0,1,2,1];
const batFrames=new Map();
function outlinedBat(enemy,glow,flash){
 const frame=enemy.hp<=0?2:enemy.stun>0?1:batCycle[Math.floor(enemy.flightTime*12+enemy.id)%batCycle.length];
 const originX=29,originY=27;
 if(!batFrames.has(frame))batFrames.set(frame,outlineEnemyFrame(59,30,()=>{
  const wing=batWings[frame];
  pixels(wing.rows,originX+4,originY+wing.top,batPalette);
  ctx.save();ctx.translate(originX,0);ctx.scale(-1,1);
  pixels(wing.rows,4,originY+wing.top,batPalette);
  ctx.restore();
  pixels(batBody,originX-5,originY-14,batPalette);
 }));
 drawEnemyFrame(batFrames.get(frame),-originX,-originY,glow,flash);
}
function drawEffects(effects,g,cam){for(const e of effects||[]){const ability=globalThis.ColorSystem?.get(e.id);if(!ability)continue;const p=e.age/e.duration,cx=Math.round(e.x/2)-cam,cy=g+((e.y??GROUND)-GROUND)/2-23,dir=e.facing,c=ability.hex,light=ability.shades[3],dim=ability.shades[1];
 if(e.type==='flame'){for(let i=0;i<12;i++){const a=-1.15+i*.2,r=12+p*23,xx=cx+dir*(9+Math.cos(a)*r),yy=cy+Math.sin(a)*r;box(xx,yy,3,3,i%3?c:light);if(i%2===0)line(cx+dir*9,cy,xx,yy,dim);}}
 else if(e.type==='orb'){const xx=cx+dir*(12+p*130);steppedOval(xx,cy,6,5,dim);steppedOval(xx,cy,4,3,c);box(xx-1,cy-1,3,3,light);for(let i=1;i<5;i++)box(xx-dir*i*7,cy+(i%2)*2,3,2,dim);}
 else if(e.type==='dash'){for(let i=0;i<7;i++)box(cx+dir*i*12,cy+((i%3)-1)*7,10,2,i%2?dim:c);}
 else if(e.type==='wind'){const xx=cx+dir*(10+p*100);for(let i=0;i<14;i++){const a=i/14*Math.PI*2+p*8;box(xx+Math.cos(a)*13,cy+Math.sin(a)*10,3,2,i%3?c:light);}}
 else if(e.type==='bloom'){for(let i=0;i<10;i++){const a=i/10*Math.PI*2+p*1.5,r=9+Math.sin(p*Math.PI)*19,xx=cx+Math.cos(a)*r,yy=cy+Math.sin(a)*r-p*7;box(xx,yy,2,4,c);box(xx+2,yy-1,2,2,light);}box(cx-4,g-2,9,1,c);}
 else if(e.type==='frost'){for(let i=0;i<12;i++){const a=i/12*Math.PI*2,r=7+p*31,xx=cx+Math.cos(a)*r,yy=cy+Math.sin(a)*r;line(xx,yy,xx+Math.cos(a)*5,yy+Math.sin(a)*5,c,2);box(xx,yy,2,2,light);}}
 else if(e.type==='vortex'){const xx=cx+dir*22;for(let i=0;i<28;i++){const a=i*.6-p*8,r=3+(i%10)*1.5;box(xx+Math.cos(a)*r,cy+Math.sin(a)*r,2,2,i%4?c:light);}box(xx-1,cy-1,3,3,dim);}
}}
function enemyHealth(enemy,x,y,span,feedback){
 const color=globalThis.ColorSystem?.abilities.find(ability=>ability.id===enemy.affinity)?.hex;
 const ratio=enemy.hp/enemy.maxHP,left=x-span/2;
 const buffered=feedback?.chip??ratio;
 const chipWidth=buffered>ratio+.0002?Math.min(span,Math.ceil(span*buffered)):0;
 const width=chipWidth?Math.floor(span*ratio):Math.round(span*ratio);
 box(left-1,y,span+2,4,'#101014');
 box(left,y+1,span,2,'#353539');
 if(chipWidth>width)box(left+width,y+1,chipWidth-width,2,'#fbfbff');
 if(width>0)box(left,y+1,width,2,color||'#a9a9b0');
}
function drawYellowMark(x,row,selected){
 inkShape([[x,row-5],[x+5,row],[x,row+5],[x-5,row]],yellowInk.edge);
 inkShape([[x,row-3],[x+3,row],[x,row+3],[x-3,row]],selected?yellowInk.glint:yellowInk.wet);
 if(selected){
  line(x-10,row-3,x-7,row,yellowInk.glint);
  line(x-7,row,x-10,row+3,yellowInk.glint);
  line(x+10,row-3,x+7,row,yellowInk.glint);
  line(x+7,row,x+10,row+3,yellowInk.glint);
 }
}
function prismNode(enemy,g,cam,selected,time,inkFx,parryFlash){
 const x=Math.round(enemy.x/2)-cam,y=g+Math.round((enemy.y-GROUND)/2);
 const hit=inkFx?InkEffects.enemyFeedback(inkFx,enemy):null;
 if(enemy.hp<=0&&(!hit||hit.death===0))return;
 const active=enemy.hp>0,shine=Math.max(hit?.flash??0,parryFlash);
 ctx.save();ctx.translate(x+(hit?.shake??0),y);
 if(!active)ctx.globalAlpha*=hit?.death??0;
 const pulse=.5+.5*Math.sin(time*11+enemy.id*1.7),glow=active?'#e9ab37':'#44331d';
 ctx.save();ctx.globalAlpha*=.34+.32*pulse;
 inkShape([[0,-31],[12,-16],[9,-5],[0,2],[-10,-7],[-12,-17]],'#96581e');
 ctx.restore();
 const sway=Math.round(Math.sin(time*4+enemy.id)*1.4);
 inkShape([[0,-28+sway],[8,-17+sway],[6,-8+sway],[0,-4+sway],[-7,-9+sway],[-8,-17+sway]],'#20150b');
 inkShape([[0,-25+sway],[6,-16+sway],[4,-9+sway],[0,-6+sway],[-5,-10+sway],[-6,-16+sway]],'#977031');
 inkShape([[0,-25+sway],[2,-18+sway],[0,-7+sway],[-4,-12+sway],[-5,-16+sway]],shine>.45?'#fff6df':glow);
 line(1,-22+sway,5,-16+sway,active?'#ffdc82':'#63543e');
 inkShape([[-9,-6],[8,-6],[12,-2],[9,1],[-9,1],[-12,-2]],'#142129');
 line(-9,-5,8,-5,'#74888d');
 box(-3,-3,6,1,active?'#e7b66b':'#514032');
 for(let i=0;i<4;i++){
  const a=time*2.8+i*Math.PI*.5;
  const xx=Math.cos(a)*10, yy=-16+sway+Math.sin(a)*6;
  if(active)box(xx,yy,1,1,i%2?'#fff0ac':'#eabd57');
 }
 ctx.restore();
 if(active){
  if(enemy.yellowMark>0)drawYellowMark(x,y-39,selected);
 }
}
function drawTrialCrystal(enemy,g,cam,time,inkFx){
 const hit=inkFx?InkEffects.enemyFeedback(inkFx,enemy):null;
 if(enemy.hp<=0&&!hit?.death)return;
 const x=Math.round(enemy.x/2)-cam,y=g+Math.round((enemy.y-GROUND)/2)-14;
 const blink=.6+.4*Math.sin(time*8),health=Math.max(0,enemy.hp/enemy.maxHP);
 ctx.save();ctx.translate(x,y);
 if(enemy.healingOnly)ctx.scale(.72,.72);
 if(enemy.hp<=0)ctx.globalAlpha=hit.death;
 ctx.strokeStyle='rgba(92,203,255,'+(.39+blink*.33)+')';ctx.lineWidth=1;
 ctx.beginPath();ctx.ellipse(0,0,24,11,.24,0,Math.PI*2);ctx.stroke();
 ctx.beginPath();ctx.ellipse(0,0,24,11,-.24,0,Math.PI*2);ctx.stroke();
 inkShape([[0,-20],[11,-6],[9,9],[0,19],[-10,8],[-11,-6]],'#101d30');
 inkShape([[0,-17],[8,-5],[6,8],[0,15],[-6,6],[-8,-5]],'#2163a0');
 inkShape([[0,-16],[3,-5],[2,7],[0,14],[-5,6],[-5,-7]],hit?.flash>.4?'#fff':'#81ebff');
 line(0,-16,8,-5,'#c9f7ff');line(8,-5,0,14,'#5bc1ec');
 if(health>0){box(-14,22,28,3,'#121923');box(-13,23,26*health,1,'#8be2fd');
  if(enemy.healingOnly){box(-4,-35,9,9,'#163541');box(-1,-34,3,7,'#b7f8e8');box(-3,-32,7,3,'#b7f8e8');}
 }
 ctx.restore();
}
function drawCombatEnemy(enemy,ground,cam,selected,time,recoil,inkFx,parryFlash=0){
 if(enemy.kind==='prism-crystal'){drawTrialCrystal(enemy,ground,cam,time,inkFx);return;}
 if(enemy.kind==='prism-node'){prismNode(enemy,ground,cam,selected,time,inkFx,parryFlash);return;}
 const x=Math.round(enemy.x/2)-cam,y=ground+Math.round((enemy.y-GROUND)/2);
 const hit=inkFx?InkEffects.enemyFeedback(inkFx,enemy):null;
 if(enemy.hp<=0&&inkFx&&(!hit||hit.death===0))return;
 const flying=enemy.kind==='bat',shield=enemy.kind==='prism-shield',retainer=shield||enemy.spear;
 const marked=enemy.hp>0&&enemy.yellowMark>0;
 const pulse=.5+.5*Math.sin(time*12+enemy.id*.8);
 const glow=marked?(selected?.84+.16*pulse:.56+.29*pulse):0;
 if(y<ground&&enemy.hp>0)steppedOval(x,ground-1,Math.max(3,8-Math.round((ground-y)/9)),1,C.deep);
 ctx.save();ctx.translate(x+(hit?.shake??0),y);
 if(recoil>0)ctx.rotate(-enemy.facing*.16*recoil);
 ctx.scale(retainer?enemy.facing:-enemy.facing,1);
 if(enemy.hp<=0){
  ctx.globalAlpha=hit?.death??Math.min(1,enemy.timer*2);
  if(!hit)ctx.rotate(-Math.PI/2);
 }
 const flash=Math.max(parryFlash,hit?.flash??(enemy.hp>0?.56*clampInk(enemy.flash/GameConfig.red.feedback.enemyFlash)**2.4:0));
 if(flying)outlinedBat(enemy,glow,flash);
 else if(retainer)outlinedRetainer(enemy,time,glow,flash);
 else outlinedGuard(0,0,enemy.state==='active',glow,flash);
 ctx.restore();
 if(enemy.hp<=0)return;
 const windup=enemy.state==='windup';
 if(marked)drawYellowMark(x,y-(flying?40:shield?90:retainer?79:71),selected);
 enemyHealth(enemy,x,y-(flying?31:shield?58:retainer?56:55),flying?26:shield?37:32,hit);
 if(windup&&!enemy.spear){
  const cue=shield&&(enemy.timer??1)<=.22;
  label('!',x,y-(shield?78:retainer?70:62),cue?'#fff1cf':shield?'#fca9a2':C.white,cue?11:9);
  if(!shield)line(x,y-22,x+enemy.facing*32,y-22,C.light);
 }
 if(shield&&enemy.state==='active'&&enemy.stun<=0){
  const reach=GameConfig.bossEncounter.shieldGuard.reach*.5,fade=clampInk(enemy.timer/.16);
  ctx.save();ctx.translate(x,y-26);ctx.scale(enemy.facing,1);ctx.globalAlpha=fade*.86;
  const sweep=ctx.createLinearGradient(15,0,reach,0);sweep.addColorStop(0,'rgba(112,33,51,0)');sweep.addColorStop(.67,'#cf6570');sweep.addColorStop(1,'#fff4dd');
  ctx.fillStyle=sweep;ctx.beginPath();ctx.moveTo(17,-14);ctx.quadraticCurveTo(reach*.72,-14,reach,4);ctx.quadraticCurveTo(reach*.76,-4,23,-8);ctx.closePath();ctx.fill();ctx.restore();
 }
}
function drawDiscardSite(g,cam,w){
 const x=23-cam;
 if(x+178<0||x>w+24)return;
 // An old discharge pipe and ruptured specimen vessel mark the starting patch of street.
 box(x,g-92,42,11,'#333336');
 box(x,g-91,42,2,'#68686c');
 box(x+33,g-84,10,57,'#343438');
 box(x+34,g-82,2,49,'#77777b');
 for(const y of [g-85,g-61,g-37]){
  box(x+29,y,17,4,'#454547');
  box(x+29,y,17,1,'#7e7e80');
 }
 box(x+27,g-30,22,8,'#27272b');
 box(x+30,g-28,16,4,'#555558');
 box(x+101,g-2,55,2,'#36363a');
 inkShape([[x+110,g-4],[x+109,g-11],[x+115,g-21],[x+135,g-22],
  [x+142,g-16],[x+138,g-13],[x+147,g-10],[x+142,g-3]],'#414148');
 line(x+114,g-10,x+117,g-17,'#aaa9ad');
 line(x+117,g-17,x+132,g-18,'#aaa9ad');
 line(x+135,g-17,x+131,g-9,'#84848a');
 box(x+145,g-5,8,2,'#7b7b7f');box(x+154,g-3,4,1,'#606064');
}
function draw(context,s){ctx=context;ctx.imageSmoothingEnabled=false;const w=s.pixelWidth,h=s.pixelHeight,g=Math.round((GROUND+s.offset)/2),cam=Math.round(s.camera/2),t=s.time;
 ink=s.finalBlack?blackInk:redInk;katanaInk=s.finalBlack?blackInk:redKatanaInk;
 const view={w,h,g,cam};
 const hx=Math.round(s.x/2)-cam,hy=g+Math.round(((s.playerY??GROUND)-GROUND)/2);
 const cue=s.blinkCue,vanished=cue?.phase==='vanish',pose=redContactPose(s);
 const fx=s.inkFx,zoom=s.pixelZoom??1;
 const blueStage=s.combat?.enabled?blueImpactStage(s.combat,g,cam,zoom):null;
 ctx.save();
 if(blueStage&&(blueStage.dx||blueStage.dy||blueStage.scale!==1)){
  box(0,0,w,h,'#060c17');
  const {x:ix,y:iy,dx,dy,scale}=blueStage;
  ctx.translate(ix+dx,iy+dy);ctx.scale(scale,scale);ctx.translate(-ix,-iy);
 }
 const shake=(s.combat?.enabled?s.combat.shake:0)+(s.entryShot?.impact??0)*6,kick=fx?InkEffects.cameraKick(fx):0;
 if(shake>0||kick){
  box(0,0,w,h,C.ink);
  const redContact=s.combat?.impacts?.some(i=>i.color!=='yellow'&&i.age<.075);
  const emphasis=redContact?1.28:1;
  ctx.translate(Math.round(Math.sin(t*157)*shake*emphasis/2)+kick,Math.round(Math.cos(t*131)*shake*emphasis/3));
 }
 const sanctum=s.sceneMode==='boss_sanctum'&&s.arena&&globalThis.SanctumArt;
 const prismBoss=sanctum?s.combat?.enemies.find(e=>e.kind==='boss'):null;
 const prismTime=s.labWorldVisualTime??t;
 if(sanctum){
  const tone={slam:'red',barrage:'blue',retreat:'yellow'}[prismBoss?.attackKind]??null;
  SanctumArt.draw(ctx,view,s.arena,prismTime,tone,prismBoss?.encounter,s.entryShot);
  SanctumArt.drawHazards?.(ctx,view,s.arena,prismBoss?.encounter,prismTime);
  if(fx)InkEffects.ground(ctx,fx,view);
 }else{
 SceneArt.background(ctx,view);
 for(const wx of GameConfig.scene.braziers){const xx=Math.round(wx/2)-cam;if(xx>-20&&xx<w+20)brazier(xx,g,t);}
 const st=690-cam;stoneWall(st,g-74,62,74);box(st-2,g-78,66,4,gateLight.trim);label('LEX CIVITATIS',st+31,g-63,gateLight.label,5);label('能源归于家族',st+31,g-46,gateLight.label,5);label('私藏色彩者捕',st+31,g-32,gateLight.label,5);box(st+9,g-20,43,1,gateLight.joint);
 pot(1370-cam,g);pot(1393-cam,g,.82);
 const gate=1945-cam;const gateVisible=gate<w+30&&gate+245>-30;if(gateVisible){stoneWall(gate,g-157,237,157);masonryArch(gate+23,g,190,133);column(gate+5,g-132,132);column(gate+231,g-132,132);box(gate-10,g-162,257,6,gateLight.trim);label('S E N A T V S',gate+119,g-141,gateLight.label,8);label('南门 · 城邦卫队',gate+119,g-125,gateLight.trim,6);for(let k=0;k<12;k++)box(gate+244+k*12,g-70,3,70,C.dark);box(gate+240,g-54,150,3,C.mid);}
 if(s.discardSite)drawDiscardSite(g,cam,w);
 SceneArt.street(ctx,view);
 if(s.practiceGuide)PracticeGuide.scenery(ctx,view,t);
 if(fx)InkEffects.ground(ctx,fx,view);
 SceneArt.localLights(ctx,{w,g,cam,hx,hy,time:t,activeColor:s.activeColor,pose,waves:s.combat?.yellowWaves,vanished,lit:s.mode!=='title'});
 if(!s.practiceGuide)for(const n of [970,1830,2150,2870]){const xx=Math.round(n/2)-cam;if(xx>-20&&xx<w+20)npc(xx,g,false,false);}
 if(gateVisible){outlinedGuard(2068-cam,g,s.mode==='encounter');outlinedGuard(2130-cam,g,s.mode==='encounter');}
 SceneArt.foreground(ctx,{w,g,cam,heroX:hx});
 }
 if(cue){
  const shade=cue.phase==='freeze'?.10+.10*cue.progress:vanished?.20:.20*(1-cue.progress);
  if(shade>0)box(0,0,w,h,`rgba(18,17,22,${shade})`);
 }
 SceneArt.particles(ctx,{...view,time:t,feet:s.footDust});
 if(fx)InkEffects.motion(ctx,fx,view,drawHeroGhost);
 if(!vanished&&s.grounded===false){const r=Math.max(3,10-Math.round((GROUND-s.playerY)/24));steppedOval(hx,g-1,r,1,C.deep);}
 drawEffects(s.effects,g,cam);
 drawInkDash(s,g,cam,pose);
 if(s.shortDash){
  const d=s.shortDash,fade=Math.max(0,1-d.time/GameConfig.player.shortDash.duration);
  ctx.save();ctx.globalAlpha*=.60+fade*.29;
  for(let i=0;i<4;i++){
   const y=hy-14-i*6+(i%2)*2,l=13+i*7;
   line(hx-d.dir*(4+i*4),y,hx-d.dir*l,y-1,i%2?'#717c8d':'#b1bbc2',i===1?2:1);
  }
  ctx.restore();
 }
 if(s.combat?.enabled){
  drawYellowWaves(s.combat.yellowWaves||[],g,cam);
  drawBlueCombat(s.combat,g,cam);
  for(const enemy of s.combat.enemies){
   const remaining=enemy.id===s.combat.counterTargetId?s.combat.counterWindow:0;
   const stagger=remaining>0?clampInk(1-(GameConfig.red.guard.counterWindow-remaining)/.28):0;
   const pinned=enemy.id===pose?.targetId&&(pose.phase==='insert'||pose.phase==='hold');
   const hit=s.combat.blueWave,parryFlash=hit?.struckIds?.includes(enemy.id)? .92*(1-clampInk(hit.age/.13))**1.7:0;
   if(enemy.kind==='boss'&&globalThis.PrismBossArt){
    const flash=Math.max(parryFlash,Math.min(1,enemy.flash/GameConfig.red.feedback.enemyFlash)*.83);
    const snake=enemy.encounter?.snake;
    if(enemy.encounter?.finale&&globalThis.PrismFinalArt){
     PrismFinalArt.draw(ctx,enemy,view,prismTime,flash);
    }else if(snake&&globalThis.PrismSnakeArt){
     if(enemy.encounter.mode==='snakeIntro'&&snake.intro<.48){
      ctx.save();ctx.globalAlpha*=1-clampInk((snake.intro-.18)/.32);PrismBossArt.draw(ctx,enemy,view,prismTime,flash);ctx.restore();
     }
     PrismSnakeArt.draw(ctx,enemy,view,prismTime,(x,y,id)=>drawYellowMark(x,y,id===s.yellowTarget));
    }else PrismBossArt.draw(ctx,s.entryShot?{...enemy,entryShot:s.entryShot}:enemy,view,prismTime,flash,s.combat);
    if(!enemy.encounter?.finale)PrismBossArt.drawProjectiles(ctx,enemy,view,prismTime);
    if(enemy.hp>0&&enemy.yellowMark>0)drawYellowMark(Math.round(enemy.x/2)-cam,g+Math.round((enemy.y-GROUND-enemy.height)/2)-8,enemy.id===s.yellowTarget);
   }else if(enemy.kind!=='snake-segment')drawCombatEnemy(enemy,g,cam,enemy.id===s.yellowTarget,s.labWorldVisualTime??t,pinned?.53:stagger,fx,parryFlash);
   if(remaining>0&&enemy.hp>0)drawCounterRing(Math.round(enemy.x/2)-cam,g+Math.round((enemy.y-GROUND-enemy.height*.5)/2),remaining,t,enemy.encounter?.rhythm?.parryBroken?GameConfig.red.guard.bossGround.chain.executionWindow:undefined);
  }
 }
 if(s.practiceGuide)PracticeGuide.projectile(ctx,view,s.practiceGuide.shot);
 if(sanctum)SanctumArt.drawPodium(ctx,view,s.arena,prismBoss?.encounter,prismTime,true);
 if(pose?.kind==='air'||(pose?.kind==='skill'&&pose.airborne))drawAirWake(hx,hy,g,pose);
 if(pose?.kind==='charge'&&pose.airborne)drawAirCharge(hx,hy,g,pose);
 if(s.combat?.airRollTrail)drawAirRollTrail(s.combat.airRollTrail,g,cam);
 if(s.combat?.airLanding)drawAirLanding(s.combat.airLanding,g,cam);
 if(pose?.kind==='yellow-blink')drawYellowCross(hx,hy,pose);
 else if(pose?.color==='yellow')drawYellowBladeTrails(hx,hy,pose);
 else if(pose)drawInkSweep(hx,hy,pose,g,s.finalBlack);
 if(s.jumpRing)drawJumpRing(s.jumpRing,g,cam);
 drawBlueImpactGrade(w,h,blueStage);
 const phased=!!blueStage&&blueStage.age<GameConfig.colors.blue.parry.presentation.reform;
 if(phased)drawBlueFracture(hx,hy,s,blueStage);
 const blueButterflies=blueStage?drawBlueParry(s.combat,g,cam,zoom):0;
 const bodyVisible=!vanished&&!phased;
 if(bodyVisible){
  if(s.activeColor==='blue')drawBlueWings(hx,hy,s);
  if(s.activeColor==='blue'&&s.combat?.blueWindow>0){ctx.save();ctx.globalAlpha*=.69;ctx.shadowColor='#268bff';ctx.shadowBlur=7;hero(hx,hy,s,g);ctx.restore();}
  else hero(hx,hy,s,g);
  if(s.activeColor==='blue'){
   drawBlueVortex(hx,hy,s);
   drawBlueRelease(hx,hy,s.blueMotion?.strike);
  }
 }
 if(pose?.kind==='counter')drawCounterMotion(hx,hy,pose,cam);
 if(cue)drawYellowBlinkCue(hx,hy,cue);
 if(s.combat?.guardImpact)drawGuardClash(s.combat.guardImpact,g,cam);
 if(s.combat?.redHeal)drawRedHeal(s.combat.redHeal,hx,hy,g,cam);
 if(s.combat?.blueHeal){
  const v=clampInk(s.combat.blueHeal.age/.75);ctx.save();ctx.globalAlpha=1-v;
  label('+'+Math.round(s.combat.blueHeal.amount),hx,hy-66-v*13,'#a7f2ff',9);
  for(let i=0;i<7;i++){const a=i*2.4+v*2,rad=11+v*13;box(hx+Math.cos(a)*rad,hy-35+Math.sin(a)*rad,2,2,i%2?'#5bbefe':'#d3fff6');}
  ctx.restore();
 }
 if(pose?.kind==='charge'){box(hx-13,hy-58,26,3,C.ink);if(pose.charge>0)box(hx-13,hy-58,26*pose.charge,2,pose.charge>=1?ink.glint:ink.wet);}
 if(s.combat?.enabled)for(const impact of s.combat.impacts)drawInkImpact(impact,g,cam);
 if(fx){
  InkEffects.airborne(ctx,fx,view);
 }
 if(s.encounter>2.2&&s.encounter<4.3)for(let i=0;i<3;i++){const xx=Math.round(s.x/2)-cam-50+i*13;box(xx,g-37-i*5,23,1,C.light);box(xx+23,g-38-i*5,7,1,C.light);}
 for(const shot of s.shots){const xx=Math.round(shot.x/2)-cam,yy=g-20;box(xx,yy,28,1,C.light);box(xx-5,yy,5,1,C.white);box(xx-2,yy-1,3,3,C.stone);}
 for(const p of s.sparks)box(p.x/2-cam,(p.y+s.offset)/2,1,1,p.color);
 if(sanctum&&prismBoss?.encounter?.finale)globalThis.PrismFinalArt?.overlay(ctx,prismBoss,view,hx,hy,prismTime,s.finalDesat);
 if(!sanctum)SceneArt.nearSilhouettes(ctx,view);
 ctx.restore();
 SceneArt.vignette(ctx,w,h);
 if(s.hitFlash>.5){box(0,0,w,1,C.white);box(0,h-1,w,1,C.white);}
 ink=redInk;katanaInk=redKatanaInk;
 return {blueStage,blueButterflies,bodyVisible,heroOpacity:heroHitOpacity(s),entryPhase:s.entryShot?.phase??null,heroPose:phased?'blue-butterflies':vanished?'blink-vanished':pose?('red-'+pose.kind):s.jumpPose||(s.moving?'run':'stand'),frame:pose?pose.frame:s.jumpPose?s.jumpFrame:s.moving?s.frame:0};
}
globalThis.PixelScene={isHeroReady:()=>heroSheet.ready&&idleSheet.ready&&jumpSheet.ready&&combatSheet.ready,draw,drawCharacter(context,x,g,state){ctx=context;hero(x,g,state);}};
})();
