import * as THREE from 'three';
import { WebGLPathTracer } from 'three-gpu-pathtracer';
import { photoSize } from './quality.js';

const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
// A separate renderer preserves the editor state. Path-traced stills are optional,
// because GPU resources and driver compatibility differ substantially across devices.
export async function renderPathPhoto(studio,canvasHost,onProgress,signal){
 if(!studio.rawHDR)throw Error('Photographic light is still loading. Try again in a moment.');
 const source=studio.scene,scene=new THREE.Scene();
 source.updateMatrixWorld(true);
 scene.background=source.background;scene.backgroundRotation.copy(source.backgroundRotation);
 scene.backgroundIntensity=source.backgroundIntensity;
 scene.environment=studio.rawHDR;scene.environmentRotation.copy(source.environmentRotation);
 scene.environmentIntensity=source.environmentIntensity;
 const ignored=new Set(studio.contacts.values());ignored.add(studio.grid);
 if(studio.selectedHelper)ignored.add(studio.selectedHelper);
 const geometryClones=new Map(),materialClones=new Map(),matrix=new THREE.Matrix4();
 function getMaterial(m){
  if(materialClones.has(m))return materialClones.get(m);
  const out=m.clone(); // material changes never propagate back into the editor
  // Clear glazing in the editor is a simplified transparent sheet. Use a
  // genuinely transmissive surface in the photo rather than a colored blocker.
  if(m.transparent&&m.opacity<.28&&m.depthWrite===false){out.transparent=false;out.opacity=1;out.transmission=1;out.ior=1.03;out.roughness=.025;out.metalness=0;out.color.set('#ffffff');out.thickness=.001}
  materialClones.set(m,out);return out;
 }
 function meshFrom(o,transform){
  let geometry=geometryClones.get(o.geometry);
  if(!geometry){
   geometry=o.geometry.clone();
   // Consistent color attribute layout for both RGB and RGBA glTF geometry.
   const c=geometry.attributes.color;
   if(c&&c.itemSize===3){const color=new Float32Array(c.count*4);for(let i=0;i<c.count;i++)color.set([c.getX(i),c.getY(i),c.getZ(i),1],i*4);geometry.setAttribute('color',new THREE.BufferAttribute(color,4))}
   geometryClones.set(o.geometry,geometry);
  }
  const mesh=new THREE.Mesh(geometry,Array.isArray(o.material)?o.material.map(getMaterial):getMaterial(o.material));
  mesh.matrix.copy(transform);mesh.matrixAutoUpdate=false;scene.add(mesh);
 }
 source.traverseVisible(o=>{
  if(ignored.has(o))return;
  // Only visible, real design geometry participates in the rendered still.
  if(o.isInstancedMesh){
   for(let i=0;i<o.count;i++){o.getMatrixAt(i,matrix);meshFrom(o,o.matrixWorld.clone().multiply(matrix))}
  }else if(o.isMesh)meshFrom(o,o.matrixWorld);
  else if(o.isDirectionalLight){
   const light=o.clone();light.position.copy(o.getWorldPosition(new THREE.Vector3()));light.target.position.copy(o.target.getWorldPosition(new THREE.Vector3()));scene.add(light,light.target);
  }else if(o.isPointLight&&o.intensity>0){const light=o.clone();light.position.copy(o.getWorldPosition(new THREE.Vector3()));scene.add(light)}
 });
 // Broad window illumination provides a soft physical source, in addition to
 // the direct sun and photographic environment. Interior bounce is ray traced.
 if(studio.cameraMode==='walk'){
  const window=studio.itemData.find(i=>i.wall==='back'&&i.asset==='panoramic');
  if(window){const area=new THREE.RectAreaLight('#e0efff',Math.max(.4,studio.daylight/100*2.3),3.4,2.7);area.position.set(window.x,window.y+1.5,-3.64);area.lookAt(window.x,window.y+1.5,0);scene.add(area)}
 }
 const camera=studio.camera.clone();camera.updateMatrixWorld(true);
 const maxEdge=window.matchMedia('(pointer: coarse)').matches?640:880;
 const dimensions=photoSize(studio.container.clientWidth,studio.container.clientHeight,maxEdge);
 const renderer=new THREE.WebGLRenderer({antialias:false,alpha:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});
 let tracer=null,shaderError=null;
 try {
  if(!renderer.extensions.has('EXT_color_buffer_float'))throw Error('Floating-point GPU textures are not available.');
  renderer.debug.onShaderError=(gl,program,vs,fs)=>{shaderError=new Error(gl.getProgramInfoLog(program)||gl.getShaderInfoLog(fs)||'Ray tracing shader failed to compile')};
  renderer.setPixelRatio(1);renderer.setSize(dimensions.width,dimensions.height);renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1;
  canvasHost.replaceChildren(renderer.domElement);
  tracer=new WebGLPathTracer(renderer);tracer.bounces=5;tracer.filterGlossyFactor=.65;tracer.textureSize.set(384,384);
  tracer.tiles.set(2,2);tracer.minSamples=1;tracer.renderDelay=0;tracer.fadeDuration=0;tracer.rasterizeScene=false;
  onProgress('Preparing physical materials and scene geometry…',0);
  await frame();if(signal.aborted)throw new DOMException('Render cancelled','AbortError');
  tracer.setScene(scene,camera);
  const goal=24,start=performance.now();
  while(tracer.samples<goal){
   if(signal.aborted)throw new DOMException('Render cancelled','AbortError');
   tracer.renderSample();
   if(shaderError)throw shaderError;
   onProgress(tracer.samples<1?'Compiling ray-tracing shaders…':`Light samples ${Math.floor(tracer.samples)} of ${goal}`,Math.min(1,tracer.samples/goal));
   if(performance.now()-start>120000){if(tracer.samples<2)throw Error('This GPU is too slow for this renderer. Use Capture room instead.');break}
   await frame();
  }
  if(signal.aborted)throw new DOMException('Render cancelled','AbortError');
  if(tracer.samples<1)throw Error('No completed light samples.');
  return {url:renderer.domElement.toDataURL('image/png'),...dimensions,samples:Math.floor(tracer.samples)};
 } finally {
  try{tracer?.dispose()}catch(e){console.warn('Ray-tracer cleanup',e)}
  renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();
  for(const g of geometryClones.values())g.dispose();
  for(const m of materialClones.values())m.dispose();
 }
}
