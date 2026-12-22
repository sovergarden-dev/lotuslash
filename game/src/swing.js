import { clamp, GATES, HAIRPIN_IN, HAIRPIN_OUT, insideHookWindow, LENGTH, mix, sampleRoad } from './track.js';
import { announce, STEP } from './state.js';

export function latchLotus(race, kart) {
  if (!kart.fly || kart.swing || kart.spin > 0 || kart.rescue > 0 || kart.speed < 5 || !insideHookWindow(kart.s, kart.lane)) return false;
  const base = Math.floor(kart.s / LENGTH) * LENGTH;
  kart.fly = false;
  kart.charge = 0;
  kart.swing = { start: kart.s, end: base + HAIRPIN_OUT + 2, line: kart.lane, exit: -2.4, rank: kart.rank, gateTime: race.clock, base };
  announce(race, 'swing', kart, { rank: kart.rank, speed: kart.speed });
  return true;
}

export function swingPose(s, hook) {
  const arc = clamp((s - hook.base - HAIRPIN_IN) / (HAIRPIN_OUT - HAIRPIN_IN), 0, 1);
  const travel = clamp((s - hook.start) / (hook.end - hook.start), 0, 1);
  const lift = Math.sin(Math.PI * travel) ** 2;
  const cut = Math.sin(Math.PI * arc) ** 2;
  const blend = arc * arc * (3 - 2 * arc);
  const lane = mix(hook.line, hook.exit, blend) - 14.8 * cut;
  const pose = sampleRoad(s, lane);
  return { ...pose, y: pose.y + 3.9 * lift, lane, lift, travel };
}

export function advanceSwing(race, kart) {
  const hook = kart.swing;
  const a = swingPose(kart.s - 0.04, hook), b = swingPose(kart.s + 0.04, hook);
  const metres = Math.hypot(b.x - a.x, b.z - a.z, b.y - a.y) / 0.08;
  kart.speed += (kart.boost > 0 ? 5 : 0.8) * STEP;
  kart.speed = Math.min(kart.speed, kart.boost > 0 ? 18.8 : 15.3);
  kart.s += kart.speed * STEP / Math.max(0.2, metres);
  kart.lane = swingPose(kart.s, hook).lane;
  kart.side = 0;
  kart.steer = 0;
  kart.slip *= 0.9;
  if (kart.s >= hook.end) {
    kart.swing = null;
    kart.lane = hook.exit;
    announce(race, 'land', kart, { rank: kart.rank, entryRank: hook.rank, gate: GATES[2] });
  }
}
