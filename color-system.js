/* Color presets and the currently equipped wheel. */
(() => {
const abilities=[
 {id:'red',name:'赤',hex:'#ed5268',rgb:[230,67,87],skill:'突进连斩',description:'左键踏步三连斩；右键蓄力扩大横斩、竖劈范围',effect:'red-melee'},
 {id:'orange',name:'橙',hex:'#f49a48',rgb:[244,144,58],skill:'星火',description:'释放一颗向前飞行的光弹',effect:'orb'},
 {id:'yellow',name:'黄',hex:'#f1d265',rgb:[237,201,65],skill:'剑气追斩',description:'右键挂印；E 追斩最近目标，无目标时按住方向瞬身',effect:'yellow-strike'},
 {id:'green',name:'绿',hex:'#76cb8e',rgb:[83,190,116],skill:'生息',description:'让生命色彩在身边舒展开来',effect:'bloom'},
 {id:'cyan',name:'青',hex:'#68d4d0',rgb:[68,196,192],skill:'流风',description:'送出一枚轻盈的旋转风刃',effect:'wind'},
 {id:'blue',name:'蓝',hex:'#52d4ff',rgb:[49,111,224],skill:'万羽齐发',description:'三段按住空格飞行；左键羽针；E 防反攒羽；右键齐射',effect:'blue-feather'},
 {id:'purple',name:'紫',hex:'#ba91e5',rgb:[166,113,220],skill:'涡流',description:'在身前凝成一团旋转的紫色涡流',effect:'vortex'}
];
for(const ability of abilities){Object.assign(ability,ability.id==='red'?{cooldown:GameConfig.red.skill.cooldown}:GameConfig.colors[ability.id]);ability.shades=[.36,.57,.8,1.12].map(k=>'#'+ability.rgb.map(v=>Math.min(255,Math.round(v*k)).toString(16).padStart(2,'0')).join(''));Object.freeze(ability);}
const wheel=Object.freeze(['red','yellow','blue'].map(id=>abilities.find(ability=>ability.id===id)));
globalThis.ColorSystem={abilities,wheel,get:id=>abilities.find(s=>s.id===id)||abilities[0]};
})();
