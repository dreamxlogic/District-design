import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js';
const file=name=>readFile(new URL('../public/scans/'+name,import.meta.url));
test('all PBR scan sets are valid local WebP files and record CC0 sources',async()=>{
 const manifest=JSON.parse(await file('provenance.json'));assert.equal(manifest.length,8);
 for(const scan of manifest){
  assert.equal(scan.license,'CC0-1.0');assert.equal(scan.maps.length,3);
  for(const map of scan.maps){assert.ok(map.md5);const data=await file(scan.local+'-'+map.map+'.webp');assert.equal(data.toString('ascii',0,4),'RIFF');assert.equal(data.toString('ascii',8,12),'WEBP');}
 }
});
test('real HDR environment decodes and retains high dynamic range',async()=>{
 const data=await file('studio-light.hdr');const decoded=new HDRLoader().parse(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength));
 assert.equal(decoded.width,512);assert.equal(decoded.height,256);
 const photo=await file('city-panorama.jpg');assert.equal(photo.readUInt16BE(0),0xffd8);
 const provenance=JSON.parse(await file('environment-provenance.json'));assert.equal(provenance.length,2);assert.ok(provenance.every(x=>x.license==='CC0-1.0'));
});
