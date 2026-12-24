import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from 'three';
import {BY_ID} from '../src/assets.js';
import {mountSurface,followSurface} from '../src/mounts.js';
import {loadRiverside,makeDisplayAsset,privateIds} from '../src/heroModels.js';
import {meshContactY} from '../src/meshContact.js';
test('other files cannot load into the reviewed collection',async()=>{
 await assert.rejects(loadRiverside(new Uint8Array(32)),/Riverside/);
});
test('table accessories follow the correct level after rotation',()=>{
 const parent={asset:'pebble',id:'t',x:0,y:0,z:0};
 for(const [x,z,h] of [[-.33,-.12,.303],[.35,-.22,.374],[.105,.092,.346]]){
  const item=mountSurface({asset:'botanic',id:'a'},parent,x,z,true);
  assert.equal(item.y,h);
  assert.equal(followSurface(item,{...parent,rotation:1}).y,h);
 }
});
test('private pack meshes fit their envelopes and supported items touch real surfaces',{skip:!process.env.RIVERSIDE},async()=>{
 globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1});
 const data=await readFile(process.env.RIVERSIDE);
 await loadRiverside(data.buffer.slice(data.byteOffset,data.byteOffset+data.length));
 for(const asset of privateIds){
  const model=makeDisplayAsset(BY_ID[asset]);
  const b=new T.Box3().setFromObject(model,true);
  assert.ok(model.userData.hero&&Math.abs(b.min.y)<.0001&&Math.abs(b.max.y-BY_ID[asset].h)<.0001);
  const parent={asset,id:'t',x:0,y:0,z:0};
  for(const [x,z] of asset==='pebble'?[[-.33,-.12],[.35,-.22],[.105,.092]]:[[0,.12],[.34,.2]]){
   const child=mountSurface({asset:asset==='pebble'?'botanic':'scatter',id:'a'},parent,x,z);
   const hit=new T.Raycaster(new T.Vector3(child.x,2,child.z),new T.Vector3(0,-1,0)).intersectObject(model,true)[0];
   const placed=meshContactY(child,[parent,child],new Map([['t',model]]));
   assert.ok(Math.abs(hit.point.y-placed)<(asset==='pebble'?.004:.055),asset+' '+hit.point.y+' '+placed);
  }
 }
});
