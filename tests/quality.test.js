import test from 'node:test';
import assert from 'node:assert/strict';
import { QUALITY_PROFILES,validQuality,photoSize } from '../src/quality.js';
test('quality presets are bounded and fall back to High for unknown settings',()=>{
 assert.equal(validQuality('invalid'),'high');
 assert.equal(validQuality('performance'),'performance');
 assert.ok(QUALITY_PROFILES.performance.pixelRatio<QUALITY_PROFILES.high.pixelRatio);
 assert.ok(QUALITY_PROFILES.high.shadow<QUALITY_PROFILES.ultra.shadow);
 assert.equal(QUALITY_PROFILES.ultra.occlusion,true);
});
test('photo export keeps the viewport aspect ratio and caps the longest edge',()=>{
 for(const [w,h] of [[1100,700],[500,1200],[800,800]]){
  const p=photoSize(w,h);assert.equal(Math.max(p.width,p.height),2048);
  assert.ok(Math.abs(p.width/p.height-w/h)<.004);
 }
});
test('ray tracing is disabled when a required GPU capability is missing',async()=>{
 const {canRayTrace}=await import('../src/quality.js');
 const device=(missing,lost=false)=>({extensions:{has:name=>name!==missing},getContext:()=>({isContextLost:()=>lost})});
 assert.equal(canRayTrace(device(null)),true);
 assert.equal(canRayTrace(device('KHR_parallel_shader_compile')),false);
 assert.equal(canRayTrace(device('WEBGL_lose_context')),false);
 assert.equal(canRayTrace(device(null,true)),false);
});
test('light sessions reduce sofa model downloads without changing the full version',async()=>{
 const {modelFiles}=await import('../src/playMode.js');
 const {heroParts}=await import('../src/heroModels.js');
 for(const id of ['sonoma','aline']){
  const full=heroParts(id);
  assert.ok(full.length>1);
  assert.deepEqual(modelFiles(id,full,true),[id+'.glb.gz']);
  assert.equal(modelFiles(id,full,false),full);
 }
});
