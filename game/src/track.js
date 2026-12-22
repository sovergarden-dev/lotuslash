export function sampleRoad(distance, lane = 0) {
  const s = wrapDistance(distance);
  let lo = 0;
  let hi = stations.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (stations[mid].s <= s) lo = mid;
    else hi = mid;
  }
  const a = stations[lo], b = stations[hi];
  const t = (s - a.s) / (b.s - a.s);
  const angle = a.angle + angleDelta(b.angle, a.angle) * t;
  const bend = mix(a.bend, b.bend, t);
  const bank = bankAngle(s, bend);
  return { x: mix(a.x, b.x, t) - Math.cos(angle) * lane, z: mix(a.z, b.z, t) + Math.sin(angle) * lane, y: roadHeight(s) + lane * Math.sin(bank), angle, bend, bank };
}

export const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
export const mix = (a, b, amount) => a + (b - a) * amount;
export const angleDelta = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
export const HALF_WIDTH = 6.3;
export const LOTUS = Object.freeze({ x: 0, z: 44, radius: 23, height: 9.3 });
const stations = [];

function addPoint(x, z) {
  const prev = stations.at(-1);
  const ds = prev ? Math.hypot(x - prev.x, z - prev.z) : 0;
  if (prev && ds < 0.00001) return;
  stations.push({ x, z, s: (prev?.s ?? 0) + ds, angle: 0, bend: 0 });
}

function cubic(p, a, b, end) {
  for (let step = 1; step <= 130; step++) {
    const t = step / 130, u = 1 - t;
    addPoint(u ** 3 * p[0] + 3 * u * u * t * a[0] + 3 * u * t * t * b[0] + t ** 3 * end[0], u ** 3 * p[1] + 3 * u * u * t * a[1] + 3 * u * t * t * b[1] + t ** 3 * end[1]);
  }
}

addPoint(-36, -46);
cubic([-36,-46], [-36,-34], [-36,-26], [-36,-18]);
cubic([-36,-18], [-36,-9], [-45,-4], [-40,6]);
cubic([-40,6], [-35,16], [-23,15], [-23,31]);
cubic([-23,31], [-23,35], [-23,40], [-23,44]);
export const HAIRPIN_IN = stations.at(-1).s;
for (let step = 1; step <= 360; step++) {
  const theta = Math.PI * step / 360;
  addPoint(-LOTUS.radius * Math.cos(theta), LOTUS.z + LOTUS.radius * Math.sin(theta));
}
export const HAIRPIN_OUT = stations.at(-1).s;
cubic([23,44], [23,31], [23,20], [31,10]);
cubic([31,10], [39,0], [54,-8], [54,-26]);
cubic([54,-26], [54,-43], [36,-54], [22,-66]);
cubic([22,-66], [8,-78], [-12,-83], [-27,-74]);
cubic([-27,-74], [-36,-68.6], [-36,-56], [-36,-46]);
export const LENGTH = stations.at(-1).s;
export const GATES = Object.freeze([36, HAIRPIN_IN - 15, HAIRPIN_OUT + 5, LENGTH - 66]);
export const wrapDistance = s => ((s % LENGTH) + LENGTH) % LENGTH;

for (let i = 0; i < stations.length - 1; i++) {
  const before = stations[(i + stations.length - 2) % (stations.length - 1)];
  const after = stations[i + 1];
  stations[i].angle = Math.atan2(after.x - before.x, after.z - before.z);
}
stations.at(-1).angle = stations[0].angle;
for (let i = 0; i < stations.length - 1; i++) {
  const before = stations[(i + stations.length - 2) % (stations.length - 1)];
  const after = stations[i + 1];
  stations[i].bend = -angleDelta(after.angle, before.angle) / Math.hypot(after.x - before.x, after.z - before.z);
}
stations.at(-1).bend = stations[0].bend;

function roadHeight(s) {
  const phase = clamp((s - HAIRPIN_OUT - 25) / (LENGTH - HAIRPIN_OUT - 42), 0, 1);
  return 1.12 + 1.6 * Math.sin(Math.PI * phase) ** 2;
}

function bankAngle(s, bend) {
  return s > HAIRPIN_OUT + 28 && s < LENGTH - 12 ? -clamp(bend * 2.4, -0.18, 0.18) : 0;
}

export function insideHookWindow(s, lane) {
  const along = wrapDistance(s);
  return along >= GATES[1] && along < HAIRPIN_IN + 2 && lane < -0.65;
}
