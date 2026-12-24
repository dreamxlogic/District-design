import * as THREE from 'three';

const BASE=import.meta.env?.BASE_URL || './';
const kinds=new Set(['linen','leather','wool','knit','wood','floor','plaster','stone']);
const sources=new Map(), variants=new Map(), materials=new Map(), listeners=new Set();
const loader=new THREE.TextureLoader();
export function onTextureReady(fn){listeners.add(fn);return ()=>listeners.delete(fn)}
export function isScanKind(kind){return kinds.has(kind)}
export function scannedTexture(kind,channel,rx=1,ry=1,rotation=0,uvChannel=0){
 const name=kind+'-'+channel,key=[name,rx,ry,rotation,uvChannel].join('|');
 if(variants.has(key))return variants.get(key);
 if(!sources.has(name)){
  const record={texture:null,copies:[]};
  // Fixed-size neutral canvas avoids uploading an empty texture or changing
  // GPU allocations mid-frame. All variations share its decoded source.
  const size=channel==='rough'?512:['wood','wool','floor'].includes(kind)?1024:768;
  const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d');ctx.fillStyle=channel==='normal'?'#8080ff':channel==='rough'?'#d6d6d6':'#eaeaea';ctx.fillRect(0,0,size,size);
  record.texture=new THREE.CanvasTexture(canvas);
  loader.load(BASE+'scans/'+name+'.webp?v=04',loaded=>{
   ctx.drawImage(loaded.image,0,0,size,size);
   // Preserve the measured weave, but improve its low-contrast albedo for
   // high-DPI displays. All roughness and normal detail remains scan-derived.
   if(channel==='base'&&['linen','floor','wood','plaster'].includes(kind)){
    const img=ctx.getImageData(0,0,size,size),p=img.data;
    const center=kind==='linen'?224:kind==='floor'?210:kind==='plaster'?245:221,gain=kind==='linen'?5.8:kind==='plaster'?.95:kind==='wood'?1.03:1.58;
    for(let i=0;i<p.length;i+=4)for(let c=0;c<3;c++)p[i+c]=Math.max(0,Math.min(255,center+(p[i+c]-center)*gain));
    ctx.putImageData(img,0,0);
   }
   // Smaller, irregular slubs across the scanned warp and weft. Use the
   // same seed in both channels to align yarn colour with its micro relief.
   if(kind==='linen'&&channel!=='rough'){
    const img=ctx.getImageData(0,0,size,size),p=img.data;
    let seed=67891;
    const noise=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)-.5;
    const slub=Float32Array.from({length:size},noise);
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
     const i=4*(y*size+x),f=slub[x]*.5+slub[y]*.4+noise();
     if(channel==='normal'){p[i]+=f*15;p[i+1]+=slub[y]*15}
     else for(let c=0;c<3;c++)p[i+c]+=f*24;
    }
    ctx.putImageData(img,0,0);
   }
   // Blend broad yarn ridges into the scanned wool. Each repeat contains
   // 112 cords, with a staggered loop crossing at each binding point.
   if(kind==='wool'&&channel!=='rough'){
    const img=ctx.getImageData(0,0,size,size),p=img.data;
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
     const i=(x+y*size)*4,v=y*2*Math.PI/size,u=x*2*Math.PI/size;
     const cross=Math.cos(v*48+Math.sin(u*56)*1.5);
     const angle=u*112+.19*cross+.36*Math.sin(v*6)+.28*Math.cos(u*9+v*4);
     if(channel==='normal'){
      p[i]+=20*Math.sin(angle);p[i+1]+=12*cross;
     }else{
      const gain=.99+.048*Math.cos(angle)+.022*cross;
      for(let c=0;c<3;c++)p[i+c]*=gain;
     }
    }
    ctx.putImageData(img,0,0);
   }
   record.texture.needsUpdate=true;
   for(const t of record.copies)t.needsUpdate=true;
   loaded.dispose();for(const fn of listeners)fn();
  },undefined,error=>console.warn('Texture unavailable',name,error));
  record.texture.colorSpace=channel==='base'?THREE.SRGBColorSpace:THREE.NoColorSpace;
  record.texture.wrapS=record.texture.wrapT=THREE.RepeatWrapping;
  record.texture.anisotropy=8;
  sources.set(name,record);
 }
 const record=sources.get(name),t=record.texture.clone();
 t.channel=uvChannel;t.repeat.set(rx,ry);t.rotation=rotation;t.center.set(.5,.5);t.needsUpdate=true;
 record.copies.push(t);variants.set(key,t);return t;
}
export function surfaceMaterial(color,kind='linen',rx=2,ry=2,normalStrength=.45,rotation=0){
 if(!kinds.has(kind))kind='linen';
 const key=[color,kind,rx,ry,normalStrength,rotation].join('|');
 if(materials.has(key))return materials.get(key);
 const textile=['linen','wool','knit'].includes(kind);
 const options={color,roughness:1,metalness:0,map:scannedTexture(kind,'base',rx,ry,rotation),
   roughnessMap:scannedTexture(kind,'rough',rx,ry,rotation),normalMap:scannedTexture(kind,'normal',rx,ry,rotation),
   normalScale:new THREE.Vector2(normalStrength*(kind==='linen'?1.55:1),normalStrength*(kind==='linen'?1.55:1))};
 if(textile){options.sheen=kind==='linen'?.39:.54;options.sheenColor=new THREE.Color(color).multiplyScalar(.68);options.sheenRoughness=.83}
 if(kind==='leather'){options.clearcoat=.14;options.clearcoatRoughness=.43}
 if(kind==='wood'||kind==='floor'){options.clearcoat=kind==='floor'?.30:.22;options.clearcoatRoughness=kind==='floor'?.26:.33;options.roughness=kind==='wood'?.76:1}
 if(kind==='stone'){options.clearcoat=.06;options.clearcoatRoughness=.68}
 const m=new THREE.MeshPhysicalMaterial(options);
 materials.set(key,m);return m;
}
