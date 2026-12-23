import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HERO_IDS,normalizeHero,heroFile } from '../src/heroModels.js';
import { BY_ID } from '../src/assets.js';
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
  }
});
