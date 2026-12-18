/* Local synthesized SFX. No autoplay, third-party fetches or audio samples. */
window.createRailAudio=function(){
 let ac,master,ambi,wind,roll,lift,rollFilter,windFilter,buf,muted=false,prevClack=0,nextAmbi=0;
 const chance=()=>Math.random();
 function gain(parent,v=0){const n=ac.createGain();n.gain.value=v;n.connect(parent);return n}
 function filteredNoise(f,q,type,parent){const src=ac.createBufferSource(),node=ac.createBiquadFilter();src.buffer=buf;src.loop=true;node.type=type;node.frequency.value=f;node.Q.value=q;src.connect(node);node.connect(parent);src.start();return node}
 function init(){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ac=new A();
  const comp=ac.createDynamicsCompressor();comp.threshold.value=-16;comp.ratio.value=5;comp.connect(ac.destination);master=gain(comp,0);setMute(muted);
  buf=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate);const noise=buf.getChannelData(0);for(let i=0;i<noise.length;i++)noise[i]=chance()*2-1;
  const ir=ac.createBuffer(2,ac.sampleRate*.65,ac.sampleRate);for(let j=0;j<2;j++){const v=ir.getChannelData(j);for(let i=0;i<v.length;i++)v[i]=(chance()*2-1)*Math.pow(1-i/v.length,3.8)*.21}
  const cavern=ac.createConvolver();cavern.buffer=ir;cavern.connect(gain(master,.21));
  ambi=gain(master,.057);filteredNoise(260,1.3,'lowpass',ambi);const ton=ac.createOscillator();ton.type='sine';ton.frequency.value=54;ton.connect(gain(ambi,.12));ton.start();ambi.connect(gain(cavern,.39));
  wind=gain(master);windFilter=filteredNoise(350,.35,'lowpass',wind);
  roll=gain(master);rollFilter=filteredNoise(115,.65,'lowpass',roll);roll.connect(gain(cavern,.18));lift=gain(master);filteredNoise(650,4.1,'bandpass',lift);
 }
 function unlock(){try{if(!ac)init();if(ac?.state==='suspended')ac.resume().catch(()=>{})}catch(e){ac=null}}
 function setMute(v){muted=v;if(ac&&master)master.gain.setTargetAtTime(v?0:.64,ac.currentTime,.022)}
 function blip(freq,fall,v,time,type='sine',delay=0){if(!ac||muted)return;let t=ac.currentTime+delay;const osc=ac.createOscillator(),vg=gain(master,.0001);osc.type=type;osc.frequency.setValueAtTime(freq,t);osc.frequency.exponentialRampToValueAtTime(fall,t+time);vg.gain.setValueAtTime(v,t);vg.gain.exponentialRampToValueAtTime(.0001,t+time);osc.connect(vg);osc.start(t);osc.stop(t+time+.015);osc.onended=()=>{osc.disconnect();vg.disconnect()}}
 function hiss(f,v,time,delay=0,end=f){if(!ac||muted)return;const t=ac.currentTime+delay,src=ac.createBufferSource(),filt=ac.createBiquadFilter(),amp=gain(master);src.buffer=buf;filt.type='bandpass';filt.Q.value=.85;filt.frequency.setValueAtTime(f,t);filt.frequency.exponentialRampToValueAtTime(end,t+time);amp.gain.setValueAtTime(v,t);amp.gain.exponentialRampToValueAtTime(.0001,t+time);src.connect(filt);filt.connect(amp);src.start(t,chance()*2);src.stop(t+time+.01);src.onended=()=>{src.disconnect();filt.disconnect();amp.disconnect()}}
 function cue(id){switch(id){
  case 'grab':case 'detent':blip(id==='grab'?191:300,89,.104,.065,'triangle');hiss(1350,.095,.044);break;
  case 'switch':blip(205,72,.19,.16,'triangle');hiss(720,.13,.17,0,490);hiss(1220,.1,.07,.09);break;
  case 'button':blip(484,227,.09,.078,'triangle');hiss(1450,.102,.049);break;
  case 'slide':blip(430,360,.062,.105,'sine');blip(660,500,.053,.12,'sine',.029);break;
  case 'stop':hiss(780,.29,.45,0,130);blip(130,53,.13,.23,'triangle');blip(480,380,.065,.22,'sine',.19);break;
 }}
 function update(speed,slope){
  if(!ac||ac.state!=='running')return;const t=ac.currentTime,s=Math.min(1,speed/36);
  roll.gain.setTargetAtTime(.28*s,t,.075);wind.gain.setTargetAtTime(.13*s*s,t,.14);lift.gain.setTargetAtTime(Math.max(0,Math.min(.07,slope*.21*s)),t,.088);
  rollFilter.frequency.setTargetAtTime(75+s*285,t,.12);windFilter.frequency.setTargetAtTime(230+s*1100,t,.11);
  if(s>.03&&t>prevClack){prevClack=t+Math.max(.085,.29-.18*s);let weight=.65+chance()*.36;hiss(slope>.14?1650:750,(.08+.035*s)*weight,.038);blip((slope>.14?190:114)*weight,65,.05*weight,.06,'triangle')}
  if(!muted&&t>nextAmbi){nextAmbi=t+8+chance()*5;hiss(760,.025,.79,0,540);blip(223,216,.012,.55,'sine',.22);blip(331,323,.013,.48,'sine',.27)}
 }
 return {unlock,setMute,cue,update};
};
