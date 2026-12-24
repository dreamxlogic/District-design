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
