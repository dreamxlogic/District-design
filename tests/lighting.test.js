import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {GroundLight} from '../src/groundLight.js';
import {hydrangea} from '../src/botanicals.js';

test('underfloor camera maps all room quadrants and furniture heights to shader coordinates',()=>{
 const ground=new GroundLight(),cam=ground.camera;
 cam.updateMatrixWorld();
 for(const x of [-4,3])for(const z of [-3,2])for(const y of [0,.035,.55]){
  const p=new T.Vector3(x,y,z).project(cam);
  assert.ok(Math.abs(p.x-2*x/9)<1e-6&&Math.abs(p.y-2*z/7)<1e-6&&Math.abs(p.z+1-y)<1e-6);
 }
 ground.dispose();
});
test('depth pass restores room and sunlight even after a render failure',()=>{
 const ground=new GroundLight(),scene=new T.Scene(),rug=new T.Group();
 rug.userData.skipGround=true;scene.add(rug);scene.background=new T.Color();
 const renderer={shadowMap:{needsUpdate:true},setRenderTarget(){},render(){assert.equal(rug.visible,false);throw Error('test failure')}};
 assert.throws(()=>ground.capture(renderer,scene),/test failure/);
 assert.ok(rug.visible&&renderer.shadowMap.needsUpdate&&scene.background.isColor);
 assert.equal(scene.overrideMaterial,null);ground.dispose();
});
test('flowers use three mesh batches and stay inside their display envelope',()=>{
 const g=new T.Group();hydrangea(g,'#eee',()=>.5,()=>{});
 assert.equal(g.children.length,3);assert.equal(g.children[0].count,1232);
 const b=new T.Box3().setFromObject(g);
 assert.ok(b.min.y>0&&b.max.y<.59&&b.max.x<.24&&b.min.x>-.24);
});
import {floorPatch,updateBounce} from '../src/daylight.js';
test('direct floor bounce follows glazing, rejects dark orientations and clips at room limits',()=>{
 const glass={asset:'panoramic',rotation:0,x:2.48,y:.1,z:-3.5};
 const sun=new T.Vector3(9.5,5.8,-9.5);
 const patch=floorPatch(glass,sun);
 assert.ok(patch.area>10&&patch.area<20);
 assert.ok(patch.center.z> -3.5&&patch.center.z<3.5);
 assert.equal(floorPatch({...glass,rotation:Math.PI},sun),null);
 assert.equal(floorPatch({...glass,x:-7},sun),null);
 const bounce=new T.RectAreaLight(),finish=new T.Color('#aa7953');
 updateBounce(bounce,[glass],sun,1,finish);
 assert.ok(bounce.position.distanceTo(patch.center)<1e-6&&bounce.intensity>0);
 updateBounce(bounce,[glass],sun,0,finish);assert.equal(bounce.intensity,0);
 updateBounce(bounce,[],sun,1,finish);assert.equal(bounce.intensity,0);
});
