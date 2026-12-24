import * as THREE from 'three';
import { WebGLPathTracer } from 'three-gpu-pathtracer';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { photoSize,canRayTrace } from './quality.js';

const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
// A separate renderer preserves the editor state. Path-traced stills are optional,
// because GPU resources and driver compatibility differ substantially across devices.
export async function renderPathPhoto(studio,canvasHost,onProgress,signal,detail=false){
 if(!canRayTrace(studio.renderer))throw Error('This browser does not support the required ray tracing GPU capabilities.');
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
  }else if(o.isRectAreaLight&&o.intensity>0){const light=o.clone();light.position.copy(o.getWorldPosition(new THREE.Vector3()));light.quaternion.copy(o.getWorldQuaternion(new THREE.Quaternion()));scene.add(light)}
  else if(o.isPointLight&&o.intensity>0){const light=o.clone();light.position.copy(o.getWorldPosition(new THREE.Vector3()));scene.add(light)}
 });
 const camera=studio.camera.clone();camera.updateMatrixWorld(true);
 const mobile=window.matchMedia('(pointer: coarse)').matches;
 const maxEdge=detail?(mobile?800:1440):(mobile?640:880);
 const dimensions=photoSize(studio.container.clientWidth,studio.container.clientHeight,maxEdge);
 const renderer=new THREE.WebGLRenderer({antialias:false,alpha:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});
 let tracer=null,shaderError=null,finalTarget=null,blit=null,output=null;
 try {
  if(!renderer.extensions.has('EXT_color_buffer_float'))throw Error('Floating-point GPU textures are not available.');
  renderer.debug.onShaderError=(gl,program,vs,fs)=>{shaderError=new Error(gl.getShaderInfoLog(fs)||gl.getProgramInfoLog(program)||'Ray tracing shader failed to compile')};
  renderer.setPixelRatio(1);renderer.setSize(dimensions.width,dimensions.height);renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1;
  canvasHost.replaceChildren(renderer.domElement);
  tracer=new WebGLPathTracer(renderer);tracer.bounces=5;tracer.filterGlossyFactor=.65;tracer.textureSize.set(detail?768:512,detail?768:512);
  tracer.tiles.set(detail?3:2,detail?3:2);tracer.minSamples=1;tracer.renderDelay=0;tracer.fadeDuration=0;tracer.rasterizeScene=false;
  onProgress('Preparing physical materials and scene geometry…',0);
  await frame();if(signal.aborted)throw new DOMException('Render cancelled','AbortError');
  // Explicit opaque output avoids transparent/blank images on drivers where
  // the library's legacy alpha-composition quad is incompatible.
  output=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:true,
   uniforms:{ddColorMap:{value:null},ddTexel:{value:new THREE.Vector2(1/dimensions.width,1/dimensions.height)},ddFilter:{value:0}},
   vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
   fragmentShader:`uniform sampler2D ddColorMap;uniform vec2 ddTexel;uniform float ddFilter;varying vec2 vUv;
    void main(){vec3 c=texture2D(ddColorMap,vUv).rgb;vec3 result=c;
     if(ddFilter>.0){vec3 sum=c*3.;float w=3.;
      for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){
       if(x==0&&y==0)continue;
       vec2 delta=vec2(float(x),float(y));vec3 q=texture2D(ddColorMap,vUv+delta*ddTexel).rgb;
       float edge=length(q-c)/max(.075,length(c)*.32);
       float a=exp(-dot(delta,delta)*.34-edge*edge*.8);sum+=q*a;w+=a;
      }result=mix(c,sum/w,ddFilter);
     }
     gl_FragColor=vec4(max(vec3(0.),result),1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }`});
  blit=new FullScreenQuad(output);
  const present=target=>{finalTarget=target;output.uniforms.ddColorMap.value=target.texture;renderer.setRenderTarget(null);blit.render(renderer)};
  tracer.renderToCanvasCallback=(target,r,quad)=>present(target);
  function hasImage(){
   const gl=renderer.getContext(),pixel=new Uint8Array(4);let lo=255,hi=0,opaque=0;
   for(let y=1;y<=6;y++)for(let x=1;x<=6;x++){
    gl.readPixels(Math.floor(dimensions.width*x/7),Math.floor(dimensions.height*y/7),1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
    lo=Math.min(lo,pixel[0],pixel[1],pixel[2]);hi=Math.max(hi,pixel[0],pixel[1],pixel[2]);if(pixel[3]>200)opaque++;
   }
   return opaque>28&&hi-lo>9;
  }

  tracer.setScene(scene,camera);
  const goal=detail?96:24,start=performance.now();let checked=false;
  while(tracer.samples<goal){
   if(signal.aborted)throw new DOMException('Render cancelled','AbortError');
   tracer.renderSample();
   if(shaderError)throw shaderError;
   if(!checked&&tracer.samples>=2){checked=true;present(tracer.target);if(!hasImage())throw Error('Ray-tracing GPU did not return a usable image; using the high-quality editor renderer instead.')}
   onProgress(tracer.samples<1?'Compiling ray-tracing shaders…':`Light samples ${Math.floor(tracer.samples)} of ${goal}`,Math.min(1,tracer.samples/goal));
   if(performance.now()-start>(detail?300000:120000)){if(tracer.samples<2)throw Error('This GPU is too slow for this renderer. Use Capture room instead.');break}
   await frame();
  }
  if(signal.aborted)throw new DOMException('Render cancelled','AbortError');
  if(tracer.samples<1)throw Error('No completed light samples.');
  if(finalTarget){
   onProgress('Reducing residual light-sampling noise…',1);
   output.uniforms.ddFilter.value=detail?.72:.88;present(tracer.target);
  }
  if(!hasImage())throw Error('Ray-tracing GPU did not return a usable image; using the high-quality editor renderer instead.');
  return {url:renderer.domElement.toDataURL('image/png'),...dimensions,samples:Math.floor(tracer.samples)};
 } finally {
  if(tracer){
   // The renderer package's disposal method references an obsolete quad name.
   for(const cleanup of [()=>tracer._quad?.material?.dispose(),()=>tracer._quad?.dispose(),()=>tracer._pathTracer?.dispose(),()=>tracer._lowResPathTracer?.dispose(),()=>tracer._generator?.dispose?.()])try{cleanup()}catch{}
  }
  output?.dispose();blit?.dispose();renderer.dispose();if(renderer.extensions.has('WEBGL_lose_context'))renderer.forceContextLoss();renderer.domElement.remove();
  for(const g of geometryClones.values())g.dispose();
  for(const m of materialClones.values())m.dispose();
 }
}
