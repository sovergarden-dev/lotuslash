import * as T from '../vendor/three.module.min.js';
import { clamp, LOTUS, sampleRoad } from './track.js';

export function followRaceCamera(camera) {
  const at = new T.Vector3(), eye = new T.Vector3(), desired = new T.Vector3(), focus = new T.Vector3();
  let initialized=false,arrival=0;
  return (race,kart,pose,dt) => {
    const dir = new T.Vector3(Math.sin(pose.angle),0,Math.cos(pose.angle));
    const right = new T.Vector3(-dir.z,0,dir.x);
    const base=new T.Vector3(pose.x,pose.y,pose.z);
    const grid = race.mode === 'grid' || race.mode === 'countdown' ? 1 : smooth(1-race.clock/2.5);
    const pull=kart.boost>0?1.05:0;
    desired.copy(base).addScaledVector(dir,-7.9-pull-grid*4.1).addScaledVector(right,grid*6.8);
    desired.y+=4.25+grid*8.7;
    if(race.mode==='grid'){
      arrival+=dt;const dolly=1-smooth(arrival/1.45);
      desired.addScaledVector(dir,-3.3*dolly);desired.y+=1.8*dolly;
    }
    const future=sampleRoad(kart.s+5.8,kart.lane*0.65);
    focus.set(future.x,future.y+1.03,future.z).addScaledVector(dir,-grid*4.4);
    let fov=50+grid*4;
    if(kart.swing){
      const phase=pose.travel,blend=smooth(phase/0.19)*smooth((1-phase)/0.22);
      const anchor=new T.Vector3(LOTUS.x,LOTUS.height,LOTUS.z);
      const radial=base.clone().sub(anchor);radial.y=0;radial.normalize();
      const across=new T.Vector3(radial.z,0,-radial.x);
      const sideEye=base.clone().addScaledVector(radial,0.85).addScaledVector(across,7.15);sideEye.y+=4.75;
      const frogRay=base.clone().add(new T.Vector3(0,1.15,0)).sub(sideEye).normalize();
      const pollenRay=anchor.clone().sub(sideEye).normalize();
      const bisector=frogRay.lerp(pollenRay,0.45).normalize();
      const sideTarget=sideEye.clone().addScaledVector(bisector,10);sideTarget.y-=0.43;
      desired.lerp(sideEye,blend);focus.lerp(sideTarget,blend);fov=T.MathUtils.lerp(fov,62,blend);
    }
    if(race.mode === 'finish') {
      let neighbor=null,nearest=10;
      for(const other of race.photo){const gap=Math.abs(other.s-kart.s);if(other.id!==kart.id&&gap<nearest){neighbor=other;nearest=gap;}}
      const center=base.clone();let span=0,midLane=kart.lane;
      if(neighbor){
        const near=sampleRoad(neighbor.s-1.48,neighbor.lane),point=new T.Vector3(near.x,near.y,near.z);
        span=base.distanceTo(point);center.lerp(point,0.43);midLane=T.MathUtils.lerp(kart.lane,neighbor.lane,0.43);
      }
      const viewingSide=midLane>1 ? -1 : 1;
      desired.copy(center).addScaledVector(right,viewingSide*(8.2+0.32*span)).addScaledVector(dir,5.6+0.19*span);desired.y+=2.55;
      focus.copy(center).addScaledVector(dir,0.45);focus.y+=1.02;
      fov=55;
      camera.setViewOffset(1280,800,219,0,1280,800);
    } else camera.clearViewOffset();
    const blend=initialized && race.mode!=='finish' ? 1-Math.exp(-dt*(kart.swing?24:9)) : 1;
    eye.lerp(desired,blend);at.lerp(focus,blend);initialized=true;
    camera.position.copy(eye);camera.lookAt(at);camera.fov=fov;camera.updateProjectionMatrix();
  };
}

function smooth(t){const u=clamp(t,0,1);return u*u*(3-2*u);}
