import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { makeAsset } from './assets.js';

// Original Blender-authored meshes. The procedural catalog remains available
// as a fast placeholder and as fallback for a failed asset download.
export const HERO_IDS = new Set(['sonoma','aline','linden','rivermere','orwell','vale','archer','bento','wool','woolgrand','olive']);
const models = new Map(), pending = new Map(), listeners = new Set(), textureListeners = new Set();
const textures = new Map(), materials = new Map();
const base = import.meta.env?.BASE_URL || './';
const gltf = new GLTFLoader();
const textureLoader = new THREE.TextureLoader();
export function onHeroReady(fn){listeners.add(fn);return ()=>listeners.delete(fn)}
export function onTextureReady(fn){textureListeners.add(fn);return ()=>textureListeners.delete(fn)}
export function heroFile(id){return id==='woolgrand'?'wool':id}
export function requestHero(id){
  if(!HERO_IDS.has(id)||models.has(id)||pending.has(id))return;
  const task=(async()=>{
    const response=await fetch(base+'models/'+heroFile(id)+'.glb.gz?v=031');
    if(!response.ok)throw new Error('HTTP '+response.status);
    let data=await response.arrayBuffer();
    if(new Uint8Array(data)[0]===31){
      const stream=new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'));
      data=await new Response(stream).arrayBuffer();
    }
    const result=await gltf.parseAsync(data,base+'models/');
    models.set(id,result.scene);
    for(const fn of listeners)fn(id);
  })().catch(error=>console.warn('Using built-in model for '+id,error));
  pending.set(id,task);
}
export function heroLoaded(id){return models.has(id)}
function tex(name,normal,repeatX,repeatY,rotation=0){
  const key=[name,normal,repeatX,repeatY,rotation].join('_');
  if(!textures.has(key)){
    let t=textureLoader.load(base+'materials/'+name+'-'+(normal?'normal':'base')+'.jpg?v=031',()=>{for(const fn of textureListeners)fn()},undefined,()=>{});
    t.colorSpace=normal?THREE.NoColorSpace:THREE.SRGBColorSpace;
    t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(repeatX,repeatY);t.rotation=rotation;t.center.set(.5,.5);t.anisotropy=4;textures.set(key,t);
  }return textures.get(key);
}
// Shared, color-neutral physically based textures; presets only tint base color.
export function surfaceMaterial(color,kind='linen',rx=2,ry=2,normalStrength=.45,rotation=0){
  const key=[color,kind,rx,ry,normalStrength,rotation].join('|');if(materials.has(key))return materials.get(key);
  const roughness={leather:.53,wood:.51,wool:.96,linen:.90,knit:.91,stone:.84}[kind]??.75;
  const m=new THREE.MeshStandardMaterial({color,roughness,map:tex(kind,false,rx,ry,rotation),normalMap:tex(kind,true,rx,ry,rotation),normalScale:new THREE.Vector2(normalStrength,normalStrength)});
  materials.set(key,m);return m;
}
function roleMaterial(role,color,original){
  switch(role){
    case 'tint_fabric':return surfaceMaterial(color,'linen',2,2,.22);
    case 'tint_leather':return surfaceMaterial(color,'leather',2,2,.14);
    case 'tint_wood':return surfaceMaterial(color,'wood',1,1,.15,Math.PI/2);
    case 'frame_walnut':return surfaceMaterial('#795133','wood',1,2,.13,Math.PI/2);
    case 'tint_rug':return surfaceMaterial(color,'wool',4,4,.32);
    case 'cream_knit':return surfaceMaterial('#c6ad8c','knit',1.2,1.2,.38);
    case 'sage_fabric':return surfaceMaterial('#81845f','linen',1.5,1.5,.24);
    case 'oat_fabric':return surfaceMaterial('#c7b293','linen',1.5,1.5,.24);
    case 'sand_stone':return surfaceMaterial('#bbaa93','stone',1,2,.44);
    case 'bark':return surfaceMaterial('#76563c','wood',2,1,.42);
    case 'tint_leaf':return new THREE.MeshStandardMaterial({color,side:THREE.DoubleSide,roughness:.77});
    case 'leaf_light':return new THREE.MeshStandardMaterial({color:new THREE.Color(color).lerp(new THREE.Color('#b3b67b'),.35),side:THREE.DoubleSide,roughness:.78});
    case 'tint_metal':return new THREE.MeshStandardMaterial({color:0xb49b68,metalness:.72,roughness:.36});
    default:return original;
  }
}
// Fit the mesh to the existing physical collision envelope and floor datum.
// All state (color, position, mounting, rotation) is still stored on the entity.
export function normalizeHero(root,a){
  root.updateMatrixWorld(true);
  const b=new THREE.Box3().setFromObject(root,true);
  const d=b.getSize(new THREE.Vector3()), c=b.getCenter(new THREE.Vector3());
  const wrapper=new THREE.Group();
  wrapper.add(root);
  root.position.sub(new THREE.Vector3(c.x,b.min.y,c.z));
  wrapper.scale.set(a.w/Math.max(d.x,1e-6)*.994,a.h/Math.max(d.y,1e-6),a.d/Math.max(d.z,1e-6)*.994);
  wrapper.updateMatrixWorld(true);
  return wrapper;
}
export function makeDisplayAsset(a,color=a.color){
  const template=models.get(a.id);
  if(!template){requestHero(a.id);return makeAsset(a,color)}
  const copy=template.clone(true);
  copy.traverse(o=>{
    if(!o.isMesh)return;
    const replace=m=>roleMaterial(m.name,color,m);
    o.material=Array.isArray(o.material)?o.material.map(replace):replace(o.material);
    o.castShadow=true;o.receiveShadow=true;
  });
  const fitted=normalizeHero(copy,a);
  fitted.userData.hero=true;return fitted;
}
