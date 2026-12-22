import * as T from '../vendor/three.module.min.js';

export function part(parent, shape, finish, x, y, z, sx = 1, sy = 1, sz = 1) {
  const mesh = new T.Mesh(shape, finish);
  mesh.position.set(x,y,z);
  mesh.scale.set(sx,sy,sz);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export const ball = new T.SphereGeometry(1,20,14);
export const box = new T.BoxGeometry(1,1,1);
export const tube = new T.CylinderGeometry(1,1,1,18);
export const ring = new T.TorusGeometry(1,0.14,8,28);
export const puck = new T.CylinderGeometry(1,0.95,1,36);
const paints = new Map();
export function enamel(color, roughness = 0.45, metalness = 0.06) {
  const key = `${color}/${roughness}/${metalness}`;
  if (!paints.has(key)) paints.set(key, new T.MeshStandardMaterial({ color, roughness, metalness }));
  return paints.get(key);
}

export function joint(parent,x=0,y=0,z=0) {
  const group = new T.Group();
  group.position.set(x,y,z);
  parent.add(group);
  return group;
}

const axisY = new T.Vector3(0,1,0), step = new T.Vector3();
export function connect(mesh,a,b,radius) {
  step.subVectors(b,a);
  mesh.position.copy(a).addScaledVector(step,0.5);
  mesh.scale.set(radius,Math.max(0.0001,step.length()),radius);
  mesh.quaternion.setFromUnitVectors(axisY,step.normalize());
}

export function bar(parent,material,a,b,radius) {
  const mesh = part(parent,tube,material,0,0,0);
  connect(mesh,new T.Vector3(...a),new T.Vector3(...b),radius);
  return mesh;
}

export function batchFixedParts(group) {
  const sets = new Map();
  for (const mesh of [...group.children]) {
    if (mesh.type !== 'Mesh') continue;
    const key = `${mesh.geometry.uuid}/${mesh.material.uuid}/${mesh.castShadow}/${mesh.receiveShadow}`;
    if (!sets.has(key)) sets.set(key,[]);
    sets.get(key).push(mesh);
  }
  for (const meshes of sets.values()) {
    if (meshes.length < 2) continue;
    const base = meshes[0];
    const inst = new T.InstancedMesh(base.geometry,base.material,meshes.length);
    meshes.forEach((mesh,i) => { mesh.updateMatrix(); inst.setMatrixAt(i,mesh.matrix); group.remove(mesh); });
    inst.receiveShadow = base.receiveShadow;
    inst.castShadow = base.castShadow;
    inst.computeBoundingSphere();
    group.add(inst);
  }
}

export function labelTexture(word, background, ink, width = 256, height = 128) {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = background;
  ctx.fillRect(0,0,width,height);
  ctx.fillStyle = ink;
  ctx.font = `900 ${height * 0.75}px 'Arial Black', sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(word,width/2,height*0.55,width*0.94);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  return new T.MeshStandardMaterial({ map: tex, roughness: 0.7, side:T.DoubleSide });
}

const gold = new T.MeshStandardMaterial({ color: 0xffb323, emissive: 0xff9d14, emissiveIntensity: 0.72, roughness:0.34 });
export function fireflyModel(parent) {
  const body = joint(parent);
  part(body,ball,gold,0,0,0,0.28,0.31,0.46);
  part(body,ball,enamel(0x3a3430),0,0.03,0.35,0.24,0.21,0.2);
  part(body,ball,enamel(0x56361e),0,0,-0.08,0.288,0.31,0.09);
  const wings = [-1,1].map(sign => {
    const pivot = joint(body,0.12*sign,0.16,0.04);
    const wing = part(pivot,ball,enamel(0xfff6db),0.32*sign,0.16,0,0.45,0.085,0.22);
    wing.rotation.z = sign*0.45;
    return pivot;
  });
  return { body, wings };
}
