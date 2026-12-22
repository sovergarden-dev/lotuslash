export function startKartAudio() {
  let audio,master,engine,engineGain,muted=false;
  function unlock(){
    if(!audio){
      audio=new AudioContext();master=audio.createGain();master.gain.value=muted?0:0.32;master.connect(audio.destination);
      engine=audio.createOscillator();engine.type='triangle';engineGain=audio.createGain();engineGain.gain.value=0.04;
      engine.connect(engineGain).connect(master);engine.start();
    }
    if(audio.state==='suspended')audio.resume().catch(()=>{});
  }
  function note(frequency,end,delay,duration,type='sine',gain=0.3){
    if(!audio||muted)return;
    const now=audio.currentTime+delay,osc=audio.createOscillator(),env=audio.createGain();
    osc.type=type;osc.frequency.setValueAtTime(frequency,now);osc.frequency.exponentialRampToValueAtTime(end,now+duration);
    env.gain.setValueAtTime(0.001,now);env.gain.exponentialRampToValueAtTime(gain,now+0.012);env.gain.exponentialRampToValueAtTime(0.001,now+duration);
    osc.connect(env).connect(master);osc.start(now);osc.stop(now+duration+0.02);osc.onended=()=>{osc.disconnect();env.disconnect();};
  }
  function play(event){
    switch(event.type){
      case 'pickup':note(659,880,0,0.11);note(880,1319,0.08,0.16);break;
      case 'charged':note(event.level>0.5?900:690,1190,0,0.1,'triangle');break;
      case 'swing':note(230,980,0,0.24,'triangle');note(784,392,0.14,0.35);break;
      case 'land':note(160,66,0,0.12,'triangle');break;
      case 'sting':note(950,210,0,0.22,'sawtooth',0.12);break;
      case 'hit':note(164,48,0,0.37,'sawtooth',0.23);break;
      case 'boost':note(124,430,0,0.22,'triangle');break;
      case 'finish':[392,494,587,784].forEach((f,i)=>note(f,f*1.01,i*0.105,0.27,'triangle'));break;
    }
  }
  return {unlock,play,mute(){muted=!muted;if(master)master.gain.value=muted?0:0.32;return muted;},update(kart,quiet){if(!audio)return;engine.frequency.setTargetAtTime(36+kart.speed*5.2+(kart.boost>0?22:0),audio.currentTime,0.035);engineGain.gain.setTargetAtTime(quiet?0:0.075,audio.currentTime,0.07);}};
}
