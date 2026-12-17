/* 《异色》游戏数值配置。距离为游戏单位，时间为秒；修改后刷新网页。
 * 玩法、反馈和场景灰阶集中在这里；图集帧号、像素画坐标和页面布局仍在渲染文件中。
 */
(() => {
const config={
 scene:{
  parallax:{city:.06,bridge:.22,middle:.46,facade:.78,foreground:1.08,near:1.2},foregroundEdge:.10,heroClearance:70,
  braziers:[470,1220,1880,2570,3290,4100],
  atmosphere:{
   haze:{
    city:{top:-252,bottom:-42,tone:205,opacity:.41},
    bridge:{top:-174,bottom:-19,tone:187,opacity:.29},
    middle:{top:-119,bottom:5,tone:156,opacity:.27}
   },
   playerGlow:{radius:68,intensity:.26,groundIntensity:.37},
   torchGlow:{radius:40,intensity:.15},
   vignette:.48,ambientDust:46,footDust:24,footDustLife:.41
  },
  lighting:{
   // Grayscale values from the sky through the nearest street.
   sky:{base:207,upper:125,cloud:199,moon:223},
   city:{wall:173,roof:166,spire:160,haze:182,foot:190},
   bridge:{wall:158,arch:162,soffit:141,cap:170,rail:158,tower:148,lit:161,window:165},
   middle:{wall:130,alternate:144,roof:124,side:113,opening:153,foot:127,edge:143},
   facade:[
    {wall:107,face:125,joint:101,lit:144,shadow:78,edge:60,cap:158,recess:79,reveal:95,bounce:122,lower:135,columns:151},
    {wall:117,face:133,joint:111,lit:151,shadow:88,edge:66,cap:166,recess:85,reveal:102,bounce:128,lower:142,columns:158},
    {wall:99,face:117,joint:94,lit:139,shadow:72,edge:55,cap:152,recess:74,reveal:88,bounce:116,lower:129,columns:144},
    {wall:109,face:128,joint:103,lit:147,shadow:81,edge:63,cap:162,recess:80,reveal:96,bounce:124,lower:137,columns:154}
   ],
   roof:{shade:96,face:115,edge:68,lit:143},
   fittings:{shadow:93,face:141,lit:167,rim:177},
   street:{under:27,brick:36,brickLit:49,brickDark:27,tread:145,lip:103,edge:48,slab:64,joint:47,lower:44,foot:36},
   foreground:{shadow:29,face:48,rim:69,trim:63,side:39,column:50,columnEdge:76,columnShade:35},
   gate:{face:154,wall:139,joint:132,shadow:109,trim:185,soffit:98,bounce:147,inset:134,label:66},
   contact:47
  }
 },
 sanctum:{widthRatio:1.3,platformHeight:120,platformWidth:.145,platformCenters:[.23,.77],spawnLeft:.385},
 world:{length:4600,ground:550,startX:160,playerMinX:100,playerMaxX:3990,encounterMaxX:4020,enemyMinX:60,enemyMaxX:4450,enemySpawnDistance:300},
 // 0 加速/减速表示即时响应，沿用原本按下即走、松开即停的手感。
 player:{shortDash:{duration:.14,distance:118,cooldown:.24,buffer:.12,playerRadius:15},moveSpeed:145,acceleration:0,groundDeceleration:0,airControl:1,encounterSpeedScale:.8,maxJumps:2,lockedMaxJumps:1,
  jump:{firstVelocity:-560,secondVelocity:-490,secondRingDuration:.24,gravity:1500,releaseVelocity:-300,coyoteTime:0,buffer:.12,preparation:.05,landing:.14}},
 input:{wheelFocus:{scale:1.30,enter:.42,exit:.30},wheelDeadZone:14,wheelSlow:{scale:.18,enter:.08,limit:1.2,exit:.20,cooldown:.70}},
 practice:{
  guardSpacing:112,groupGuardCount:3,mixedGuardCount:5,
  bats:[{offset:226,height:128},{offset:472,height:210}],
  bat:{hp:400,hitHeight:46,waveHalfWidth:37,hoverAmplitude:8,hoverRate:3.2}
 },
 red:{
  playerHP:100,enemyHP:10000,comboWindow:.55,attackTurnBuffer:.15,invulnerability:.8,
  // damage 伤害；windup 前摇 / active 有效斩击 / recovery 后摇；range 攻击距离。
  // stepDistance 自动前移距离；knock 击退初速度；stun 硬直秒数；stop 命中顿帧秒数。
  // 自动前移只在有效斩击阶段发生，不允许方向键额外移动。
  light:[
   {slash:'reverse',damage:25,windup:.085,active:.11,recovery:.18,range:124,stepDistance:34,knock:260,stun:.25,stop:.045},
   {slash:'sweep',damage:20,windup:.075,active:.10,recovery:.17,range:112,stepDistance:26,knock:210,stun:.22,stop:.035},
   {slash:'finisher',damage:40,windup:.14,active:.14,recovery:.24,range:148,stepDistance:62,knock:650,stun:.65,stop:.075}
  ],
  uppercut:{slash:'uppercut',damage:24,windup:.055,active:.10,recovery:.115,range:108,stepDistance:18,knock:115,stun:.32,stop:.048,upReach:45,downReach:55,launchSpeed:525},
  guard:{
   startup:.02,duration:.32,recovery:.09,cooldown:2.5,successCooldown:0,invulnerability:.45,counterWindow:2.5,parryStagger:.50,healLife:.57,push:12,recoil:135,stop:.05,shake:3.4,clashDuration:.25,
   bossGround:{duration:.40,recoveryBuffer:.11,crossUp:30,chain:{
    // chain-run prototype, seconds. The first recovery aligns a buffered E with cut two.
    startup:.03,active:.22,inputBuffer:.10,firstRecovery:.10,successRecovery:.08,missRecovery:.38,
    streakTimeout:2,executionWindow:1.8,stop:[.028,.040,.066],shake:[1.45,2.5,5.1]
   }},
   crowd:{radius:118,recoil:94,stagger:.28},
   withdrawInk:{segmentLife:.40,widthSpread:9,lengthSpread:.86},
   counter:{
    slash:'counter',damage:280,bossDamage:320,range:112,backReach:0,gap:48,gripTolerance:12,maxApproach:226,
    approach:.115,insert:.075,hold:.095,withdraw:.12,recovery:.19,insertStop:.105,insertShake:3.1,
    focus:{scale:1.085,zoomIn:.052,zoomOut:.19,flashDuration:.14},
    knock:440,stun:.60,stop:.117,shake:7.8
   }
  },
  // 前两段定住高度。末段以固定时长完成旋转，超过旋转下落距离时继续自然下降。
  air:{
   linkWindow:.32, landingSplash:.22,rollTrailDuration:.42,
   hover:{slash:'airHover',damage:19,windup:.04,active:.12,recovery:.12,range:120,stepDistance:34,knock:150,stun:.22,stop:.035,downReach:18},
   cleave:{slash:'airCleave',damage:26,windup:.055,active:.12,recovery:.145,range:74,stepDistance:12,knock:190,stun:.28,stop:.045,downReach:92},
   roll:{slash:'airRoll',damage:38,windup:.055,active:.28,range:154,backReach:84,downReach:78,startReachScale:.77,stepDistance:27,knock:440,stun:.46,stop:.065,dropDistance:82}
  },
  // chargeMax 满蓄力时间；maxRangeScale 满蓄力范围倍率（横斩、竖劈及显示同步）。
  // 蓄力目前只扩大范围，不改变伤害、突进距离或冷却。
  skill:{cooldown:2.5,chargeMax:1.05,maxRangeScale:1.8,dashDuration:.14,dashDistance:220,stopBeforeEnemy:50,
   horizontal:{damage:34,windup:.045,active:.12,recovery:.075,range:148,knock:80,stun:.4,stop:.045},
   vertical:{damage:62,windup:.10,active:.14,recovery:.24,range:158,knock:700,stun:.7,stop:.085}},
  airSkill:{
   dashDuration:.16,dashDistance:240,stopBeforeEnemy:56,maxRangeScale:1.45,rollTrailDuration:.53,landingSplash:.29,
   horizontal:{slash:'airHover',damage:38,windup:.045,active:.135,recovery:.07,range:156,downReach:115,stepDistance:20,knock:250,stun:.38,stop:.064,shake:3.8},
   vertical:{slash:'airCleave',damage:48,windup:.065,active:.145,recovery:.075,range:124,downReach:152,stepDistance:22,knock:360,stun:.46,stop:.086,shake:5.8},
   roll:{slash:'airRoll',damage:72,windup:.055,active:.28,range:185,backReach:100,downReach:115,startReachScale:.8,dropDistance:128,stepDistance:48,knock:760,stun:.72,stop:.115,shake:7.4}
  },
  hitbox:{backAllowance:18,forwardPadding:20,playerTop:65,playerBottom:18,enemyHeight:80},
  enemy:{speed:82,damage:14,approachDistance:84,windup:.43,active:.13,recovery:.7,range:112,backAllowance:25,hitHeight:75,knockFriction:8,gravity:1280},
  feedback:{hurtDuration:.2,hurtStop:.055,hurtShake:4,hurtPush:38,enemyFlash:.13,deathFade:.65,impactDuration:.7,shakeDecay:22,verticalShake:5,finisherShake:3.5,lightShake:1.5,impactX:10,impactHeight:43}
 },
 // 黄色为实战原型；蓝、紫及隐藏颜色的技能为视觉试放。
 colors:{
  orange:{cooldown:1.6,duration:1.1},
  yellow:{
   cooldown:4,comboWindow:.30,
   light:[
    {slash:'yellowSweep',damage:11,windup:.03,active:.075,recovery:.055,range:99,stepDistance:18,knock:105,stun:.15,stop:.034,downReach:31},
    {slash:'yellowReturn',damage:12,windup:.027,active:.075,recovery:.06,range:105,stepDistance:17,knock:115,stun:.16,stop:.038,downReach:36},
    {slash:'yellowFinish',damage:17,windup:.04,active:.095,recovery:.09,range:118,stepDistance:30,knock:230,stun:.28,stop:.047,downReach:42}
   ],
   wave:{slash:'yellowWave',windup:0,active:.08,recovery:.06,speed:1320,distance:690,originHeight:44,hitWidth:24,markDuration:4.5},
   blink:{slash:'yellowCross',damage:26,windup:.045,active:.11,recovery:.068,gap:39,range:62,knock:170,stun:.24,stop:.052,shake:2,downReach:36},
   blinkCooldown:2,
   blinkFeedback:{freezeDuration:.11,vanishDuration:.033,arrivalDuration:.03,flashDuration:.17,cameraDuration:.14},
   freeBlink:{distance:150,maxHeight:260,directionBuffer:.12}
  },
  green:{cooldown:2.1,duration:1.2},cyan:{cooldown:1.5,duration:.95},purple:{cooldown:2.3,duration:1.25},
  blue:{cooldown:0,flight:{duration:3,speed:290,ceiling:310,takeoffHold:.12},
   parry:{window:.45,cooldown:3.20,inputBuffer:.12,contactPadding:21,invulnerability:.40,duplicateGate:.15,radius:116,recoil:245,stagger:.24,stop:.055,slowTime:.25,slowScale:.20,waveLife:.55,
    presentation:{reform:.25,breakupStart:.40,ringPx:144,ringTime:.22,shakePx:12,shakeTime:.20,zoomAmount:.04,zoomTime:.15,flashTime:.027}},
   feather:{interval:.155,damage:10,speed:1440,distance:760,originHeight:46,hitWidth:8,knock:70,stun:.09,stop:.017},
   volley:{feathersPerCharge:5,damagePerCharge:18,spacing:.036,hover:.10,aimRadius:172,speed:1370,emptyFlash:.22,knock:120,stun:.14}}
 },
 bossEncounter:{redFlinch:{light:.075,heavy:.12,wardLight:.13,wardHeavy:.18,gap:.20},phase3At:.35,phase4At:.15,riseTime:.85,shieldWindup:.60,shieldGuard:{aggro:480,engage:128,reach:138,advance:25},command:{red:{opening:2.35,warning:.95,recovery:.48,interval:4.25,half:83,damage:13},yellow:{opening:1.62,warning:.82,interval:.52,impact:.18,turn:1.32,finish:.60,width:.28,damage:20,markTime:8.5}},addHP:52,fallTime:.74,breakTime:3,groundTime:13.5,rhythm:{opening:1.65,period:3.35,highGround:.55,highBlade:.60,recover:1,beatGap:.085,projectileSpeed:1450},blueRiseTime:1.24,blueWarning:1.5,blueMinPlay:2.6,blueTime:27,blueCrystalWaves:3,blueCrystalRefresh:1.05,sweepWarning:.95,heavySweepWarning:1.35,heavySweepRest:1.25,pillarSpeed:164,crystalHP:54,healingCrystalHP:20,crystalVolleyScale:1.5},
 // Ground exchange trials. Seconds to contact, rest in seconds, weights near/mid/far.
 groundCombos:{
  'rush-chain':{marks:[['tell-fast','cut-fast',.76],['chase','cut-two',1.16],['brace-heavy','cut-final',1.61]],
   rest:.92,weights:[.25,4,18],travel:480,stopGap:72,pushDuration:.28},
  'cadence-five':{marks:[['brace','cut-one',.62],['chase','cut-two',.98],['drag','cut-slow',1.52],
   ['tell-fast','cut-fast',1.87],['brace-heavy','cut-final',2.29]],
   rest:1.10,weights:[2,2,0],minRound:2,maxGap:265},
  'charged-hew':{marks:[['drag','cut-slow',1.05]],rest:1.04,weights:[1.35,4,0],maxGap:300},
 },
 bossOverload:{intro:5.5,red:{range:244,tell:.94,active:.13,rest:.89,damage:19},yellow:{range:430,tell:.49,active:.14,rest:.73,damage:17},blue:{tell:.45,interval:.26,rest:.74,speed:680,damage:11}},
 bossSnake:{introTime:1.18,segmentHP:24,breakRatio:.0145,chainBonus:.004,chainDelay:.15,chainSpacing:.075,refill:.8,blueVolleyScale:2,railSpeed:228,windup:.85,firstShot:1.05,shotPeriod:2.50},
 story:{encounterX:3780,locationX:2200,hoodTime:2.3,revealTime:3.7,orderTime:7,firstShotTime:8.2,shotInterval:1.15,shotCount:5,shotSpeed:700,shotSpawnX:4100,shotHeight:40,shotHitWidth:28,shotHitHeight:90,shotLife:6,endTime:14}
};
function freeze(value){if(value&&typeof value==='object'){Object.values(value).forEach(freeze);Object.freeze(value);}return value;}
globalThis.GameConfig=freeze(config);

const {player,red}=config;
const blue=config.colors.blue;
const defaults=Object.freeze({
 moveSpeed:player.moveSpeed, acceleration:player.acceleration, groundDeceleration:player.groundDeceleration,
 jumpSpeed:-player.jump.firstVelocity, gravity:player.jump.gravity, airControl:player.airControl,
 coyoteTime:player.jump.coyoteTime, jumpBuffer:player.jump.buffer,
 dashSpeed:red.skill.dashDistance/red.skill.dashDuration, dashDuration:red.skill.dashDuration,
 blueFlightTime:blue.flight.duration,blueFlightSpeed:blue.flight.speed,blueParryWindow:blue.parry.window,blueECooldown:blue.parry.cooldown,
 blueFeatherInterval:blue.feather.interval,blueFeatherDamage:blue.feather.damage,blueFeatherSpeed:blue.feather.speed,blueVolleyDamage:blue.volley.damagePerCharge,
 bossHP:2700,bossSpeed:95,bossWardHP:100,bossWardCooldown:10
});
const fields=freeze({
 moveSpeed:{label:'水平最大速度',unit:'单位/秒',min:20,max:650,step:1},
 acceleration:{label:'移动加速度',unit:'单位/秒²',min:0,max:6500,step:10},
 groundDeceleration:{label:'地面减速度',unit:'单位/秒²',min:0,max:6500,step:10},
 jumpSpeed:{label:'跳跃初速度',unit:'单位/秒',min:60,max:1150,step:1},
 gravity:{label:'重力加速度',unit:'单位/秒²',min:150,max:4500,step:10},
 airControl:{label:'空中控制系数',unit:'×',min:0,max:1,step:.01},
 coyoteTime:{label:'土狼时间',unit:'秒',min:0,max:.35,step:.005},
 jumpBuffer:{label:'跳跃输入缓冲',unit:'秒',min:0,max:.4,step:.005},
 dashSpeed:{label:'赤色冲刺速度',unit:'单位/秒',min:100,max:4000,step:1},
 dashDuration:{label:'赤色冲刺时长',unit:'秒',min:.03,max:.7,step:.005},
 blueFlightTime:{label:'蓝翼耐力',unit:'秒',min:.1,max:10,step:.05},
 blueFlightSpeed:{label:'蓝翼飞行速度',unit:'单位/秒',min:40,max:800,step:5},
 blueParryWindow:{label:'蓝色 E 虚化窗口',unit:'秒',min:.05,max:1,step:.01},
 blueECooldown:{label:'蓝色 E 空放冷却',unit:'秒',min:.25,max:15,step:.05},
 blueFeatherInterval:{label:'蓝色羽针射击间隔',unit:'秒',min:.03,max:1,step:.005},
 blueFeatherDamage:{label:'蓝色单发羽针伤害',unit:'HP',min:1,max:80,step:1},
 blueFeatherSpeed:{label:'蓝色羽针速度',unit:'单位/秒',min:100,max:4000,step:10},
 blueVolleyDamage:{label:'蓝色齐射每层总伤害',unit:'HP',min:1,max:100,step:1},
 bossHP:{label:'Boss 血量（重开生效）',unit:'HP',min:100,max:15000,step:10},
 bossWardHP:{label:'猩红护盾血量',unit:'HP',min:22,max:300,step:1},
 bossWardCooldown:{label:'猩红护盾刷新',unit:'秒',min:2,max:30,step:.25},
 bossSpeed:{label:'Boss 巡步速度',unit:'单位/秒',min:25,max:240,step:1}
});
const values={...defaults};
const storageKey='chroma-character-tuning-v1';
function set(key,value){
 if(!Object.hasOwn(fields,key)||!Number.isFinite(value))return false;
 const {min,max}=fields[key],baseline=defaults[key];
 values[key]=Math.max(Math.min(min,baseline),Math.min(Math.max(max,baseline),value));
 return true;
}
try {
 const saved=JSON.parse(globalThis.localStorage.getItem(storageKey));
 if((saved?.version===1||saved?.version===2)&&saved.parameters){
  const legacy={bossHP:1800,blueParryWindow:.30,blueECooldown:5};
  for(const key of Object.keys(fields))if(saved.version!==1||!Object.hasOwn(legacy,key)||saved.parameters[key]!==legacy[key])set(key,saved.parameters[key]);
 }
} catch { /* Local file permissions and invalid saves fall back to defaults. */ }
function serialize(){return JSON.stringify({version:2,parameters:values},null,2);}
globalThis.CharacterTuning={
 fields,defaults,values,set,serialize,
 reset(){Object.assign(values,defaults);},
 save(){globalThis.localStorage.setItem(storageKey,serialize());},
 canGroundJump(grounded,sinceGround,jumpsUsed){
  return grounded || (jumpsUsed===0&&values.coyoteTime>0&&sinceGround<=values.coyoteTime);
 }
};
})();
