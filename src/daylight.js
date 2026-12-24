import {Vector3} from 'three';
import {ROOM} from './mounts.js';
import {BY_ID} from './assets.js';

// Project the glazed rectangle along the sun direction, then clip the patch to
// the floor. Its area, orientation and centre drive a diffuse bounce light.
export function floorPatch(window,sun){
 const a=BY_ID[window.asset],angle=window.rotation||0;
 const c=Math.cos(angle),s=Math.sin(angle);
 if(sun.y<=0||s*sun.x+c*sun.z>=0)return null;
 const half=(a.w-.13)/2;
 let poly=[[-half,.065],[half,.065],[half,a.h-.065],[-half,a.h-.065]].map(([u,h])=>{
   const k=(window.y+h)/sun.y;
   return [window.x+c*u-k*sun.x,window.z-s*u-k*sun.z];
 });
 for(const [axis,limit] of [[0,ROOM.w/2],[1,ROOM.d/2]])for(const sign of [-1,1]){
  const clipped=[];
  for(let i=0;i<poly.length;i++){
   const p=poly[i],q=poly[(i+1)%poly.length],d=limit-sign*p[axis],e=limit-sign*q[axis];
   if(d>=0)clipped.push(p);
   if((d<0)!==(e<0))clipped.push(p.map((v,j)=>v+(q[j]-v)*d/(d-e)));
  }
  poly=clipped;
 }
 let area=0,x=0,z=0;
 for(let i=0;i<poly.length;i++){
  const p=poly[i],q=poly[(i+1)%poly.length],cross=p[0]*q[1]-p[1]*q[0];
  area+=cross;x+=(p[0]+q[0])*cross;z+=(p[1]+q[1])*cross;
 }
 if(Math.abs(area)<.06)return null;
 return {area:Math.abs(area)/2,center:new Vector3(x/(3*area),.043,z/(3*area))};
}
export function updateBounce(light,windows,sun,f,finish){
 let area=0;light.position.set(0,0,0);
 for(const w of windows){
  const patch=floorPatch(w,sun);if(!patch)continue;
  area+=patch.area;light.position.addScaledVector(patch.center,patch.area);
 }
 if(!area){light.intensity=0;return}
 light.position.divideScalar(area);
 light.width=Math.min(4.6,Math.sqrt(area)*.86);
 light.height=Math.min(5.4,area/light.width);
 light.rotation.set(Math.PI/2,0,0);
 light.color.copy(finish).lerp({r:1,g:.87,b:.73},.58);
 light.intensity=f*1.28*Math.min(1,area/3);
}

// Vectors point toward the sun. The low west light reaches the sofa through
// the side window while midday keeps the bright patch near the sill.
export const SUNLIGHT={
 morning:{position:[-3.1,6.2,-14],color:'#ffe5cb',sky:'#e0efff',power:4.7},
 noon:{position:[6,12,-9],color:'#fff6eb',sky:'#d9ecff',power:5.6},
 afternoon:{position:[10.9,5.55,-9.5],color:'#ffe7ce',sky:'#e4efff',power:5.1},
 golden:{position:[13,4.65,-4.3],color:'#ffcc91',sky:'#e5eaff',power:5.45}
};
export const sunKey=k=>Object.hasOwn(SUNLIGHT,k)?k:'afternoon';
