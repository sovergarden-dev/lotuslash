import * as T from '../vendor/three.module.min.js';
import { angleDelta, clamp, LOTUS, mix, sampleRoad } from './track.js';
import { swingPose } from './swing.js';
import { ball, bar, batchFixedParts, box, connect, enamel, fireflyModel, joint, labelTexture, part, puck, ring, tube } from './models.js';

export function buildFrogKart(scene, suit) {
  const root = joint(scene), chassis = joint(root), body = joint(chassis);
  const paint = enamel(suit.paint,0.25,0.22), cream = enamel(suit.trim,0.34), skin = enamel(suit.skin,0.37);
  const belly = enamel(0xf2dda2), rubber = enamel(0x242632,0.9), rim = enamel(0xcfba83,0.32,0.65), steel = enamel(0x53576a,0.3,0.68);
  part(body,box,steel,0,0.41,0,1.35,0.2,2.69);
  part(body,ball,paint,0,0.63,0.08,0.79,0.38,1.42);
  part(body,ball,paint,0,0.72,0.86,0.74,0.32,0.71);
  part(body,ball,cream,0,0.846,1.01,0.112,0.223,0.59);
  part(body,box,rubber,0,0.43,1.50,1.58,0.18,0.14);
  part(body,box,cream,0,0.49,1.56,1.32,0.075,0.08);
  for (const side of [-1,1]) {
    part(body,ball,cream,0.52*side,0.75,1.32,0.14,0.115,0.13);
    part(body,ball,paint,0.68*side,0.59,-0.1,0.25,0.29,0.81);
    bar(body,steel,[0.53*side,0.59,-0.95],[0.64*side,0.79,-1.53],0.12);
    part(body,ball,rubber,0.64*side,0.79,-1.53,0.095,0.096,0.043);
  }
  const wing = part(body,box,paint,0,1.02,-1.2,1.46,0.11,0.42);
  wing.rotation.x = -0.14;
  part(body,box,cream,0,1.09,-1.24,0.14,0.045,0.42);
  part(body,box,paint,0,1.04,-1.19,0.085,0.48,0.66).rotation.x = -0.35;
  part(body,ball,rubber,0,0.91,-0.58,0.53,0.53,0.32);
  const decal = labelTexture(String(suit.number),'#f6e5b8','#272932',96,80);
  const panel = part(body,new T.PlaneGeometry(0.41,0.32),decal,0.42,0.995,0.89);
  panel.rotation.x = -1.27;
  const tailPlate = part(body,new T.PlaneGeometry(0.59,0.27),decal,0,0.68,-1.35);
  tailPlate.rotation.y = Math.PI;
  const wheels = [];
  for (const z of [-0.88,0.91]) {
    bar(chassis,steel,[-0.99,0.42,z],[0.99,0.42,z],0.085);
    for (const side of [-1,1]) {
      const pivot = joint(chassis,side*0.94,0.425,z), wheel = joint(pivot);
      const tyre = part(wheel,tube,rubber,0,0,0,0.414,0.39,0.414);
      tyre.rotation.z = Math.PI/2;
      for (const dx of [-0.15,0.15]) {
        const bead = part(wheel,ring,enamel(0x33333a,0.9),dx,0,0,0.372,0.372,0.22);
        bead.rotation.y = Math.PI/2;
      }
      const hub = part(wheel,tube,rim,side*0.2,0,0,0.264,0.04,0.264); hub.rotation.z = Math.PI/2;
      const cap = part(wheel,tube,paint,side*0.225,0,0,0.115,0.055,0.115); cap.rotation.z = Math.PI/2;
      for (let n=0;n<12;n++) {
        const t = n*Math.PI/6;
        part(wheel,box,enamel(0x333039,0.92),0,Math.cos(t)*0.409,Math.sin(t)*0.409,0.3,0.019,0.036).rotation.x=t;
      }
      batchFixedParts(wheel);
      wheels.push({pivot,wheel,front:z>0});
    }
  }
  const frog = joint(body,0,0.84,-0.26);
  part(frog,ball,skin,0,0.39,0,0.52,0.57,0.48);
  part(frog,ball,belly,0,0.36,0.26,0.42,0.43,0.26);
  const head = joint(frog,0,0.94,0.06);
  part(head,ball,skin,0,0.06,0,0.74,0.46,0.58);
  part(head,ball,belly,0,-0.075,0.22,0.65,0.24,0.45);
  part(head,ball,skin,0,0.045,0.27,0.68,0.255,0.47);
  part(head,ball,enamel(0x783b47),0,-0.038,0.643,0.41,0.038,0.073);
  const smile=new T.CatmullRomCurve3([[-0.61,-0.02,0.39],[-0.48,-0.085,0.54],[0,-0.055,0.704],[0.48,-0.085,0.54],[0.61,-0.02,0.39]].map(p=>new T.Vector3(...p)));
  part(head,new T.TubeGeometry(smile,24,0.023,7,false),enamel(0x704951),0,0,0);
  for (const side of [-1,1]) {
    part(head,ball,skin,0.395*side,0.38,0.025,0.326,0.384,0.318);
    part(head,ball,enamel(0xfff0cb),0.468*side,0.44,0.154,0.265,0.276,0.241);
    part(head,ball,enamel(0x212632,0.2),0.558*side,0.46,0.322,0.15,0.172,0.109).rotation.y=side*0.45;
    part(head,ball,enamel(0xffffff),0.587*side,0.524,0.408,0.046,0.046,0.032);
    part(head,ball,enamel(0xecac8c),0.613*side,0.025,0.32,0.118,0.085,0.14);
  }
  fitHeadgear(head,suit.hat,paint,cream);
  const column = joint(body,0,1.09,0.44); column.rotation.x = -0.56;
  const steering = joint(column);
  part(steering,ring,rubber,0,0,0,0.338,0.338,0.33);
  for (const side of [-1,1]) bar(steering,steel,[0,0,0],[side*0.29,0.07,0],0.038);
  const limbs = [];
  const pedals = [];
  for (const sign of [-1,1]) {
    const hinge=joint(body,sign*0.38,0.68,0.52);
    part(hinge,box,rubber,0,0.13,0,0.22,0.23,0.08);
    pedals.push(hinge);
    limbs.push(makeLegOrArm(body,skin,sign,true));
    limbs.push(makeLegOrArm(body,skin,sign,false));
  }
  const mouth = joint(head,0,-0.032,0.713);
  const lash = part(scene,tube,enamel(0xff4883,0.24),0,0,0);
  const curlPoints=Array.from({length:18},(_,i)=>{const angle=i/17*Math.PI*1.6;return new T.Vector3(Math.sin(angle)*0.84,i/17*0.24,Math.cos(angle)*0.84);});
  const coil=part(scene,new T.TubeGeometry(new T.CatmullRomCurve3(curlPoints),24,0.105,8,false),enamel(0xff5485),LOTUS.x,LOTUS.height,LOTUS.z);
  const held = fireflyModel(root); held.body.scale.setScalar(0.76);
  const trailGeometry=new T.BufferGeometry();
  const trailVertices=new T.Float32BufferAttribute(new Float32Array(14*4*3),3);
  trailGeometry.setAttribute('position',trailVertices);
  const strips=[];
  for(let i=0;i<13;i++)for(const offset of [0,2]){const a=i*4+offset;strips.push(a,a+1,a+4,a+4,a+1,a+5);}
  trailGeometry.setIndex(strips);trailGeometry.setDrawRange(0,0);
  const trail=new T.Mesh(trailGeometry,new T.MeshBasicMaterial({color:0xffb43b,side:T.DoubleSide,transparent:true,opacity:0.84,depthWrite:false}));
  trail.frustumCulled=false;scene.add(trail);
  const flame=joint(body);
  const flare=new T.MeshBasicMaterial({color:0xffab2b});
  for(const side of [-1,1]){
    part(flame,ball,flare,side*0.64,0.78,-2.37,0.135,0.13,0.99);
    part(flame,ball,new T.MeshBasicMaterial({color:0xffedaa}),side*0.64,0.79,-1.91,0.108,0.114,0.55);
  }
  const sparks = [-1,1].map(sign => part(chassis,ball,enamel(0x50dfff),sign,0.22,-1.14,0.19,0.14,0.42));
  batchFixedParts(head); batchFixedParts(frog);
  const shadow = part(scene,puck,new T.MeshBasicMaterial({color:0x183b41,transparent:true,opacity:0.3,depthWrite:false}),0,0,0,1.24,0.008,1.7);
  shadow.castShadow = shadow.receiveShadow = false;
  return {root,chassis,body,head,wheels,steering,pedals,limbs,mouth,lash,coil,held,flame,trail,trailVertices,sparks,shadow};
}

function fitHeadgear(head,hat,paint,cream) {
  if (hat === 'goggles') {
    part(head,ball,enamel(0x51392d),0,0.43,-0.15,0.66,0.13,0.43);
    for (const sign of [-1,1]) {
      const g = part(head,ring,enamel(0xffbf58,0.28,0.52),0.255*sign,0.63,0.03,0.251,0.183,0.21); g.rotation.x=-0.54;
      part(head,ball,enamel(0x244351,0.17,0.55),0.255*sign,0.63,0.015,0.221,0.137,0.09);
    }
  } else if (hat === 'horn') {
    for (const sign of [-1,1]) part(head,new T.ConeGeometry(0.13,0.38,9),cream,sign*0.52,0.7,-0.12).rotation.z=-sign*0.38;
  } else if (hat === 'leaf') {
    part(head,ball,paint,0,0.63,-0.12,0.57,0.09,0.41).rotation.z=0.3;
    bar(head,cream,[0,0.66,-0.18],[-0.18,0.87,-0.24],0.04);
  } else if (hat === 'crest') {
    for (let j=0;j<3;j++) part(head,ball,paint,0,0.6-j*0.05,-0.04-j*0.16,0.12,0.29-j*0.03,0.14);
  } else {
    part(head,ball,paint,0,0.55,-0.22,0.53,0.24,0.43);
    if (hat === 'cap') part(head,ball,cream,0,0.55,0.1,0.58,0.055,0.4);
  }
}

function makeLegOrArm(parent,skin,side,arm) {
  const start = arm ? new T.Vector3(side*0.39,1.48,-0.18) : new T.Vector3(side*0.36,0.97,-0.36);
  return {side,arm,start,a:part(parent,tube,skin,0,0,0),b:part(parent,tube,skin,0,0,0),elbow:part(parent,ball,skin,0,0,0),hand:part(parent,ball,skin,0,0,0)};
}

function poseLimb(limb,rig) {
  const {arm,side,start} = limb;
  const end = new T.Vector3();
  if (arm) {
    end.set(side*0.31,0.12,0); rig.steering.localToWorld(end); rig.body.worldToLocal(end);
  } else {end.set(0,0.15,-0.05);rig.pedals[side>0?1:0].localToWorld(end);rig.body.worldToLocal(end);}
  const reach = end.clone().sub(start), dist = reach.length(); reach.normalize();
  const pole = new T.Vector3(side,arm ? -0.4 : 0.7,-0.1);
  pole.addScaledVector(reach,-pole.dot(reach)).normalize();
  const len = arm ? 0.49 : 0.54;
  const knuckle = start.clone().lerp(end,0.5).addScaledVector(pole,Math.sqrt(Math.max(0,len*len-dist*dist/4)));
  const radius = arm ? 0.104 : 0.13;
  connect(limb.a,start,knuckle,radius); connect(limb.b,knuckle,end,radius*0.83);
  limb.elbow.position.copy(knuckle); limb.elbow.scale.setScalar(radius*1.1);
  limb.hand.position.copy(end); limb.hand.scale.set(radius*1.36,radius*0.84,radius*1.42);
}

export function kartPose(kart, alpha = 1) {
  const s = mix(kart.prevS,kart.s,alpha) - 1.48, lane = mix(kart.prevLane,kart.lane,alpha);
  const hook = kart.swing ?? (alpha<1 ? kart.prevSwing : null);
  if (!hook) return { ...sampleRoad(s,lane), lift:0, travel:0 };
  const pose = swingPose(s,hook), ahead = swingPose(s+0.1,hook);
  pose.angle = Math.atan2(ahead.x-pose.x,ahead.z-pose.z);
  return pose;
}

export function poseKart(rig,kart,alpha,time) {
  const pose = kartPose(kart,alpha), bob = Math.sin(time*31 + kart.id)*0.012;
  rig.root.position.set(pose.x,pose.y+0.018,pose.z);
  rig.root.rotation.y = pose.angle;
  rig.chassis.rotation.y = kart.slip*0.91 + (kart.spin > 0 ? Math.PI*2*(1-kart.spin/0.65) : 0);
  rig.body.position.y = bob;
  rig.body.rotation.z = clamp(kart.side*0.022,-0.16,0.16) - pose.lift*0.27 - pose.bank;
  rig.steering.rotation.z = kart.steer*0.7;
  rig.pedals[0].rotation.x=-0.32+(kart.braking??0)*0.42;
  rig.pedals[1].rotation.x=-0.32+(kart.throttle??0)*0.42;
  for (const {wheel,pivot,front} of rig.wheels) { wheel.rotation.x = kart.wheel; pivot.rotation.y = front ? -kart.steer*0.34 : 0; pivot.position.y=0.425-pose.lift*0.1; }
  const toLotus = Math.atan2(LOTUS.x-pose.x,LOTUS.z-pose.z);
  rig.head.rotation.y = kart.swing ? clamp(angleDelta(toLotus,pose.angle),-0.82,0.82) : -kart.steer*0.16;
  rig.body.updateWorldMatrix(true,true);
  for (const limb of rig.limbs) poseLimb(limb,rig);
  rig.lash.visible = rig.coil.visible = Boolean(kart.swing);
  if (kart.swing) {
    const a=rig.mouth.getWorldPosition(new T.Vector3()), b=new T.Vector3(LOTUS.x,LOTUS.height,LOTUS.z);
    const extension = clamp(Math.min(pose.travel*20,(1-pose.travel)*18),0,1);
    const radial=a.clone().sub(b);radial.y=0;radial.normalize();b.addScaledVector(radial,0.84);rig.coil.rotation.y=Math.atan2(radial.x,radial.z);
    b.lerpVectors(a,b,extension); connect(rig.lash,a,b,0.103); rig.coil.visible=extension>0.97;
  }
  rig.flame.visible = kart.boost > 0;
  rig.flame.scale.z = 0.99 + 0.055*Math.sin(time*48);
  const traces=kart.exhaust??[];
  rig.trail.visible=traces.length>1;
  if(rig.trail.visible){
    for(let i=0;i<traces.length;i++){
      const mark=traces[i],age=clamp((time*60-mark.tick)/26,0,1);
      const p=mark.swing?swingPose(mark.s-3.25,mark.swing):sampleRoad(mark.s-3.25,mark.lane);
      for(let j=0;j<4;j++){
        const side=j<2?-1:1,spread=side*(0.66+age*0.53)+(j%2?1:-1)*(0.11*(1-age)+0.025);
        rig.trailVertices.setXYZ(i*4+j,p.x+Math.cos(p.angle)*spread,p.y+0.15+(1-age)*0.41,p.z-Math.sin(p.angle)*spread);
      }
    }
    rig.trailVertices.needsUpdate=true;rig.trail.geometry.setDrawRange(0,(traces.length-1)*12);
  }
  for (const spark of rig.sparks) { spark.visible = kart.charge >= 0.45; spark.material = enamel(kart.charge >= 0.9 ? 0xffae22 : 0x6ad9ff); }
  rig.held.body.visible = kart.fly && time-kart.pickupTime>=0.3;
  rig.held.body.position.set(-1.25,1.34+Math.sin(time*7)*0.1,-0.38);
  rig.held.wings.forEach((w,i)=>{w.rotation.z=Math.sin(time*35)*(i?1:-1)*0.45;});
  rig.shadow.position.set(pose.x,kart.swing ? 0.033 : pose.y+0.012,pose.z);
  rig.shadow.rotation.y = pose.angle;
  return pose;
}
