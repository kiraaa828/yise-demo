/* Sanctum geometry is shared by movement, camera and rendering; platforms never enter projectile collision. */
(() => {
'use strict';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function create(viewWidth,ground,settings){
 const length=Math.round(viewWidth*settings.widthRatio);
 const margin=clamp(length*.036,24,60),half=length*settings.platformWidth*.5;
 const gates=[margin,length-margin],y=ground-settings.platformHeight;
 const platforms=settings.platformCenters.map(center=>({left:length*center-half,right:length*center+half,y}));
 const podium={x:Math.min(length*.70,viewWidth-74),y:ground-245};
 const startX=platforms[0]?(platforms[0].left+platforms[0].right)*.5:length*settings.spawnLeft;
 return {length,ground,gates,platforms,podium,startX,bossStartX:length*(1-settings.spawnLeft),
  playerMinX:gates[0]+13,playerMaxX:gates[1]-13,enemyMinX:gates[0]+13,enemyMaxX:gates[1]-13};
}
function support(arena,x,y){
 return y>=arena.ground-.01||arena.platforms.some(p=>Math.abs(p.y-y)<.02&&x>=p.left&&x<=p.right);
}
function landing(arena,x0,y0,x1,y1){
 if(y1<=y0)return null;
 let next=null;
 for(const p of arena.platforms){
  if(y0>p.y+.0001||y1<p.y)continue;
  const x=x0+(x1-x0)*clamp((p.y-y0)/(y1-y0),0,1);
  if(x>=p.left&&x<=p.right&&(!next||p.y<next.y))next=p;
 }
 return next?.y??(y1>=arena.ground?arena.ground:null);
}
globalThis.SanctumGeometry={create,landing,support};
})();
