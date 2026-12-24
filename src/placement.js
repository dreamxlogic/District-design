// Shared placement rules used by dragging, keyboard controls, rotation and spawning.
// The horizontal footprint comes from the rendered model, not the catalog's nominal size.
import * as THREE from 'three';
import { BY_ID, makeAsset } from './assets.js';
import { HERO_IDS } from './heroModels.js';

import { ROOM, GRID, isWallMount, isOpening, wallMountError, isSurfaceAsset, followSurface } from './mounts.js';
export { ROOM, GRID };
export const ROTATION_STEP=Math.PI/12;
const INNER={minX:-ROOM.w/2+.12,maxX:ROOM.w/2-.08,minZ:-ROOM.d/2+.075,maxZ:ROOM.d/2-.02};
const EPS=.00001, cache=new Map();
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const roundGrid=v=>Math.round(v/GRID)*GRID;
export function localBounds(asset){
  if(!asset)return null;
  if(cache.has(asset.id))return cache.get(asset.id);
  // Plants may extend their foliage beyond the wall; the pot must remain inside.
  let bounds;
  if(['selene','rowan','pebble'].includes(asset.id))bounds={minX:-asset.w/2,maxX:asset.w/2,minY:0,maxY:asset.h,minZ:-asset.d/2,maxZ:asset.d/2};
  else if(asset.category==='Plants')bounds={minX:-.23,maxX:.23,minZ:-.23,maxZ:.23,minY:0,maxY:.46};
  else{
    const model=makeAsset(asset);
    const b=new THREE.Box3().setFromObject(model,true);
    bounds={minX:b.min.x,maxX:b.max.x,minZ:b.min.z,maxZ:b.max.z,minY:b.min.y,maxY:b.max.y};
    // The detailed mesh is normalized to the catalog envelope. Keep the
    // union of both silhouettes so async mesh swaps cannot introduce clipping.
    if(HERO_IDS.has(asset.id)){
      bounds.minX=Math.min(bounds.minX,-asset.w/2);bounds.maxX=Math.max(bounds.maxX,asset.w/2);
      bounds.minZ=Math.min(bounds.minZ,-asset.d/2);bounds.maxZ=Math.max(bounds.maxZ,asset.d/2);
      bounds.minY=Math.min(bounds.minY,0);bounds.maxY=Math.max(bounds.maxY,asset.h);
    }
  }
  cache.set(asset.id,bounds);
  return bounds;
}
export function footprint(item){
  let b=localBounds(BY_ID[item.asset]);if(!b)return null;
  if(item.wall&&BY_ID[item.asset]?.type==='door')b={...b,maxZ:Math.max(b.maxZ,.80)};
  const angle=item.rotation||0,c=Math.cos(angle),s=Math.sin(angle);
  const lx=(b.minX+b.maxX)/2,lz=(b.minZ+b.maxZ)/2;
  const hx=(b.maxX-b.minX)/2,hz=(b.maxZ-b.minZ)/2;
  return {x:item.x+c*lx+s*lz,z:item.z-s*lx+c*lz,hx,hz,
    minY:(item.y||0)+b.minY,maxY:(item.y||0)+b.maxY,
    u:[c,-s],v:[s,c],ex:Math.abs(c)*hx+Math.abs(s)*hz,ez:Math.abs(s)*hx+Math.abs(c)*hz};
}
export function limits(item){
  const f=footprint(item);if(!f)return INNER;
  return {minX:INNER.minX+f.ex-(f.x-item.x),maxX:INNER.maxX-f.ex-(f.x-item.x),
    minZ:INNER.minZ+f.ez-(f.z-item.z),maxZ:INNER.maxZ-f.ez-(f.z-item.z)};
}
function fitAxis(v,min,max,snap){
  if(!snap)return clamp(v,min,max);
  const lo=Math.ceil((min-EPS)/GRID)*GRID,hi=Math.floor((max+EPS)/GRID)*GRID;
  return lo<=hi?clamp(roundGrid(v),lo,hi):clamp(v,min,max);
}
export function fitRoom(item,snap=false){
  const l=limits(item);
  return {...item,x:fitAxis(item.x,l.minX,l.maxX,snap),z:fitAxis(item.z,l.minZ,l.maxZ,snap)};
}
export function insideRoom(item){
  const l=limits(item);
  return item.x>=l.minX-EPS&&item.x<=l.maxX+EPS&&item.z>=l.minZ-EPS&&item.z<=l.maxZ+EPS;
}
const architecture=a=>a&&a.mode==='Build'&&a.type!=='window';
const isRug=a=>a?.type==='rug';
const solid=a=>a&&!isRug(a)&&!isOpening(a)&&a.type!=='curtain';
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
function intersects(a,b,tolerance){
  if(a.maxY<=b.minY+EPS||b.maxY<=a.minY+EPS)return false;
  const delta=[b.x-a.x,b.z-a.z];
  for(const axis of [a.u,a.v,b.u,b.v]){
    const ra=a.hx*Math.abs(dot(a.u,axis))+a.hz*Math.abs(dot(a.v,axis));
    const rb=b.hx*Math.abs(dot(b.u,axis))+b.hz*Math.abs(dot(b.v,axis));
    if(Math.abs(dot(delta,axis))>=ra+rb-tolerance-EPS)return false;
  }
  return true;
}
export function obstruction(item,items,allowOverlap=false){
  if(item.wall&&isWallMount(BY_ID[item.asset])){const error=wallMountError(item,items);if(error)return error;}else if(!insideRoom(item))return 'wall';
  const asset=BY_ID[item.asset],a=footprint(item);
  if(!a)return null;
  for(const other of items){
    if(other.id===item.id)continue;
    const bAsset=BY_ID[other.asset];
    if(item.wall&&other.wall)continue;
    const wall=architecture(asset)||architecture(bAsset);
    // Explicitly anchored objects may meet their parent's top; their real
    // meshes are seated on that surface. All other solid objects stay separate.
    if(item.supportId===other.id||other.supportId===item.id)continue;
    // Rugs are the one intentional floor layer; foliage uses a pot-sized collider.
    const rugs=isRug(asset)&&isRug(bAsset);
    if(rugs&&allowOverlap)continue;
    if(!wall&&!rugs&&(isRug(asset)||isRug(bAsset)))continue;
    if(!wall&&!rugs&&(!solid(asset)||!solid(bAsset)))continue;
    const b=footprint(other);
    if(b&&intersects(a,b,wall?0:.008))return wall?'wall':'occupied';
  }
  return null;
}
// Move in small increments so a large pointer jump cannot tunnel through a partition.
// A blocked diagonal can still slide smoothly along the free axis.
export function movePlacement(item,x,z,items,snap,allowOverlap){
  const target=fitRoom({...item,x,z},snap);
  const steps=Math.max(1,Math.ceil(Math.hypot(target.x-item.x,target.z-item.z)/.065));
  let last=item;
  const valid=p=>{if(obstruction(p,items,allowOverlap))return false;const children=items.filter(q=>q.supportId===p.id);const others=items.filter(q=>q.id!==p.id&&q.supportId!==p.id);return children.every(q=>!obstruction(followSurface(q,p),others,allowOverlap))};
  const travel=(a,b)=>{
    const n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.045));
    for(let k=1;k<=n;k++){const t=k/n;if(!valid({...b,x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t}))return false;}
    return true;
  };
  // Existing legacy overlaps may be moved out, but cannot introduce another overlap.
  const recovering=!!obstruction(item,items,allowOverlap);
  for(let k=1;k<=steps;k++){
    const t=k/steps,p=fitRoom({...item,x:item.x+(target.x-item.x)*t,z:item.z+(target.z-item.z)*t},snap);
    if(p.x===last.x&&p.z===last.z)continue;
    if(valid(p)&&(recovering&&last===item||travel(last,p))){last=p;continue;}
    const axes=[fitRoom({...p,z:last.z},snap),fitRoom({...p,x:last.x},snap)];
    for(const q of axes){if((q.x!==last.x||q.z!==last.z)&&valid(q)&&(recovering&&last===item||travel(last,q))){last=q;break;}}
  }
  return last;
}

// Continuous separating-axis test for a fixed orientation moving along a
// segment. Test partitions even when no pointer event lands inside one.
function crosses(a,b,dx,dz){
 if(a.maxY<=b.minY+EPS||b.maxY<=a.minY+EPS)return false;
 let enter=0,exit=1;
 for(const axis of [a.u,a.v,b.u,b.v]){
  const radius=a.hx*Math.abs(dot(a.u,axis))+a.hz*Math.abs(dot(a.v,axis))
   +b.hx*Math.abs(dot(b.u,axis))+b.hz*Math.abs(dot(b.v,axis))-EPS;
  const start=(a.x-b.x)*axis[0]+(a.z-b.z)*axis[1],rate=dx*axis[0]+dz*axis[1];
  if(Math.abs(rate)<1e-9){if(Math.abs(start)>=radius)return false;continue}
  const l=(-radius-start)/rate,r=(radius-start)/rate;
  enter=Math.max(enter,Math.min(l,r));exit=Math.min(exit,Math.max(l,r));
  if(enter>=exit)return false;
 }
 return true;
}

// A pointer carries loose furniture over other pieces. Keyboard nudges and
// structural edits keep the original sliding behaviour.
export function dragPlacement(item,x,z,items,snap,allowOverlap){
 if(architecture(BY_ID[item.asset]))return movePlacement(item,x,z,items,snap,allowOverlap);
 const target=fitRoom({...item,x,z},snap);
 const group=[item,...items.filter(i=>i.supportId===item.id).map(i=>followSurface(i,item))];
 const fixed=items.filter(i=>i.id!==item.id&&i.supportId!==item.id);
 const barriers=fixed.filter(i=>architecture(BY_ID[i.asset])).map(footprint);
 const moving=group.map(footprint);
 function clear(q){
  for(const a of moving)for(const b of barriers){
   if(!intersects(a,b,0)&&crosses(a,b,q.x-item.x,q.z-item.z))return false;
  }
  return group.every(i=>!obstruction(i===item?q:followSurface(i,q),fixed,allowOverlap));
 }
 if(clear(target))return target;
 // Search from the requested endpoint, including after a skipped frame.
 const dx=target.x-item.x,dz=target.z-item.z;
 const count=Math.ceil(Math.hypot(dx,dz)/(snap?GRID*.5:.065));
 for(let n=1;n<count;n++){
  const q=fitRoom({...item,x:target.x-dx*n/count,z:target.z-dz*n/count},snap);
  if(clear(q))return q;
 }
 for(const q of [{...target,x:item.x},{...target,z:item.z}])if(clear(q))return q;
 return item;
}
