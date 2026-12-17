/* One Web Audio graph per context. Timings here are seconds on the audio clock, not game time. */
globalThis.InkSfx=Object.freeze({
 create(context,random=Math.random){
  const shaper=context.createWaveShaper(),compressor=context.createDynamicsCompressor(),masterGain=context.createGain();
  const curve=Float32Array.from({length:2049},(_,i)=>.88*Math.tanh(1.46*(i/1024-1)));
  shaper.curve=curve;shaper.oversample='2x';
  compressor.threshold.value=-14;compressor.ratio.value=6;
  compressor.attack.value=.002;compressor.release.value=.12;compressor.knee.value=12;
  masterGain.gain.value=.84;
  shaper.connect(compressor);compressor.connect(masterGain);masterGain.connect(context.destination);
  const noiseBuffer=context.createBuffer(1,Math.ceil(context.sampleRate*1.15),context.sampleRate);
  const samples=noiseBuffer.getChannelData(0);
  for(let i=0;i<samples.length;i++)samples[i]=random()*2-1;
  const featherVoices=new Set(),recordings=new Map();
  // Classic JS carries the exact same Ogg bytes as the source files: no fetch/CORS on file://.
  function loadSamples(sfxMap={}){
   if(typeof atob!=='function'||!context.decodeAudioData)return Promise.resolve();
   return Promise.allSettled(Object.entries(sfxMap).map(async ([key,asset])=>{
    if(!asset?.base64)return;
    const bytes=Uint8Array.from(atob(asset.base64),c=>c.charCodeAt(0));
    if(bytes.length<256||bytes[0]!==79||bytes[1]!==103||bytes[2]!==103||bytes[3]!==83||bytes[4]!==0)return;
    const clip=await context.decodeAudioData(bytes.buffer);
    if(clip.duration>.03&&clip.duration<3)recordings.set(key,clip);
   }));
  }
  function sample(key,{level=.7,variation=.035,highpass=0,lowpass=0,tail=0,hold=0}={}){
   const buffer=recordings.get(key);
   if(!buffer)return false;
   const source=context.createBufferSource(),gain=context.createGain(),at=context.currentTime;
   source.buffer=buffer;source.playbackRate.setValueAtTime(pitch(variation),at);
   const nodes=[gain];let input=source;
   for(const [type,hz] of [['highpass',highpass],['lowpass',lowpass]])if(hz){
    const f=context.createBiquadFilter();f.type=type;f.frequency.value=hz;f.Q.value=.707;input.connect(f);input=f;nodes.push(f);
   }
   // Preserve the recorded attack (the red swish peaks around 61 ms), then fade.
   if(tail){
    const g=gain.gain;
    g.setValueAtTime(0,at);
    g.linearRampToValueAtTime(level,at+.0025);
    g.setValueAtTime(level,at+Math.min(tail,Math.max(.0025,hold)));
    g.linearRampToValueAtTime(0,at+tail);
   }else gain.gain.setValueAtTime(level,at);
   input.connect(gain);gain.connect(shaper);clean(source,nodes);
   if(tail){source.start(at);source.stop(at+tail+.001);return true;}
   source.start(at);
   return true;
  }
  const pitch=(amount)=>1+(random()*2-1)*amount;
  const clean=(source,nodes,tracked=false)=>{
   if(tracked)featherVoices.add(source);
   source.onended=()=>{featherVoices.delete(source);source.disconnect();for(const n of nodes)n.disconnect();};
  };
  function envelope(gain,at,duration,level,attack=.0015){
   const end=at+duration;
   gain.setValueAtTime(.0001,at);
   gain.linearRampToValueAtTime(level,at+Math.min(attack,duration*.45));
   gain.exponentialRampToValueAtTime(.0001,end);
  }
  function oscillator(at,from,to,duration,level,type='sine',attack=.0015,tracked=false){
   const o=context.createOscillator(),g=context.createGain();
   o.type=type;o.frequency.setValueAtTime(Math.max(20,from),at);
   o.frequency.exponentialRampToValueAtTime(Math.max(20,to),at+duration);
   envelope(g.gain,at,duration,level,attack);o.connect(g);g.connect(shaper);
   clean(o,[g],tracked);o.start(at);o.stop(at+duration+.001);
  }
  function noise(at,from,to,duration,level,type='bandpass',q=.78,attack=.0015,tracked=false){
   const s=context.createBufferSource(),filter=context.createBiquadFilter(),g=context.createGain();
   s.buffer=noiseBuffer;filter.type=type;filter.Q.value=q;
   filter.frequency.setValueAtTime(Math.max(20,from),at);
   filter.frequency.exponentialRampToValueAtTime(Math.max(20,to),at+duration);
   envelope(g.gain,at,duration,level,attack);s.connect(filter);filter.connect(g);g.connect(shaper);
   clean(s,[filter,g],tracked);
   s.start(at,random()*Math.max(0,noiseBuffer.duration-duration-.003));s.stop(at+duration);
  }
  const crack=(at,p,level,center=4050)=>noise(at,center*p,center*.63*p,.018,level,'highpass',.72,.00065);
  const thump=(at,p,level,start=180,end=42,length=.099)=>oscillator(at+.01,start*p,end*p,length,level,'triangle',.004);
  function ink(at,p,level,deep=false){
   noise(at,deep?910*p:1380*p,deep?255*p:390*p,deep?.205:.122,level,'bandpass',1.15,.009);
   noise(at+.026,1110*p,480*p,.074,level*.61,'bandpass',2.8,.005);
   if(deep)noise(at+.062,750*p,290*p,.12,level*.72,'bandpass',1.8,.008);
  }
  function steel(at,p,level,long=false){
   noise(at,7100*p,3120*p,long?.131:.075,level,'bandpass',3.5,.005);
   noise(at+.008,4110*p,1770*p,.060,level*.44,'bandpass',5.7,.003);
   oscillator(at+.002,3110*p,2450*p,.043,level*.19,'triangle');
  }
  function feather(at,p,level,tracked=false){
   noise(at,2400*p,5450*p,.076,level,'bandpass',.96,.011,tracked);
   noise(at+.016,6250*p,3750*p,.062,level*.55,'bandpass',1.7,.014,tracked);
  }
  function edge(at,p,heavy,recorded){
   const gain=recorded?.82:1;
   noise(at,970*p,370*p,heavy?.178:.124,(heavy?.31:.24)*gain,'bandpass',.83,.018);
   noise(at+.006,4770*p,1620*p,heavy?.113:.081,(heavy?.27:.225)*gain,'bandpass',2.3,.008);
   oscillator(at+.018,1820*p,1778*p,.128,.055*gain,'sine',.003);
   oscillator(at+.020,3019*p,2980*p,.087,.031*gain,'sine',.003);
  }
  function swing(color,{heavy=false,recorded=false,at=context.currentTime}={}){
   const p=pitch(.045);
   if(color==='blue'){feather(at,p,.205);return;}
   if(color==='red'){edge(at,p,heavy,recorded);return;}
   if(color==='yellow'){
    crack(at,p,heavy?.145:.105,6700);
    noise(at+.004,6930*p,3310*p,heavy?.107:.082,heavy?.27:.212,'bandpass',1.9,.003);
    oscillator(at+.008,3380*p,3180*p,.086,.069,'sine',.002);
    return;
   }
   crack(at,p,heavy?.091:.058,3650);
   thump(at,p,heavy?.11:.054,150,heavy?52:67,.068);
   ink(at+.009,p,heavy?.107:.067,heavy);
  }
  function hit(color,{heavy=false,execution=false,volley=false,metal=false,recorded=false,at=context.currentTime}={}){
   const p=pitch(.06);
   if(color==='blue'){
    noise(at,5190*p,3060*p,.036,volley?.081:.238,'bandpass',2.3,.0018);
    noise(at+.006,3420*p,2150*p,.072,volley?.060:.17,'bandpass',1.24,.009);
    return;
   }
   if(color==='yellow'){
    crack(at,p,heavy?.24:.17,5570);
    noise(at+.002,4220*p,2740*p,heavy?.072:.051,heavy?.28:.215,'bandpass',1.65,.002);
    oscillator(at+.006,2480*p,2250*p,.078,heavy?.108:.088,'sine',.0015);
    return;
   }
   if(metal){
    // A struck plate, distinct from both the body hit and the higher parry chime.
    crack(at,p,heavy?.21:.16,4650);
    oscillator(at+.001,812*p,771*p,.153,heavy?.158:.128,'triangle');
    oscillator(at+.003,1943*p,1904*p,.118,.09);
    oscillator(at+.006,3260*p,3120*p,.079,.048);
    if(!execution)thump(at,p,heavy?.181:.125,230,92,.065);
    if(!execution)return;
   }
   if(execution&&recorded){
    thump(at,p,.225,145,46,.135);
    ink(at+.024,p,.132,true);
    return;
   }
   const strong=execution||heavy;
   crack(at,p,execution?.29:strong?.23:.17,color==='yellow'?5990:3670);
   thump(at,p,execution?.38:strong?.30:.235,execution?138:180,execution?32:42);
   ink(at+.014,p,execution?.28:strong?.23:.16,strong);
   if(execution)oscillator(at+.028,83*p,33*p,.154,.145,'sine',.009);
  }
  function redParry(at=context.currentTime,recorded=false){
   const p=pitch(.06);
   if(!recorded){crack(at,p,.27,6150);thump(at,p,.24,205,52);}
   // Two struck metal modes, each with its own decay and a short inharmonic overtone.
   oscillator(at+.002,1280*p,1280*p,.154,.096,'sine',.001);
   oscillator(at+.003,2027*p,2027*p,.216,.069,'sine',.001);
   oscillator(at+.005,3794*p,3794*p,.055,.034,'sine',.001);
  }
  function yellowBlink(at=context.currentTime,recorded=false){
   const p=pitch(.06);
   oscillator(at+.023,2820*p,4150*p,.095,.061,'sine',.012);
   if(recorded){steel(at+.028,p,.115);return;}
   crack(at,p,.185,7050);
   noise(at+.004,6040*p,2520*p,.097,.28,'bandpass',1.30,.004);
   steel(at+.009,p,.148,false);
  }
  function blueWing(){
   const at=context.currentTime;
   noise(at,940,2800,.18,.136,'bandpass',1.1,.026);
   noise(at+.036,3540,1390,.16,.097,'bandpass',1.6,.021);
  }
  function blueParry(stop,at=context.currentTime){
   const p=pitch(.06),glide=at+stop;
   crack(at,p,.21,6330);thump(at,p,.205,172,42);
   noise(at+.017,3770*p,1310*p,.088,.112,'bandpass',2.4,.004);
   // Unequal glide curves beat against one another as the low air tone drops into slow motion.
   oscillator(glide,382*p,61*p,.34,.144,'sine',.024);
   oscillator(glide+.01,395*p,63*p,.31,.102,'sine',.035);
   oscillator(glide+.038,1010*p,234*p,.24,.040,'sine',.026);
   noise(glide+.026,1700*p,380*p,.24,.100,'bandpass',1.8,.028);
  }
  function volley(count,{at=context.currentTime,hover=.10}={}){
   const p=pitch(.045);
   noise(at,1820*p,3120*p,.090,.212,'bandpass',.82,.009);
   noise(at+.014,4560*p,2820*p,.092,.114,'bandpass',1.42,.013);
   const level=count>10?.128:.166;
   for(let i=0;i<count;i++)feather(at+hover+i*.035,pitch(.07),level,true);
  }
  function cancelVolley(){
   for(const source of featherVoices){try{source.stop(context.currentTime);}catch{}}
   featherVoices.clear();
  }
  function setMuted(muted,level=1){
   const g=masterGain.gain,now=context.currentTime;
   g.cancelScheduledValues(now);g.setTargetAtTime(muted?0:.84*Math.max(0,Math.min(1,level)),now,.006);
   if(muted)cancelVolley();
  }
  const chainParry=stage=>globalThis.RedClash?.play(context,shaper,stage,.51)??false;
  return {swing,hit,redParry,chainParry,yellowBlink,blueWing,blueParry,volley,cancelVolley,setMuted,loadSamples,sample,
   tone(freq,duration,type,gain,delay,end){oscillator(context.currentTime+delay,freq,end,duration,gain,type);},
   hiss(duration,level,start,end,delay){noise(context.currentTime+delay,start,end,duration,level,'bandpass',.75,.025);}
  };
 }
});
