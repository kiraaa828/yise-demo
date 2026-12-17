/* Isolated title art. All pigment, grain and ember textures are procedural Canvas 2D. */
globalThis.InkTitle=(()=>{
  const cover=document.querySelector('#cover');
  const canvas=document.querySelector('#title-ink');
  const ctx=canvas?.getContext('2d',{alpha:false});
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const palette=[[218,45,43],[207,150,49],[45,93,209]];
  const lanes=[
    [[-.36,-.37],[-.31,-.20],[-.22,-.06],[-.11,.10],[-.24,.28],[-.40,.22]],
    [[-.13,-.27],[-.12,-.13],[.02,-.05],[.09,.10],[.02,.30],[-.10,.49]],
    [[.35,-.36],[.26,-.27],[.20,-.12],[.15,.04],[.22,.19],[.14,.34],[.15,.49]]
  ];
  const lerp=(a,b,t)=>a+(b-a)*t;
  const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
  const smooth=t=>t*t*(3-2*t);
  let seed=0x39a142b8;
  function rand(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  }
  function surface(size){
    const s=document.createElement('canvas');s.width=s.height=size;
    return [s,s.getContext('2d')];
  }
  function hash(x,y,k){
    let n=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(k,69069);
    n=Math.imul(n^(n>>>13),1274126177);
    return ((n^(n>>>16))>>>0)/4294967295;
  }
  function noise(x,y,k){
    const u=Math.floor(x),v=Math.floor(y),a=smooth(x-u),b=smooth(y-v);
    return lerp(lerp(hash(u,v,k),hash(u+1,v,k),a),lerp(hash(u,v+1,k),hash(u+1,v+1,k),a),b);
  }
  function pigment(rgb,k){
    const n=160,[s,g]=surface(n),im=g.createImageData(n,n);
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      let u=x/(n-1)*2-1,v=y/(n-1)*2-1;
      const r=Math.hypot(u,v),a=Math.atan2(v,u)+1.48*(1-r);
      const q=Math.cos(a)*r,p=Math.sin(a)*r;
      const d=noise(q*2.4+4,p*2.4,k),e=noise(q*3.1,p*3.1+14,k+8);
      u=q+(d-.5)*.64;v=p+(e-.5)*.58;
      const f=.57*noise(u*4,v*4,k+1)+.28*noise(u*8.7,v*8.7,k+3)+.15*noise(u*17,v*17,k+11);
      const filament=Math.pow(clamp(1-Math.abs(f-.51)*5.5),5);
      const edge=Math.pow(clamp((1-r)/.83),1.48);
      const alpha=edge*(.16+.59*smooth(clamp((f-.25)/.48))+.22*filament);
      const light=.61+.52*f+.22*filament;
      const i=(y*n+x)*4;
      im.data[i]=rgb[0]*light; im.data[i+1]=rgb[1]*light; im.data[i+2]=rgb[2]*light;
      im.data[i+3]=alpha*255;
    }
    g.putImageData(im,0,0);return s;
  }
  function grain(){
    const [s,g]=surface(160),im=g.createImageData(160,160);
    for(let i=0;i<im.data.length;i+=4){
      const v=rand();im.data[i]=im.data[i+1]=im.data[i+2]=v>.5?248:0;
      im.data[i+3]=Math.abs(v-.5)*16;
    }
    g.putImageData(im,0,0);return ctx.createPattern(s,'repeat');
  }
  const smoke=ctx&&palette.map((rgb,k)=>[pigment(rgb,k+41),pigment(rgb,k+77),pigment(rgb,k+113)]);
  const grit=ctx&&grain();
  const embers=Array.from({length:47},()=>[rand(),rand(),rand()*6.283,rand(),rand()]);
  const clouds=lanes.map((path,k)=>path.flatMap(([x,y],i)=>{
    const core=i===2||i===3;
    return Array.from({length:3},(_,j)=>({
      x:x+(rand()-.5)*.084,y:y+(rand()-.5)*.081,angle:rand()*2.4-1.2+(k-1)*.35,
      size:(core?.25:.17)+rand()*.15-j*.035,stretch:1.16+rand()*.72,
      opacity:(core?.64:.33)*(1-j*.18),index:(i+j)%3,phase:rand()*6.283
    }));
  }));
  const opts=Array.from(cover.querySelectorAll('[data-title-mode]'));
  let hovered=null,focused=null,active=null,onCue=()=>{},boss=0,practice=0,flow=0;
  let drawnAt=-Infinity,lastW=0,lastH=0,wasVisible=false,dirty=true;
  function apply(){
    const next=hovered??focused;
    if(next===active)return;
    active=next; dirty=true;
    cover.dataset.titleFocus=next?.dataset.titleMode??'idle';
    for(const btn of opts)btn.classList.toggle('is-active',btn===active);
    if(next)onCue(next.dataset.titleMode);
  }
  for(const btn of opts){
    btn.addEventListener('pointerenter',event=>{if(event.pointerType!=='touch'){hovered=btn;apply();}});
    btn.addEventListener('pointerleave',()=>{if(hovered===btn){hovered=null;apply();}});
    btn.addEventListener('focus',()=>{if(btn.matches(':focus-visible')){focused=btn;apply();}});
    btn.addEventListener('blur',()=>{if(focused===btn){focused=null;apply();}});
  }
  function leave(){
    wasVisible=false;hovered=focused=null;apply();
  }
  function halo(x,y,r,rx,ry,rgb,gain){
    ctx.save();ctx.translate(x,y);ctx.scale(rx,ry);
    const color=(a)=>'rgba('+rgb.join(',')+','+a*gain+')';
    const g=ctx.createRadialGradient(0,0,0,0,0,r);
    g.addColorStop(0,color(.54));g.addColorStop(.21,color(.37));g.addColorStop(.61,color(.09));
    g.addColorStop(1,color(0));ctx.fillStyle=g;ctx.fillRect(-r,-r,r*2,r*2);ctx.restore();
  }
  function frame(now){
    if(!ctx)return;
    const w=cover.clientWidth,h=cover.clientHeight;
    if(w===0||h===0)return;
    const ratio=Math.min(devicePixelRatio||1,1.35);
    const px=Math.round(w*ratio),py=Math.round(h*ratio);
    const resized=w!==lastW||h!==lastH||canvas.width!==px||canvas.height!==py;
    const still=reduced.matches;
    if(wasVisible&&!resized&&!dirty&&(still||now-drawnAt<31))return;
    const dt=wasVisible?clamp((now-drawnAt)/1000,0,.07):0;
    if(resized){canvas.width=px;canvas.height=py;lastW=w;lastH=h;}
    const target=active?.dataset.titleMode;
    boss=lerp(boss,target==='boss'?1:0,still?1:1-Math.exp(-4.3*dt));
    practice=lerp(practice,target==='practice'?1:0,still?1:1-Math.exp(-4.3*dt));
    if(!still)flow+=dt*(1+.46*boss-.10*practice);
    const t=still?0:flow;
    ctx.setTransform(px/w,0,0,py/h,0,0);
    ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
    ctx.fillStyle='#101316';ctx.fillRect(0,0,w,h);
    halo(w*.48,h*.44,Math.max(w,h)*.67,1,.79,[47,54,57],.33);
    const portrait=w/h<.8;
    const unit=portrait?Math.min(w*.88,h*.46):Math.min(w*.46,h*.84);
    const cx=w*(portrait?.5:.279),cy=h*(portrait?.382:.566);
    ctx.globalCompositeOperation='screen';
    ctx.filter='blur('+Math.max(7,unit*.024)+'px)';
    halo(cx-unit*.18,cy-unit*.043,unit*.31,.85,1.2,palette[0],.23+.24*boss);
    halo(cx-unit*.027,cy+unit*.041,unit*.28,.76,1.25,palette[1],.17+.037*practice);
    halo(cx+unit*.17,cy-unit*.009,unit*.31,.81,1.22,palette[2],.24+.057*practice);
    ctx.filter='none';
    const breath=1+Math.sin(t*.78)*.024;
    for(let k=0;k<3;k++){
      const emphasis=k===0?1+.54*boss+.06*practice:1-.14*boss+.14*practice;
      for(const c of clouds[k]){
        const v=t*.39+c.phase,span=c.size*unit*breath;
        ctx.save();ctx.translate(cx+unit*(c.x+Math.sin(v)*.026),cy+unit*(c.y*.83+Math.cos(v*.81)*.028));
        ctx.rotate(c.angle+.11*Math.sin(v*.76));
        ctx.globalAlpha=clamp(c.opacity*emphasis*(1+.14*Math.sin(v)));
        ctx.drawImage(smoke[k][c.index],-span/2,-span*c.stretch/2,span,span*c.stretch);
        ctx.restore();
      }
    }
    ctx.globalCompositeOperation='source-over';
    if(grit){ctx.globalAlpha=.52;ctx.fillStyle=grit;ctx.fillRect(0,0,w,h);}
    ctx.globalAlpha=1;
    const edge=ctx.createRadialGradient(w*.49,h*.46,Math.min(w,h)*.29,w*.49,h*.46,Math.hypot(w,h)*.54);
    edge.addColorStop(0,'rgba(4,6,8,0)');edge.addColorStop(.64,'rgba(4,6,8,.26)');edge.addColorStop(1,'rgba(4,6,8,.76)');
    ctx.fillStyle=edge;ctx.fillRect(0,0,w,h);
    ctx.fillStyle='#bac3cc';
    for(const [x,y,p,a,s] of embers){
      ctx.globalAlpha=(.06+.24*a)*(.66+.34*Math.sin(p+t*.61));
      ctx.beginPath();
      ctx.arc(x*w+Math.sin(t*.25+p)*11,((y-t*(.002+s*.003))%1+1)%1*h,.42+s*.83,0,Math.PI*2);
      ctx.fill();
    }
    ctx.globalAlpha=1;dirty=false;wasVisible=true;drawnAt=now;
  }
  reduced.addEventListener('change',()=>{dirty=true;});
  return {frame,leave,setCue(fn){onCue=fn;}};
})();
