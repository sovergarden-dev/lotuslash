import { GATES, HAIRPIN_OUT, LENGTH, wrapDistance } from './track.js';
import { announce, hint, STEP } from './state.js';

export function stockFireflies(race) {
  const groups = [[-6.25, [-3.65,0,3.65]], [-4.1, [1.82]], [GATES[1] - 17, [1.3,3.8,-2.2]], [HAIRPIN_OUT + 13, [-2.7,0.8,3.7]]];
  for (const [s, lanes] of groups) for (const lane of lanes) race.flies.push({ s: wrapDistance(s), lane, next: 0, index: race.flies.length });
}

export function nextTarget(race, source) {
  let best = null, nearest = 24;
  for (const rival of race.racers) {
    const gap = rival.s - source.s;
    if (rival.finish !== null || rival.swing || rival.immune > 0 || gap <= 1 || gap > nearest || Math.abs(rival.lane - source.lane) > 4.5) continue;
    best = rival;
    nearest = gap;
  }
  return best;
}

export function releaseSting(race, source) {
  if (!source.fly || source.swing || source.spin > 0 || source.cooldown > 0) return false;
  const target = nextTarget(race, source);
  if (!target) {
    if (source === race.player) hint(race, 'No kart in range');
    return false;
  }
  source.fly = false;
  source.cooldown = 0.35;
  if (target === race.player) hint(race, 'Incoming Sting · change lane');
  race.shots.push({ s: source.s + 0.2, prevS: source.s + 0.2, lane: source.lane, origin: source.id, target: target.id, aim: target.lane, age: 0, ttl: 1.5, speed: source.speed + 24 });
  announce(race, 'sting', source, { target: target.id });
  return true;
}

function distanceOnLap(a, b) {
  return wrapDistance(a - b + LENGTH * 0.5) - LENGTH * 0.5;
}

export function collectAndResolve(race) {
  for (const fly of race.flies) {
    if (fly.next > race.clock) continue;
    let first = null, earliest = 2;
    for (const kart of race.racers) {
      if (kart.fly || kart.swing || kart.finish !== null || kart.spin > 0 || kart.speed < 0.3) continue;
      const dx = fly.lane - kart.lane;
      if (Math.abs(dx) >= 1.18) continue;
      const reach = Math.sqrt(1.18 ** 2 - dx ** 2);
      const d = distanceOnLap(fly.s, kart.prevS), advance = kart.s - kart.prevS;
      if (d < -reach || d > advance + reach) continue;
      const t = Math.max(0, d - reach) / Math.max(advance, 0.0001);
      if (t < earliest) { earliest = t; first = kart; }
    }
    if (first) {
      fly.next = race.clock + 3.6;
      first.fly = true;
      first.pickupTime = race.clock;
      first.pickupIndex = fly.index;
      if (first === race.player && !race.hint) { hint(race, 'Sting or Swing'); race.hint = true; }
      announce(race, 'pickup', first, { fly: fly.index });
    }
  }
  race.shots = race.shots.filter(shot => {
    shot.prevS = shot.s;
    shot.s += shot.speed * STEP;
    shot.age += STEP;
    const target = race.racers[shot.target];
    shot.lane += Math.max(-0.12, Math.min(0.12, shot.aim - shot.lane));
    if (target.swing || target.finish !== null || shot.age > shot.ttl) return false;
    if (shot.s < target.s - 0.8) return true;
    if (target.immune <= 0 && Math.abs(shot.lane - target.lane) < 1.03) {
      target.spin = 0.65;
      target.immune = 1.65;
      target.speed *= 0.47;
      target.boost = target.charge = 0;
      announce(race, 'hit', target, { source: shot.origin });
    } else announce(race, 'dodge', target, { source: shot.origin, shield: target.immune>0 && Math.abs(shot.lane-target.lane)<1.03 });
    return false;
  });
}
