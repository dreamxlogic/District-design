import {prepareSurfaces,finishImport} from './importSurfaces.js';
import {modelFiles,lightSession} from './playMode.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { accelerateModel } from './meshContact.js';
import { SOFT_MODEL_PARTS } from './softModelParts.js';
import { makeAsset } from './assets.js';
import { surfaceMaterial,onTextureReady } from './scannedMaterials.js';
export { surfaceMaterial,onTextureReady };

// Original Blender-authored meshes. The procedural catalog remains available
// as a fast placeholder and as fallback for a failed asset download.
export const HERO_IDS = new Set(['sonoma','aline','linden','rivermere','orwell','vale','archer','bento','wool','woolgrand','olive','caspian','ceramic','havenplant','scatter','atelier','loft','botanic']);
const models = new Map(), pending = new Map(), listeners = new Set();
const scanMaterials=new Map();
const base = import.meta.env?.BASE_URL || './';
const gltf = new GLTFLoader();

export function onHeroReady(fn){listeners.add(fn);return ()=>listeners.delete(fn)}
export function heroFile(id){return id==='woolgrand'?'wool':id==='linden'?'linden_scan':id}
export function heroParts(id){return SOFT_MODEL_PARTS[id] || (id==='havenplant'?['havenplant.glb.gz.part0','havenplant.glb.gz.part1']:[heroFile(id)+'.glb.gz'])}
export function requestHero(id){
  if(!HERO_IDS.has(id)||models.has(id)||pending.has(id))return;
  const task=(async()=>{
    const chunks=await Promise.all(modelFiles(id,heroParts(id)).map(async file=>{
      const response=await fetch(base+'models/'+file+'?v=515');
      if(!response.ok)throw new Error('HTTP '+response.status);
      return response.arrayBuffer();
    }));
    let data=await new Blob(chunks).arrayBuffer();
    if(new Uint8Array(data)[0]===31){
      const stream=new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'));
      data=await new Response(stream).arrayBuffer();
    }
    const result=await gltf.parseAsync(data,base+'models/');
    accelerateModel(result.scene);
    models.set(id,result.scene);
    for(const fn of listeners)fn(id);
  })().catch(error=>console.warn('Using built-in model for '+id,error));
  pending.set(id,task);
}
export function heroLoaded(id){return models.has(id)}
function roleMaterial(role,color,original,a){
  if(role.startsWith('import_')){
    const key=original.uuid+'|'+color;
    if(!scanMaterials.has(key))scanMaterials.set(key,finishImport(original,a,color,lightSession));
    return scanMaterials.get(key);
  }
  if(role.startsWith('scan_')){
    if(role.startsWith('scan_fixed_'))return original;
    const cacheKey=original.uuid+'|'+color; if(scanMaterials.has(cacheKey))return scanMaterials.get(cacheKey);
    const result=original.clone();
    if(role==='scan_tint_leather'){result.color.set(color);result.roughness=.74;result.normalScale.set(1.05,1.05)}
    else if(role.startsWith('scan_relative_')){
      // A default swatch preserves the photographed material. Alternate swatches tint its original texture.
      const sourceColor=new THREE.Color(a.color),target=new THREE.Color(color);
      result.color.multiply(new THREE.Color().setRGB(...[target.r/Math.max(sourceColor.r,.06),target.g/Math.max(sourceColor.g,.06),target.b/Math.max(sourceColor.b,.06)].map(v=>THREE.MathUtils.clamp(v,.10,2.5))));
    }
    scanMaterials.set(cacheKey,result);return result;
  }
  const detailed=!!SOFT_MODEL_PARTS[a.id]&&!(lightSession&&['sonoma','aline'].includes(a.id));
  switch(role){
    case 'tint_fabric':return surfaceMaterial(color,'linen',detailed?.62:4,detailed?.62:4,.70);
    case 'tint_leather':return surfaceMaterial(color,'leather',3,3,.48);
    case 'tint_wood':return surfaceMaterial(color,'wood',a.id==='archer'?1.8:1,a.id==='archer'?1.8:1,.27,Math.PI/2);
    case 'frame_walnut':return surfaceMaterial('#795133','wood',1,2,.36,Math.PI/2);
    case 'tint_rug':return surfaceMaterial(color,'wool',a.w*.58,a.d*.58,.84);
    case 'cream_knit':return surfaceMaterial('#c6ad8c','knit',detailed?1:1.2,detailed?1:1.2,1.05);
    case 'sage_fabric':return surfaceMaterial('#73794a','linen',detailed?1:2.5,detailed?1:2.5,.70);
    case 'oat_fabric':return surfaceMaterial('#d4bea2','linen',detailed?1:2.5,detailed?1:2.5,.70);
    case 'fabric_welt':return surfaceMaterial(new THREE.Color(color).multiplyScalar(.78).getStyle(),'linen',1,1,.45);
    case 'sand_stone':return surfaceMaterial('#bbaa93','stone',1,2,.44);
    case 'bark':return surfaceMaterial('#76563c','wood',2,1,.42);
    case 'tint_leaf':return new THREE.MeshStandardMaterial({color,emissive:new THREE.Color(color).multiplyScalar(.33),side:THREE.DoubleSide,roughness:.55});
    case 'leaf_light':return new THREE.MeshStandardMaterial({color:new THREE.Color(color).lerp(new THREE.Color('#b3b67b'),.35),side:THREE.DoubleSide,roughness:.78});
    case 'tint_metal':return new THREE.MeshStandardMaterial({color:0xb49b68,metalness:.72,roughness:.36});
    default:return original;
  }
}
// Fit the mesh to the existing physical collision envelope and floor datum.
// All state (color, position, mounting, rotation) is still stored on the entity.
export function normalizeHero(root,a){
  // The scan runs down Z. Align its long axis before fitting it, otherwise
  // both the timber joinery and stone grain are stretched sideways.
  if(a.id==='caspian'){
    const pivot=new THREE.Group();pivot.add(root);root.rotation.y+=Math.PI/2;root=pivot;
  }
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
export function makeDisplayAsset(a,color=a.color,request=true){
  const template=models.get(a.id);
  if(!template){if(request)requestHero(a.id);return makeAsset(a,color)}
  const copy=template.clone(true);
  copy.traverse(o=>{
    if(!o.isMesh)return;
    const replace=m=>{
      const base=roleMaterial(m.name,color,m,a);
      if(!o.geometry.attributes.color||base.vertexColors)return base;
      const key='vertex|'+base.uuid;
      if(!scanMaterials.has(key)){const mat=base.clone();mat.vertexColors=true;scanMaterials.set(key,mat)}
      return scanMaterials.get(key);
    };
    o.material=Array.isArray(o.material)?o.material.map(replace):replace(o.material);
    o.castShadow=true;o.receiveShadow=true;
    if(o.geometry.boundsTree)accelerateModel(o);
  });
  const fitted=normalizeHero(copy,a);
  fitted.userData.hero=true;return fitted;
}

// The collection stays on the player's device. Only accept the reviewed,
// self-contained pack, never external texture URLs from arbitrary glTF files.
export const privateIds=['selene','rowan','pebble'];
export async function loadRiverside(bytes){
 const digest=await crypto.subtle.digest('SHA-256',bytes);
 const hex=Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('');
 if(hex!=='d19c8b4d60bb0839ea328a7bf28e40c13dff510eb6f810c53e463fecc3c4af03')throw Error('Choose the supplied Riverside.glb collection.');
 if(models.has('selene'))return;
 const pack=await gltf.parseAsync(bytes,'');
 const parts=privateIds.map(id=>{
  const obj=pack.scene.getObjectByName(id);
  if(!obj?.isMesh)throw Error('Incomplete collection');
  prepareSurfaces(obj,id);
  const group=new THREE.Group();obj.position.set(0,0,0);group.add(obj);
  accelerateModel(group);return group;
 });
 privateIds.forEach((id,i)=>models.set(id,parts[i]));
 for(const id of privateIds)for(const fn of listeners)fn(id);
}
