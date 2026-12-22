import { LENGTH } from './track.js';

export function newRace(seed = 0x10f05) {
  const racers = SUITS.map((suit, id) => {
    const row = id < 3 ? 0 : 1;
    const slot = [-1, 0, 1, -1, 0, 1][id];
    const s = -3 - row * 5.7;
    return { id, suit, s, prevS: s, lane: slot * 3.65, prevLane: slot * 3.65, speed: 0, side: 0, steer: 0, slip: 0, charge: 0, boost: 0, spin: 0, immune: 0, wheel: 0, wall: 0, rescue: 0, fly: false, pickupTime: -10, swing: null, prevSwing: null, cooldown: 0, aim: 0, started: false, lap: 0, gate: 0, passed: -LENGTH, splits: [], finish: null, rank: 0, gain: 0, gainTime: -10, wasDrift: false };
  });
  const race = { seed, running: true, mode: 'grid', paused: false, tick: 0, clock: 0, countdown: 180, racers, player: racers[4], flies: [], shots: [], events: [], podium: [], photo: null, notice: '', noticeUntil: 0, hint: false };
  racers.slice().sort((a,b) => b.s - a.s || a.id - b.id).forEach((r,i) => { r.rank = i + 1; });
  return race;
}

export const STEP = 1 / 60;
export const NEUTRAL = Object.freeze({ gas: false, brake: false, turn: 0, drift: false, sting: false, swing: false });
export const SUITS = Object.freeze([
  { name: 'Mallow', paint: 0xf6bd37, skin: 0x58ac66, trim: 0x292c45, number: 8, hat: 'crest' },
  { name: 'Skipper', paint: 0x4faad6, skin: 0x7ebf51, trim: 0xfcf7d5, number: 27, hat: 'cap' },
  { name: 'Fig', paint: 0x9656b5, skin: 0x519670, trim: 0xf8c962, number: 13, hat: 'horn' },
  { name: 'Nettle', paint: 0x89ad39, skin: 0x3fbb96, trim: 0x223645, number: 44, hat: 'leaf' },
  { name: 'Pip', paint: 0xcd362a, skin: 0x28bc95, trim: 0xffe3a1, number: 6, hat: 'goggles' },
  { name: 'Sable', paint: 0xe88862, skin: 0x71b384, trim: 0x42364b, number: 35, hat: 'dome' }
]);

export function announce(race, type, racer, details = {}) {
  race.events.push({ type, tick: race.tick, time: race.clock, id: racer.id, ...details });
}

export function hint(race, message) {
  race.notice = message;
  race.noticeUntil = race.clock + 1.2;
}
