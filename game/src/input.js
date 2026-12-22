export function bindPedals(canvas,actions) {
  const down=new Set(),edges=new Set();
  const keys=new Set(['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight','KeyE','Space','Escape','Enter','KeyM']);
  function press(action){edges.add(action);}
  function clear(){down.clear();edges.clear();}
  window.addEventListener('keydown',e=>{
    if(!keys.has(e.code)||e.ctrlKey||e.altKey||e.metaKey)return;
    e.preventDefault();actions.unlock();
    if(down.has(e.code)||e.repeat)return;
    down.add(e.code);
    if(e.code==='KeyW'||e.code==='ArrowUp')actions.start();
    if(e.code==='Escape')actions.pause();
    if(e.code==='KeyM')actions.mute();
    if(e.code==='Enter')actions.enter();
    if(e.code==='KeyE')press('swing');
    if(e.code==='Space')press('sting');
  });
  window.addEventListener('keyup',e=>{down.delete(e.code);});
  canvas.addEventListener('pointerdown',e=>{
    actions.unlock();
    if(e.button===0)press('sting');
    if(e.button===2)press('swing');
  });
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  window.addEventListener('blur',()=>{clear();actions.lostFocus();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){clear();actions.lostFocus();}});
  return {press,clear,read(){
    const input={gas:down.has('KeyW')||down.has('ArrowUp'),brake:down.has('KeyS')||down.has('ArrowDown'),turn:Number(down.has('KeyD')||down.has('ArrowRight'))-Number(down.has('KeyA')||down.has('ArrowLeft')),drift:down.has('ShiftLeft')||down.has('ShiftRight'),sting:edges.has('sting'),swing:edges.has('swing')};
    edges.clear();return input;
  }};
}
