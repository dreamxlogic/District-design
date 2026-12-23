import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HERO_IDS,normalizeHero,heroFile } from '../src/heroModels.js';
import { BY_ID } from '../src/assets.js';
import { fitRoom,insideRoom } from '../src/placement.js';
const ctx=new Proxy({getImageData:()=>({data:new Uint8ClampedArray(512*512*4)})},{get:(o,k)=>o[k]??(()=>{})});
globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>ctx})};
test('all original Blender hero models decode and fit their placement envelopes',async()=>{
  for(const id of HERO_IDS){
    const data=gunzipSync(await readFile(new URL('../public/models/'+heroFile(id)+'.glb.gz',import.meta.url)));
    const glb=data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength);
    const {scene}=await new GLTFLoader().parseAsync(glb,'');
    let meshes=0;scene.traverse(o=>{if(o.isMesh)meshes++});
    assert.ok(meshes>=1,id);
    const item=BY_ID[id],root=normalizeHero(scene,item),b=new THREE.Box3().setFromObject(root,true);
    const d=b.getSize(new THREE.Vector3());
    assert.ok(d.x<=item.w+.0001&&d.z<=item.d+.0001&&Math.abs(d.y-item.h)<.0001,id);
    assert.ok(Math.abs(b.min.y)<.0001,id+' floor contact');
    if(item.category!=='Plants')for(const rotation of [0,Math.PI/4,Math.PI/2])for(const [x,z] of [[99,99],[-99,-99]]){
      const q=fitRoom({asset:id,x,z,rotation,y:0},false);assert.ok(insideRoom(q));
      root.position.set(q.x,0,q.z);root.rotation.y=rotation;root.updateMatrixWorld(true);
      const real=new THREE.Box3().setFromObject(root,true);
      assert.ok(real.min.x>=-4.5&&real.max.x<=4.5&&real.min.z>=-3.5&&real.max.z<=3.5,id+' rotated mesh respects walls');
    }
  }
});
