import * as T from '../vendor/three.module.min.js';
import { placeOnGrid, startLights, advanceRace } from './race.js';
import { buildPond, animatePond } from './world.js';
import { buildFrogKart, poseKart } from './karts.js';
import { followRaceCamera } from './cameras.js';
import { bindPedals } from './input.js';
import { bindRaceHud } from './ui.js';
import { startKartAudio } from './audio.js';
import { STEP } from './state.js';

function openRace() {
  const canvas=document.querySelector('#pond');
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.06;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(50,1,0.12,340);
  let race=placeOnGrid(),follow=followRaceCamera(camera),bank=0,previous=performance.now(),sceneryTime=0;
  const world=buildPond(scene,race),rigs=race.racers.map(k=>buildFrogKart(scene,k.suit));
  const audio=startKartAudio();
  function restart(){race=placeOnGrid();follow=followRaceCamera(camera);input.clear();bank=0;sceneryTime=0;}
  function pause(){if(!['race','countdown'].includes(race.mode))return;race.paused=!race.paused;bank=0;previous=performance.now();input.clear();}
  const actions={unlock:audio.unlock,start:()=>startLights(race),restart,pause,enter:()=>{if(race.mode==='finish')restart();else startLights(race);},lostFocus:()=>{if(!race.paused)pause();},mute:()=>{const off=audio.mute();race.notice=off?'Sound off':'Sound on';race.noticeUntil=race.clock+1.2;},sting:()=>input.press('sting'),swing:()=>input.press('swing')};
  const input=bindPedals(canvas,actions),hud=bindRaceHud(actions);
  function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight,false);}
  window.addEventListener('resize',resize);resize();
  function frame(stamp){
    const delta=Math.min(0.12,Math.max(0,(stamp-previous)/1000));previous=stamp;
    if(!race.paused){
      sceneryTime+=delta;bank+=delta;
      while(bank>=STEP){
        if(race.mode==='race')window.dispatchEvent(new CustomEvent('lotus:tick',{detail:race.tick}));
        advanceRace(race,input.read());bank-=STEP;
        for(const e of race.events)if(e.id===race.player.id)audio.play(e);
        if(race.events.length)window.dispatchEvent(new CustomEvent('lotus:events',{detail:race.events.map(e=>({...e}))}));
      }
    }
    audio.update(race.player,race.paused||race.mode==='finish');
    const sceneTime=race.photoPond?.clock??(race.mode==='race'?race.clock+bank:sceneryTime);
    const poses=(race.photo??race.racers).map((kart,i)=>poseKart(rigs[i],kart,race.photo?1:bank/STEP,sceneTime));
    animatePond(world,race.photoPond??race,sceneTime);
    follow(race,race.photo?.[race.player.id]??race.player,poses[race.player.id],race.paused?0:delta);
    hud(race);renderer.render(scene,camera);
    canvas.dataset.tick=String(race.tick);canvas.dataset.mode=race.mode;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

openRace();
