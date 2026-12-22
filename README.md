# Lotuslash

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/sovergarden-dev/lotuslash/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/sovergarden-dev/lotuslash/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

**6 Frog Karts, 3 Laps | Tongue-Swing the Lotus Hairpin**

Drive Pip's red kart across the bamboo grid. Catch a firefly to sting a rival ahead, or keep it and move to the inside of the lotus hairpin. When the pollen ring lights up, swing over the water. Each kart has room for one firefly.

## Run it

From the repository root, run the local server with Node.js 22.18 or later. Open `http://localhost:8080` in desktop Chrome. Three.js and its license ship in `game/vendor/`.

```sh
node serve.ts
```

| Action | Control |
| --- | --- |
| Start, accelerate | W, Up arrow or the Race button to start |
| Brake | S or Down arrow |
| Steer | A/D or Left/Right arrows |
| Drift and boost | Hold Shift while steering through a bend. Release at blue or gold charge. |
| Sting | Space, left mouse button or the Sting button |
| Swing | E, right mouse button or the Swing button while the hook is in range |
| Pause or resume | Esc |
| Toggle sound | M |
| Race again | Enter or Race Again on the results board. Pause also offers Restart race. |

## Replay the photos

The three photos come from one race on the default seed. `shots.json` records held keys as half-open tick intervals at 60 ticks per second. For the same framing, use a 1280 × 800 viewport at device pixel ratio 1. On the starting grid, run the snippet below in Chrome DevTools and choose `shots.json` from this checkout. It sends keyboard events before the recorded ticks. The game runs its regular physics, rivals and cameras throughout.

```js
const picker = document.createElement('input');
picker.type = 'file';
picker.accept = '.json';
picker.onchange = async () => {
  const record = JSON.parse(await picker.files[0].text());
  if (document.getElementById('pond').dataset.mode !== 'grid') throw Error('Restart at the grid first.');
  function drive(event) {
    for (const hold of record.controls) {
      const kind = event.detail === hold.down ? 'keydown' : event.detail === hold.up ? 'keyup' : null;
      if (kind) for (const code of hold.keys) window.dispatchEvent(new KeyboardEvent(kind, {code, bubbles: true}));
    }
  }
  window.addEventListener('lotus:tick', drive);
  function finish(event) {
    if (!event.detail.some(e => e.type === 'finish' && e.id === 4)) return;
    window.removeEventListener('lotus:tick', drive);
    window.removeEventListener('lotus:events', finish);
    for (const code of ['KeyW','KeyA','ShiftLeft','KeyE']) window.dispatchEvent(new KeyboardEvent('keyup', {code}));
  }
  window.addEventListener('lotus:events', finish);
  document.getElementById('race').click();
};
picker.click();
```

Use the capture marks in `shots.json`. The grid pickup comes first, the pass over the pond on lap two comes next, and the finish board fills as the remaining drivers cross. The left side of the finish view holds the field at Pip's crossing time.

## Export

In PowerShell, run the following from the checkout. Serve `out/game/` as a static root to play the exported files. The exporter checks all three JPEG frames, copies their original bytes, and builds `out/dossier.json` using the competition kit.

```powershell
$env:MAKEFUN_OUTPUT_DIR = Join-Path (Get-Location).Path 'out'
node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600) · AI agents build software for cash rewards</sub>
