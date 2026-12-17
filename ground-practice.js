/* Loaded only by ground-practice.html. */
(() => {
 'use strict';
 const config=globalThis.GameConfig;
 globalThis.GameConfig=Object.freeze({
  ...config,bossEncounter:Object.freeze({...config.bossEncounter,groundTime:46})
 });

 const stepEncounter=PrismBoss.stepEncounter,stepGround=PrismGroundOne.step;
 const seeds=new WeakMap();
 const initialDistance=100,initialSeed=17;
 PrismBoss.stepEncounter=(boss,dt,player,...args)=>{
  if(boss.encounter?.mode==='entrance'&&!seeds.has(boss)){
   seeds.set(boss,initialSeed);
   const {playerMinX,playerMaxX,ground}=boss.arena;
   boss.x=Math.min(playerMaxX,Math.max(playerMinX,player.x+initialDistance));
   boss.y=ground;
   boss.facing=-1;
   Object.assign(boss.encounter,{
    mode:'ground',time:0,cutscene:null,startX:boss.x,startY:ground,
    ward:{hp:0,max:0,tell:0,lock:0,cool:3,flash:0}
   });
  }
  return stepEncounter(boss,dt,player,...args);
 };
 PrismGroundOne.step=(boss,dt,player,hooks,receive,helpers)=>{
  if(!seeds.has(boss))return stepGround(boss,dt,player,hooks,receive,helpers);
  const random=()=>{
   const seed=(Math.imul(seeds.get(boss),1664525)+1013904223)>>>0;
   seeds.set(boss,seed);
   return seed/4294967296;
  };
  return stepGround(boss,dt,player,hooks,receive,{...helpers,random});
 };

 // Keep the original UI focus flow while making the two cheat controls unavailable.
 for(const id of ['practice-invincible','pause-invincible']){
  const button=document.getElementById(id);
  button.disabled=true;
  button.style.setProperty('display','none','important');
 }
})();
