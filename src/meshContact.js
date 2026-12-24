import * as THREE from 'three';
import { acceleratedRaycast, computeBoundsTree } from 'three-mesh-bvh';
import { BY_ID } from './assets.js';
import { renderY } from './mounts.js';

// Complex model picking uses a bounding-volume hierarchy rather than testing
// every triangle for each touch or surface-contact query.
export function accelerateModel(root){
 root.traverse(o=>{
  if(!o.isMesh||o.isInstancedMesh)return;
  const g=o.geometry;
  if((g.attributes.position?.count||0)>2500){
   if(!g.boundsTree)computeBoundsTree.call(g,{maxLeafSize:12});
   o.raycast=acceleratedRaycast;
  }
 });
}
const ray=new THREE.Raycaster();
ray.firstHitOnly=true;
const down=new THREE.Vector3(0,-1,0);
// Find the real, visible top of the support near the authored contact height.
// This is deliberately local so a pillow never snaps to the backrest/armrest.
export function meshContactY(item,items,objects){
 const base=renderY(item,items);
 if(!item.supportId)return base;
 const parent=objects.get(item.supportId);
 if(!parent)return base;
 const asset=BY_ID[item.asset];
 const pillow=asset.type==='pillow',span=pillow?.075:.04;
 parent.updateWorldMatrix(true,true);
 const cos=Math.cos(item.rotation||0),sin=Math.sin(item.rotation||0);
 const offsets=pillow?[[0,0],[-asset.w*.31,0],[asset.w*.31,0],[0,-asset.d*.18],[0,asset.d*.18]]:[[0,0]];
 let highest=-Infinity;
 for(const [u,v] of offsets){
  ray.set(new THREE.Vector3(item.x+u*cos+v*sin,base+span+.012,item.z-u*sin+v*cos),down);
  ray.near=0;ray.far=span*2+.024;
  for(const hit of ray.intersectObject(parent,true)){
   if(Math.abs(hit.point.y-base)>span)continue;
   highest=Math.max(highest,hit.point.y);break;
  }
 }
 return Number.isFinite(highest)?highest-(pillow?.003:0):base;
}

// Compress the lower fabric against the local seat contour. Work in room
// coordinates so the same profile works with rotated, scaled glTF meshes.
// Keep rest geometry immutable, including when two pillows share a template.
const cushionMeshes=new WeakMap();
export function settlePillow(item,items,objects){
 const root=objects.get(item.id),parent=objects.get(item.supportId);
 if(!root?.userData.hero||item.asset!=='scatter')return;
 const key=parent?[parent.uuid,item.supportU,item.supportV,item.supportAngle].join(':'):'free';
 if(root.userData.cushionPose===key)return;
 root.userData.cushionPose=key;
 if(!parent&&!cushionMeshes.has(root))return;
 const a=BY_ID[item.asset],base=renderY(item,items);
 const c=Math.cos(item.rotation||0),s=Math.sin(item.rotation||0);
 root.updateWorldMatrix(true,true);
 const profile=[];
 if(parent){
  parent.updateWorldMatrix(true,true);
  for(let i=0;i<9;i++){
   const u=(i/8-.5)*a.w*.92;
   ray.set(new THREE.Vector3(item.x+c*u,base+.09,item.z-s*u),down);
   ray.near=0;ray.far=.18;
   const hit=ray.intersectObject(parent,true)[0];
   profile.push(THREE.MathUtils.clamp((hit?.point.y??root.position.y)-root.position.y-.004,-.048,.035));
  }
 }
 if(!cushionMeshes.has(root)){
  const parts=[];
  root.traverse(mesh=>{
   if(!mesh.isMesh)return;
   const rest=mesh.geometry;mesh.geometry=rest.clone();
   parts.push({mesh,rest});
  });
  cushionMeshes.set(root,parts);
 }
 const point=new THREE.Vector3();
 for(const {mesh,rest} of cushionMeshes.get(root)){
  const geometry=mesh.geometry,attr=geometry.attributes.position;
  const inverse=mesh.matrixWorld.clone().invert();
  for(let j=0;j<attr.count;j++){
   point.fromBufferAttribute(rest.attributes.position,j);
   if(parent){
    point.applyMatrix4(mesh.matrixWorld);
    const u=(point.x-item.x)*c-(point.z-item.z)*s;
    const t=THREE.MathUtils.clamp((u/(a.w*.92)+.5)*8,0,7.99999),i=Math.floor(t);
    const h=point.y-root.position.y;
    const delta=THREE.MathUtils.lerp(profile[i],profile[i+1],t-i);
    point.y+=(delta-.012*Math.sin(Math.PI*Math.min(1,h/.2)))*(1-THREE.MathUtils.smoothstep(h,0,.20));
    point.applyMatrix4(inverse);
   }
   attr.setXYZ(j,point.x,point.y,point.z);
  }
  attr.needsUpdate=true;
  if(parent)geometry.computeVertexNormals();
  else if(rest.attributes.normal)geometry.attributes.normal.copy(rest.attributes.normal).needsUpdate=true;
  geometry.computeBoundingBox();geometry.computeBoundingSphere();
  if(geometry.boundsTree)geometry.boundsTree.refit();else accelerateModel(mesh);
 }
}
