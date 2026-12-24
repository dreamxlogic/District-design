import * as THREE from 'three';

const BASE=import.meta.env?.BASE_URL || './';
const kinds=new Set(['linen','leather','wool','knit','wood','floor','plaster','stone']);
const sources=new Map(), variants=new Map(), materials=new Map(), listeners=new Set();
const loader=new THREE.TextureLoader();
export function onTextureReady(fn){listeners.add(fn);return ()=>listeners.delete(fn)}
export function isScanKind(kind){return kinds.has(kind)}
export function scannedTexture(kind,channel,rx=1,ry=1,rotation=0){
 const name=kind+'-'+channel,key=[name,rx,ry,rotation].join('|');
 if(variants.has(key))return variants.get(key);
 if(!sources.has(name)){
  const record={texture:null,copies:[]};
  // A neutral, valid texture is available before asynchronous images resolve.
  const pixel=document.createElement('canvas');pixel.width=pixel.height=1;
  const ctx=pixel.getContext('2d');ctx.fillStyle=channel==='normal'?'#8080ff':'#ffffff';ctx.fillRect(0,0,1,1);
  record.texture=new THREE.CanvasTexture(pixel);
  loader.load(BASE+'scans/'+name+'.webp?v=04',loaded=>{
   record.texture.image=loaded.image;record.texture.needsUpdate=true;
   for(const t of record.copies)t.needsUpdate=true;
   loaded.dispose();
   for(const fn of listeners)fn();
  },undefined,error=>console.warn('Texture unavailable',name,error));
  record.texture.colorSpace=channel==='base'?THREE.SRGBColorSpace:THREE.NoColorSpace;
  record.texture.wrapS=record.texture.wrapT=THREE.RepeatWrapping;
  record.texture.anisotropy=4;
  sources.set(name,record);
 }
 const record=sources.get(name),t=record.texture.clone();
 t.repeat.set(rx,ry);t.rotation=rotation;t.center.set(.5,.5);t.needsUpdate=true;
 record.copies.push(t);variants.set(key,t);return t;
}
export function surfaceMaterial(color,kind='linen',rx=2,ry=2,normalStrength=.45,rotation=0){
 if(!kinds.has(kind))kind='linen';
 const key=[color,kind,rx,ry,normalStrength,rotation].join('|');
 if(materials.has(key))return materials.get(key);
 const textile=['linen','wool','knit'].includes(kind);
 const options={color,roughness:1,metalness:0,map:scannedTexture(kind,'base',rx,ry,rotation),
   roughnessMap:scannedTexture(kind,'rough',rx,ry,rotation),normalMap:scannedTexture(kind,'normal',rx,ry,rotation),
   normalScale:new THREE.Vector2(normalStrength,normalStrength)};
 if(textile){options.sheen=.42;options.sheenColor=new THREE.Color(color).multiplyScalar(.62);options.sheenRoughness=.89}
 if(kind==='leather'){options.clearcoat=.14;options.clearcoatRoughness=.43}
 if(kind==='wood'||kind==='floor'){options.clearcoat=.14;options.clearcoatRoughness=.48}
 if(kind==='stone'){options.clearcoat=.06;options.clearcoatRoughness=.68}
 const m=new THREE.MeshPhysicalMaterial(options);
 materials.set(key,m);return m;
}
