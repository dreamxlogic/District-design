import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HERO_IDS,normalizeHero,heroParts } from '../src/heroModels.js';
import { BY_ID } from '../src/assets.js';
import { fitRoom,insideRoom } from '../src/placement.js';
const ctx=new Proxy({getImageData:()=>({data:new Uint8ClampedArray(512*512*4)})},{get:(o,k)=>o[k]??(()=>{})});
globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>ctx})};
test('all hero and CC0 scanned models decode and fit their placement envelopes',async()=>{
  for(const id of HERO_IDS){
    const data=gunzipSync(Buffer.concat(await Promise.all(heroParts(id).map(file=>readFile(new URL('../public/models/'+file,import.meta.url))))));
    // Node has no browser image decoder; validate the embedded image references
    // and strip texture bindings only for this geometry/collision test.
    const length=data.readUInt32LE(12),g=JSON.parse(data.subarray(20,20+length));
    for(const image of g.images??[])assert.ok(g.bufferViews[image.bufferView]?.byteLength>0,id+' embedded image');
    function stripTextures(o){if(o&&typeof o==='object')for(const k of Object.keys(o)){if(k.endsWith('Texture'))delete o[k];else stripTextures(o[k])}}
    if(g.images){g.materials.forEach(stripTextures);delete g.images;delete g.textures;delete g.samplers;}
    let json=Buffer.from(JSON.stringify(g));json=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]);
    const bin=data.subarray(20+length),header=Buffer.from(data.subarray(0,20));
    header.writeUInt32LE(20+json.length+bin.length,8);header.writeUInt32LE(json.length,12);
    const packed=Buffer.concat([header,json,bin]);
    const glb=packed.buffer.slice(packed.byteOffset,packed.byteOffset+packed.byteLength);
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
test('Caspian long edge follows the stone slab instead of stretching its short axis',()=>{
 const root=new THREE.Group();
 root.add(new THREE.Mesh(new THREE.BoxGeometry(.6,.39,1.2)));
 const fitted=normalizeHero(root,BY_ID.caspian);
 assert.ok(fitted.scale.x/fitted.scale.z>.75&&fitted.scale.x/fitted.scale.z<1.25);
});
