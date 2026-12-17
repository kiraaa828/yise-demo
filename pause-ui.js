/* Pause menu UI and capture. Gameplay only receives completed action bindings. */
globalThis.InkPause={
 mount(bindings,{onBindings,onHover}){
  const modal=document.querySelector('#paused'),menu=modal.querySelector('#pause-menu'),panel=modal.querySelector('#pause-bindings');
  const status=modal.querySelector('#binding-status'),items=modal.querySelector('#binding-rows'),toggle=modal.querySelector('#pause-keys');
  const B=InkBindings,byId=new Map();
  let waiting=null,open=false,ignoreClick=null;
  for(const [id,name] of B.specs){
   const row=document.createElement('div'),label=document.createElement('span'),btn=document.createElement('button');
   row.className='binding-row';label.textContent=name;btn.type='button';btn.className='binding-key';btn.dataset.bind=id;
   btn.addEventListener('click',()=>{waiting=id;status.textContent='请按下新按键…  Esc 取消';render();});
   row.append(label,btn);items.append(row);byId.set(id,btn);
  }
  function render(){
   for(const [id,btn] of byId){
    const label=B.label(bindings.get(id));
    btn.textContent=id===waiting?'等待输入…':label;
    btn.setAttribute('aria-label',B.names[id]+'：'+(id===waiting?'等待输入':label));
    btn.setAttribute('aria-pressed',String(id===waiting));
   }
  }
  function pane(keys,focus=true){
   modal.dataset.pane=keys?'keys':'menu';
   menu.inert=keys;menu.setAttribute('aria-hidden',String(keys));
   panel.inert=!keys;panel.setAttribute('aria-hidden',String(!keys));
   toggle.setAttribute('aria-expanded',String(keys));
   waiting=null;status.textContent='支持键盘和鼠标；若按键已占用，两个动作会互换。';
   render();
   if(focus)(keys?byId.values().next().value:toggle).focus({preventScroll:true});
  }
  toggle.onclick=()=>pane(true);
  modal.querySelector('#binding-back').onclick=()=>pane(false);
  modal.querySelector('#binding-reset').onclick=()=>{
   waiting=null;const saved=bindings.reset();render();onBindings();
   status.textContent=saved?'已恢复默认键位。':'已恢复默认键位，本次有效。';
  };
  for(const btn of modal.querySelectorAll('.pause-option')){
   btn.addEventListener('pointerenter',()=>onHover?.());
  }
  function cancel(){
   const previous=waiting;waiting=null;
   status.textContent='已取消，键位未变。';render();byId.get(previous)?.focus({preventScroll:true});
  }
  function commit(code){
   const id=waiting,r=bindings.bind(id,code);
   if(!r){
    status.textContent='此键保留给菜单或浏览器。请选择其他键，或按 Esc 取消。';return;
   }
   waiting=null;render();onBindings();byId.get(id)?.focus({preventScroll:true});
   status.textContent=(r.other?B.names[id]+'与'+B.names[r.other]+'已互换。':B.names[id]+'已绑定 '+B.label(code)+'。')+(r.saved?'':' 本次有效，无法保存到浏览器。');
  }
  const stop=e=>{e.preventDefault();e.stopImmediatePropagation();};
  document.addEventListener('keydown',e=>{
   if(!open)return;
   if(waiting){
    stop(e);
    if(e.repeat||e.isComposing)return;
    if(e.key==='Escape'){cancel();return;}
    const code=B.keyboard(e);
    if(e.metaKey||e.altKey||(e.ctrlKey&&code!=='Control')){commit(null);return;}
    commit(code);return;
   }
   if(e.key==='Escape'&&modal.dataset.pane==='keys'){stop(e);if(!e.repeat)pane(false);return;}
   if(e.key==='Tab'){
    const list=Array.from(modal.querySelectorAll('button,input')).filter(node=>!node.closest('[inert]')&&!node.disabled);
    const i=list.indexOf(document.activeElement),next=e.shiftKey?(i<=0?list.length-1:i-1):(i+1)%list.length;
    if(list.length){stop(e);list[next].focus({preventScroll:true});}
   }
  },true);
  document.addEventListener('mousedown',e=>{
   if(!open||!waiting||e.sourceCapabilities?.firesTouchEvents)return;
   stop(e);
   // Some browsers still dispatch click/auxclick after a prevented mousedown.
   ignoreClick={button:e.button,until:performance.now()+700};
   commit('Mouse'+e.button);
  },true);
  for(const k of ['click','auxclick'])document.addEventListener(k,e=>{
   if(open&&ignoreClick&&e.detail>0&&e.button===ignoreClick.button&&performance.now()<=ignoreClick.until){stop(e);ignoreClick=null;}
  },true);
  document.addEventListener('mouseup',e=>{
   if(!ignoreClick||e.button!==ignoreClick.button)return;
   const block=ignoreClick;setTimeout(()=>{if(ignoreClick===block)ignoreClick=null;},0);
  },true);
  pane(false,false);
  return {
   show(){open=true;ignoreClick=null;pane(false,false);},
   hide(){open=false;waiting=null;ignoreClick=null;},
   blur(){if(open&&waiting)cancel();}
  };
 }
};
