import { clamp, HALF_WIDTH, sampleRoad } from './track.js';
import { announce, STEP } from './state.js';
import { advanceSwing } from './swing.js';

export function driveKart(race, kart, input) {
  kart.prevS = kart.s;
  kart.prevLane = kart.lane;
  kart.prevSwing = kart.swing;
  kart.cooldown = Math.max(0, kart.cooldown - STEP);
  kart.boost = Math.max(0, kart.boost - STEP);
  kart.immune = Math.max(0, kart.immune - STEP);
  kart.wall = Math.max(0, kart.wall - STEP);
  kart.rescue = Math.max(0, kart.rescue - STEP);
  const stunned = kart.spin > 0;
  kart.spin = Math.max(0, kart.spin - STEP);
  kart.throttle = input.gas && !stunned ? 1 : 0;
  kart.braking = input.brake ? 1 : 0;
  if (kart.swing) {
    advanceSwing(race, kart);
  } else {
    const road = sampleRoad(kart.s, kart.lane);
    const steer = stunned || kart.rescue > 0 ? 0 : input.turn;
    kart.steer += (steer - kart.steer) * (1 - Math.exp(-11 * STEP));
    const grip = input.drift && Math.abs(kart.steer) > 0.22 && kart.speed > 7 && !stunned;
    const cornerForce = -road.bend * kart.speed ** 2;
    const sideways = kart.steer * kart.speed * (grip ? 0.29 : 0.37) + cornerForce * (grip ? 0.13 : 0.095);
    kart.side += (sideways - kart.side) * (1 - Math.exp(-(grip ? 3.7 : 7) * STEP));
    kart.slip += ((grip ? kart.side / Math.max(5, kart.speed) + kart.steer * 0.22 : 0) - kart.slip) * 0.105;
    if (grip && Math.abs(kart.slip) > 0.11 && kart.wall === 0 && Math.abs(road.bend) > 0.008) {
      const before = kart.charge;
      kart.charge += STEP;
      for (const level of [0.45, 0.9]) if (before < level && kart.charge >= level) announce(race, 'charged', kart, { level });
    }
    if (!input.drift && kart.wasDrift && kart.charge >= 0.45 && !stunned) {
      kart.boost = kart.charge >= 0.9 ? 1 : 0.6;
      announce(race, 'boost', kart, { duration: kart.boost, speed: kart.speed });
    }
    if (!input.drift || stunned) kart.charge = 0;
    kart.wasDrift = input.drift;
    const throttle = input.gas && !stunned && kart.rescue === 0 ? 1 : 0;
    const acceleration = throttle * 10.8 - 1.1 - 0.043 * kart.speed ** 2 - (input.brake ? 17 : 0) + (kart.boost > 0 ? 15 : 0);
    kart.speed = clamp(kart.speed + acceleration * STEP, 0, kart.boost > 0 ? 19.2 : Math.max(15.1, kart.speed - 4 * STEP));
    kart.lane += kart.side * STEP;
    if (Math.abs(kart.lane) > HALF_WIDTH - 0.78 && kart.wall === 0) {
      kart.speed *= 0.77;
      kart.charge = kart.boost = 0;
      kart.side *= -0.2;
      kart.wall = 0.5;
      announce(race, 'wall', kart);
    }
    if (Math.abs(kart.lane) > HALF_WIDTH + 0.25) {
      kart.lane = Math.sign(kart.lane) * (HALF_WIDTH - 1.65);
      kart.s = Math.max(kart.passed, kart.s - 2.2);
      kart.speed = kart.side = 0;
      kart.rescue = 0.65;
      announce(race, 'recover', kart);
    }
    const radiusFactor = clamp(1 - road.bend * kart.lane, 0.52, 1.5);
    const forward = Math.sqrt(Math.max(0, kart.speed ** 2 - kart.side ** 2));
    kart.s += forward * STEP / radiusFactor;
  }
  kart.wheel += kart.speed * STEP / 0.41;
}

export function tradePaint(racers) {
  for (let i = 0; i < racers.length; i++) for (let j = i + 1; j < racers.length; j++) {
    const a = racers[i], b = racers[j];
    if (a.finish !== null || b.finish !== null || a.swing || b.swing || Math.abs(a.s - b.s) >= 2.65) continue;
    const gap = b.lane - a.lane;
    if (Math.abs(gap) >= 1.58) continue;
    const shove = (Math.sign(gap) || 1) * (1.58 - Math.abs(gap)) * 0.21;
    a.lane -= shove;
    b.lane += shove;
    a.side -= shove * 0.8;
    b.side += shove * 0.8;
  }
}
