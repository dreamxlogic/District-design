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
test('solid furniture never intersects, even with rug layering enabled',()=>{
 const chair=item('linden',0,0);
 const sofa=item('sonoma',0,0);
 assert.equal(P.obstruction(chair,[sofa],false),'occupied');
 assert.equal(P.obstruction(chair,[sofa],true),'occupied');
 const rug=item('wool',0,0);
 assert.equal(P.obstruction(chair,[rug],false),null);
});
test('starter layout fits the room with all assets including wall art',()=>{
 for(const i of DEFAULT_ITEMS)assert.ok(P.insideRoom(P.fitRoom(i,false)),i.id);
});

const M=await import('../src/mounts.js');
test('wall-mounted openings align to all three perimeter walls and survive grid snapping',()=>{
 for(const wall of Object.keys(M.WALLS))for(const id of ['window','door','panoramic','frenchdoor','casement','abstract','mirror','curtain','sconce']){
  const a=BY_ID[id],q=M.mountWall(item(id,0,0),wall,99,M.defaultWallHeight(a),true);
  assert.equal(q.wall,wall);assert.equal(q.rotation,M.WALLS[wall].angle);
  assert.equal(M.wallMountError(q,[]),null);assert.equal(P.obstruction(q,[],true),null);
  if(a.type==='door')assert.equal(q.y,0);
  const local=M.wallLocal(wall,q.x,q.z);
  assert.ok(Math.abs(local.along-q.along)<1e-7);
  assert.ok(M.isOpening(a)?Math.abs(local.depth)<1e-7:local.depth>0);
 }
});
test('window and door subtract actual rectangular areas from walls; removal restores solid wall',()=>{
 for(const wall of Object.keys(M.WALLS)){
  const window=M.mountWall(item('window',0,0),wall,-1.65,.85,false);
  const door=M.mountWall(item('door',0,0),wall,1.65,0,false);
  const panels=M.wallPanels(wall,[window,door]),holes=[M.wallRect(window),M.wallRect(door)];
  for(const p of panels)for(const h of holes)assert.equal(M.rectsOverlap(p,h),false);
  const area=panels.reduce((n,p)=>n+(p.x1-p.x0)*(p.y1-p.y0),0);
  assert.ok(Math.abs(area-(M.WALLS[wall].length*M.ROOM.h-BY_ID.window.w*BY_ID.window.h-BY_ID.door.w*BY_ID.door.h))<1e-6);
  assert.equal(M.wallPanels(wall,[]).length,1);
 }
});
test('openings cannot overlap; curtains may cover windows but artwork cannot',()=>{
 const window=M.mountWall(item('window',0,0),'back',0,.8,false);
 const door=M.mountWall(item('door',0,0),'back',0,0,false);
 const curtain=M.mountWall(item('curtain',0,0),'back',0,.4,false);
 const art=M.mountWall(item('abstract',0,0),'back',0,1.25,false);
 assert.equal(M.wallMountError(door,[window]),'wall');
 assert.equal(M.wallMountError(curtain,[window]),null);
 assert.equal(M.wallMountError(art,[window]),'wall');
 assert.equal(M.wallMountError(curtain,[door]),'wall');
 const away=M.searchWallPlacement(door,[window],'back',true);assert.ok(away&&M.wallMountError(away,[window])===null);
});
test('door clearance blocks furniture even when overlap is allowed',()=>{
 const door=M.mountWall(item('door',0,0),'back',0,0,false);
 const chair=item('linden',0,-2.9);
 assert.equal(P.obstruction(chair,[door],true),'wall');
 assert.equal(P.obstruction(item('linden',2,-2.9),[door],true),null);
});
test('accessories attach to furniture tops and follow their movement and rotation',()=>{
 const table=item('atlas',0,0,0),vase=item('vase',0,0);
 const q=M.mountSurface(vase,table,.55,.12,true);assert.ok(q);
 assert.equal(q.y,BY_ID.atlas.h);assert.equal(q.supportId,table.id);
 const changed={...table,x:1,z:2,rotation:Math.PI/2};const r=M.followSurface(q,changed);
 assert.ok(Math.abs(r.x-(1+q.supportV))<1e-6&&Math.abs(r.z-(2-q.supportU))<1e-6);
 assert.equal(r.rotation,Math.PI/2);assert.equal(M.followSurface(q,null).y,0);
 const lamp=M.mountSurface(item('mushroom',0,0),item('milo',0,0),0,0,true);
 assert.ok(lamp,'small lamp fits the side table');
});
test('surface props stay on a tabletop and avoid other attached props',()=>{
 const table=item('atlas',2,2,Math.PI/4);
 const a=M.mountSurface(item('vase',2,2),table,100,100,true);
 const local=M.surfaceLocal(table,a.x,a.z);
 assert.ok(Math.abs(local.u)<BY_ID.atlas.w/2&&Math.abs(local.v)<BY_ID.atlas.d/2);
 const b={...a,id:'second'};
 assert.equal(P.obstruction(a,[b],false),'occupied');
 assert.equal(P.obstruction(a,[b],true),'occupied');
});
test('walk camera stays inside the room and below the ceiling after extreme movement',async()=>{
 const {constrainWalk}=await import('../src/cameraBounds.js');
 for(const sign of [-1,1]){
  const camera=new THREE.PerspectiveCamera(),target=new THREE.Vector3(sign*90,sign*90,sign*90);
  camera.position.set(sign*80,sign*80,sign*80);constrainWalk(camera,target);
  assert.ok(Math.abs(camera.position.x)<4.5&&Math.abs(camera.position.z)<3.5);
  assert.ok(camera.position.y>=1.25&&camera.position.y<3);
  assert.ok(Math.abs(target.x)<=1.4&&Math.abs(target.z)<=1.85);
 }
});
test('lamps, pots, accessories and solids collide while furniture can rest on a rug',()=>{
 const chair=item('linden',0,0),lamp=item('pillar',0,0),plant=item('olive',0,0),vase=item('vase',0,0),rug=item('wool',0,0);
 for(const a of [lamp,plant,vase])assert.equal(P.obstruction(a,[chair],true),'occupied',a.asset);
 assert.equal(P.obstruction(chair,[rug],false),null);
 assert.equal(P.obstruction(rug,[{...rug,id:'other'}],false),'occupied');
 assert.equal(P.obstruction(rug,[{...rug,id:'other'}],true),null);
});
test('tailored pillows only mount on valid seats, inherit seat contact and avoid one another',()=>{
 const sofa=item('sonoma',1,0,.3),pillow=item('scatter',1,0,0);
 const mounted=M.mountSurface(pillow,sofa,1,0,true);
 assert.ok(mounted&&mounted.supportId===sofa.id&&mounted.y<BY_ID.sonoma.h);
 assert.equal(M.mountSurface(pillow,item('archer',1,0),1,0),null);
 assert.equal(M.mountSurface(item('books',0,0),sofa,1,0),null);
 assert.equal(P.obstruction(mounted,[sofa]),null);
 assert.equal(P.obstruction({...mounted,id:'second'},[sofa,mounted]),'occupied');
 const moved=M.followSurface(mounted,{...sofa,x:2,rotation:.8});
 assert.ok(Math.abs(moved.y-mounted.y)<1e-7&&moved.x>1.4);
});
test('furniture and attached props inherit rug thickness instead of intersecting the pile',()=>{
 const rug=item('woolgrand',0,0),table=item('archer',0,0),prop=M.mountSurface(item('books',0,0),table,0,0);
 assert.equal(M.renderY(table,[rug,table]),BY_ID.woolgrand.h);
 assert.ok(Math.abs(M.renderY(prop,[rug,table,prop])-BY_ID.archer.h-BY_ID.woolgrand.h)<1e-6);
 assert.equal(M.renderY({...table,x:4},[rug,table]),0);
});
test('actual mesh contact locates the support surface instead of using only nominal height',async()=>{
 const {meshContactY,accelerateModel}=await import('../src/meshContact.js');
 const parent=item('archer',0,0),p=M.mountSurface(item('books',0,0),parent,0,0);
 const group=new THREE.Group(),top=new THREE.Mesh(new THREE.BoxGeometry(1,.10,1),new THREE.MeshBasicMaterial());
 top.position.y=.355;group.add(top);group.updateMatrixWorld(true);accelerateModel(group);
 assert.ok(Math.abs(meshContactY(p,[parent,p],new Map([[parent.id,group]]))-.405)<.0001);
});
test('Riverside furniture clears neighbouring solids before any user edits',()=>{
 const room=DEFAULT_ITEMS.filter(i=>i.y===0);
 for(const item of room)assert.equal(P.obstruction(item,room),null,item.asset);
});
test('all fixture bulb anchors are finite and follow rotation and movement',()=>{
 for(const asset of CATALOG.filter(a=>a.mode==='Lighting')){
  const obj=makeAsset(asset),bulb=obj.getObjectByName('Emitter');
  assert.ok(bulb,asset.id);
  const original=bulb.getWorldPosition(new THREE.Vector3());
  assert.ok(original.y>0&&original.y<=asset.h,asset.id);
  obj.position.set(1,.5,-.6);obj.rotation.y=1.37;
  const moved=bulb.getWorldPosition(new THREE.Vector3());
  assert.ok(moved.distanceTo(original.applyAxisAngle(new THREE.Vector3(0,1,0),1.37).add(obj.position))<1e-5);
 }
});
test('shelf books sit on top of shelves and stacked volumes touch',()=>{
 const shelf=makeAsset(BY_ID.shelf).children[0];
 for(const [i,book] of shelf.children.slice(8).entries()){
  const floor=shelf.children[3+Math.floor(i/6)];
  assert.ok(Math.abs(book.position.y-book.geometry.parameters.height/2-floor.position.y-floor.geometry.parameters.height/2)<.0001);
 }
 const stack=makeAsset(BY_ID.books).children[0].children;
 for(let i=1;i<3;i++)assert.ok(Math.abs(stack[i].position.y-stack[i-1].position.y-.043)<.0001);
});
test('pillow positions respect the integrated scatter pillows and narrow barrel seat',()=>{
 for(const [id,min] of [['sonoma',.025],['aline',.295],['rivermere',.208],['orwell',.208],['vale',.075]]){
  const seat=item(id,0,0),p=M.mountSurface(item('scatter',0,0),seat,.85,-.6,true);
  assert.ok(p&&p.supportV>=min,id);
  if(id==='vale')assert.ok(Math.abs(p.supportU)<=.038);
 }
});
test('one drag can carry a chair over a sofa but cannot land on it or cross a partition',()=>{
 const chair=item('linden',-3,0),sofa=item('selene',0,0),wall=item('glassdiv',1.8,0,Math.PI/2);
 for(const snap of [true,false]){
  const end=P.dragPlacement(chair,3,0,[chair,sofa],snap,false);
  assert.equal(end.x,3);
  const blocked=P.dragPlacement(chair,0,0,[chair,sofa],snap,false);
  assert.equal(P.obstruction(blocked,[sofa]),null);
  assert.ok(P.dragPlacement(chair,3,0,[chair,sofa,wall],snap,true).x<1.8);
 }
});
