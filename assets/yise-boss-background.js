/* 《异色》Yise-Finale · 中央炼金圣殿
 * 原 film.js 背景绘制段。只保留场景、环境光、尘埃和暗角。
 * 默认固定首帧机位。传入的时间以秒计，绘制区域为 1280 × 720 逻辑像素。
 */
(function(root){
'use strict';
function create(canvasFactory) {
const document = canvasFactory ? { createElement: () => canvasFactory(4,4) } : root.document;
const out = null;
let cam, z;
const {sin:S,cos:C,PI:P,abs:A,pow:pow,min:mn,max:mx,sqrt:rt,floor:F,atan2:angle,exp:E}=Math,T=2*P;
let c=out,t,seed=1234,r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),r2=()=>r()*2-1
const cl=x=>mn(1,mx(0,x)),sm=x=>cl(x)**2*(3-2*cl(x)),mix=(a,b,p)=>a+(b-a)*p,ss=(a,b,x=t)=>sm((x-a)/(b-a)),bell=(a,b,d,x=t)=>ss(a,b,x)*ss(d,b,x),dec=(a,k=8,x=t)=>x<a?0:E((a-x)*k)
function layer(w,h){let l=document.createElement("canvas");l.width=w;l.height=h;return l.getContext('2d')}
function tr(x=0,y=0,a=0,s=1,u=s){c.save();c.translate(x,y);if(a)c.rotate(a);c.scale(s,u)}
function end(){c.restore()}
function alpha(a){c.globalAlpha*=cl(a)}
function plus(){c.globalCompositeOperation="lighter"}
function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
function line(col,w,...p){c.beginPath();for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.strokeStyle=col;c.lineWidth=w;c.stroke()}
function pol(col,...p){c.beginPath();for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.closePath();c.fillStyle=col;c.fill()}
function el(x,y,w,h,col,k=0,a=0,b=T){if(w<=0||h<=0)return;c.beginPath();c.ellipse(x,y,w,h,0,a,b);if(k){c.strokeStyle=col;c.lineWidth=k;c.stroke()}else{c.fillStyle=col;c.fill()}}
function gem(x,y,w,h,col){pol(col,x-w,y,x,y-h,x+w,y,x,y+h)}
function grad(g,arr){arr.forEach((col,i)=>g.addColorStop(i/(arr.length-1),col));return g}
function vert(y,z,...arr){return grad(c.createLinearGradient(0,y,0,z),arr)}
function glow(x,y,w,h,col,a=1){if(a<=0||w<=0||h<=0)return;tr(x,y,0,w,h);alpha(a);let g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,col);g.addColorStop(.3,col+'80');g.addColorStop(1,col+'00');rect(-1,-1,2,2,g);end()}
let ink='#090c16',steel='#35465a',gold='#b79667',pale='#e4d3ae',ivory='#fcfff9',red='#ff2649',blue='#21aaff',yellow='#ffb61e',ice='#b2f5ff',hues=[red,yellow,blue,ivory]
const sky=layer(1520,650),hall=layer(1520,650),floor=layer(1520,230),clock=layer(670,670)
function chain(x,y,X,Y,s,col){let d=Math.hypot(X-x,Y-y);tr(x,y,angle(y-Y,x-X)+P/2);line(col,s*.6,0,0,0,d);for(let i=0;i<d;i+=s*3){el(0,i,s,s*1.64,col,s*.56);rect(-.33*s,i+s,.66*s,s,col)}end()}
function gear(x,y,R,n,col){tr(x,y);el(0,0,R,R,col,R*.138);el(0,0,R*.72,R*.72,col,3);for(let i=0;i<n;i++){c.rotate(T/n);rect(-1.6*R/n,-R*1.14,3.2*R/n,R*.13,col);if(i%5==0)rect(-.028*R,-R,.056*R,R,col)}end()}
function lancet(x,y,w,h,col,l){c.beginPath();c.moveTo(x-w,y+h);c.lineTo(x-w,y+1.65*w);c.quadraticCurveTo(x-w,y+.85*w,x,y);c.quadraticCurveTo(x+w,y+.85*w,x+w,y+1.65*w);c.lineTo(x+w,y+h);if(l){c.lineWidth=l;c.strokeStyle=col;c.stroke()}else{c.fillStyle=col;c.fill()}}
function init(){
c=sky;tr(760,320,0,.65);rect(-1200,-520,2400,1040,vert(-460,440,'#0a1121','#233752','#658699','#b6cdd2','#334b61'));glow(0,40,1200,650,'#afebe9',.58)
for(let j=0;j<3;j++){
let col=['#698999','#466477','#293f54'][j]
for(let i=0;i<54;i++){
let x=r2()*1200,w=r()*55+12,y=180+r2()*140+j*70;
rect(x-w,y,2*w,530-y,col);rect(x-w-4,y+6,w*2+8,7,col)
if(r()<.66){pol(col,x-w,y,x,y-w*2.5,x+w,y);rect(x-1,y-w*2.5-45,2,70,col)}
for(let k=0;k<9;k++)rect(x+r2()*(w-4),y+15+r()*100,2,3+r()*8,r()<.2?'#e6c693':'#a4d2cd68')
}
rect(-1200,-180,2400,680,vert(-180,500,'#81c7d000','#9bcbd353','#4c6578'))
}
for(let x=-1100;x<=1100;x+=190){let col='#263c50';rect(x-17,-520,34,950,col);lancet(x+95,-280,72,800,col,16);lancet(x+95,-258,66,800,col,4);for(let a of [61,129])lancet(x+a,-127,33,650,col,5);el(x+95,-142,25,25,col,6);for(let y of [18,166,250])rect(x,y,190,5,col);rect(x-22,-60,44,16,col);rect(x-2,-520,7,900,'#142639')}
rect(-1200,-500,2400,1000,vert(-350,420,'#0a172aea','#25507227','#96d2d980','#5187a596'));end()
c=hall;tr(760,320,0,.65)
for(let s of [-1,1]){tr(0,0,0,s,1)
for(let x of [345,766,1060]){
let col='#142236';gear(x+38,130,126,45,'#162637c7')
chain(x-15,-480,x-15,360,3,col);chain(x+60,-430,x+60,280,5,col)
rect(x-41,-490,82,910,col);for(let u of [-31,-23,-10,13,32])rect(x+u,-490,4,900,'#26384b')
for(let y of [-198,27,230,258,300,340]){rect(x-55,y,110,14,'#111b29');rect(x-55,y,110,2,'#997a527a')}
pol('#142035',x-54,289,x-38,187,x+38,187,x+54,289,x+54,390,x-54,390)
for(let i=0;i<4;i++)line('#1a2b3e',8-i,x-42-10*i,270,x-42-10*i,95,x-62-10*i,75,x-62-10*i,-430)
let h=x==345?128:189;pol('#271a2a',x+86,-430,x+154,-430,x+154,h,x+120,h-50,x+86,h)
pol('#4b2638',x+90,-430,x+104,-430,x+102,h-25,x+90,h-10);line('#95765c',2,x+91,-380,x+91,h-16,x+120,h-60,x+149,h-16,x+149,-380)
gem(x+120,h-145,15,60,'#ad916c');gem(x+120,h-145,11,49,'#261829');gem(x+120,h-145,4,26,gold)
for(let a of [-73,73]){rect(x+a-3,208,6,148,ink);gem(x+a,211,7,26,ink);el(x+a,231,6,6,'#ffc98a');glow(x+a,231,53,55,'#ff9442',.76)}
}
for(let x=0;x<1160;x+=36){rect(x-2,293,4,80,'#132537');gem(x,295,5,17,'#182638');line('#1d3041',3,x,318,x+18,298,x+36,318,x+18,338,x,318)}
rect(0,297,1200,6,'#16283a');rect(0,363,1200,65,'#152333')
chain(-60,-270,346,30,4,'#0b1828');chain(355,39,930,-355,5,'#131d2f');chain(85,-450,162,-19,4,ink);chain(214,-434,188,-31,2.5,ink)
for(let i=0;i<23;i++){let x=mx(25,r()*1090),y=358-r()*32;rect(x-2,y,4,370-y,'#c3a27a');glow(x,y-4,21,22,'#ffa543',.8);gem(x,y-4,2,5,'#fffab2')}
end()}
rect(-1200,-480,2400,930,vert(-390,420,'#050918ab','#233e5512','#6291a059','#1123362d'))
end()
c=clock;tr(335,335)
for(let i=0;i<120;i++){c.rotate(T/120);rect(-4,-299,8,14,'#131927');rect(-4,-299,2,12,gold);if(i%5==0){line('#283444',6,0,-280,0,-204);line(gold,1,0,-280,0,-204);gem(0,-241,9,22,'#152134');gem(0,-241,3,10,pale)}else line('#283444',2,0,-267,0,-256)}
for(let [ra,w,col] of [[282,17,ink],[289,2,gold],[278,2,gold],[269,3,ink],[259,1,pale],[216,9,'#243042'],[213,2,gold],[204,3,'#1a2634'],[189,1,pale],[154,2,'#283446']])el(0,0,ra,ra,col,w)
for(let i=0;i<12;i++){c.rotate(P/6);line('#243347',3,0,-205,-178,103,178,103,0,-205);el(0,-281,7,7,gold);el(0,-281,5,5,ink);el(0,-281,2,2,ivory);gem(0,-213,8,20,pale);gem(0,-213,6,15,ink)}
end()
c=floor;tr(760,0,0,.65)
rect(-1200,0,2400,370,vert(0,280,'#375064','#19293c','#0b1422','#080c15'))
for(let i=0;i<16000;i++){let x=r2()*1200,y=350*r()**1.8;rect(x,y,r()*45+3,1+r()*2,r()<.5?'#74b1ca1c':'#00041336')}
for(let y of [4,14,36,75,140,263]){rect(-1200,y,2400,3,'#050b17');rect(-1200,y+3,2400,1,'#8bafbf8f')}
for(let x=-1400;x<1400;x+=167){line('#040d19',3,x,0,x*1.8,350);line('#78b3cc55',2,x-3,0,x*1.8-3,350)}
rect(-1200,0,2400,3,'#95bcc7');end()
}
init()
function scene(){
c.imageSmoothingEnabled=false
c.drawImage(sky.canvas,-1169,-492,2338,1000)
tr(0,0);alpha(.86);c.drawImage(hall.canvas,-1169+(cam-640)*.14,-492,2338,1000);end()
tr((cam-640)*.22,-35,0,.79)
glow(0,0,460,430,'#bdf8fe',.52)
tr(0,0,.04*t);c.drawImage(clock.canvas,-335,-335);end()
tr(0,0,-.13*t)
for(let j=0;j<6;j++){c.rotate(P/3);line('#354758',3,0,-177,153,88,-153,88,0,-177);gem(0,-174,10,18,ink);gem(0,-174,5,13,pale)}
end()
tr(0,0);plus();el(0,0,122,122,'#efde9b',1);el(0,0,114,114,'#efde9b',2);glow(0,0,169,169,'#ffe5a0',.84);end()
tr(0,6*S(2*t),0,.92+.08*C(t),1)
gem(0,0,56,111,'#ffe6ae');gem(0,0,52,106,'#0a152b')
pol('#45566a',0,-104,0,14,-50,0);pol('#233249',0,14,0,104,50,0)
line(gold,1.3,0,-104,-22,0,0,104,22,0,0,-104,0,104);gem(0,0,10,32,'#ffce78');glow(0,0,45,54,'#ffb844',.75);gem(0,0,5,24,ivory);end();end()
seed=92
for(let i=0;i<17;i++){let x=r2()*1000+24*S(t*.35+i),w=r()*122;pol(vert(-420,410,'#acdef326','#c7effa0c','#d2f2ff00'),x,-430,x+w,-430,x+w-443,420,x-520,420)}
for(let j=0;j<12;j++){let x=r2()*1050+65*S(t*.56+j);glow(x,326-70*r(),180+r()*220,55+r()*80,'#99c9d9',.18)}
c.drawImage(floor.canvas,-1169+(cam-640)*.65,370,2338,354)
}
function key(a,x=t){for(let i=2;i<a.length;i+=2)if(x<a[i])return mix(a[i-1],a[i+1],ss(a[i-2],a[i],x));return a[a.length-1]}
function dust(){
seed=76
for(let j=0;j<340;j++){
let x=r()*1910-313+49*C(t*.65+j),y=(r()*1200-t*(11+45*r())+1200)%1050-282,w=r()**3*2.6+.43
tr(x,y,t+j);alpha(.49+.4*S(3*t+j));rect(0,0,w,w*1.3,j%4?ivory:'#ffbd6b');if(w>2.45)glow(0,0,12,12,j%4?ice:yellow,.5);end()}
}

function cameraAt(seconds=0){
  t=seconds;
cam=key([0,616,1,641,1.74,526,2.75,448,3.74,535,4.72,782,5.53,687,6.52,913,7.52,940,9.5,763,10.65,771,11.55,625,12.74,563,13.53,573,14.71,599,15.3,560,16.22,556,16.7,493,18.8,472])
z=key([0,1.13,.94,1,1.5,1.28,2.44,1.19,2.84,1.52,3.62,1.28,4.36,1,4.88,1.02,5.16,1.15,5.57,.93,6.4,.95,6.87,1.23,7.67,1.07,8.43,.98,8.79,1.09,9.48,.99,10.51,.95,11.25,1.28,11.82,1.18,12.4,1.08,12.85,1.36,13.49,1,14.59,1.02,15.25,1.39,16.23,1.25,16.5,1.14,17.18,1.25,17.48,1.14,18.8,1.05])
  return {cam,zoom:z,offsetY:52*bell(10.4,11.21,11.8)};
}
function draw(ctx,seconds=0,options={}){
 if(!Number.isFinite(seconds)) throw new TypeError('seconds must be finite');
 const view=options.filmCamera ? cameraAt(seconds) : {cam:616,zoom:1.13,offsetY:0};
 cam=options.cam ?? view.cam;
 z=options.zoom ?? view.zoom;
 const y=options.offsetY ?? view.offsetY;
 if(![cam,z,y].every(Number.isFinite)||z<=0) throw new RangeError('Invalid camera');
 t=seconds;
 c=ctx;
 c.save();
 try{
 c.globalAlpha=1;
 c.globalCompositeOperation='source-over';
 c.shadowColor='transparent';
 c.shadowBlur=0;
 if ('filter' in c) c.filter='none';
 tr(640,560+35*(z-1)+y,0,z);
c.translate(-cam,-550);tr(640,180);scene();end()
rect(-780,-500,3000,1600,'#06092255')
tr();alpha(.145);rect(-780,-520,2900,1560,'#010415');end()
dust()
end()
tr();let g=c.createRadialGradient(640,350,156,640,350,760);g.addColorStop(0,'#02051500');g.addColorStop(.68,'#01051b30');g.addColorStop(1,'#000316d4');rect(0,0,1280,720,g)
rect(0,590,1280,130,vert(590,720,'#03061500','#0306159f'))
end()
 } finally { ctx.restore(); c=null; }
 return {groundY:560+35*(z-1)+y,cam,zoom:z};
}
return Object.freeze({draw,cameraAt});
}
const api=Object.freeze({create,width:1280,height:720});
if(typeof module!=='undefined' && module.exports) module.exports=api;
else root.YiseBossBackground=api;
})(globalThis);
