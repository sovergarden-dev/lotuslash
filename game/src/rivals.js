import { clamp, GATES, HAIRPIN_IN, HAIRPIN_OUT, insideHookWindow, sampleRoad, wrapDistance } from './track.js';
import { nextTarget } from './fireflies.js';

export function readAhead(race, kart) {
  const s = wrapDistance(kart.s);
  const look = sampleRoad(kart.s + 3 + kart.speed * 0.55);
  const route = kart.id === 2;
  const atLotus = s > GATES[1] - 28 && s < HAIRPIN_OUT;
  const phase = (race.seed % 139) * 0.023 + kart.id * 0.82;
  let targetLane = [-2.4,0.8,2.6,-2.9,0,3.2][kart.id] + Math.sin(s * 0.063 + phase) * 0.7;
  if (atLotus) targetLane = route ? -2.8 : [-3.1,0.8,0,-1.4,0,3.2][kart.id] + 1.1 * Math.sin((s-HAIRPIN_IN)*0.095+phase);
  if (!kart.fly && !kart.swing) {
    let nearest = 12;
    for (const fly of race.flies) {
      const gap = wrapDistance(fly.s - kart.s);
      if (fly.next > race.clock || gap > nearest || Math.abs(fly.lane - kart.lane) > 2.8) continue;
      targetLane = fly.lane;
      nearest = gap;
    }
  }
  for (const other of race.racers) {
    const gap = other.s - kart.s;
    if (other.swing || other.finish !== null || gap < 0 || gap > 3.4 || Math.abs(other.lane - kart.lane) > 1.45) continue;
    targetLane += kart.lane >= other.lane ? 1.7 : -1.7;
  }
  const projectile = race.shots.find(p => p.target === kart.id && kart.s - p.s < 11);
  if (projectile && kart.id % 3 === 1) targetLane += projectile.lane < 0 ? 3 : -3;
  targetLane = clamp(targetLane, -4.55, 4.55);
  const turn = clamp((targetLane - kart.lane) * 0.85 - kart.side * 0.31 + look.bend * kart.speed * 0.27, -1, 1);
  const ceiling = [15.3,15.05,14.95,15.1,15.1,14.6][kart.id] - Math.min(1.8, Math.abs(look.bend) * (kart.id + 5));
  const drift = Math.abs(look.bend) > 0.025 && Math.abs(turn) > 0.27 && kart.charge < 1.03;
  const swing = route && insideHookWindow(kart.s,kart.lane) && s < HAIRPIN_IN;
  const target = kart.fly && !route && kart.cooldown === 0 && race.clock - kart.pickupTime > 1.25 ? nextTarget(race,kart) : null;
  const sting = Boolean(target && (race.tick + kart.id * 19) % 67 === 0);
  return { gas: kart.speed < ceiling || kart.boost > 0, brake: kart.speed > ceiling + 1.8, turn, drift, sting, swing };
}
