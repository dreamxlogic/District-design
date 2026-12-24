import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { CameraRig, cameraZoom } from '../src/cameraRig.js';
test('close inspection has independent optical zoom without pushing through furniture or walls',()=>{
 const camera=new THREE.PerspectiveCamera(65,1,.025,100);camera.position.set(1.2,1.6,3);
 const rig=new CameraRig(camera,'walk',()=>800,()=>{});
 rig.update();const p=camera.position.clone();
 for(let i=0;i<15;i++)rig.zoom(1.22);
 assert.equal(camera.zoom,4.6);assert.ok(camera.position.distanceTo(p)<1e-6);
 rig.focus(new THREE.Box3(new THREE.Vector3(2.8,0,-3),new THREE.Vector3(3.2,.9,-2.5)));
 assert.ok(camera.position.x<4.5&&camera.position.z>-3.5&&camera.position.y<3.4);
 assert.ok(rig.target.distanceTo(new THREE.Vector3(3,.45,-2.75))<.0001);
});
test('camera lock prevents camera from responding during item drag',()=>{
 const camera=new THREE.PerspectiveCamera(65,1,.025,100);camera.position.set(1.2,1.6,3);
 const rig=new CameraRig(camera,'walk',()=>800,()=>{});rig.update();const p=camera.position.clone();
 rig.enabled=false;rig.orbit(200,300);rig.pan(200,300);rig.zoom(3);
 assert.ok(camera.position.distanceTo(p)<1e-6);assert.equal(camera.zoom,1);
});
test('overhead zoom accommodates detail and cannot become infinite',()=>{
 const camera=new THREE.OrthographicCamera(-5,5,5,-5,.05,100);camera.position.set(0,14,.001);camera.up.set(0,0,-1);
 const rig=new CameraRig(camera,'overhead',()=>800,()=>{});rig.update();
 for(let i=0;i<40;i++)rig.zoom(1.22);assert.equal(camera.zoom,6);
 cameraZoom(camera,0.001,'overhead');assert.equal(camera.zoom,.65);
});
