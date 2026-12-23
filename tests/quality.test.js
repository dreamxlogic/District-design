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
