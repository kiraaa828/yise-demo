/* Pure Canvas mechanical carriage plates, liquid glass vessels, articulated head. */
(() => {
'use strict';
const ink={red:['#421222','#b52447','#ff726f','#ffe2d8'],yellow:['#473319','#b8771b','#ffcf56','#fff3bf'],blue:['#102a45','#197ab9','#64dfff','#dcfaff']};
const G=()=>GameConfig.world.ground, TAU=Math.PI*2;
const unit=t=>Math.max(0,Math.min(1,t));
const pt=(x,y,v)=>[x/2-v.cam,v.g+(y-G())/2];
function path(c,p,close=false){
 c.beginPath();c.moveTo(...p[0]);for(let i=1;i<p.length;i++)c.lineTo(...p[i]);if(close)c.closePath();
}
function poly(c,p,fill,stroke,w=1){
 path(c,p,true);c.fillStyle=fill;c.fill();
 if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke();}
}
function line(c,p,color,w=1){path(c,p);c.strokeStyle=color;c.lineWidth=w;c.stroke();}
function oval(c,x,y,rx,ry,fill){c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.fillStyle=fill;c.fill();}
function grad(c,x,y,xx,yy,colors){
 const g=c.createLinearGradient(x,y,xx,yy);for(const [p,k] of colors)g.addColorStop(p,k);return g;
}
function halo(c,x,y,r,color,alpha){
 const g=c.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,color+alpha);g.addColorStop(.55,color+'18');g.addColorStop(1,color+'00');
 c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
}
function steel(c,y,h){
 return grad(c,0,y,2,y+h,[[0,'#111823'],[.17,'#3f4a58'],[.28,'#c5d0d5'],[.35,'#6f8290'],[.51,'#222c39'],[.82,'#11171d'],[1,'#465461']]);
}
function rivet(c,x,y){
 oval(c,x,y,1.6,1.6,'#060912');oval(c,x-.3,y-.4,.7,.65,'#aebdc3');
}
function plate(c){
 const shell=[[-16,-8],[-12,-12],[10,-12],[15,-7],[15,6],[9,11],[-10,10],[-16,5]];
 for(const j of [-9,4])poly(c,[[j-3,-10],[j+2,-17],[j+7,-9]],steel(c,-17,8),'#5f6b7a',.55);
 poly(c,shell,steel(c,-12,24),'#9aa6b1',.65);
 poly(c,[[-10,-6],[7,-7],[12,-3],[8,4],[-8,6],[-12,2]],'#171d29','#090d14',.65);
 line(c,[[-10,-5],[7,-6],[10,-3]],'#72818c',.65);
 line(c,[[-9,6],[8,5],[11,3]],'#334452',.7);
 for(const x of [-12,11])for(const y of [-6,6])rivet(c,x,y);
 for(let i=-5;i<=5;i+=3)line(c,[[i,-1],[i-1,2]],'#4d6070',.55);
}
function glass(c,n,t){
 const [dark,base,glow,hot]=ink[n.color],open=n.exposed, charged=n.chainAt!==null;
 const vessel=[[-12,-8],[-7,-11],[8,-11],[13,-7],[13,7],[8,11],[-8,11],[-12,7]];
 if(!n.spent&&open)halo(c,0,0,24,glow,charged?'cb':'6d');
 poly(c,[[-16,-9],[-12,-13],[12,-13],[16,-8],[16,8],[11,12],[-12,12],[-16,8]],'#0a0e16','#8a99a6',.8);
 poly(c,vessel,n.spent?'#0b1119':grad(c,0,-11,0,13,[[0,'#090e17'],[.5,open?dark:'#141a24'],[1,'#131925']]),'#97abb6',.6);
 c.save();path(c,vessel,true);c.clip();
 if(!n.spent){
  const fluidY=5-7*unit(n.hp/n.maxHP),wave=Math.sin(t*6+n.id)*1.5;
  c.beginPath();c.moveTo(-14,fluidY+wave);c.bezierCurveTo(-8,fluidY-4,0,fluidY+4,5,fluidY-wave);
  c.quadraticCurveTo(11,fluidY-wave-1,15,fluidY+wave);c.lineTo(15,14);c.lineTo(-14,14);c.closePath();
  const fluid=grad(c,0,fluidY-3,3,12,[[0,open?hot:base],[.15,open?glow:base],[.42,base],[1,dark]]);
  c.fillStyle=n.flash>0||charged&&Math.sin(t*38)>.45?hot:fluid;c.fill();
  for(let i=0;i<2;i++){
   const u=(t*.56+i*.42+n.id*.13)%1,x=-4+i*9+Math.sin(t*2+i)*1.8;
   c.globalAlpha*=open?.74:.42;oval(c,x,9-u*Math.max(2,7-fluidY),i?1:1.55,i?.75:1.2,hot);c.globalAlpha/=open?.74:.42;
  }
 }
 line(c,[[-10,-7],[-6,-10],[-.5,-10]],'#cedeeb9c',.65);
 line(c,[[-9,0],[-2,-7],[3,-8]],'#ecf6ff90',1);
 line(c,[[7,8],[11,4]],'#deeafa55',.65);
 c.restore();
 for(const x of [-13,13]){
  poly(c,[[x-2,-10],[x+2,-9],[x+2,9],[x-2,10]],steel(c,-10,20),'#778693',.5);
  rivet(c,x,-6);rivet(c,x,6);
 }
 if(!open&&!n.spent){
  poly(c,[[-8,-3],[8,-3],[9,2],[4,5],[-6,5]],'#151c28df','#596773',.65);
  line(c,[[-5,1],[-1,1],[1,-1],[5,-1]],glow+'7a',.75);
 }
}
function gear(c,x,y,time){
 c.save();c.translate(x,y);c.rotate(time*1.8);
 const teeth=[];
 for(let i=0;i<36;i++){const p=i*TAU/36,r=i%4===0||i%4===3?5.5:7.2;teeth.push([Math.cos(p)*r,Math.sin(p)*r]);}
 poly(c,teeth,grad(c,-3,-6,4,6,[[0,'#fde1a0'],[.39,'#aa7742'],[.68,'#513327'],[1,'#b97d46']]),'#28201a',.55);
 oval(c,0,0,4,4,'#2b2320');oval(c,0,0,2.2,2.2,'#ac8561');oval(c,-.5,-.6,.7,.7,'#f1d1a5');c.restore();
}
function dragon(c,x,y,h,t){
 c.save();c.translate(x,y);c.rotate(h.angle);if(Math.cos(h.angle)<0)c.scale(1,-1);c.lineJoin='bevel';
 const eye=h.locked&&h.warning?'#fff0e9':h.warning||h.dangerous?'#ff745f':'#9af2ff', jaw=h.sweep?4.8:h.warning?3.4*h.warning:Math.sin(t*3.1)*.85;
 const fins=[[-34,-3],[-43,-16],[-29,-11],[-32,-24],[-15,-16],[-8,-19],[3,-13],[-2,-2],[-18,1]];
 poly(c,fins,steel(c,-24,25),'#8d9ba7',1);
 poly(c,[[-31,3],[-39,14],[-27,12],[-19,17],[-7,8]],steel(c,3,15),'#677785',.65);
 line(c,[[-40,-15],[-30,-10],[-20,-11]],'#d2e0e1',.8);
 const shell=[[-31,-3],[-20,-10],[-10,-16],[8,-15],[20,-10],[35,-7],[39,-1],[33,4],[19,5],[12,10],[-8,12],[-27,8]];
 poly(c,shell,steel(c,-17,30),'#adbac3',1.15);
 poly(c,[[-17,-7],[-9,-14],[7,-13],[19,-8],[11,-7],[1,-3],[-11,-1]],'#bac8cb','#7a8996',.65);
 poly(c,[[13,0],[26,-4],[36,-4],[33,.4],[21,4],[15,7]],'#1e2834','#768991',.65);
 poly(c,[[6,7],[20,5],[35,1],[31,11+jaw],[24,14+jaw],[9,15+jaw],[-6,10]],'#080c13','#4c5e6b',.7);
 poly(c,[[-7,11],[7,11+jaw],[19,11+jaw],[32,6+jaw],[32,12+jaw],[23,16+jaw],[8,16+jaw],[-7,13]],steel(c,7+jaw,10),'#a5b2ba',.85);
 for(let i=0;i<4;i++){
  const dx=12+i*5,y=7-i*1.4;
  poly(c,[[dx,y],[dx+3,y-.9],[dx+1.4,y+3.2]],i%2?'#8596a2':'#c3d1d6');
 }
 gear(c,-15,3,t);
 poly(c,[[-1,-6],[8,-10],[17,-7],[21,-4],[10,-3],[3,-2]],'#080d17','#626d76',.65);
 halo(c,10,-6,12,eye,'b3');
 line(c,[[3,-5],[11,-7],[18,-5]],eye,1.9);line(c,[[6,-5.7],[12,-6.6]],'#f2ffff',.7);
 for(const [x,y] of [[-22,-5],[1,4],[26,-5],[7,12]])rivet(c,x,y);
 for(let i=0;i<8;i++){
  const f=((t*.76+i*.085)%1);if(f>.49)continue;
  c.save();c.globalAlpha*=.62*(1-f/.49);
  oval(c,-25-f*46,8-6*Math.sin(i+f*6)-f*13,.6+f*1.5,.36+f*.6,'#e5f2f2');c.restore();
 }
 c.restore();
}
function shatter(c,x,y,age,color,power,seed,sink){
 const [dark,base,glow,hot]=ink[color],t=unit(age/.72);if(t>=1)return;
 c.save();c.globalAlpha*=1-t;c.globalCompositeOperation='lighter';
 if(t<.57){halo(c,x,y,12+12*t,glow,'b0');c.strokeStyle=glow;c.lineWidth=.8;c.beginPath();c.ellipse(x,y,5+t*37,2+t*23,seed,0,TAU);c.stroke();}
 for(let i=0;i<13;i++){
  const a=i*2.39996+seed,r=(3+t*27)*power*(.62+i%4*.24),dx=Math.cos(a),dy=Math.sin(a),px=x+dx*r,py=y+dy*r+t*t*18;
  poly(c,[[px+dx*(1-t)*5,py+dy*(1-t)*6],[px-dy*1.25,py+dx*1.25],[px-dx*3,py-dy*3]],i%4===0?hot:i%3===0?dark:base);
 }
 if(sink&&t>.08)for(let i=0;i<3;i++){
  const v=unit((t-.08)*1.13), [ex,ey]=sink;
  c.beginPath();c.moveTo(x+(ex-x)*v*.75,y+(ey-y)*v*.68);
  c.quadraticCurveTo(x+(ex-x)*.58,y+(ey-y)*.55-15-i*6,ex,ey);
  c.strokeStyle=i===1?hot+('9a'):glow+'60';c.lineWidth=i===1?.75:1.05;c.stroke();
 }
 c.restore();
}
function drawRail(c,s,v,time){
 const q=s.rail,pts=q.samples.map(p=>pt(p.x,p.y,v));
 const entering=s.intro<1?unit((s.intro-.16)/.7):1;if(entering<=0)return;
 const [x,y]=pt(q.center.x,q.center.y,v),rewinding=s.stage==='rewind',charging=s.stage==='center';
 c.save();c.globalAlpha*=entering;
 // Segmented silver inlay instead of a hard bright maze: leave the actual glass cores brighter.
 line(c,pts,'#0b111a',10);
 line(c,pts,rewinding?'#566977':'#344251',5);
 line(c,pts,rewinding?'#c1f1f9aa':'#899dad83',1.3);
 for(let i=1;i<q.samples.length;i++){
  const a=q.samples[i-1],b=q.samples[i];
  if(b.d-a.d<34)continue;
  for(let d=Math.ceil(a.d/80)*80;d<b.d;d+=80){
   const p=(d-a.d)/(b.d-a.d),[x,y]=pt(a.x+(b.x-a.x)*p,a.y+(b.y-a.y)*p,v),ang=Math.atan2(b.y-a.y,b.x-a.x);
   const speed=rewinding?-1:1,dx=Math.cos(ang)*speed,dy=Math.sin(ang)*speed;
   const tint=rewinding?'#d4f7ff9a':'#9cb3c67a';
   line(c,[[x-dx*3-dy*2,y-dy*3+dx*2],[x,y],[x-dx*3+dy*2,y-dy*3-dx*2]],tint,1);
  }
 }
 const pulse=charging?unit(s.stageTime/1.05):0;
 halo(c,x,y,charging?50+28*pulse:22,charging?'#ff6b62':'#a9cce7',charging?'a0':'68');
 c.strokeStyle=charging?'#ffafa3':'#bccfdf';c.lineWidth=1.4;c.beginPath();
 c.arc(x,y,13+(charging?10*pulse:Math.sin(time*2)*1.2),0,TAU);c.stroke();
 poly(c,[[x-6,y],[x,y-7],[x+6,y],[x,y+7]],charging?'#ffbda9':'#b3c8d9','#192332',.6);
 if(charging||s.terminalPulse>0){
  const p=charging?1-pulse:s.terminalPulse/.45;
  c.globalAlpha*=charging?.65:.75*p;c.strokeStyle=charging?'#e98680':'#ffdbcd';c.lineWidth=charging?1.1:2;
  c.beginPath();c.arc(x,y,charging?73*(.43+.57*p):73*(1-p*.74),0,TAU);c.stroke();
 }
 c.restore();
}
function linkAssembly(c,s,points,v,t){
 const [ox,oy]=pt(s.origin.x,s.origin.y-89,v),cut=s.intro;
 // Each joint has its own docking time. The two forged halves rotate into the
 // visible segment and give off a sharp little flash on contact.
 for(let i=0;i<points.length;i++){
  const node=s.segments[i],q=unit((cut-.28-i*.029)/.25);
  if(q<=0||q>=1)continue;
  const [x,y]=points[i],d=1-q,appear=Math.min(1,q*8)*(1-Math.max(0,q-.89)/.11);
  const tx=x+(ox-x)*d*d*.30,ty=y+(oy-y)*d*d*.27;
  const shade=node.armor?'#e6eef3':ink[node.color]?.[2]??'#e6eef3';
  const a=node.angle;
  for(const side of [-1,1]){
   const angle=a+side*d*2.30,r=d*(35+i%3*7),px=tx+side*Math.sin(a)*r,py=ty-side*Math.cos(a)*r;
   c.save();c.translate(px,py);c.rotate(angle);c.globalAlpha*=appear*.83;
   poly(c,[[-8,-3],[-3,-6],[6,-5],[10,-1],[4,3],[-5,3]],steel(c,-6,10),'#667885',.75);
   line(c,[[-6,-2],[0,-4],[6,-2]],shade,.8);rivet(c,2,.3);
   c.restore();
  }
  if(q>.75&&q<.94){
   const pulse=Math.sin((q-.75)/.19*Math.PI),r=9+pulse*7;
   c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=pulse*.68;
   halo(c,x,y,r,shade,'c4');
   for(let n=0;n<4;n++){
    const a0=n*TAU/4+t*1.6+i,r0=3+pulse*3;
    line(c,[[x+Math.cos(a0)*r0,y+Math.sin(a0)*r0],[x+Math.cos(a0)*(r0+3+n),y+Math.sin(a0)*(r0+3+n)]],shade,.8);
   }
   c.restore();
  }
 }
}
function draw(c,b,v,t,mark){
 const s=b.encounter.snake;if(!s?.head)return;
 const [x,y]=pt(s.head.x,s.head.y,v);
 if(s.rail?.samples&&(b.encounter.mode==='snake'||b.encounter.mode==='snakeIntro'))drawRail(c,s,v,t);
 const film=b.encounter.cutscene;
 if(s.intro<1)Object.keys(ink).forEach((color,i)=>{
  const age=film?.kind==='snake'?film.time-film.cue-i*.19:s.intro*.83;
  if(age<=0||age>.72)return;
  const [ox,oy]=pt(s.origin.x+(i-1)*30,s.origin.y-91-i*9,v);
  shatter(c,ox,oy,age,color,1.25,i,[x,y]);
 });
 if(b.encounter.mode==='snake'||b.encounter.mode==='snakeIntro'||s.outro>0){
  const positions=s.segments.map(n=>pt(n.x,n.y-n.height*.5,v));
  c.save();c.globalAlpha*=b.encounter.mode==='snakeOutro'?s.outro:1;
  if(b.encounter.mode==='snakeIntro')linkAssembly(c,s,positions,v,t);
  for(let i=positions.length-1;i>=0;i--){
   const n=s.segments[i], [ax,ay]=i?positions[i-1]:[x,y], [px,py]=positions[i];
   c.save();c.globalAlpha*=n.arrive;
   line(c,[[ax,ay],[px,py]],'#090f18',6);line(c,[[ax,ay-1],[px,py-1]],'#667480',2);
   const mx=(ax+px)/2,my=(ay+py)/2;
   c.translate(mx,my);c.rotate(Math.atan2(py-ay,px-ax));
   for(const d of [-3,0,3])line(c,[[d,-2],[d,2]],'#a0adb7',.75);
   c.restore();
  }
  for(let i=positions.length-1;i>=0;i--){
   const n=s.segments[i],[sx,sy]=positions[i];
   c.save();c.translate(sx,sy);c.globalAlpha*=n.arrive;c.rotate(n.angle);c.scale(.73,Math.cos(n.angle)<0?-.73:.73);
   if(n.armor)plate(c);else glass(c,n,t);
   c.restore();
   if(n.exposed&&n.yellowMark>0)mark(sx,sy-20,n.id);
  }
  c.globalAlpha*=s.intro;c.save();c.translate(x,y);c.scale(.84,.84);dragon(c,0,0,s.head,t);c.restore();c.restore();
  if(s.outro>0)Object.keys(ink).forEach((color,i)=>shatter(c,x+(i-1)*10,y,(1-s.outro)*.65,color,1.65,i));
 }
 for(const f of s.events){
  const [sx,sy]=pt(f.x,f.y,v);
  shatter(c,sx,sy,f.age,f.color,f.chain?1.28:.92,f.angle,[x,y]);
 }
}
globalThis.PrismSnakeArt={draw};
})();
