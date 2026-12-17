/* GPT-6.3 Astra preview modules, integrated into the sanctum ground chain. */
globalThis.RedClash = (() => {
  const cache = new WeakMap();
  function render(stage, rate=44100) {
    // Cut the first two rings before the next cue. Only the finishing clash sustains.
    const k = stage-1, length = [.105,.132,.86][k];
    const out = new Float32Array(Math.ceil(length*rate));
    let seed=35477+stage, prior=0, low=0;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)/2147483648);
    const tau=2*Math.PI;
    for(let i=0;i<out.length;i++){
      const t=i/rate, r=random(), hiss=r-prior;
      prior=r;
      low+=(r-low)*.19;
      const thump=Math.sin(tau*((103-19*k)*t+2.85*(1-Math.exp(-t*66))));
      out[i]=.40*hiss*Math.exp(-t*235)+low*.6*Math.exp(-t*38)
        +[.20,.265,.55][k]*thump*Math.exp(-t*[54,46,22][k]);
    }
    function ring(start, pitch, gain, tail) {
      const modes=[534, 930, 1455, 2217, 2240, 3611, 4921, 6487, 8090];
      modes.forEach((hz,m)=>{
        const a=gain*[.45,.25,.55,.66,.34,.46,.23,.21,.16][m];
        const step=tau*hz*pitch/rate, decay=Math.exp(-[2,1.5,1,1,1,1.25,2,2,3][m]/(tail*rate));
        let amp=a;
        for(let i=Math.round(start*rate),j=0;i<out.length;i++,j++){
          out[i]+=amp*Math.sin(j*step);
          amp*=decay;
        }
      });
    }
    ring(0,[.96,1.04,1.08][k],.18,[.043,.052,.108][k]);
    ring(.008,1.29,.075,.037+.016*k);
    if(k>0) ring(.014,.63,k===1?.075:.13,k===1?.038:.13);
    if(k===2){
      ring(.023,.39,.21,.135);
      for(let j=0;j<9;j++) ring(.038+j*.023+random()*.01,1+random()*.47,.048/(1+j*.24),.034);
    }
    for(let i=0;i<out.length;i++)
      out[i]=(.57+.108*k)*Math.tanh(1.62*out[i])*Math.min(1,i/8,(out.length-i-1)/(rate*.025));
    return out;
  }
  function prime(ctx){
    if(cache.has(ctx)) return cache.get(ctx);
    const bank=[1,2,3].map(n=>{
      const pcm=render(n), b=ctx.createBuffer(1,pcm.length,44100);
      b.getChannelData(0).set(pcm);
      return b;
    });
    cache.set(ctx,bank);
    return bank;
  }
  function play(ctx,bus,stage,level=.55){
    if(!ctx || !bus || ctx.state==='closed' || ![1,2,3].includes(stage)) return false;
    const src=ctx.createBufferSource(), gain=ctx.createGain();
    src.buffer=prime(ctx)[stage-1];
    src.playbackRate.value=.975+.05*Math.random();
    gain.gain.value=level;
    src.connect(gain); gain.connect(bus);
    src.onended=()=>{src.disconnect();gain.disconnect()};
    src.start();
    return true;
  }
  return {render,prime,play};
})();

globalThis.RedParryFX = (() => {
  const lifetime = [0, .21, .30, .45];
  const sparks = Array.from({length: 17}, (_,i) => {
    const a = i*2.4 - 1.06;
    return {dx:Math.cos(a), dy:Math.sin(a), speed:.58 + (i*17%13)/22};
  });
  function draw(c,x,y,dir,beat,age,scale=1) {
    const t=age/lifetime[beat];
    if (!(t>=0 && t<1)) return;
    const alpha=c.globalAlpha, fade=1-t*t, travel=1-(1-t)**3;
    c.save();
    c.translate(x,y);
    c.scale(dir<0?-scale:scale,scale);
    const fill=(color,opacity)=>{
      c.globalAlpha=alpha*opacity;
      c.fillStyle=color;
      c.fill();
    };
    function shard(ax,ay,bx,by,w,color,opacity){
      const d=Math.hypot(bx-ax,by-ay)||1;
      const mx=ax+(bx-ax)*.64, my=ay+(by-ay)*.64;
      const nx=(ay-by)*w/d, ny=(bx-ax)*w/d;
      c.beginPath(); c.moveTo(ax,ay); c.lineTo(mx+nx,my+ny);
      c.lineTo(bx,by); c.lineTo(mx-nx,my-ny);
      fill(color,opacity);
    }
    const flash=Math.max(0,1-age/(.09+.034*beat));
    const radius=(18+beat*10)*(.68+travel);
    c.globalCompositeOperation='source-over';
    if (beat>=2 && flash) {
      c.save();
      c.rotate(beat===2?-.98:-.54);
      c.scale((beat===2?56:94)*(.62+travel), (beat===2?4:9)*flash);
      for(const [width,col] of [[1.55,'#1d0c15'],[1,'#f21237'],[.31,'#fff8e8']]){
        c.beginPath();c.moveTo(-.83,1.25);
        c.quadraticCurveTo(-.12,-width-.67,1,-.58);
        c.quadraticCurveTo(.03,width-.74,-.83,1.25);
        fill(col,Math.sqrt(flash));
      }
      c.restore();
    }
    if (beat===3) {
      // Three torn nib marks, breaking away towards the opponent.
      for(const a of [-1.37,-.21,.95]){
        c.save();c.rotate(a);
        c.translate(43*travel,0);
        c.scale((.7+travel)*fade,fade);
        for(const [k,col] of [[1.4,'#140911'],[1,'#ba0628'],[.28,'#ff9a94']]){
          c.beginPath();c.moveTo(-18,0); c.lineTo(11,-5*k);
          c.lineTo(9,-1*k); c.lineTo(37,-8*k);
          c.lineTo(4,4*k);c.lineTo(5,.8*k);fill(col,fade);
        }
        c.restore();
      }
    }
    c.globalCompositeOperation='lighter';
    if(flash){
      const g=c.createRadialGradient(0,0,0,0,0,radius);
      g.addColorStop(0,'#fff');g.addColorStop(.24,beat===1?'#94ccff99':'#ff192da8');
      g.addColorStop(1,beat===1?'#659eff00':'#ff132500');
      c.beginPath();c.arc(0,0,radius,0,7);fill(g,flash);
      for(let i=0;i<4;i++){
        const a=i*Math.PI/2+.17, r=radius*(i%2?.78:1.12);
        shard(Math.cos(a)*r,Math.sin(a)*r,0,0,beat+1,'#fff9ed',Math.sqrt(flash));
      }
    }
    for(let i=0;i<beat*5+2;i++){
      const {dx,dy,speed}=sparks[i], d=(.18+.82*travel)*(21+beat*28)*speed;
      const len=d*(.73-.67*travel), drop=t*t*beat*14;
      shard(dx*(d-len),dy*(d-len)+drop,dx*d,dy*d+drop,
        (.68+beat*.35)*fade,beat===1?'#def4ff':i%3?'#ff263b':'#fff6e9',fade);
    }
    c.restore();
  }
  return Object.freeze({draw});
})();
