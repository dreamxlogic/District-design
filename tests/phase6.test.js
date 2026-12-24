import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {SUNLIGHT,sunKey,floorPatch} from '../src/daylight.js';
import {settlePillow} from '../src/meshContact.js';
import {mountWall,mountSurface,detachSurface} from '../src/mounts.js';

test('sun positions illuminate the glazing and shift the bounce across the floor',()=>{
 const side=mountWall({asset:'panoramic'},'right',-1.13,.1,false);
 const sun=k=>new T.Vector3(...SUNLIGHT[k].position);
 const low=floorPatch(side,sun('golden')),high=floorPatch(side,sun('noon'));
 assert.ok(low.area>high.area&&low.center.x<high.center.x);
 assert.equal(floorPatch(side,sun('morning')),null);
 assert.equal(sunKey('__proto__'),'afternoon');
});
test('seat fit on new scans respects rotation and the measured cushion heights',()=>{
 for(const [asset,y] of [['loft',.556],['atelier',.395]]){
  const parent={id:'p',asset,x:0,y:0,z:0,rotation:Math.PI/2};
  const q=mountSurface({id:'a',asset:'scatter'},parent,2,2,true);
  assert.equal(q.y,y);assert.ok(q.x>.15&&q.x<.27);
  assert.equal(q.rotation,parent.rotation);
 }
});
test('a mounted pillow compresses without modifying the template and recovers on detach',()=>{
 const parent={id:'p',asset:'loft',x:0,y:0,z:0};
 const q=mountSurface({id:'a',asset:'scatter'},parent,0,.2);
 const seat=new T.Mesh(new T.BoxGeometry(2,.556,1));seat.position.y=.278;
 const root=new T.Group();root.userData.hero=true;root.position.set(q.x,q.y,q.z);
 const original=new T.BoxGeometry(.49,.445,.22,4,8,2).translate(0,.2225,0);
 const pillow=new T.Mesh(original);root.add(pillow);
 const objects=new Map([['p',seat],['a',root]]);
 const before=original.attributes.position.array.slice();
 settlePillow(q,[parent,q],objects);
 assert.notDeepEqual(pillow.geometry.attributes.position.array,before);
 assert.deepEqual(original.attributes.position.array,before);
 settlePillow(detachSurface(q),[],objects);
 assert.deepEqual(pillow.geometry.attributes.position.array,before);
});
