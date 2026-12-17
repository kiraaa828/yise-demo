/* Prism warden: original procedural pixel silhouette, read-only combat presentation. */
(() => {
'use strict';
const palettes={
 red:{dark:'#3d111d',body:'#8d2339',edge:'#ee5366',hot:'#ffe1cc'},
 yellow:{dark:'#382815',body:'#a37832',edge:'#f3c866',hot:'#fff1b4'},
 blue:{dark:'#0b2437',body:'#23668d',edge:'#62dbf6',hot:'#e2ffff'},
 green:{dark:'#123022',body:'#26714c',edge:'#75d99a',hot:'#deffe9'}
};
const slate={outline:'#14151b',shadow:'#26272e',coat:'#3e4148',fold:'#54585e',seam:'#737979',steel:'#a7b0ae',light:'#e1e5dd',brass:'#938260',brassDark:'#4c4438'};
const groundY=()=>globalThis.GameConfig?.world?.ground??550;
const clamp=n=>Math.max(0,Math.min(1,Number(n)||0));
const ease=n=>1-(1-n)*(1-n);
const project=(x,y,{g,cam})=>[Math.round(x/2)-cam,g+Math.round((y-groundY())/2)];
const box=(ctx,x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));};
function poly(ctx,points,c){
 ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(Math.round(points[0][0]),Math.round(points[0][1]));
 for(let i=1;i<points.length;i++)ctx.lineTo(Math.round(points[i][0]),Math.round(points[i][1]));
 ctx.closePath();ctx.fill();
}
function stroke(ctx,points,c,w=1){
 ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(Math.round(points[0][0])+.5,Math.round(points[0][1])+.5);
 for(let i=1;i<points.length;i++)ctx.lineTo(Math.round(points[i][0])+.5,Math.round(points[i][1])+.5);
 ctx.stroke();
}
function ring(ctx,x,y,r,ry,p,alpha,step=1){
 const points=Array.from({length:21},(_,i)=>[x+Math.cos(i*Math.PI/10)*r,y+Math.sin(i*Math.PI/10)*ry]);
 ctx.save();ctx.globalAlpha*=alpha;
 stroke(ctx,points,p.dark,step+2);
 for(let i=1;i<points.length;i++)if(i%5!==3)stroke(ctx,[points[i-1],points[i]],i%4===0?p.hot:p.edge,step);
 ctx.restore();
}
function motes(ctx,x,y,spread,t,p,count=7){
 for(let i=0;i<count;i++){
  const a=(i+1)*2.399963, r=spread*(.28+(i%5)*.16),v=(t*.9+i*.137)%1;
  const xx=x+Math.cos(a)*r*(.6+v*.4),yy=y+Math.sin(a)*r*.38-(1-v)*7;
  box(ctx,xx,yy,1+(i%4===0),1,i%3===0?p.hot:p.edge);
 }
}
function colorOf(o,fallback='red'){
 const c=o?.color??o?.bulletColor??o?.orbColor??o?.prismColor??o?.damageColor??o?.shotColor;
 return palettes[c]??palettes[fallback];
}

const fxColors={red:'247,61,101',yellow:'255,181,67',blue:'58,182,255',white:'213,214,221'};
const rgba=(rgb,a)=>'rgba('+rgb+','+clamp(a)+')';
function trace(c,pts){
 c.beginPath();c.moveTo(...pts[0]);for(const p of pts.slice(1))c.lineTo(...p);
}
function beam(c,pts,key,width,time,fade=1){
 if(pts.length<2||fade<=0)return;
 const rgb=fxColors[key]??fxColors.blue;
 c.save();c.globalCompositeOperation='lighter';c.lineJoin='round';c.lineCap='round';c.globalAlpha*=fade;
 // Separate blooming halo, color body, and razor-thin white channel.
 trace(c,pts);c.strokeStyle=rgba(rgb,.11);c.lineWidth=width;c.shadowColor=rgba(rgb,.52);
 c.shadowBlur=Math.min(11,width*.52);c.stroke();c.shadowBlur=0;
 c.strokeStyle=rgba(rgb,.51);c.lineWidth=Math.max(1.8,width*.28);c.stroke();
 c.strokeStyle='rgba(255,255,255,.92)';c.lineWidth=Math.max(.7,Math.min(1.3,width*.065));c.stroke();
 for(let i=0;i<3;i++){
  const z=((time*(1.45+i*.27)+i*.347)%1+1)%1, u=z*(pts.length-1),j=Math.floor(u),f=u-j;
  const [x,y]=pts[j],[a,b]=pts[j+1]??pts[j],l=Math.hypot(a-x,b-y)||1;
  const flip=i%2?-1:1,d=flip*width*(.14+.23*z),xx=x+(a-x)*f-(b-y)/l*d,yy=y+(b-y)*f+(a-x)/l*d;
  trace(c,[[xx,yy],[xx+(a-x)/l*4,yy+(b-y)/l*4]]);c.strokeStyle=i===0?'#fff':rgba(rgb,.67);c.lineWidth=.85;c.stroke();
 }
 c.restore();
}
function warning(c,x,y,ex,ey,key,w,q,remaining,time){
 const len=Math.hypot(ex-x,ey-y);if(!Number.isFinite(len)||len<1)return;
 const rgb=fxColors[key]??fxColors.blue,white=Number.isFinite(remaining)&&remaining<=.15;
 q=clamp(q);time=Number(time)||0;
 const width=Math.max(1.8,w*(.74-q*.26)),bend=Math.min(width*.42,len*.02);
 c.save();c.translate(x,y);c.rotate(Math.atan2(ey-y,ex-x));c.globalCompositeOperation='lighter';
 const g=c.createLinearGradient(0,-width,0,width);
 g.addColorStop(0,rgba(rgb,0));g.addColorStop(.49,rgba(rgb,.24+q*.26));g.addColorStop(.51,rgba(rgb,.24+q*.26));g.addColorStop(1,rgba(rgb,0));
 // Tapered, overlapping ink strands leave the direction readable without a UI outline.
 c.fillStyle=g;c.beginPath();c.moveTo(0,0);
 c.bezierCurveTo(len*.19,-width,len*.78,-width*.54,len,0);
 c.bezierCurveTo(len*.82,width*.68,len*.24,width*.90,0,0);c.fill();
 const spine=c.createLinearGradient(0,0,len,0);
 spine.addColorStop(0,rgba(rgb,.22));spine.addColorStop(.23,rgba(rgb,.57+q*.27));
 spine.addColorStop(.82,white?'#fff':rgba(rgb,.66+q*.27));spine.addColorStop(1,rgba(rgb,.43));
 c.strokeStyle=spine;c.lineWidth=white?1.35:.78;c.beginPath();c.moveTo(0,0);
 c.bezierCurveTo(len*.26,-bend,len*.70,bend,len,0);c.stroke();
 for(let i=0;i<4;i++){
  const u=(time*(.78+q*.5)+i*.263)%1,px=len*u,py=Math.sin(u*Math.PI*2)*bend*.52+((i%2?1:-1)*(1-u)*width*.62);
  const tail=Math.min(px,3+q*6+u*3);c.strokeStyle=white?'rgba(255,255,255,.85)':rgba(rgb,.23+.56*u);
  c.lineWidth=.65;c.beginPath();c.moveTo(px-tail,py+.9);c.quadraticCurveTo(px-2,py-.4,px,py);c.stroke();
 }
 c.restore();
}
function groundMark(c,x,y,r,key,q,remaining,time){
 if(!(r>0&&Number.isFinite(r)))return;
 const rgb=fxColors[key]??fxColors.yellow,hot=Number.isFinite(remaining)&&remaining<=.15;
 q=clamp(q);time=Number(time)||0;
 const depth=Math.max(4,r*.21),tau=Math.PI*2;
 c.save();c.translate(x,y);c.scale(1,depth/r);
 const pool=c.createRadialGradient(0,0,0,0,0,r);
 pool.addColorStop(0,rgba(rgb,.25+q*.24));pool.addColorStop(.61,rgba(rgb,.10+q*.11));
 pool.addColorStop(.91,rgba(rgb,.17+q*.08));pool.addColorStop(1,rgba(rgb,0));
 c.fillStyle=pool;c.beginPath();c.arc(0,0,r,0,tau);c.fill();
 c.strokeStyle='rgba(16,11,15,.87)';c.lineWidth=4;c.beginPath();c.arc(0,0,r*.966,0,tau);c.stroke();
 c.globalCompositeOperation='lighter';
 c.strokeStyle=hot?rgba(rgb,.92):rgba(rgb,.36+q*.44);c.lineWidth=hot?2.4:1.65;
 c.beginPath();c.arc(0,0,r*.967,0,tau);c.stroke();
 for(let i=0;i<12;i++){
  const a=i*2.39996,r0=r*(.27+i%4*.105),r1=r*(.69+i%3*.13),p=(rr,t)=>[rr*Math.cos(t),rr*Math.sin(t)];
  const k=(i%2?1:-1)*.085;
  trace(c,[p(r0,a),p((r0+r1)*.55,a+k),p(r1,a-k*.6)]);c.strokeStyle=rgba(rgb,.28+q*.39);c.lineWidth=1.2+(i%3===0?.65:0);c.stroke();
  if(i%3===0){trace(c,[p((r0+r1)*.55,a+k),p(r1*.91,a+.22)]);c.lineWidth=.8;c.stroke();}
 }
 const contraction=r*(.10+.84*(1-ease(q)));
 c.strokeStyle=hot?'rgba(255,247,234,.95)':rgba(rgb,.48+q*.46);c.lineWidth=2.3;
 c.beginPath();c.arc(0,0,contraction,0,tau);c.stroke();c.restore();
 for(let i=0;i<6;i++){
  const u=(time*1.36+i*.169)%1,dx=Math.cos(i*2.39996)*r*(.36+.42*(1-u));
  c.fillStyle=rgba(rgb,(1-u)*q*.7);c.fillRect(x+dx,y-depth*.12-u*(4+q*10),i%3===0?1.6:.8,1.4);
 }
}
function groundBurst(c,x,y,r,key,p,time){
 if(!(r>0&&Number.isFinite(r)))return;
 const rgb=fxColors[key]??fxColors.red,q=clamp(p),f=1-q;
 c.save();c.translate(x,y);c.globalAlpha*=f;
 const g=c.createLinearGradient(0,-22,0,4);
 g.addColorStop(0,rgba(rgb,0));g.addColorStop(.58,rgba(rgb,.51));g.addColorStop(1,'rgba(70,20,25,.04)');
 const run=r*(.64+.36*q);
 c.fillStyle=g;c.beginPath();c.moveTo(-run,0);c.bezierCurveTo(-run*.52,-5,-run*.22,-8,0,-(7+11*f));
 c.bezierCurveTo(run*.21,-8,run*.64,-9,run,0);c.quadraticCurveTo(0,6,-run,0);c.fill();
 beam(c,[[-run,0],[-run*.57,-3],[-run*.27,-5],[0,-8*f],[run*.30,-4],[run*.61,-3],[run,0]],key,12,time);
 for(let i=0;i<13;i++){
  const side=i%2?1:-1,dx=side*r*(.10+.065*i)*(.68+.32*q),dy=-Math.sin(q*Math.PI)*(4+i%5*3);
  c.save();c.translate(dx,dy);c.rotate(i+side*q*2);
  c.fillStyle=i%4===0?'#f5dfd5':i%3===0?rgba(rgb,.92):'#403439';
  c.beginPath();c.moveTo(-2,1.4);c.lineTo(-.4,-1.6-i%3);c.lineTo(2.3,0);c.closePath();c.fill();
  c.restore();
 }
 c.restore();
}

const mixArt=(a,b,t)=>a+(b-a)*t;
function inkRibbon(c,points,key,width,time,life=1,{beamCore=false,reverse=false}={}){
 if(points.length<2||life<=.005||!points.every(p=>p.every(Number.isFinite)))return;
 const rgb=fxColors[key]??fxColors.red;
 const samples=[];
 // Sample the curved wake; anchor the endpoints on the actual attack path.
 for(let j=0;j<points.length-1;j++)for(let i=0;i<5;i++){
  const q=i/5,a=points[j],b=points[j+1],p=points[j-1]??a,n=points[j+2]??b;
  samples.push(a.map((v,k)=>.5*(2*v+(-p[k]+b[k])*q+(2*p[k]-5*v+4*b[k]-n[k])*q*q+(-p[k]+3*v-3*b[k]+n[k])*q*q*q)));
 }
 samples.push(points.at(-1));
 const top=[],bottom=[],centers=[];
 for(let i=0;i<samples.length;i++){
  const [x,y]=samples[i],p=samples[Math.max(0,i-1)],n=samples[Math.min(samples.length-1,i+1)],u=i/(samples.length-1);
  const dx=n[0]-p[0],dy=n[1]-p[1],d=Math.hypot(dx,dy)||1,nx=-dy/d,ny=dx/d;
  const shape=beamCore?.73+.27*Math.sin(Math.PI*u):.09+.91*Math.sin(Math.PI*u)**.69;
  const ripple=Math.sin(time*19+u*19)*.13, w=width*.5*shape;
  top.push([x+nx*w*(1+ripple),y+ny*w*(1+ripple)]);
  bottom.push([x-nx*w*(.82-ripple),y-ny*w*(.82-ripple)]);
  centers.push([x,y,nx,ny,w]);
 }
 c.save();c.globalAlpha*=life;c.lineJoin='round';c.lineCap='round';
 const bank=(reverse?bottom:top), back=reverse?top:bottom;
 trace(c,[...top,...bottom.slice().reverse()]);c.closePath();
 const origin=samples[0],tip=samples.at(-1),d=Math.hypot(tip[0]-origin[0],tip[1]-origin[1]);
 const g=d>1?c.createLinearGradient(...origin,...tip):null;
 if(g){g.addColorStop(0,'rgba(6,7,12,.19)');g.addColorStop(.20,'rgba(8,7,13,.94)');g.addColorStop(.82,'#0b0911');g.addColorStop(1,beamCore?'#0e121a':rgba(rgb,.31));}
 c.fillStyle=g??'#0b0911';c.fill();
 c.globalCompositeOperation='lighter';
 trace(c,bank);c.strokeStyle=rgba(rgb,.18);c.lineWidth=Math.min(9,width*.40);c.stroke();
 trace(c,back);c.strokeStyle=rgba(rgb,.43);c.lineWidth=Math.min(2,width*.115);c.stroke();
 trace(c,bank);c.strokeStyle=rgba(rgb,.85);c.lineWidth=Math.min(2.6,width*.15);c.stroke();
 const edge=bank.slice(Math.floor(bank.length*.21),Math.max(2,bank.length-1));
 if(edge.length>1){trace(c,edge);c.strokeStyle=beamCore?'rgba(227,247,255,.78)':'rgba(255,222,218,.50)';c.lineWidth=.65;c.stroke();}
 if(beamCore){
  trace(c,samples);c.strokeStyle=rgba(rgb,.52);c.lineWidth=2.65;c.stroke();
  c.strokeStyle='rgba(248,255,255,.90)';c.lineWidth=.82;c.stroke();
 }
 c.globalCompositeOperation='source-over';
 for(let i=0;i<8;i++){
  const u=(time*(beamCore?1.8:.72)+i*.389)%1,j=Math.floor(u*(centers.length-1));
  const [x,y,nx,ny,w]=centers[j],f=(i%2?1:-1)*(w+2+i%4*1.4),r=i%3===0?2.3:1.25;
  c.save();c.translate(x+nx*f,y+ny*f);c.rotate(i+time*2);
  poly(c,[[-r,0],[0,-r],[r*1.65,0],[0,r*.66]],i%3===0?'#0a0911':rgba(rgb,.53+u*.43));c.restore();
 }
 c.restore();
}
function inkScuff(c,x,y,r,key,q,side=0){
 if(!Number.isFinite(r)||!(r>0))return;
 q=clamp(q);const f=1-q,rgb=fxColors[key]??fxColors.red;
 c.save();c.translate(x,y);c.globalAlpha*=f;
 const reach=r*(.44+.56*ease(q));
 const g=c.createLinearGradient(-reach,0,reach,0);
 g.addColorStop(0,rgba(rgb,0));g.addColorStop(.22,'rgba(11,8,14,.80)');g.addColorStop(.73,'#0c0a10');g.addColorStop(1,rgba(rgb,0));
 c.fillStyle=g;c.beginPath();c.moveTo(-reach,0);
 c.bezierCurveTo(-reach*.7,-4,side*-reach*.35,-5,6,-5.5);
 c.bezierCurveTo(reach*.52,-3,reach*.74,-1,reach,0);c.quadraticCurveTo(2,7,-reach,0);c.fill();
 stroke(c,[[-reach*.65,-1],[-reach*.34,-3],[2,-4],[reach*.42,-3],[reach*.65,-1]],rgba(rgb,.44),.85);
 for(let i=0;i<9;i++){
  const d=side||((i%2)?1:-1), pos=d*reach*(.19+i*.078)+side*q*r*.33,up=-Math.sin(q*Math.PI)*(3+i%4*4);
  poly(c,[[pos-2,up],[pos,up-2-i%3],[pos+1.9,up+.8]],i%3===0?'#c8b5b5':i%3===1?'#0a0911':rgba(rgb,.68));
 }
 c.restore();
}

globalThis.PrismCombatFX=Object.freeze({beam,warning,groundMark,groundBurst,inkRibbon,inkScuff});
function attackTelegraph(ctx,boss,x,y,facing,attack,p,time,t){
 const a=boss.state;
 if(!attack||!['windup','active','recovery'].includes(a))return;
 if(attack==='slam'){
  const preview=boss.slamTargetX??boss.telegraphX??boss.attackX;
  const at=Number.isFinite(preview)?x+(preview-boss.x)/2:x+facing*27.5;
  const radius=Number.isFinite(boss.slamRadius)?boss.slamRadius/2:38;
  if(a==='windup'){
   groundMark(ctx,at,y-1,radius,'red',t,Math.max(0,boss.timer??.6*(1-t)),time);
  }else if(a==='active'||t<.46){
   const q=a==='active'?t:(t+.1)/.56;
   groundBurst(ctx,at,y-1,radius,'red',q,time);
  }
 }
 else if(attack==='retreat'&&a==='windup'){
  ctx.save();ctx.globalAlpha=.25+t*.54;
  for(let i=0;i<5;i++){
   const start=x-facing*(11+i*7)+facing*2*Math.sin(time*13+i);
   stroke(ctx,[[start,y-3],[start-facing*4,y-6],[start-facing*8,y-3]],i%2?p.body:p.edge);
  }
  ctx.restore();
 }
}
function tank(ctx,x,y,p,level,t,focus,damage=0,unlit=0){
 if(damage===2){
  poly(ctx,[[x,y],[x+4,y],[x+4,y+2],[x+2,y+4],[x+4,y+7],[x+1,y+7],[x-1,y+5]],slate.outline);
  poly(ctx,[[x+10,y],[x+13,y-1],[x+16,y+1],[x+16,y+6],[x+11,y+7],[x+12,y+4]],slate.outline);
  stroke(ctx,[[x+1,y+1],[x+3,y+2],[x+1,y+4],[x+3,y+6]],p.edge);
  stroke(ctx,[[x+12,y+1],[x+14,y+2],[x+13,y+5]],slate.steel);
  box(ctx,x+4,y+7,4,1,p.body);box(ctx,x+10,y+8,2,1,p.edge);return;
 }
 poly(ctx,[[x-1,y+1],[x+1,y-1],[x+13,y-1],[x+16,y+1],[x+16,y+6],[x+13,y+7],[x+1,y+7],[x-1,y+5]],slate.outline);
 box(ctx,x+1,y+1,12,5,'#3f5158');
 box(ctx,x+2,y+3,11,2,p.dark);
 const end=3+Math.round(8*level);
 box(ctx,x+2,y+3,end,2,p.body);box(ctx,x+2,y+3,end,1,focus?p.hot:p.edge);
 if(unlit>.01)box(ctx,x+2,y+2,11,4,'rgba(14,19,27,'+unlit*.68+')');
 box(ctx,x+2,y+1,10,1,'#a5b6b2');
 box(ctx,x,y+1,2,5,slate.brass);box(ctx,x+13,y,2,6,slate.brass);
 box(ctx,x+3+Math.round((t*7)%7),y+3,1,1,p.hot);
 if(damage===1){stroke(ctx,[[x+9,y+1],[x+7,y+3],[x+8,y+4],[x+5,y+6]],'#b1deef');stroke(ctx,[[x+8,y+4],[x+11,y+5]],'#d8eff2');}
}
function prismStaff(ctx,x,y,angle,p,t,time,unlit=0){
 ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.rotate(angle);
 const top=-44,bottom=24;
 poly(ctx,[[-2,top+8],[2,top+8],[2,bottom-4],[0,bottom],[-2,bottom-4]],slate.outline);
 box(ctx,-1,top+10,2,56,slate.brassDark);
 box(ctx,-1,top+11,1,53,slate.brass);
 for(const k of [-31,-17,9,19])box(ctx,-2,k,4,2,k===-17?slate.steel:slate.brass);
 poly(ctx,[[-3,top+7],[3,top+7],[5,top+1],[5,top-8],[8,top-10],[8,top+4],[4,top+10],[-4,top+10],[-8,top+4],[-8,top-10],[-5,top-8],[-5,top+1]],slate.brassDark);
 stroke(ctx,[[-7,top-9],[-7,top+3],[-3,top+8],[3,top+8],[7,top+3],[7,top-9]],slate.brass,1);
 ctx.save();
 if(t>0){
  ctx.globalAlpha=.18+.64*t;
  ring(ctx,0,top-6,9+3*t,11+8*t,p,.60,1);
  motes(ctx,0,top-8,12+4*t,time,p,6);
 }
 ctx.globalAlpha=1;
 poly(ctx,[[0,top-19],[6,top-13],[6,top-1],[0,top+6],[-5,top-1],[-6,top-12]],p.dark);
 poly(ctx,[[0,top-17],[-4,top-11],[-4,top-2],[0,top+3],[4,top-2],[4,top-12]],p.edge);
 poly(ctx,[[0,top-17],[4,top-12],[4,top-2],[0,top+3]],p.body);
 poly(ctx,[[0,top-15],[0,top+1],[-3,top-4],[-2,top-11]],p.hot);
 box(ctx,1,top-10,1,6,p.edge);
 if(unlit>.01)poly(ctx,[[0,top-17],[5,top-12],[5,top-1],[0,top+4],[-4,top-2],[-4,top-12]],'rgba(13,15,22,'+unlit*.64+')');
 ctx.restore();
 box(ctx,-3,-2,7,4,slate.outline);box(ctx,-3,-2,5,2,slate.seam);
 ctx.restore();
}
function litSilhouette(ctx,points,fill,edge,width=2){
 // Fill after stroking: only the exposed outer contour remains visible.
 ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);
 for(let i=1;i<points.length;i++)ctx.lineTo(points[i][0],points[i][1]);
 ctx.closePath();ctx.lineJoin='round';
 ctx.strokeStyle='#0d131d';ctx.lineWidth=width+1.6;ctx.stroke();
 ctx.strokeStyle=edge;ctx.lineWidth=width;ctx.stroke();
 ctx.fillStyle=fill;ctx.fill();
}
function brassSupport(ctx,b,t){
 const power=b?.support??0;if(power<.01)return;
 const c=ctx,slow=Math.sin(t*13),arms=[[-1,-35,-20],[1,-31,-38]];
 for(const [s,root,knee] of arms){
  const a=[-17,-43],p=[root-8*power,knee-11*power],f=[root-20*power,-10+20*power+s*4];
  const path=[a,p,f];stroke(c,path,'#100e0c',9);stroke(c,path,'#74502d',6);stroke(c,path,'#d3a465',2.4);
  for(const [x,y] of [p,f]){poly(c,[[x-5,y-2],[x-2,y-5],[x+3,y-5],[x+5,y-1],[x+4,y+4],[x-4,y+4]],'#59432c');box(c,x-1,y-2,3,3,'#cfad79');}
  const [x,y]=f;
  poly(c,[[x-5,y],[x+4,y],[x+6,y+9],[x-5,y+8]],'#343a3e');box(c,x-3,y+8,7,2,'#d2b68a');
  for(let i=0;i<9;i++){
   const q=(t*(1.8+i%3*.4)+i*.13)%1,xx=x+(i%2?1:-1)*q*(3+i)+slow*q,yy=y+12+q*(11+i*3);
   c.fillStyle='rgba(206,225,232,'+((1-q)*power*(i%3?.32:.57))+')';c.fillRect(Math.round(xx),Math.round(yy),i%3?1:2,2);
  }
 }
}

const suitPose={
 'over-red-tell':[[0,0,0,18,-37,.12],[.38,-9,5,5,-62,-.95],[.79,-12,10,4,-65,-1.56],[1,-11,13,7,-62,-1.61]],
 'over-red-hit':[[0,-11,13,7,-62,-1.61],[.22,15,9,37,-44,1.13],[.54,19,17,37,-34,1.86],[1,12,17,30,-34,1.86]],
 'over-yellow-tell':[[0,0,0,18,-37,.12],[.42,-3,19,-6,-29,1.35],[1,-4,29,-10,-30,1.46]],
 'over-yellow-hit':[[0,-4,29,-10,-30,1.46],[.18,17,20,39,-32,1.75],[.68,15,17,39,-34,1.83],[1,8,15,27,-36,1.77]],
 'over-blue-tell':[[0,0,0,18,-37,.12],[.55,-5,3,25,-52,1.33],[1,-6,4,31,-48,1.55]],
 'over-blue-hit':[[0,-6,4,31,-48,1.55],[.22,-10,6,31,-48,1.56],[.52,-5,6,30,-41,1.59],[1,-4,6,27,-44,1.57]],
};
function suitArtPose(b,walking,time){
 if(!b||b.dropped||b.interrupted)return null;
 // Recovery starts in the final swing/landing shape rather than snapping to idle.
 const marks=b.beat==='rest'?(suitPose[b.fromVisualBeat]?.slice(-1).map(v=>[0,...v.slice(1)]).concat([[1,0,0,18,-37,.12]])):suitPose[b.beat];
 if(!marks?.length)return null;
 const q=clamp(b.progress),next=marks.findIndex(v=>v[0]>=q),j=Math.max(1,next<0?marks.length-1:next),a=marks[j-1],z=marks[j];
 const u=clamp((q-a[0])/(z[0]-a[0])),k=u*u*(3-2*u);
 const [lean,sink,wx,wy,angle]=a.slice(1).map((v,i)=>mixArt(v,z[i+1],k));
 const rush=walking?1:0;
 return {lean,sink,wx,wy,angle,rush,tail:Math.round(2*Math.sin(time*12)*rush+7*rush)};
}

// Articulated ground suit. Hip and feet use stage coordinates. The original
// mask and tank rack ride the chest, independently of the staff projection.
function groundBody(c,m,rim,b){
 const {hip:h,sink:s,turn:r,lean:l,spread:d,tail}=m,y=-29+s*.62;
 const stride=b.beat==='chase'?Math.sin(Math.PI*b.progress):0;
 const lift=b.beat==='cut-one'||b.beat==='cut-two'||b.beat==='cut-fast'?Math.sin(Math.PI*b.progress):0;
 const leg=(side,foot,up)=>{
  const x=h+side*5,knee=(x+foot)*.5+4+s*.42,ky=y*.52-up*.55;
  const line=[[x,y],[knee,ky],[foot,-4-up]];
  stroke(c,line,'#10141b',10);stroke(c,line,side<0?slate.shadow:slate.coat,7);
  stroke(c,[[x+2,y],[knee+3,ky],[foot+2,-5-up]],side<0?slate.fold:slate.seam,1);
  litSilhouette(c,[[foot-4,-7-up],[foot+3,-7-up],[foot+6,-4-up],[foot+11,-3-up],
   [foot+11,-up],[foot-5,-up]],slate.outline,rim,1.3);
  box(c,foot-4,-2-up,14,1,slate.fold);
 };
 leg(-1,-7-d+stride*9+(m.rear??0),stride*5+(m.rearUp??0));
 leg(1,8+d+lift*6+(m.front??0),lift*4+(m.frontUp??0));
 const shoulder=h+l,sy=-54+s,back=h-20-tail,hem=-3-s*.5-tail*.38;
 litSilhouette(c,[[shoulder-14,sy-4],[shoulder-7,sy-10],[shoulder+10,sy-8],[shoulder+18,sy-3],
  [shoulder+14,sy+9],[h+11,y],[h+19,hem-3],[h+10,hem-1],[h+4,y+9],[h-1,hem-1],
  [h-9,hem-4],[back+5,hem],[back-4,hem-2],[back+3,y+5],[h-16,y-3]],slate.outline,rim);
 poly(c,[[shoulder-12,sy-2],[shoulder-4,sy-7],[h-3,y-3],[h-10,hem-7],
  [back,hem-3],[back+8,y+5],[h-10,y-5]],slate.coat);
 poly(c,[[shoulder+5+r*.4,sy-6],[shoulder+14,sy-2],[h+8,y],[h+15,hem-5],[h+5,y+4],[h+1,y]],slate.shadow);
 stroke(c,[[shoulder+2+r*.65,sy-6],[h+3,y-3],[h+2,y+6]],slate.seam,2);
 stroke(c,[[h-9,y-8],[back+12,y+6],[back+3,hem-4]],slate.seam,1);
 stroke(c,[[h-11,y-4],[h+9,y-1]],slate.brassDark,3);box(c,h+1,y-4,4,3,slate.brass);
 c.save();c.translate(shoulder,sy);c.rotate(l*.013+r*.005);c.translate(0,54);
}
const staffSocket=35;
const staffScale=length=>Math.max(.12,Math.min(1,length/63));

// Sample in swing time and convert to the same local coordinates as the staff.
function groundBladeTrail(c,b){
 const span=Math.min(.036,b.progress*b.duration);
 const fade=1-clamp((b.progress-.52)/.36);
 if(span<=0||fade<=0)return;
 const now=PrismGroundOne.bladeAt(b,b.progress);
 const samples=[];
 const steps=Math.ceil(span/.004);
 let travel=0;
 for(let i=0;i<=steps;i++){
  const a=i===0?now:PrismGroundOne.bladeAt(b,b.progress-span*i/(steps*b.duration));
  const {wx,wy,tx,ty}=a.pose,length=Math.hypot(tx-wx,ty-wy);
  const tip=[(a.bx-now.x)*b.dir*.5,a.by*.5];
  const toSocket=clamp(1-staffSocket*staffScale(length)/(length||1));
  const root=[tip[0]+(wx-tx)*toSocket,tip[1]+(wy-ty)*toSocket];
  const previous=samples.at(-1);
  if(previous){
   const step=Math.hypot(tip[0]-previous.tip[0],tip[1]-previous.tip[1]);
   if(step<.01)continue;
   const fraction=Math.min(1,(32-travel)/step);
   travel+=step*fraction;
   // Cap the visible length even on the fastest part of a heavy swing.
   for(let j=0;j<2;j++){
    tip[j]=mixArt(previous.tip[j],tip[j],fraction);
    root[j]=mixArt(previous.root[j],root[j],fraction);
   }
  }
  samples.push({tip,root,travel});
  if(travel>=32)break;
 }
 if(travel<1)return;
 const fast=b.beat==='cut-fast',heavy=b.beat==='cut-final'||b.beat==='cut-slow';
 const width=heavy?12:fast?5:8;
 const tips=samples.map(({tip})=>tip);
 const inner=samples.map(({tip:[x,y],root:[rx,ry],travel:distance})=>{
  const dx=rx-x,dy=ry-y,length=Math.hypot(dx,dy)||1;
  const taper=Math.sin(Math.PI*distance/travel)/length;
  return [x+(dx-dy*.25)*width*taper,y+(dy+dx*.25)*width*taper];
 });
 const ink=c.createLinearGradient(...tips.at(-1),...tips[0]);
 ink.addColorStop(0,rgba(fxColors.red,0));
 ink.addColorStop(.5,rgba([184,27,65],.65));
 ink.addColorStop(1,rgba([236,60,98],.92));
 const core=c.createLinearGradient(...tips.at(-1),...tips[0]);
 core.addColorStop(0,rgba([224,39,80],0));
 core.addColorStop(.64,rgba([255,112,145],.56));
 core.addColorStop(1,rgba([255,224,233],.84));
 c.save();
 c.globalAlpha*=fade*clamp(travel/9);
 trace(c,[...tips,...inner.reverse()]);
 c.closePath();c.fillStyle=ink;c.fill();
 trace(c,tips);c.strokeStyle=core;c.lineWidth=heavy?1.35:fast?.8:1.1;c.lineJoin='round';c.stroke();
 c.restore();
}

// The delayed second swing alone gathers light on the brass socket.
// Stay in staff coordinates: the hand, mask and ground never receive a flash.
function delayedEdge(c,b,length,scale,wx,wy,angle){
 if(b.kind!=='delay-cut'||b.interrupted||b.hit)return;
 const hold=b.beat==='drag',q=b.progress;
 if(hold?q<=.46:b.beat!=='cut-slow'||q>=.36)return;
 const power=hold?clamp((q-.46)/.54):1-clamp(q/.13);
 const root=staffSocket*scale;
 c.save();c.translate(wx,wy);c.rotate(angle);
 if(power>0){
  const r=4+power*3,halo=c.createRadialGradient(0,-root,0,0,-root,r);
  halo.addColorStop(0,rgba([222,243,255],.54*power));
  halo.addColorStop(.48,rgba([178,220,249],.24*power));
  halo.addColorStop(1,'rgba(171,213,240,0)');
  c.fillStyle=halo;c.fillRect(-r,-root-r,2*r,2*r);
  stroke(c,[[-3,-root],[3,-root]],rgba([231,248,255],.78*power),1);
 }
 if(hold||q<=0){c.restore();return;}
 // One narrow glint follows the visible rim, fading out within 94 ms.
 const y=mixArt(root,length,clamp(q/.26)),a=.77*clamp(q/.065)*(1-clamp((q-.19)/.17));
 const light=c.createLinearGradient(0,-y+12,0,-y-6);
 light.addColorStop(0,'rgba(188,226,255,0)');
 light.addColorStop(.67,rgba([225,245,255],a));
 light.addColorStop(1,'rgba(188,226,255,0)');
 stroke(c,[[2,-root],[7,-41*scale],[6,-51*scale],[4,-length+9*scale],[0,-length]],light,1.6);
 c.restore();
}
function groundStaffCharge(b,strike){
 if(strike)return .36*(1-clamp((b.progress-.52)/.36));
 if(b.kind==='charged-hew'&&!b.interrupted){
  if(b.beat==='drag'){
   // The raised pose reads first. Gather the existing warm light at the hold.
   const gather=clamp((b.progress-.44)/.44);
   return .24+.34*gather*gather;
  }
  // The blade stays dim through the low follow-through, then returns to idle.
  if(b.beat==='rest')return .10*clamp((b.progress-.10)/.12);
 }
 return b.stage==='warning'?.24+.34*b.progress:.10;
}
function groundArms(c,m,b,rim,p,time){
 const {hip,sink,lean,turn,wx,wy,tx,ty,grip,angle}=m;
 const chest=hip+lean,sy=-54+sink,dx=Math.sin(angle),dy=-Math.cos(angle);
 const length=Math.hypot(tx-wx,ty-wy),scale=staffScale(length);
 const arm=(x,y,X,Y,side)=>{
  const vx=X-x,vy=Y-y,len=Math.hypot(vx,vy)||1;
  const bend=side*Math.sqrt(Math.max(5,18*18-len*len*.25));
  const ex=(x+X)*.5-vy/len*bend,ey=(y+Y)*.5+vx/len*bend;
  const sleeve=[[x,y],[ex,ey],[X,Y]];
  stroke(c,sleeve,'#10151e',12);stroke(c,sleeve,slate.seam,10);
  stroke(c,sleeve,side>0?slate.coat:slate.shadow,8);
  stroke(c,[[x-1,y-2],[ex,ey-3],[X,Y-2]],slate.fold,2);
  litSilhouette(c,[[x-6,y+2],[x-4,y-5],[x+3,y-6],[x+7,y-2],[x+5,y+5],[x-4,y+4]],slate.coat,rim,1.3);
  box(c,X-4,Y-4,8,8,slate.outline);box(c,X-3,Y-3,6,4,slate.brassDark);
 };
 const gx=mixArt(hip-7,wx-dx*13*scale,grip),gy=mixArt(-30+sink*.5,wy-dy*13*scale,grip);
 if(grip>.01)arm(chest-8-turn*.32,sy+2,gx,gy,-1);
 arm(chest+9+turn,sy,wx,wy,1);
 const strike=b.beat.startsWith('cut')||b.beat==='spin-hit';
 // The brassy core foreshortens in a cross-body swing. An ink edge carries
 // a heavy strike past the end of the crystal, exactly to the authored tip.
 if(length>63){
  c.save();c.translate(wx,wy);c.rotate(angle);
  poly(c,[[-6,-46],[-5,-length+8],[0,-length],[5,-length+9],[7,-46]],'#140e18');
  stroke(c,[[5,-48],[4,-length+9],[0,-length]],p.edge,1.5);c.restore();
 }
 c.save();c.translate(wx,wy);c.rotate(angle);c.scale(1,scale);
 prismStaff(c,0,0,0,p,groundStaffCharge(b,strike),time);
 c.restore();
 if(strike){
  stroke(c,[[wx-16*dx,wy-16*dy],[wx+dx*length*.68,wy+dy*length*.68],[tx,ty]],p.edge,1.25);
  groundBladeTrail(c,b);
 }
 delayedEdge(c,b,length,scale,wx,wy,angle);
 box(c,wx-3,wy-3,7,7,slate.outline);box(c,wx-2,wy-2,5,3,slate.steel);
 if(grip>.01){box(c,gx-3,gy-3,6,6,slate.outline);box(c,gx-2,gy-2,4,3,slate.steel);}
}

// Combat snapshots retain the interrupted swing's contactPose array.
// Latch the visible pose per swing, without touching simulation state.
const brokenPoses=new WeakMap();
function blendBreak(a,b,value){
 const t=clamp(value),k=t*t*(3-2*t);
 const out=a.map((x,i)=>mixArt(x,b[i],k));
 const angle=p=>Math.atan2(p[7]-p[5],p[6]-p[8]);
 const length=p=>Math.hypot(p[7]-p[5],p[8]-p[6]);
 const yaw=mixArt(angle(a),angle(b),k),r=mixArt(length(a),length(b),k);
 out[7]=out[5]+r*Math.sin(yaw);out[8]=out[6]-r*Math.cos(yaw);
 return out;
}
// PrismGroundOne marks plus rear/front boot offsets, lifts and head pitch.
// Use the real opening clock so hit stop and wheel slowdown stay in sync.
function brokenMotion(beat,combat,id){
 if(beat?.beat!=='rest'||!beat.interrupted||!beat.contactPose)return null;
 const key=beat.contactPose,previous=brokenPoses.get(key);
 if(!beat.parryBroken&&!previous)return null;
 const stand=PrismGroundOne.meleePose(beat,1);
 if(!beat.parryBroken)return stand; // Never replay contact during ordinary rest.
 const origin=[...key,0,0,0,0,0];
 const still=[...stand.values,0,0,0,0,0];
 const open=[-5,15,6,-7,6,-13,-30,-73,-10,10,0,-10,0,-7,0,.32];
 const counter=combat?.pose;
 const remaining=combat?.counterTargetId===id?combat.counterWindow:0;
 let values;
 if(remaining>0){
  const span=combat.counterSpan,age=span-remaining;
  // Catch the weight with the rear heel, then drag the leading boot back.
  // Articulated offsets leave the ground anchor and target ring in place.
  const marks=[
   [0,origin],
   [.065,[2,6,-2,1,11,26,-58,68,-106,21,1,0,0,0,0,-.13]],
   [.15,[-4,1,-10,-5,11,4,-72,-22,-129,10,.58,-5,6,0,0,-.24]],
   [.245,[-9,5,-9,-9,11,-18,-55,-79,-71,3,0,-10,0,0,0,-.16]],
   [.35,[-10,12,-2,-7,9,-23,-38,-84,-23,3,0,-12,0,-7,7,.08]],
   [.49,[-6,18,9,-6,6,-11,-26,-70,-4,16,0,-10,0,-7,0,.39]],
   [.72,open],
   [span-.36,[-5,13,5,-6,6,-13,-32,-74,-15,8,0,-10,0,-7,0,.27]],
   [span-.22,[-3,10,4,-4,5,-4,-41,-61,-68,9,0,-4,4,-6,0,.18]],
   [span-.10,[0,4,1,-2,2,10,-49,-13,-108,5,0,0,0,-2,3,.05]],
   [span,still]
  ];
  let i=1;
  while(i<marks.length-1&&marks[i][0]<age)i++;
  const [a,from]=marks[i-1],[z,to]=marks[i];
  values=blendBreak(from,to,(age-a)/(z-a));
  brokenPoses.set(key,values);
 }else if(counter?.kind==='counter'&&counter.targetId===id){
  // Continue from the last displayed pose when right-click consumes the ring.
  const pinned=[-2,12,4,-5,5,-10,-34,-71,-18,12,0,-7,0,-5,0,.19];
  const pull=[-5,8,-5,-6,5,-14,-43,-76,-53,6,0,-7,0,-5,0,-.07];
  const reset=[-2,5,1,-1,3,6,-47,-28,-100,7,0,-3,3,-2,0,.02];
  const q=counter.progress;
  switch(counter.phase){
   case 'approach':values=blendBreak(previous??origin,pinned,q);break;
   case 'insert':case 'hold':values=pinned;break;
   case 'withdraw':values=blendBreak(pinned,pull,q);break;
   default:values=q<.48?blendBreak(pull,reset,q/.48):blendBreak(reset,still,(q-.48)/.52);
  }
 }else return stand;
 const [hip,sink,lean,turn,spread,wx,wy,tx,ty,tail,grip,rear,rearUp,front,frontUp,nod]=values;
 return {hip,sink,lean,turn,spread,wx,wy,tx,ty,tail,grip,angle:Math.atan2(tx-wx,wy-ty),
  rear,rearUp,front,frontUp,nod};
}

function warden(ctx,time,boss,t,flash,p,broken){
 const silver='#edf4f5',chamber=boss.encounter?.mode==='trial';
 const rim=ctx.createLinearGradient(-16,-77,13,0);
 rim.addColorStop(0,silver);rim.addColorStop(.30,chamber?p.hot:'#c9d9e3');
 rim.addColorStop(.60,chamber?p.edge:'#a2b4c7');rim.addColorStop(1,'#75869a');
 const wind=boss.state==='windup',active=boss.state==='active',rec=boss.state==='recovery';
 const attack=boss.attackKind??boss.attack??null, slam=attack==='slam', barrage=attack==='barrage', retreat=attack==='retreat';
 const over=boss.encounter?.overdrive;
 const beat=overloadPose(over)??boss.encounter?.rhythm,newBeat=beat?.beat,spin=beat?.kind==='pressure-sweep',shieldCut=beat?.kind==='ward-cut',platformBlade=beat?.kind==='platform-blade',hop=beat?.kind==='platform-hop';
 const settling=rec?1-ease(t):0, walking=(boss.state==='walk'||Math.abs(boss.vx??0)>14||retreat&&active)&&!wind;
 const running=newBeat==='chase'||newBeat==='cut-one'||newBeat==='cut-two';
 const pose=suitArtPose(beat,running,time);
 const pedal=walking||running?Math.round((running?7:4)*Math.sin(time*(running?26:13))):0;
 const breath=boss.state==='idle'?Math.round(Math.sin(time*2.1)):0;
 const lean=slam?(wind?-Math.round(5*t):active?5:Math.round(4*settling)):retreat?Math.round(-5*(wind?t:settling)):barrage?Math.round(3*t):0;
 const shot=boss.entryShot;
 const crouch=slam?(wind?Math.round(3*t):active?8:Math.round(7*settling)):retreat&&wind?3:0;
 const motion=broken??globalThis.PrismGroundOne?.meleePose?.(beat);
 if(motion)groundBody(ctx,motion,rim,beat);
 else{
 const spread=pose?.spread??0;
 ctx.save();ctx.translate(-spread,0);
 litSilhouette(ctx,[[-10,-17],[-5,-19],[-3,-5],[-4+pedal,-2],[3+pedal,-2],[2+pedal,1],[-11+pedal,1],[-12+pedal,-4]],slate.outline,rim);
 box(ctx,-11+pedal,-2,10,1,slate.fold);ctx.restore();
 ctx.save();ctx.translate(spread,0);
 litSilhouette(ctx,[[4,-17],[10,-19],[11,-5],[10-pedal,-2],[18-pedal,-2],[18-pedal,1],[5-pedal,1],[3-pedal,-4]],slate.outline,rim);
 box(ctx,6-pedal,-2,12,1,slate.seam);ctx.restore();
 ctx.translate(lean+(pose?.lean??0),crouch+breath);
 // Compress around the planted boots; the coat should never sink into the floor.
 if(pose)ctx.scale(1,1-pose.sink/91);
 const tail=(walking?Math.round(3*Math.sin(time*8)):0)+(wind&&slam?4:0)+(pose?.tail??0);
 if(pose?.rush>0){
  const pulse=Math.min(1,pose.rush*.82);
  ctx.save();ctx.globalAlpha*=pulse;ctx.translate(-6,0);
  inkRibbon(ctx,[[-11,-50],[-25,-42],[-34-tail*.46,-20],[-42-tail*.70,-13]],'red',12,time,.80);
  ctx.restore();
 }
 litSilhouette(ctx,[[-14,-58],[-8,-64],[6,-64],[14,-61],[19,-57],[19,-47],[13,-39],[12,-27],[17,-7],[9,-5],[5,-11],[1,-5],[-4,-5],[-11,-2],[-21-tail,-4],[-20-tail,-18],[-15,-31],[-17,-45]],slate.outline,rim);
 poly(ctx,[[-13,-56],[-9,-60],[2,-61],[2,-49],[-3,-39],[-5,-26],[-9,-9],[-18-tail,-5],[-18-tail,-19],[-11,-37]],slate.coat);
 poly(ctx,[[4,-61],[13,-58],[17,-54],[16,-48],[10,-39],[9,-27],[14,-9],[9,-8],[4,-14],[1,-10],[0,-23],[4,-39],[6,-49]],slate.shadow);
 poly(ctx,[[2,-52],[7,-51],[7,-34],[3,-21],[3,-12],[-3,-8],[-4,-16],[-2,-30],[1,-39]],slate.fold);
 poly(ctx,[[-13,-57],[-8,-61],[0,-62],[-3,-57],[-8,-54],[-12,-53]],'#a1afbd');
 poly(ctx,[[7,-61],[14,-58],[17,-54],[15,-53],[9,-55]],'#8e9daa');
 stroke(ctx,[[-10,-58],[-14,-50],[-12,-45],[-7,-43],[-2,-51]],slate.seam,1);
 stroke(ctx,[[15,-55],[16,-51],[12,-47],[8,-46]],slate.fold,1);
 stroke(ctx,[[-11,-41],[-12,-30],[-14-tail,-18],[-15-tail,-7]],slate.seam,1);
 stroke(ctx,[[3,-36],[4,-27],[2,-19],[4,-14]],slate.seam,1);
 for(let i=0;i<3;i++)box(ctx,0-i*.25,-44+i*6,2,2,i===0?slate.brass:slate.seam);


 }
 litSilhouette(ctx,[[-12,-63],[-13,-69],[-9,-68],[-3,-61],[4,-62],[9,-69],[12,-68],[12,-63],[8,-55],[3,-53],[-2,-57],[-8,-55]],slate.outline,rim);
 poly(ctx,[[-11,-66],[-6,-61],[-3,-57],[-9,-57]],slate.fold);
 poly(ctx,[[9,-65],[10,-64],[8,-58],[3,-55],[4,-59]],slate.seam);
 if(motion){ctx.save();ctx.translate(3,-65);ctx.rotate(-motion.lean*.009+motion.sink*.006+(motion.nod??0));ctx.translate(-3,65);}
 // Mask: the unlit eye line, offset chisel planes and single forehead seam read expressionless.
 litSilhouette(ctx,[[-6,-72],[-2,-79],[6,-79],[12,-74],[12,-66],[8,-62],[3,-61],[-4,-64],[-6,-68]],slate.outline,rim);
 poly(ctx,[[-3,-73],[1,-77],[7,-77],[11,-73],[10,-66],[6,-63],[2,-64],[-3,-67]],slate.steel);
 poly(ctx,[[2,-76],[7,-77],[10,-74],[9,-71],[5,-70],[4,-65],[2,-66]],slate.light);
 poly(ctx,[[-3,-71],[2,-70],[3,-65],[0,-65],[-3,-67]],slate.seam);
 stroke(ctx,[[-3,-73],[0,-77],[6,-78],[9,-75]],silver,1);
 box(ctx,2,-71,7,1,slate.outline);box(ctx,8,-72,2,1,slate.brassDark);box(ctx,3,-76,1,3,slate.seam);box(ctx,5,-66,3,1,slate.seam);
 if(motion)ctx.restore();
 // The three reagent tanks sit in an open brass rack on the back flank.
 litSilhouette(ctx,[[-32,-54],[-28,-59],[-16,-59],[-13,-54],[-13,-34],[-18,-29],[-30,-31],[-32,-38]],slate.outline,rim);
 stroke(ctx,[[-31,-52],[-31,-36],[-29,-32],[-16,-32]],slate.brass,1);
 stroke(ctx,[[-17,-56],[-15,-58],[-10,-58],[-8,-55]],slate.brass,1);
 stroke(ctx,[[-22,-52],[-20,-49],[-15,-49],[-13,-45],[-13,-38],[-8,-35],[-5,-35]],slate.brassDark,2);
 stroke(ctx,[[-23,-35],[-20,-31],[-17,-28],[-11,-28],[-9,-32]],slate.brass,1);
 const tanks=boss.encounter?.tanks??0,clip=boss.encounter?.cutscene;
 const tankGlow=i=>shot?.tankLights[i]??(over?.color===['red','yellow','blue'][i]?(over.stage==='intro'?.20+.8*clamp((over.age-.5)/1.3):.71):0);
 const blueTime=clip?.kind==='blue'&&clip.active?clip.time-clip.cue:null;
 const bluePressure=blueTime===null?0:ease(clamp((blueTime+1.3)/1.3))*(1-ease(clamp((blueTime-.65)/1.45)));
 tank(ctx,-31,-54,palettes.red,.68+.15*Math.sin(time*2.8),time,tankGlow(0)>.25||p===palettes.red&&wind,tanks>=3?2:tanks>=1?1:0,shot?1-tankGlow(0):0);
 tank(ctx,-30,-45,palettes.yellow,.60+.20*Math.sin(time*2.2+.8),time+.3,tankGlow(1)>.25||p===palettes.yellow&&wind,tanks>=3?2:tanks>=2?1:0,shot?1-tankGlow(1):0);
 tank(ctx,-29,-36,palettes.blue,.64+.17*Math.sin(time*2.5+1.6),time+.7,tankGlow(2)>.25||p===palettes.blue&&wind,tanks>=3?2:0,shot?1-tankGlow(2):0);
 for(let i=0;i<3;i++){
  const power=tankGlow(i);if(!power)continue;
  const col=[[243,75,102],[238,185,78],[65,157,251]][i],x=-23+i,y=-51+i*9;
  const halo=ctx.createRadialGradient(x,y,1,x,y,12);
  halo.addColorStop(0,rgba(col,.60*power));halo.addColorStop(1,rgba(col,0));ctx.save();ctx.globalCompositeOperation='lighter';
  ctx.fillStyle=halo;ctx.fillRect(x-12,y-12,24,24);ctx.restore();
 }
 if(bluePressure>.005){
  ctx.save();ctx.translate(-23,-51);ctx.globalCompositeOperation='lighter';
  const after=clamp((blueTime+.05)/.58),highlight=bluePressure*(.68+.32*Math.sin(time*19)**2);
  const halo=ctx.createRadialGradient(0,0,1,0,0,19);halo.addColorStop(0,rgba([117,194,255],highlight*.78));halo.addColorStop(1,rgba([117,194,255],0));
  ctx.fillStyle=halo;ctx.fillRect(-19,-19,38,38);
  ctx.globalAlpha=highlight*after;stroke(ctx,[[-6,-1],[-4,-2],[-2,1],[0,-2],[3,0],[7,-2]],'#e2f7ff',.95);
  stroke(ctx,[[-2,1],[-3,3],[-1,4]],'#97d7ff',.65);stroke(ctx,[[0,-2],[1,-4],[3,-4]],'#c6f4ff',.65);
  ctx.restore();
 }
 if(motion){
  ctx.restore();groundArms(ctx,motion,beat,rim,p,time);
 }else{
 // Raised/forward staff gesture telegraphs which event is about to fire.
 const raise=slam?(wind?14*ease(t):active?-10:settling*-5):barrage?(wind?6*t:active?1:0):0;
 const slamTime=clip?.kind==='blue'?clip.time-clip.cue:null;
 const jab=slamTime===null?0:slamTime<0?ease(clamp((slamTime+.23)/.19))*(slamTime<-.06?-1:1-2*(-slamTime/.06)):
  (1-ease(clamp(slamTime/.27)));
 const staffRise=shot?.staffRise??0,staffLow=shot?.staffLow??0;
 const wristX=pose?.wx??(18+5*staffRise+(spin&&active?10:shieldCut&&wind?-5:platformBlade?7:slam&&active?9:barrage?5:retreat?-2:0));
 const rangedSleeve=newBeat==='laser-tell'||newBeat==='laser-fire'?-7:0;
 const wristY=pose?.wy??(-37-raise+13*jab-12*staffRise+9*staffLow+rangedSleeve-(platformBlade&&wind?3:0));
 litSilhouette(ctx,[[9,-55],[16,-55],[19,-49],[wristX+2,wristY-4],[wristX+3,wristY+2],[wristX-3,wristY+6],[12,-43],[10,-47]],slate.outline,rim);
 poly(ctx,[[12,-53],[16,-52],[17,-47],[wristX,wristY-2],[wristX-2,wristY+2],[13,-45]],slate.coat);
 stroke(ctx,[[15,-52],[16,-47],[wristX-2,wristY]],slate.seam,1);
 let angle=.12+.88*staffLow;
 if(slam)angle=wind?-.16-.8*ease(t):active?1.12-.30*t:.12+.70*settling;
 else if(barrage)angle=.29+.55*(wind?ease(t):active?1:settling);
 else if(retreat)angle=-.25*(wind?ease(t):active?1:settling);
 if(spin)angle=wind?.45-1.75*ease(t):active?-1.34+3.02*ease(t):.2;
 if(shieldCut)angle=wind?-.35-.7*ease(t):active?-.15+1.35*ease(t):.13;
 if(hop)angle=-.8;
 if(pose)angle=pose.angle;
 else if(newBeat==='laser-tell'||newBeat==='laser-fire'||newBeat==='fan-tell'||newBeat==='fan-fire')angle=.95+.77*ease(t);
 else if(newBeat==='drop')angle=2.02;
 else if(newBeat==='trap')angle=beat.age>=1.06&&beat.age<=1.32?1.04:.17;
 if(platformBlade&&Number.isFinite(beat.endY)&&Number.isFinite(beat.endX))angle=Math.atan2(beat.endY-beat.y,(beat.endX-beat.x)*(boss.facing||1))-(wind?.45*(1-ease(t)):.1);
 const gripFade=1;
 const twoHanded=pose&&['over-red-tell','over-red-hit'].includes(newBeat==='rest'?beat.fromVisualBeat:newBeat);
 if(twoHanded){
  const gx=mixArt(-4,wristX-Math.sin(angle)*12,gripFade),gy=mixArt(-30,wristY+Math.cos(angle)*12,gripFade);
  litSilhouette(ctx,[[-10,-53],[-5,-51],[2,-44],[gx+1,gy-3],[gx+2,gy+2],[gx-2,gy+4],[-2,-37],[-8,-40]],slate.shadow,rim,1.55);
  stroke(ctx,[[-7,-50],[-3,-43],[gx,gy-1]],slate.coat,2);
 }
 const readyFlash=newBeat?.endsWith('-tell')&&over?.stage==='tell'&&over.duration-over.age<.105;
 const charge=readyFlash?1:wind?clamp(t*.86+.07):active?.88:rec?.35*settling:shot?.02:.09;
 prismStaff(ctx,wristX,wristY,angle-jab*.12-.15*staffRise,p,Math.max(charge,.92*staffRise,.69*Math.abs(jab),.62*bluePressure),time,staffLow);
 if(twoHanded){
  const gx=mixArt(-4,wristX-Math.sin(angle)*12,gripFade),gy=mixArt(-30,wristY+Math.cos(angle)*12,gripFade);
  box(ctx,gx-1,gy-1,3,2,slate.steel);
 }
 }
 if(flash>0){
  ctx.save();ctx.globalAlpha*=clamp(flash)*.68;
  if(broken){
   ctx.translate(broken.hip+broken.lean,-54+broken.sink);
   ctx.rotate(broken.lean*.013+broken.turn*.005);ctx.translate(0,54);
  }
  poly(ctx,[[-11,-59],[-5,-62],[7,-61],[14,-58],[13,-46],[9,-36],[12,-9],[4,-13],[-5,-8],[-14,-7],[-11,-26],[-9,-39]],'#f5ffff');
  poly(ctx,[[0,-76],[7,-76],[10,-72],[9,-67],[5,-64],[1,-67]],'#ffffff');
  ctx.restore();
 }
}
function phaseOneTint(boss){
 if(boss.phaseColor==='red'||boss.phaseColor==='yellow')return boss.phaseColor;
 if(boss.attackKind==='barrage'||boss.attackKind==='retreat')return 'yellow';
 if(boss.attackKind==='slam')return 'red';
 return boss.normalAttack>0&&boss.normalAttack%2===0?'yellow':'red';
}

// Four forged seals share one ward. Draw the far half before the coat, and the
// near half after it, so an orbit crosses the actual silhouette rather than a shell.
const wardRim=[[-9,-10],[-5,-13],[5,-13],[9,-10],[8,3],[5,9],[0,13],[-5,9],[-8,3]];
function wardOrbit(time,facing,gather=1){
 const angle=(Number(time)||0)*2.35+.47,rad=43+21*(1-gather);
 return Array.from({length:4},(_,i)=>{
  const a=angle+i*Math.PI/2,side=Math.cos(a),depth=Math.sin(a);
  return {i,depth,x:facing*(side*rad-2),y:-43+depth*14+side*3,tilt:facing*side*.18};
 }).sort((a,b)=>a.depth-b.depth);
}
function wardSeal(ctx,p,health,pulse,appear=1){
 const near=(p.depth+1)/2;
 ctx.save();
 ctx.globalAlpha*=appear*(.72+.28*near);
 ctx.translate(p.x,p.y);ctx.rotate(p.tilt);
 const size=.79+.24*near;
 ctx.scale(size*(.76+.24*Math.abs(p.depth)),size);
 poly(ctx,wardRim,'#190d15');
 poly(ctx,[[-8,-9],[-5,-12],[5,-12],[8,-9],[7,3],[4,8],[0,11],[-4,8],[-7,3]],'#591628');
 poly(ctx,[[-5,-9],[5,-9],[6,-7],[5,3],[3,7],[0,9],[-3,7],[-5,3],[-6,-7]],'#7f2036');
 poly(ctx,[[0,-9],[5,-9],[6,-7],[5,3],[3,7],[0,9]],'#491522');
 poly(ctx,[[-5,-9],[-1,-9],[-1,8],[-3,7],[-5,3],[-6,-7]],'#90283d');
 stroke(ctx,[[-8,2],[-8,-9],[-5,-12],[2,-12]],pulse>.5?'#ffd0b9':'#d06465',1.25);
 stroke(ctx,[[3,-12],[7,-10],[7,-5]],'#922e42',1);
 stroke(ctx,[[7,2],[4,8],[0,11],[-4,8]],'#a84a53',1);
 stroke(ctx,[[-5,-6],[0,-3],[5,-6]],pulse>.65?'#ffc9af':'#ea765f',1);
 stroke(ctx,[[0,-6],[0,5]],'#b2494c',1);
 box(ctx,-5,-9,1,1,'#d98679');box(ctx,4,-9,1,1,'#c06b65');
 if(health<.78)stroke(ctx,[[5,0],[2,1],[3,4],[0,6]],'#240e19',1);
 if(health<.47)stroke(ctx,[[-7,-5],[-4,-4],[-3,-1],[0,1]],'#ff8271',1);
 if(health<.25)stroke(ctx,[[3,-10],[1,-7],[2,-5],[0,-4]],'#ffd0a3',1);
 ctx.restore();
}
function wardDebris(ctx,w,time,facing){
 if(!(w?.burst>0))return;
 const age=.48-w.burst,v=clamp(age/.48);
 ctx.save();ctx.globalAlpha*=1-v*v;
 for(const p of wardOrbit(time-age,facing)){
  const direction=Math.sign(p.x)||1;
  for(let i=0;i<6;i++){
   const k=(p.i*1.93+i*2.4),dx=Math.cos(k),dy=Math.sin(k);
   const r=5+v*(15+i*5),x=p.x+dx*r+direction*v*23,y=p.y+dy*r+v*v*25;
   poly(ctx,[[x,y],[x+3+dx*3,y+dy*6],[x-dy*4,y+dx*4]],i===2?'#ffd5aa':i%2?'#a6243b':'#df5255');
  }
 }
 ctx.restore();
}

function overloadPose(o){
 if(!o)return null;
 const key='over-'+o.color,hit=key+'-hit';
 if(o.stage==='intro'){return {beat:key+'-tell',progress:clamp((o.age-.65)/1.35),duration:5.5,age:o.age};}
 if(o.stage==='tell')return {beat:key+'-tell',progress:o.progress,duration:o.duration,age:o.age};
 if(o.stage==='attack')return {beat:hit,progress:o.progress,duration:o.duration,age:o.age};
 if(o.stage==='rest'&&!o.parried)return {beat:'rest',fromVisualBeat:hit,progress:o.progress};
 return null;
}
function overdriveFX(c,b,o,v,t){
 const [x,y]=project(b.x,b.y,v),p=palettes[o.color],f=b.facing||1;
 if(o.stage==='intro'){
  const q=clamp((o.age-.47)/1.65),out=1-clamp((o.age-3.32)/1.25),power=Math.sin(q*Math.PI/2)*out;
  ['red','yellow','blue'].forEach((color,i)=>{
   const angle=t*3.7+i*2.09,r=29+48*(1-q),xx=x+Math.cos(angle)*r,yy=y-47+Math.sin(angle)*r*.58;
   beam(c,[[xx,yy],[x+Math.cos(angle+.60)*r*.66,y-47+Math.sin(angle+.60)*r*.38],[x-f*5,y-45]],color,10,t,power*.74);
  });
  if(o.age>2.05&&o.age<2.51)ring(c,x,y-41,20+(o.age-2.05)*120,14+(o.age-2.05)*52,p,1-(o.age-2.05)/.46,2);
  return;
 }
 const last=['tell','attack','rest'].includes(o.stage)&&!o.parried;
 if(o.stage==='switch'){
  ring(c,x,y-43,15+24*o.progress,9+18*o.progress,p,1-o.progress,1.2);
  return;
 }
 if(!last)return;
 if(o.color==='blue'){
  if(o.stage==='tell'){
   const q=o.progress,yy=y-43,xx=x+f*18;
   ring(c,xx,yy,11+18*(1-q),8+9*(1-q),p,.5+.48*q);
   if(q>.74)beam(c,[[xx-f*6,yy],[xx+f*12,yy]],'blue',10,t,q);
  }
  return;
 }
 if(!Number.isFinite(o.endX))return;
 const [sx,sy]=project(o.originX,b.homeY-(o.color==='red'?42:22),v);
 const [ex]=project(o.endX,b.homeY,v);
 const dx=ex-sx,dir=o.facing;
 if(o.stage==='tell'){
  const q=o.progress;
  warning(c,sx,sy,ex,sy,o.color,o.color==='red'?14:5,q,o.duration-o.age,t);
  if(o.color==='red'){
   for(let i=1;i<=4;i++){const a=i/5,fx=sx+dx*a;
    stroke(c,[[fx-dir*9,y],[fx-dir*4,y-2],[fx+dir*6,y-2],[fx+dir*12,y-5]],rgba(fxColors.red,.23+.52*q),q>.8?1.3:.8);
   }
  }else{
   const hot=q>.79?1:.45+q*.44;
   c.save();c.globalAlpha*=hot;
   beam(c,[[sx-dir*5,sy+14],[sx,sy],[sx+dir*7,sy-10]],'yellow',8,t,hot);
   c.restore();
  }
  return;
 }
 const age=o.stage==='attack'?o.age:o.age+GameConfig.bossOverload[o.color].active;
 if(o.color==='yellow'&&age<.33){
  const tailX=o.stage==='attack'?x:ex,life=(1-age/.33)**.85;
  inkRibbon(c,[[sx,sy+3],[sx+(tailX-sx)*.38,sy+1],[tailX,sy]],'yellow',12,t,life,{beamCore:true});
  for(let i=0;i<4;i++){
   const q=(i+.6)/4,px=sx+(tailX-sx)*q;
   const d=(i%2?-1:1),j=dir*(7+q*11);
   stroke(c,[[px-j,sy+d*4],[px-j*.4,sy+d*6],[px,sy+d*3],[px+j*.6,sy+d*5]],rgba(fxColors.yellow,life*.74),1);
  }
  inkScuff(c,tailX,y,11,'yellow',clamp(age/.33),-dir);
 }
 if(o.color==='red'&&age<.43){
  const life=(1-age/.43)**1.30;
  inkRibbon(c,[[sx-dir*8,sy-24],[sx+dx*.29,sy-16],[sx+dx*.70,sy-4],[ex,sy]],'red',31,t,life);
  inkRibbon(c,[[sx+dx*.27,sy+10],[sx+dx*.67,sy+8],[ex,sy+2]],'red',13,t,life*.64);
  inkScuff(c,ex-9*dir,y,34,'red',clamp(age/.43),dir);
 }
}

function draw(ctx,boss,view,time=0,flash=0,combat){
 if(!boss||!view)return;
 const [x,y]=project(boss.x,boss.y,view);
 const t=clamp(boss.phaseProgress),f=boss.facing<0?-1:1;
 const attack=boss.attackKind??boss.attack??null;
 const encounter=boss.encounter;
 const showTrial=encounter?.mode==='trial'||encounter?.mode==='ascent'||encounter?.mode==='fall';
 const o=encounter?.overdrive;
 const p=o?palettes[o.color]:showTrial?palettes[encounter.color]:attack==='barrage'&&encounter?.rhythm?.kind!=='platform-blade'?colorOf(boss,'blue'):attack==='retreat'?palettes.yellow:palettes.red;
 ctx.save();
 const burst=clamp(encounter?.burst);
 if(burst>0){
  const reach=16+64*(1-burst);
  ring(ctx,x-f*12,y-49,reach,reach*.58,palettes.blue,burst*.8,2);
  ctx.save();ctx.globalAlpha*=burst*.86;
  for(let i=0;i<13;i++){
   const a=i*2.4,d=(.44+i%4*.15)*reach,xx=x-f*15+Math.cos(a)*d,yy=y-50+Math.sin(a)*d*.6;
   stroke(ctx,[[xx,yy],[xx+Math.cos(a)*5,yy+Math.sin(a)*4]],i%3===0?'#e5f8ff':palettes.blue.edge,i%4===0?2:1);
  }
  ctx.restore();
 }
 const film=encounter?.cutscene;
 if(film?.active&&(film.kind==='blue'||film.kind==='snake')){
  const dt=film.time-film.cue;
  const reform=film.kind==='snake',span=reform?1.65:1.72;
  if(dt>0&&dt<span){
   const life=clamp(1-dt/span);
   ctx.save();ctx.translate(x-f*21,y-50);
   for(let i=0;i<(reform?28:15);i++){
    const a=i*2.399,reach=(reform?43:16)+(i%7)*(reform?11:5),d=dt*reach;
    const sx=Math.cos(a)*d-f*(5+dt*14),sy=Math.sin(a)*d-dt*(reform?24:17);
    if(i%4===0){
     const r=3+dt*(7+i%3),g=ctx.createRadialGradient(sx,sy,0,sx,sy,r);
     g.addColorStop(0,'rgba(221,242,255,'+(life*.33)+')');g.addColorStop(1,'rgba(209,226,244,0)');
     ctx.fillStyle=g;ctx.fillRect(sx-r,sy-r,2*r,2*r);
    }else{
     ctx.save();ctx.translate(sx,sy);ctx.rotate(a+dt*(4+i%9));
     ctx.globalAlpha=life*(.30+i%5*.13);
     const color=reform?['#cfdae5','#8299ad','#de5b71','#e4bd55','#7ec8ff'][i%5]:'#d9f4ff';
     poly(ctx,[[-(i%4+1),-1],[1,-(i%3+1)],[3,1],[1,2]],color);
     ctx.restore();
    }
   }
   ctx.restore();
  }
 }
 if(encounter?.exposed>0){
  ring(ctx,x-f*20,y-49,13+Math.sin(time*13)*2,8,palettes.yellow,.68);
 }
 if(o)overdriveFX(ctx,boss,o,view,time);
 else if(encounter?.mode!=='trial'&&!encounter?.rhythm)attackTelegraph(ctx,boss,x,y,f,attack,p,Number(time)||0,t);
 const dead=boss.state==='dead';
 ctx.translate(x,y);ctx.scale(f,1);
 brassSupport(ctx,encounter?.rhythm,time);
 if(dead){const fall=Math.max(.72,ease(t));ctx.globalAlpha*=1-.48*fall;ctx.rotate(.99*fall);ctx.translate(2*fall,3*fall);}
 if(encounter?.mode==='fall'){ctx.rotate(.27);ctx.translate(-6,2);}
 if(encounter?.mode==='stagger'){
  const easeOut=clamp(encounter.exposed/.32);
  ctx.rotate(-.23*easeOut);ctx.scale(1,1-.28*easeOut);
 }
 const broken=encounter?.mode==='ground'&&!dead?brokenMotion(encounter.rhythm,combat,boss.id):null;
 const stun=!broken&&boss.state==='stunned'?Math.round(Math.sin(time*55)*1.8):0;
 const redFlinch=clamp((boss.redFlinch??0)/(boss.redFlinchSpan??1));
 ctx.translate(stun,0);
 const ward=encounter?.ward;
 const gather=ward?.tell>0?ease(1-ward.tell/.6):1;
 const plates=ward&&(ward.hp>0||ward.tell>0)?wardOrbit(time,f,gather):[];
 const health=ward?.max>0?clamp(ward.hp/ward.max):1;
 const glow=clamp((ward?.flash??0)/.20);
 const appear=ward?.tell>0?.12+.88*gather:1;
 for(const seal of plates)if(seal.depth<0)wardSeal(ctx,seal,health,glow,appear);
 ctx.save();
 if(redFlinch){ctx.translate(f*(boss.redFlinchDir??1)*redFlinch*3,0);ctx.rotate(f*(boss.redFlinchDir??1)*redFlinch*.045);}
 warden(ctx,Number(time)||0,boss,t,Math.max(flash,redFlinch*.40),p,broken);
 const groundBeat=encounter?.rhythm;
 if(groundBeat?.beat==='laser-fire'||groundBeat?.beat==='laser-tell'){
  const ex=(groundBeat.x-boss.x)*f*.5,ey=(groundBeat.y-boss.y)*.5,hot=groundBeat.beat==='laser-fire';
  stroke(ctx,[[13,-45],[ex-5,ey-5],[ex,ey]],'#291f19',7);
  stroke(ctx,[[13,-45],[ex-5,ey-5],[ex,ey]],'#a58653',3);
  ring(ctx,ex,ey,5,4,palettes.blue,hot?.94:.45+t*.45,1.2);
  if(hot||t>.72){
   const halo=ctx.createRadialGradient(ex,ey,0,ex,ey,12);
   halo.addColorStop(0,'rgba(248,255,255,.94)');halo.addColorStop(.26,'rgba(116,212,250,.62)');halo.addColorStop(1,'rgba(75,158,250,0)');
   ctx.fillStyle=halo;ctx.fillRect(ex-12,ey-12,24,24);
  }
 }
 ctx.restore();
 for(const seal of plates)if(seal.depth>=0)wardSeal(ctx,seal,health,glow,appear);
 wardDebris(ctx,ward,time,f);
 if(boss.state==='stunned'&&!dead){
  ctx.globalAlpha*=.8;
  const p=palettes.yellow;
  motes(ctx,0,-75,15,time,p,5);
 }
 ctx.restore();
}
function drawProjectiles(ctx,boss,view,time=0){
 if(!boss||!view)return;
 for(const shot of boss.projectiles??view.projectiles??[]){
  const [x,y]=project(shot.x,shot.y,view),a=Math.atan2(shot.vy??0,shot.vx??(boss.facing||1));
  const wave=shot.kind==='wave'||shot.kind==='prism-floor'||shot.kind==='prism-shock';
  const p=shot.kind==='prism-floor'?palettes.blue:wave?palettes.yellow:colorOf(shot,'blue');
  const travel=Math.abs(shot.vx??0)+Math.abs(shot.vy??0);
  ctx.save();ctx.translate(x,y);
  if(wave){
   if((shot.vx??boss.facing)<0)ctx.scale(-1,1);
   if(shot.kind==='prism-shock'&&shot.visualColor==='red'){
    const age=clamp(shot.age/shot.ttl),key=shot.visualColor??'red';
    inkRibbon(ctx,[[-39,4],[-20,2],[-8,-2],[3,-12],[10,-10],[13,3]],key,15,time,1-age*.42);
    inkScuff(ctx,-9,5,24,key,age,-1);ctx.restore();continue;
   }
   const height=Math.max(10,Math.min(24,(shot.height??32)/2));
   const key=shot.visualColor??(shot.kind==='prism-floor'?'blue':'yellow'),length=shot.kind==='prism-floor'?67:39;
   const rgb=fxColors[key],tail=ctx.createLinearGradient(-length,0,15,0);
   tail.addColorStop(0,rgba(rgb,0));tail.addColorStop(.45,rgba(rgb,.19));tail.addColorStop(.93,p.body);tail.addColorStop(1,rgba(rgb,.28));
   ctx.fillStyle=tail;ctx.beginPath();ctx.moveTo(-length,0);
   ctx.bezierCurveTo(-24,3,3,-height*.30,-5,-height);
   ctx.bezierCurveTo(13,-height*.91,18,-6,17,0);
   ctx.bezierCurveTo(-1,4,-27,5,-length,0);ctx.fill();
   ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
   for(const [w,style] of [[7,rgba(rgb,.13)],[2.4,rgba(rgb,.61)],[.68,'rgba(255,255,255,.73)']]){
    ctx.strokeStyle=style;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(-5,-height);
    ctx.quadraticCurveTo(15,-height*.66,16,-1);ctx.stroke();
   }ctx.restore();
   for(let i=0;i<6;i++){
    const t=(time*(2.8+(i%3)*.43)+i*.177)%1, xx=10-t*length*.74,yy=1-4*(i%3+1)*Math.sin(t*Math.PI);
    ctx.save();ctx.translate(xx,yy);ctx.rotate(t*3+i);ctx.globalAlpha*=1-t;
    poly(ctx,[[-2,0],[0,-1],[2,0],[0,1]],i%3?p.edge:'#c7b2a3');ctx.restore();
   }
  }else{
   ctx.rotate(travel>0?a:0);
   if(shot.kind==='overdrive-needle'){
    inkRibbon(ctx,[[-32,0],[-12,1],[10,0]],'blue',6,time,.85,{beamCore:true});
    poly(ctx,[[-4,-3],[9,0],[-4,3],[0,0]],'#b8eefb');ctx.restore();continue;
   }
   if(shot.kind==='prism-blade'){
    const key=shot.visualColor??shot.color??(shot.move==='platform-blade'?'red':'blue'),rgb=fxColors[key]??fxColors.blue;
    const trail=ctx.createLinearGradient(-58,0,16,0);
    trail.addColorStop(0,rgba(rgb,0));trail.addColorStop(.66,rgba(rgb,.25));trail.addColorStop(1,rgba(rgb,.73));
    ctx.fillStyle=trail;ctx.beginPath();ctx.moveTo(-58,1);ctx.quadraticCurveTo(-11,-1,3,-8);
    ctx.quadraticCurveTo(12,-6,17,0);ctx.quadraticCurveTo(4,8,-15,3);ctx.closePath();ctx.fill();
    beam(ctx,[[-29,1],[-4,-2],[8,-2],[16,0]],key,12,time);
    ctx.restore();continue;
   }
   const tail=Math.max(8,Math.min(17,travel*.032));
   const key=shot.color??shot.orbColor??shot.bulletColor??'blue',rgb=fxColors[key]??fxColors.blue;
   const aura=ctx.createRadialGradient(0,0,1,0,0,10);
   aura.addColorStop(0,rgba(rgb,.77));aura.addColorStop(.6,rgba(rgb,.26));aura.addColorStop(1,rgba(rgb,0));
   ctx.fillStyle=aura;ctx.fillRect(-10,-10,20,20);
   beam(ctx,[[-tail,0],[-7,.3],[3,0]],key,7,time,.88);
   poly(ctx,[[5,0],[1,-3],[-2,0],[1,3]],'#f8faff');

  }
  ctx.restore();
 }
}
globalThis.PrismBossArt=Object.freeze({draw,drawProjectiles,phaseOneTint});
})();

