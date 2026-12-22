import * as T from '../vendor/three.module.min.js';
import { GATES, HALF_WIDTH, HAIRPIN_IN, HAIRPIN_OUT, insideHookWindow, LENGTH, LOTUS, sampleRoad } from './track.js';
import { ball, bar, batchFixedParts, box, enamel, fireflyModel, joint, labelTexture, part, puck, ring, tube } from './models.js';

export function buildPond(scene, race) {
  scene.background = new T.Color(0xaedbd4);
  scene.fog = new T.FogExp2(0xb1dad0,0.0073);
  const sun = new T.DirectionalLight(0xffdeb0,2.65);
  sun.position.set(-35,72,-23); sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-80,right:80,top:91,bottom:-91,near:1,far:190});
  sun.shadow.mapSize.set(2048,2048); sun.shadow.normalBias=0.035; sun.shadow.bias=-0.00028;
  scene.add(sun,new T.HemisphereLight(0xe2f8ff,0x83a39d,1.83));
  const staticParts=joint(scene), cream=enamel(0xffe5ab), dark=enamel(0x303c45), amber=enamel(0xe7a34b);
  const waterMat = new T.MeshStandardMaterial({color:0x126e79,roughness:0.44,metalness:0.18});
  const water=part(scene,new T.PlaneGeometry(1900,1900),waterMat,0,-0.08,0); water.rotation.x=-Math.PI/2; water.castShadow=false;
  roadRibbon(scene,-HALF_WIDTH,HALF_WIDTH,-0.14, (s,i)=>new T.Color(s<28||s>LENGTH-25 ? (i%2?0xc68645:0xc98e51) : s<HAIRPIN_IN-17 ? 0x679772 : s<HAIRPIN_OUT+4 ? 0x71868a : 0x839a8d));
  roadRibbon(scene,-HALF_WIDTH,HALF_WIDTH,0,(s,i)=>new T.Color(s<28||s>LENGTH-25 ? (i%2 ? 0xd79e60 : 0xe0ab6b) : s<HAIRPIN_IN-17 ? (i%9===0?0x87ad84:0x97b995) : s<HAIRPIN_OUT+4 ? (i%2 ? 0x91a29a:0x96a59c) : (i%12===0?0x9eaba0:0xa5afa0)));
  for(const side of [-1,1]){
    roadRibbon(scene,side*(HALF_WIDTH-0.46),side*HALF_WIDTH,0.036,(s)=>new T.Color(Math.floor(s/2.3)%2?0xffe6b5:0x35454b));
    for(let d=0;d<LENGTH;d+=5.2){
      const a=sampleRoad(d,side*(HALF_WIDTH+0.12));
      part(staticParts,tube,dark,a.x,a.y*0.46,a.z,0.17,a.y+0.4,0.17);
      if(d<28||d>LENGTH-25){
        const b=sampleRoad(d+5.2,side*(HALF_WIDTH+0.12));
        bar(staticParts,amber,[a.x,a.y+0.59,a.z],[b.x,b.y+0.59,b.z],0.115);
        part(staticParts,tube,amber,a.x,a.y+0.41,a.z,0.18,0.95,0.18);
        part(staticParts,ball,cream,a.x,a.y+0.82,a.z,0.2,0.13,0.2);
      }
    }
  }
  const tile=(s,lane,w,h,mat,dy=0.03)=>{const p=sampleRoad(s,lane);const m=part(staticParts,box,mat,p.x,p.y+dy,p.z,w,0.035,h);m.rotation.y=p.angle;return m;};
  for(let row=0;row<2;row++)for(let i=0;i<18;i++) tile(row*0.68-0.34,(i-8.5)*0.69,0.694,0.69,(row+i)%2?dark:cream,0.055);
  for(const s of [-4.48,-10.18]) for(const lane of [-3.65,0,3.65]){
    for(const sign of [-1,1])tile(s,lane+sign*1.4,0.14,3.7,cream);
    tile(s-1.78,lane,2.88,0.15,cream);
  }
  for (const edge of [-1,1]) {
    const s=sampleRoad(0,edge*7.22);
    part(staticParts,tube,amber,s.x,3.2,s.z,0.32,6.6,0.32);
    part(staticParts,ball,cream,s.x,6.52,s.z,0.4,0.28,0.4);
    for(let j=0;j<4;j++)part(staticParts,tube,dark,s.x,2.1+j*1.08,s.z,0.337,0.14,0.337);
  }
  const gantry=sampleRoad(0);
  for(let n=0;n<22;n++)for(let r=0;r<2;r++){
    const x=(n-10.5)*0.66;
    const droop=0.63*(1-(x/7.3)**2);
    part(staticParts,box,(n+r)%2?dark:cream,gantry.x+x,6.28+0.33*r-droop,gantry.z,0.666,0.344,0.12);
  }
  part(staticParts,box,dark,gantry.x,5.52,gantry.z-0.12,2.32,0.61,0.35);
  const signals=[-1,0,1].map(i=>part(scene,ball,dark,gantry.x+i*0.69,5.52,gantry.z-0.32,0.234,0.234,0.102));
  for(const [s,word,sign] of [[33,'S',1],[GATES[1]-8,'↶',1],[HAIRPIN_IN+24,'‹‹',1],[HAIRPIN_OUT+33,'››',-1],[LENGTH-34,'FIN',1]]){
    const p=sampleRoad(s,sign*8.2); const pole=part(staticParts,tube,dark,p.x,p.y+0.6,p.z,0.12,2.18,0.12);
    const board=part(staticParts,new T.PlaneGeometry(3.8,1.63),labelTexture(word,'#184749','#ffe5a5'),pole.position.x,p.y+1.97,p.z);
    board.rotation.y=p.angle+Math.PI;
  }
  const random=seedRandom(37201);
  const leafGeo=makePad(), greens=[0x318969,0x478b58,0x629e66,0x287963].map(c=>enamel(c));
  for(let i=0;i<6;i++){
    const bed=sampleRoad(33+i*9.1,(i%2?1:-1)*1.3);
    putPad(staticParts,leafGeo,greens[i%4],bed.x,bed.z,8.35,bed.angle+i*0.8,0.59);
  }
  const samples=Array.from({length:200},(_,i)=>sampleRoad(LENGTH*i/200));
  for(let i=0;i<420;i++){
    const x=random()*210-102,z=random()*224-111;
    if(samples.some(p=>(p.x-x)**2+(p.z-z)**2<95)||Math.hypot(x-LOTUS.x,z-LOTUS.z)<20)continue;
    const size=1.6+random()*4.7, rot=random()*Math.PI*2;
    putPad(staticParts,leafGeo,greens[i%4],x,z,size,rot);
    if(i%11===0) lotusFlower(staticParts,x,z,0.34,size*0.31,false);
    if(i%4===0) for(let j=0;j<4;j++){
      const xx=x+(random()-0.5)*size, zz=z+(random()-0.5)*size,h=1.1+random()*2.8;
      bar(staticParts,greens[0],[xx,0,zz],[xx+0.18,h,zz],0.052);
      part(staticParts,ball,enamel(0x955e3c),xx+0.18,h,zz,0.14,0.48,0.14);
    }
  }
  putPad(staticParts,leafGeo,greens[1],0,LOTUS.z,4.8,-0.5);
  bar(staticParts,enamel(0x578557),[0,0,LOTUS.z],[0,7.9,LOTUS.z],0.38);
  lotusFlower(staticParts,0,LOTUS.z,6.18,1.64,true);
  const halo=part(scene,ring,new T.MeshBasicMaterial({color:0xffdc56}),0,LOTUS.height+0.22,LOTUS.z,1.18,1.18,0.62); halo.rotation.x=Math.PI/2;halo.castShadow=false;
  const rippleMaterial = new T.MeshBasicMaterial({color:0x8aced0,transparent:true,opacity:0.48,depthWrite:false});
  const ripples=[];
  const rippleShape=new T.TorusGeometry(1,0.015,4,46,Math.PI*1.57);
  for(let i=0;i<72;i++){
    const x=random()*180-90,z=random()*180-90;
    const ripple=part(scene,rippleShape,rippleMaterial,x,-0.045,z); ripple.rotation.x=-Math.PI/2;ripple.rotation.z=random()*6.28;ripple.castShadow=false;ripples.push(ripple);
  }
  const farGreen=[0x68aaa0,0x55978e,0x74afa3].map(c=>enamel(c,1));
  for(let n=0;n<65;n++){
    const a=n*2.4,r=142+random()*55;
    part(staticParts,ball,farGreen[n%3],r*Math.cos(a),-3,r*Math.sin(a),13+random()*10,5+random()*16,10+random()*10);
  }
  batchFixedParts(staticParts);
  const flies=race.flies.map(f=>{const fly=fireflyModel(scene),p=sampleRoad(f.s,f.lane);fly.body.position.set(p.x,p.y+1.22,p.z);return fly;});
  const shots=Array.from({length:6},()=>{const g=joint(scene);part(g,ball,enamel(0xff8326),0,0,0,0.29,0.29,0.45);part(g,ball,enamel(0xffca50),0,0,-0.71,0.13,0.14,0.86);return g;});
  return {halo,flies,ripples,shots,signals};
}

function roadRibbon(scene,left,right,height,colorAt) {
  const positions=[],colors=[],indices=[];
  const count=Math.ceil(LENGTH/0.8);
  for(let i=0;i<count;i++){
    const s=LENGTH*i/count,next=LENGTH*(i+1)/count,color=colorAt(s,i);
    for(const [d,lane] of [[s,left],[s,right],[next,right],[next,left]]){
      const p=sampleRoad(d,lane); positions.push(p.x,p.y+height,p.z);colors.push(color.r,color.g,color.b);
    }
    const k=4*i;indices.push(k,k+1,k+2,k,k+2,k+3);
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals();
  const m=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:0.82,side:T.DoubleSide}));m.receiveShadow=true;scene.add(m);
}

function seedRandom(seed) {return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}

function makePad(){
  const shape=new T.Shape();shape.moveTo(0,0);
  for(let i=0;i<=36;i++){const t=0.17+i/36*(Math.PI*2-0.4);shape.lineTo(Math.cos(t),Math.sin(t));}
  shape.closePath();const geo=new T.ExtrudeGeometry(shape,{depth:0.045,bevelEnabled:false});geo.rotateX(-Math.PI/2);return geo;
}

function putPad(g,geo,mat,x,z,size,rot,baseY=0.035){
  const p=part(g,geo,mat,x,baseY,z,size,size,size*0.83);p.rotation.y=rot;
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3+0.38,dx=Math.cos(a)*size*0.75,dz=-Math.sin(a)*size*0.64;
    bar(g,enamel(0x77a670),[x,baseY+0.028+size*0.045,z],[x+dx*Math.cos(rot)+dz*Math.sin(rot),baseY+0.028+size*0.045,z-dx*Math.sin(rot)+dz*Math.cos(rot)],size*0.008);
  }
}

function lotusFlower(g,x,z,y,scale,big){
  const pale=enamel(0xffe8d4),white=enamel(0xfff2e1),gold=enamel(0xf7b62b);
  for(let layer=0;layer<2;layer++)for(let i=0;i<11;i++){
    const a=(i+layer*0.5)*Math.PI*2/11, radial=(layer?0.7:1.18)*scale;
    const p=part(g,ball,layer?white:pale,x+Math.sin(a)*radial,y+scale*(layer?0.8:0.46),z+Math.cos(a)*radial,scale*0.52,scale*0.23,scale*(layer?1:1.31));
    p.rotation.order='YXZ';p.rotation.y=a;p.rotation.x=-(layer?0.62:0.34);
  }
  const top=big?LOTUS.height:y+scale*1.36;
  part(g,tube,enamel(0xd29937),x,(y+top)/2,z,scale*0.39,top-y,scale*0.39);
  part(g,ball,gold,x,top,z,scale*0.52,scale*0.3,scale*0.52);
  for(let i=0;i<7;i++){const a=i*2.4;part(g,ball,enamel(0xffdf65),x+Math.sin(a)*scale*0.29,top+scale*0.24,z+Math.cos(a)*scale*0.29,scale*0.09,scale*0.076,scale*0.09);}
}

export function animatePond(world,race,time){
  world.signals.forEach((lamp,i)=>{const red=race.mode==='countdown'&&race.countdown<=180-i*60;const green=race.mode==='race'&&race.clock<2;lamp.material=enamel(green?0x40ed77:red?0xef442e:0x435353);});
  world.flies.forEach((f,i)=>{
    const item=race.flies[i],p=sampleRoad(item.s,item.lane);
    const caught=race.racers.find(k=>k.fly && k.pickupIndex===item.index && race.clock-k.pickupTime<0.3);
    f.body.visible=item.next<=race.clock || Boolean(caught);
    f.body.position.set(p.x,p.y+1.28+Math.sin(time*4.4+i)*0.16,p.z);
    f.body.rotation.y=p.angle+Math.sin(time*2+i)*0.37;f.body.scale.setScalar(1.06);
    if(caught){const q=sampleRoad(caught.s-1.14,caught.lane+1.25),phase=Math.min(1,(race.clock-caught.pickupTime)/0.3);f.body.position.lerp(new T.Vector3(q.x,q.y+1.4,q.z),phase);f.body.position.y+=Math.sin(phase*Math.PI)*0.65;}
    f.wings.forEach((w,j)=>{w.rotation.z=(j?1:-1)*Math.sin(time*34+i)*0.58;});
  });
  world.ripples.forEach((r,i)=>{const scale=1.3+(time*0.42+i*0.66)%3.3;r.scale.set(scale,scale*0.7,1);});
  world.halo.visible=race.player.fly && insideHookWindow(race.player.s,race.player.lane);world.halo.scale.setScalar(1.31+Math.sin(time*5)*0.11);
  world.shots.forEach((g,i)=>{const shot=race.shots[i];g.visible=Boolean(shot);if(shot){const p=sampleRoad(shot.s,shot.lane);g.position.set(p.x,p.y+1.24,p.z);g.rotation.y=p.angle;}});
}
