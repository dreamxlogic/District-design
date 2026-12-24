// Explicit gesture ownership: the scene dispatches pointers either to a selected
// item or to this camera rig. No competing listeners or inertia can move both.
import * as THREE from 'three';
import { ROOM } from './mounts.js';

const clamp=THREE.MathUtils.clamp;
export function cameraZoom(camera,factor,mode){
 const [min,max]=mode==='walk'?[.78,4.6]:[.65,6];
 camera.zoom=clamp(camera.zoom*factor,min,max);camera.updateProjectionMatrix();return camera.zoom;
}
export class CameraRig {
 constructor(camera,mode,height,onChange){
  this.camera=camera;this.mode=mode;this.height=height;this.onChange=onChange;
  this.target=new THREE.Vector3(mode==='walk'?-.02:0,mode==='walk'?.93:.10,mode==='walk'?-1.32:0);
  this.enabled=true;this.minZoom=.65;this.maxZoom=mode==='walk'?4.6:6;
 }
 update(){this.bound();this.camera.lookAt(this.target);this.camera.updateMatrixWorld(true);this.onChange?.()}
 dispose(){}
 bound(){
  const cam=this.camera;
  this.target.x=clamp(this.target.x,-ROOM.w/2+.25,ROOM.w/2-.25);
  this.target.z=clamp(this.target.z,-ROOM.d/2+.25,ROOM.d/2-.25);
  if(this.mode==='walk'){
   this.target.y=clamp(this.target.y,.18,ROOM.h-.20);
   cam.position.x=clamp(cam.position.x,-ROOM.w/2+.24,ROOM.w/2-.24);
   cam.position.z=clamp(cam.position.z,-ROOM.d/2+.24,ROOM.d/2-.24);
   cam.position.y=clamp(cam.position.y,.5,ROOM.h-.38);
   if(cam.position.distanceTo(this.target)<.25){
    const d=cam.position.clone().sub(this.target);
    if(d.length()<.001)d.set(0,0,.3);
    cam.position.copy(this.target).add(d.setLength(.30));
   }
  }else{
   this.target.y=this.mode==='overhead'?0:clamp(this.target.y,0,ROOM.h*.75);
  }
 }
 orbit(dx,dy){
  if(!this.enabled)return;
  if(this.mode==='overhead'){this.pan(dx,dy);return}
  const cam=this.camera,offset=cam.position.clone().sub(this.target),s=new THREE.Spherical().setFromVector3(offset);
  const rate=(this.mode==='walk'?.0030:.0042)/Math.sqrt(Math.max(.8,cam.zoom));
  s.theta-=dx*rate;s.phi=clamp(s.phi+dy*rate,this.mode==='walk'?.68:.30,this.mode==='walk'?1.89:1.35);
  cam.position.copy(this.target).add(new THREE.Vector3().setFromSpherical(s));this.update()
 }
 pan(dx,dy){
  if(!this.enabled)return;
  const cam=this.camera;
  let scale=cam.isOrthographicCamera?(cam.top-cam.bottom)/cam.zoom/Math.max(1,this.height()):.005/Math.max(.8,cam.zoom);
  const right=new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld,0),up=new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld,1);
  if(this.mode==='walk'){right.y=0;up.set(-right.z,0,right.x)}
  const delta=right.multiplyScalar(-dx*scale).add(up.multiplyScalar(dy*scale));
  cam.position.add(delta);this.target.add(delta);this.update();
 }
 zoom(factor){if(!this.enabled)return;cameraZoom(this.camera,factor,this.mode);this.update()}
 focus(box){
  if(box.isEmpty())return;
  const cam=this.camera,c=box.getCenter(new THREE.Vector3()),dim=box.getSize(new THREE.Vector3());
  const radius=Math.max(.15,dim.length()/2);
  this.target.copy(c);
  if(this.mode==='walk'){
   // Keep viewpoint inside the room, while optical zoom enables fabric inspection.
   let offset=cam.position.clone().sub(c);if(offset.length()<.28)offset.set(0,.18,1);
   const distance=clamp(radius*2.35,1.05,4.8);
   cam.position.copy(c).add(offset.setLength(distance));cam.position.y=Math.max(c.y+.23,cam.position.y,.65);
   cam.zoom=clamp(cam.position.distanceTo(c)/(radius*2.05),1.0,4.6);
  }else{
   const offset=cam.position.clone().sub(c); if(this.mode==='overhead')cam.position.set(c.x,14,c.z+.001);
   else cam.position.copy(c).add(offset.setLength(12));
   cam.zoom=clamp((cam.top-cam.bottom)/(Math.max(dim.x,dim.y,dim.z)*2),.9,6);
  }
  cam.updateProjectionMatrix();this.update();
 }
}

// Keep the screen offset from the grabbed point to the floor anchor.
// Crossing the horizon should reach the far wall, never reverse the ray.
export function floorPointer(ray,camera,ndc,offset){
 ray.setFromCamera(ndc.clone().add(offset),camera);
 const p=ray.ray.origin.clone(),v=ray.ray.direction;
 const t=Math.min(40,Math.max(0,p.y/Math.max(.001,-v.y)));
 return p.addScaledVector(v,t);
}
