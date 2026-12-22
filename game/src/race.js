import { GATES, LENGTH, mix } from './track.js';
import { announce, newRace, STEP } from './state.js';
import { driveKart, tradePaint } from './driving.js';
import { readAhead } from './rivals.js';
import { collectAndResolve, releaseSting, stockFireflies } from './fireflies.js';
import { latchLotus } from './swing.js';

export function placeOnGrid(seed) {
  const race = newRace(seed);
  stockFireflies(race);
  return race;
}

function markGates(race, kart) {
  if (kart.s <= kart.prevS) return;
  if (!kart.started) {
    if (kart.prevS < 0 && kart.s >= 0) {
      kart.started = true;
      kart.passed = 0;
      announce(race, 'start-line', kart);
    }
    return;
  }
  const base = kart.lap * LENGTH;
  const distance = base + (GATES[kart.gate] ?? LENGTH);
  if (kart.prevS > distance || kart.s < distance) return;
  const fraction = (distance - kart.prevS) / (kart.s - kart.prevS);
  const time = race.clock + fraction * STEP;
  kart.passed = distance;
  if (kart.gate < GATES.length) {
    announce(race, 'gate', kart, { gate: kart.gate, crossing: time, speed: kart.speed, rank: kart.rank });
    kart.gate++;
    return;
  }
  kart.lap++;
  kart.gate = 0;
  kart.splits.push(time);
  announce(race, 'lap', kart, { lap: kart.lap, crossing: time });
  if (kart.lap === 3) {
    kart.finish = time;
    race.podium.push(kart);
    if (kart === race.player) {
      race.photo = race.racers.map(r => ({ ...r, s: mix(r.prevS, r.s, fraction), lane: mix(r.prevLane,r.lane,fraction) }));
      race.photoPond = { mode: 'finish', clock: time, racers: race.photo, player: race.photo[kart.id], flies: race.flies.map(f=>({...f})), shots: race.shots.map(p=>({...p})) };
      race.mode = 'finish';
    }
    announce(race, 'finish', kart, { crossing: time });
  }
}

function compareRacers(a,b) {
  if (a.finish !== null || b.finish !== null) return (a.finish ?? Infinity) - (b.finish ?? Infinity) || a.id - b.id;
  return b.lap - a.lap || b.gate - a.gate || b.s - a.s || a.id - b.id;
}

export function advanceRace(race, input) {
  race.events.length = 0;
  if (race.paused || race.mode === 'grid') return;
  if (race.mode === 'countdown') {
    if (--race.countdown === 0) race.mode = 'race';
    return;
  }
  if (race.podium.length === 6) return;
  const decisions = race.racers.map(kart => kart === race.player ? input : readAhead(race, kart));
  for (const kart of race.racers) {
    if (kart.finish !== null) { kart.prevS = kart.s; kart.prevLane = kart.lane; continue; }
    const move = decisions[kart.id];
    if (move.swing) latchLotus(race, kart);
    if (move.sting) releaseSting(race, kart);
    driveKart(race, kart, move);
    if (race.tick % 2 === 0) {
      kart.exhaust = (kart.exhaust ?? []).filter(point => race.tick - point.tick <= 26);
      if (kart.boost > 0) kart.exhaust.push({ tick: race.tick, s: kart.s, lane: kart.lane, swing: kart.swing });
    }
  }
  tradePaint(race.racers);
  collectAndResolve(race);
  for (const kart of race.racers) if (kart.finish === null) markGates(race,kart);
  race.racers.slice().sort(compareRacers).forEach((kart,i) => {
    const rank = i + 1;
    if (rank < kart.rank) { kart.gain = (race.clock - kart.gainTime < 0.25 ? kart.gain : 0) + kart.rank - rank; kart.gainTime = race.clock; }
    kart.rank = rank;
  });
  race.podium.sort(compareRacers);
  race.tick++;
  race.clock = race.tick * STEP;
}

export function startLights(race) {
  if (race.mode === 'grid') race.mode = 'countdown';
}
