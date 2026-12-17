(() => {
'use strict';
const tuning=CharacterTuning;
const panel=document.querySelector('#character-tuning');
const settings=document.querySelector('#practice-tools');
const status=document.querySelector('#tuning-status');
const exportBox=document.querySelector('#tuning-export');
const fields=document.querySelector('#tuning-fields');
const rows=new Map();

function sync(key){
 const {range,number}=rows.get(key);
 range.value=tuning.values[key];
 number.value=Number(tuning.values[key].toFixed(3));
}
function changed(){
 exportBox.classList.add('hidden');
 status.textContent='已实时应用，尚未保存。';
}
for(const [key,meta] of Object.entries(tuning.fields)){
 const row=document.createElement('div');
 row.className='tuning-row';
 row.innerHTML=`
  <label for="tuning-${key}">${meta.label}</label>
  <input id="tuning-${key}-range" type="range" aria-label="${meta.label}滑动条" aria-describedby="unit-${key}">
  <input id="tuning-${key}" type="number" inputmode="decimal" aria-describedby="unit-${key}">
  <span id="unit-${key}">${meta.unit}</span>`;
 const range=row.querySelector('[type=range]'),number=row.querySelector('[type=number]');
 range.min=number.min=Math.min(meta.min,tuning.defaults[key]);
 range.max=number.max=Math.max(meta.max,tuning.defaults[key]);
 range.step=number.step='any';
 range.addEventListener('input',()=>{
  const snapped=Math.round(range.valueAsNumber/meta.step)*meta.step;
  tuning.set(key,Number(snapped.toFixed(3)));
  sync(key);
  changed();
 });
 number.addEventListener('input',()=>{
  if(!tuning.set(key,number.valueAsNumber))return;
  range.value=tuning.values[key];
  changed();
 });
 number.addEventListener('change',()=>sync(key));
 number.addEventListener('blur',()=>sync(key));
 rows.set(key,{range,number});
 fields.append(row);
 sync(key);
}

document.querySelector('#tuning-reset').onclick=()=>{
 tuning.reset();
 for(const key of rows.keys())sync(key);
 exportBox.classList.add('hidden');
 status.textContent='已恢复本次试玩的默认值。可保存以覆盖旧设置。';
};
document.querySelector('#tuning-save').onclick=()=>{
 try{tuning.save();status.textContent='已保存到此浏览器。';}
 catch{status.textContent='浏览器无法保存。可复制参数备份。';}
};
document.querySelector('#tuning-copy').onclick=async()=>{
 const text=tuning.serialize();
 try{
  await navigator.clipboard.writeText(text);
  exportBox.classList.add('hidden');
  status.textContent='已复制参数 JSON。';
 }catch{
  exportBox.value=text;
  exportBox.classList.remove('hidden');
  exportBox.select();
  let copied=false;
  try{copied=document.execCommand('copy');}catch{}
  if(copied){
   document.querySelector('#tuning-copy').focus();
   exportBox.classList.add('hidden');
  }
  status.textContent=copied?'已复制参数 JSON。':'已选中参数 JSON，可按 Ctrl+C 复制。';
 }
};
panel.addEventListener('keydown',event=>{
 if(event.key!=='Escape')return;
 event.preventDefault();
 event.stopPropagation();
 settings.open=false;
 settings.querySelector('summary').focus();
});
})();
