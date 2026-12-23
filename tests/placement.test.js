import test from 'node:test';
import assert from 'node:assert/strict';
// Geometry construction requires a canvas for texture generation, but no GPU for collision tests.
const ctx=new Proxy({getImageData:()=>({data:new Uint8ClampedArray(256*256*4)})},{get:(o,k)=>o[k]??(()=>{})});
globalThis.document={createElement:()=>({width:256,height:256,getContext:()=>ctx})};
const P=await import('../src/placement.js');
const {CATALOG,DEFAULT_ITEMS,makeAsset,BY_ID}=await import('../src/assets.js');
const THREE=await import('three');
const item=(asset,x,z,rotation=0,y=0,id=asset)=>({id,asset,x,z,y,rotation});
const grid=v=>Math.abs(Math.round(v/P.GRID)-v/P.GRID)<1e-8;
test('all non-plant assets respect actual rotated model footprints at every room edge',()=>{
 for(const a of CATALOG.filter(a=>a.category!=='Plants'))for(const rotation of [0,Math.PI/12,Math.PI/4,Math.PI/2,Math.PI*.81])for(const [x,z] of [[99,99],[-99,-99],[99,-99],[-99,99]])for(const snap of [true,false]){
   const i=P.fitRoom(item(a.id,x,z,rotation),snap);
   assert.ok(P.insideRoom(i),a.id);
   if(snap)assert.ok(grid(i.x)&&grid(i.z),a.id+' grid');
   const model=makeAsset(a);model.position.set(i.x,0,i.z);model.rotation.y=i.rotation;
   const bounds=new THREE.Box3().setFromObject(model,true);
   assert.ok(bounds.min.x>=-4.5&&bounds.max.x<=4.5&&bounds.min.z>=-3.5&&bounds.max.z<=3.5,a.id+' geometric room footprint');
 }
});
test('potted plants can have overhanging leaves while their pots stay inside',()=>{
 for(const a of CATALOG.filter(a=>a.category==='Plants')){
   const i=P.fitRoom(item(a.id,99,99),true);
   assert.ok(P.insideRoom(i)&&i.x>=4&&i.z>=3);
   assert.ok(grid(i.x)&&grid(i.z));
   const model=makeAsset(a);model.position.set(i.x,0,i.z);const real=new THREE.Box3().setFromObject(model,true);
   assert.ok(real.max.x>4.42||real.max.z>3.42,"foliage may clip: "+a.id);
 }
});
test('walls cannot be traversed in one large drag with grid on or off, even with overlap enabled',()=>{
 const wall=item('walldiv',0,0),chair=item('linden',0,-2);
 for(const snap of [false,true])for(const overlap of [false,true]){
   const next=P.movePlacement(chair,0,2,[wall],snap,overlap);
   assert.ok(next.z<0&&next.z>-2);
   assert.equal(P.obstruction(next,[wall],overlap),null);
   if(snap)assert.ok(grid(next.x)&&grid(next.z));
   assert.equal(P.obstruction({...chair,z:0},[wall],overlap),'wall');
 }
});
test('rotated partitions block furniture and furniture walls cannot be bypassed using overlap',()=>{
 const partition=item('glassdiv',0,0,Math.PI/2),chair=item('linden',-2,0);
 const next=P.movePlacement(chair,2,0,[partition],true,true);
 assert.ok(next.x<0&&next.x>-2);
 assert.equal(P.obstruction(next,[partition],true),null);
 const wall=item('halfwall',-2,0);
 assert.equal(P.obstruction(wall,[chair],true),'wall');
});
test('grid-locked movement is consistent for previously off-grid furniture',()=>{
 const chair=item('linden',.08,.13);
 const moved=P.movePlacement(chair,.33,.13,[],true,false);
 assert.ok(grid(moved.x)&&grid(moved.z));
 assert.equal(moved.x,.25);
 assert.equal(moved.z,.25);
});
test('existing furniture overlap checks remain distinct from hard wall constraints',()=>{
 const chair=item('linden',0,0);
 const sofa=item('sonoma',0,0);
 assert.equal(P.obstruction(chair,[sofa],false),'occupied');
 assert.equal(P.obstruction(chair,[sofa],true),null);
 const rug=item('wool',0,0);
 assert.equal(P.obstruction(chair,[rug],false),null);
});
test('starter layout fits the room with all assets including wall art',()=>{
 for(const i of DEFAULT_ITEMS)assert.ok(P.insideRoom(P.fitRoom(i,false)),i.id);
});
