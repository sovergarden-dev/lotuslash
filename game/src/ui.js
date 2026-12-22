import { insideHookWindow } from './track.js';
import { nextTarget } from './fireflies.js';

export function bindRaceHud(actions) {
  const el=Object.fromEntries([...document.querySelectorAll('[id]')].map(n=>[n.id,n]));
  const inventory=document.querySelector('.inventory'), meter=document.querySelector('.meter i');
  const clicks={race:'start',again:'restart',restart:'restart',resume:'pause',swing:'swing',sting:'sting'};
  for(const [id,action] of Object.entries(clicks))el[id].addEventListener('click',()=>{actions.unlock();actions[action]();});
  const rows=Array.from({length:6},()=>{
    const row=document.createElement('li'),rank=document.createElement('span'),name=document.createElement('b'),time=document.createElement('time');
    row.append(rank,name,time);el.board.append(row);return {row,rank,name,time};
  });
  const write=(node,text)=>{if(node.textContent!==text)node.textContent=text;};
  return race=>{
    const player=race.player,finished=race.mode==='finish',active=race.mode==='race'&&!race.paused;
    el.hud.classList.toggle('finished',finished);
    if(el.rank.dataset.position!==String(player.rank)){el.rank.replaceChildren(String(player.rank),Object.assign(document.createElement('small'),{textContent:'/6'}));el.rank.dataset.position=String(player.rank);}
    write(el.lap,`LAP ${Math.min(3,player.lap+1)}/3`);write(el.clock,formatTime(race.clock));
    write(el.gain,race.clock-player.gainTime<0.8?`↑${player.gain}`:'');
    inventory.classList.toggle('loaded',player.fly);write(el.stock,player.fly?'READY':'EMPTY');
    write(el.notice,race.noticeUntil>race.clock?race.notice:'');
    el.lights.hidden=race.mode!=='countdown';if(!el.lights.hidden)write(el.lights,String(Math.ceil(race.countdown/60)));
    el.race.hidden=race.mode!=='grid';el.pause.hidden=!race.paused;el.results.hidden=!finished;
    el.instructions.hidden=finished||race.paused||race.clock>3.6;
    const ready=active&&player.fly&&!player.swing&&player.spin<=0&&player.rescue<=0;
    el.sting.hidden=!ready||player.cooldown>0||!nextTarget(race,player);
    el.swing.hidden=!ready||!insideHookWindow(player.s,player.lane)||player.speed<5;
    write(el.motion,player.swing?'SWING':player.spin>0?'SPIN':player.boost>0?'BOOST':'DRIFT');
    meter.style.setProperty('--charge',Math.min(1,player.charge));meter.style.background=player.charge>=0.9?'#ffcc57':'#70d9e8';
    if(finished){
      write(el.place,['1ST','2ND','3RD','4TH','5TH','6TH'][player.rank-1]);write(el.total,formatTime(player.finish));
      for(const kart of race.racers){const r=rows[kart.rank-1];r.row.classList.toggle('you',kart===player);write(r.rank,String(kart.rank));write(r.name,kart===player?'YOU':kart.suit.name);write(r.time,kart.finish===null?'RACING':formatTime(kart.finish));}
    }
  };
}

export function formatTime(seconds) {
  const ms=Math.round(seconds*1000);
  return `${Math.floor(ms/60000)}:${String(Math.floor(ms/1000)%60).padStart(2,'0')}.${String(ms%1000).padStart(3,'0')}`;
}
