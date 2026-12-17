/* One action map for physical key codes, mouse buttons, defaults and display. */
globalThis.InkBindings=(()=>{
 'use strict';
 const specs=Object.freeze([
  ['left','向左移动','KeyA'],['right','向右移动','KeyD'],['jump','跳跃','Space'],
  ['dash','冲刺','Shift'],['wheel','切色轮盘','KeyQ'],['core','核心技能','KeyE'],
  ['attack','主攻击','Mouse0'],['secondary','副技能 / 处决 / 齐射','Mouse2']
 ].map(Object.freeze));
 const defaults=Object.freeze(Object.fromEntries(specs.map(([id,,code])=>[id,code])));
 const names=Object.fromEntries(specs.map(([id,name])=>[id,name]));
 const storageKey='yise-key-bindings-v1';
 const keyNames={Backquote:String.fromCharCode(96),Minus:'-',Equal:'=',BracketLeft:'[',BracketRight:']',Backslash:'\\',IntlBackslash:'\\',Semicolon:';',Quote:"'",Comma:',',Period:'.',Slash:'/',
  Space:'Space',Shift:'Shift',Control:'Ctrl',Enter:'Enter',Backspace:'Backspace',CapsLock:'Caps Lock',
  ArrowLeft:'←',ArrowRight:'→',ArrowUp:'↑',ArrowDown:'↓',PageUp:'Page Up',PageDown:'Page Down',
  Mouse0:'鼠标左键',Mouse1:'鼠标中键',Mouse2:'鼠标右键'};
 const valid=code=>typeof code==='string'&&(Object.hasOwn(keyNames,code)||/^(Key[A-Z]|Digit[0-9]|Numpad([0-9]|Enter|Add|Subtract|Multiply|Divide|Decimal)|Home|End|Insert|Delete)$/.test(code));
 function keyboard(e){
  let code=e.code;
  if(!code||code==='Unidentified'){
   const key=e.key??'';
   const known=Object.keys(keyNames).find(k=>k.toLowerCase()===key.toLowerCase());
   code=key===' '?'Space':/^[a-z]$/i.test(key)?'Key'+key.toUpperCase():/^[0-9]$/.test(key)?'Digit'+key:known??key;
  }
  return code.replace(/^(Shift|Control)(Left|Right)$/,'$1');
 }
 function label(code,small=false){
  if(!code)return '';
  if(small&&/^Mouse[0-2]$/.test(code))return ['左键','中键','右键'][+code.at(-1)];
  if(small)return ({Backspace:'Bksp',CapsLock:'Caps',PageUp:'PgUp',PageDown:'PgDn',NumpadEnter:'Num ↵'})[code]??label(code);
  return keyNames[code]??code.replace(/^(Key|Digit)/,'').replace(/^Numpad/,'Num ');
 }
 function create(storage){
  let values={...defaults};
  try{
   const saved=JSON.parse(storage?.getItem(storageKey)??'null');
   if(saved&&specs.every(([id])=>valid(saved[id]))&&new Set(specs.map(([id])=>saved[id])).size===specs.length)
    values=Object.fromEntries(specs.map(([id])=>[id,saved[id]]));
  }catch{}
  const persist=()=>{try{storage?.setItem(storageKey,JSON.stringify(values));return !!storage;}catch{return false;}};
  const primary=code=>specs.find(([id])=>values[id]===code)?.[0]??null;
  function action(code){
   // Keep the old arrow aliases only for unmodified A/D and never shadow an explicit binding.
   return primary(code)??(code==='ArrowLeft'&&values.left===defaults.left?'left':code==='ArrowRight'&&values.right===defaults.right?'right':null);
  }
  function bind(id,code){
   if(!Object.hasOwn(defaults,id)||!valid(code))return null;
   const old=values[id],other=primary(code);
   values={...values,[id]:code};
   if(other&&other!==id)values[other]=old;
   return {other:other===id?null:other,old,code,saved:persist()};
  }
  return {get:id=>values[id],values:()=>({...values}),action,bind,reset(){values={...defaults};return persist();}};
 }
 return {create,specs,defaults,names,keyNames,keyboard,label,valid,storageKey};
})();
