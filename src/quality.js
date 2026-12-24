import {GroundLight,groundShader} from './groundLight.js';
import * as THREE from 'three';

export const QUALITY_PROFILES=Object.freeze({
 performance:{label:'Performance',pixelRatio:1,shadow:1024,occlusion:false,description:'Lower graphics load for smoother placement.'},
 high:{label:'High',pixelRatio:1.5,shadow:2048,occlusion:true,description:'Photographic materials, local contact shading and daylight.'},
 ultra:{label:'Ultra',pixelRatio:1.8,shadow:3072,occlusion:true,description:'Soft sunlight, floor reflections and fine contact shadows.'},
});
export function validQuality(value){return Object.hasOwn(QUALITY_PROFILES,value)?value:'high'}
// Require GPU capabilities and a recoverable separate context before heavy
// rendering; software and mobile drivers may otherwise stall or exhaust WebGL.
export function canRayTrace(renderer){
 return ['EXT_color_buffer_float','EXT_float_blend','KHR_parallel_shader_compile','WEBGL_lose_context'].every(extension=>renderer.extensions.has(extension))&&!renderer.getContext().isContextLost();
}
export function photoSize(w,h,longEdge=2048){
 const ratio=longEdge/Math.max(1,w,h);
 return {width:Math.max(1,Math.round(w*ratio)),height:Math.max(1,Math.round(h*ratio))};
}
const vertex=`
 varying vec2 vUv;
 void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}
`;
const depthCommon=`
 uniform sampler2D depthTexture;
 uniform mat4 inverseProjection;
 uniform vec2 resolution;
 varying vec2 vUv;
 vec3 positionAt(vec2 uv){
   float d=texture2D(depthTexture,uv).r;
   vec4 p=inverseProjection*vec4(uv*2.-1.,d*2.-1.,1.);
   return p.xyz/p.w;
 }
`;
// Dual-scale horizon estimate. Near samples capture seams and tabletop contact;
// larger samples integrate furniture-to-wall and floor contact. Nearest-depth
// normal reconstruction avoids dark outlines at geometry discontinuities.
const aoFragment=depthCommon+`
 uniform mat4 projection;
 uniform float orthographic;
 uniform float sampleCount;
 uniform sampler2D radiance;
 float contribution(vec3 p,vec3 N,vec2 uv,float radius,inout vec3 received){
   if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))return 0.;
   if(texture2D(depthTexture,uv).r>.99995)return 0.;
   vec3 delta=positionAt(uv)-p;
   float distance=length(delta);
   float horizon=max(0.,dot(N,delta)/max(distance,.0001)-.08);
   float factor=horizon*(1.-smoothstep(radius*.09,radius,distance));
   // Estimate single-bounce colour from nearby visible surfaces in linear HDR.
   if(factor>.01){
     vec3 source=min(texture2D(radiance,uv).rgb,vec3(2.8));
     received+=factor*source;
   }
   return factor;
 }
 void main(){
   float d=texture2D(depthTexture,vUv).r;
   if(d>.99995){gl_FragColor=vec4(0.);return;}
   vec2 px=1./resolution;
   vec3 p=positionAt(vUv),l=positionAt(vUv-vec2(px.x,0.)),r=positionAt(vUv+vec2(px.x,0.));
   vec3 t=positionAt(vUv+vec2(0.,px.y)),b=positionAt(vUv-vec2(0.,px.y));
   vec3 dx=abs(r.z-p.z)<abs(l.z-p.z)?r-p:p-l;
   vec3 dy=abs(t.z-p.z)<abs(b.z-p.z)?t-p:p-b;
   vec3 N=normalize(cross(dx,dy)+vec3(0.,0.,.00000001));
   float focal=abs(projection[1][1])*.5*resolution.y/mix(max(.12,-p.z),1.,orthographic);
   float occ=0.,weight=0.;vec3 received=vec3(0.);
   float phase=mod(gl_FragCoord.x+gl_FragCoord.y*2.,4.)*.392699;
   for(int i=0;i<24;i++){
     if(float(i)>=sampleCount)break;
     float k=float(i);
     float radius=mod(k,2.)<.5?.12:.47;
     float a=k*2.399963+phase;
     float q=(floor(k*.5)+.5)/(sampleCount*.5);
     vec2 offset=vec2(cos(a),sin(a))*clamp(radius*focal,2.,80.)*sqrt(q)/resolution;
     float w=mod(k,2.)<.5?1.25:1.;
     occ+=contribution(p,N,vUv+offset,radius,received)*w;weight+=w;
   }
   gl_FragColor=vec4(min(.72,occ/max(weight,1.)*3.55),min(vec3(1.),received*(2.0/sampleCount)));
 }
`;
// Bilateral reconstruction of half-resolution AO. Depth gating preserves the
// silhouette of furniture and prevents the usual screen-space dark halos.
const compositeFragment=depthCommon+`
 uniform sampler2D colorTexture;
 uniform sampler2D aoTexture;
 uniform vec2 aoResolution;
 uniform float focalDepth;
 uniform float aperture;
 // Lens blur in inverse distance. Reject closer silhouettes to prevent
 // dark foreground outlines leaking into distant sunlit panes.
 vec3 lens(vec2 uv,vec3 base){
   if(aperture<=0.||focalDepth<=0.||orthographic>.5)return base;
   float z=max(.1,-positionAt(uv).z);
   float r=min(12.,resolution.y*.024*aperture*abs(1.-focalDepth/z));
   if(r<.65)return base;
   vec3 total=base;float weight=1.;
   vec2 dir=vec2(.71,.704);
   for(int i=0;i<16;i++){
     dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
     vec2 tap=uv+dir*r*sqrt((float(i)+.5)/16.)/resolution;
     float sampleZ=-positionAt(tap).z;
     float w=smoothstep(.85,1.,sampleZ/z);
     total+=texture2D(colorTexture,tap).rgb*w;weight+=w;
   }
   return total/weight;
 }
 uniform mat4 projection;
 uniform float orthographic;
 ${groundShader}
 float ddEdgeLuma(vec3 c){return dot(c,vec3(.299,.587,.114));}
 vec3 antiAlias(vec2 uv){
   vec2 px=1./resolution;
   vec3 c=texture2D(colorTexture,uv).rgb;
   float M=ddEdgeLuma(c),NW=ddEdgeLuma(texture2D(colorTexture,uv+vec2(-1.,1.)*px).rgb),NE=ddEdgeLuma(texture2D(colorTexture,uv+px).rgb);
   float SW=ddEdgeLuma(texture2D(colorTexture,uv-px).rgb),SE=ddEdgeLuma(texture2D(colorTexture,uv+vec2(1.,-1.)*px).rgb);
   float low=min(M,min(min(NW,NE),min(SW,SE))),high=max(M,max(max(NW,NE),max(SW,SE)));
   if(high-low<max(.026,high*.12))return c;
   vec2 dir=vec2(-((NW+NE)-(SW+SE)),(NW+SW)-(NE+SE));
   float reduce=max((NW+NE+SW+SE)*.03125,.0078);
   dir=clamp(dir/(min(abs(dir.x),abs(dir.y))+reduce),vec2(-3.0),vec2(3.0))*px;
   vec3 a=.5*(texture2D(colorTexture,uv+dir*(1./3.-.5)).rgb+texture2D(colorTexture,uv+dir*(2./3.-.5)).rgb);
   return mix(c,a,.82);
 }
 void main(){
   vec3 color=lens(vUv,antiAlias(vUv));
   if(texture2D(depthTexture,vUv).r<.99995){
     vec3 pos=positionAt(vUv);
     float z=pos.z;
     vec3 world=(viewToRoom*vec4(pos,1.)).xyz;
     // Approximate loss of hemispherical visibility near room intersections.
     vec3 edges=max(vec3(0.),vec3(4.42-abs(world.x),min(world.y,3.4-world.y),world.z+3.42));
     float second=max(min(edges.x,edges.y),min(max(edges.x,edges.y),edges.z));
     if(world.z>=-3.51&&world.z<=3.5&&abs(world.x)<4.54&&world.y<3.42&&orthographic<.5){
       color*=1.-.25*exp(-4.*second)-.13*exp(-23.*second);
     }
     if(world.y>=-.002 && world.y<.046){
       if(abs(world.y-.001)<.0015 && orthographic<.5 && sampleCount>20.)color=floorReflection(pos,color);
       color*=groundShade(world);
     }
     float sum=0.,weight=0.;vec3 indirect=vec3(0.);
     for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
       vec2 uv=clamp(vUv+vec2(float(x),float(y))/aoResolution,vec2(.001),vec2(.999));
       float dz=abs(positionAt(uv).z-z);
       float w=exp(-dz/max(.015,abs(z)*.008))*(x==0&&y==0?3.:1.);
       vec4 tap=texture2D(aoTexture,uv);
       sum+=tap.r*w;indirect+=tap.gba*w;weight+=w;
     }
     color*=1.-clamp(sum/max(.0001,weight)*1.30,0.,.68);
     color+=sqrt(max(color,vec3(.0)))*indirect*(.36/max(weight,.0001));
   }
   color*=vec3(1.068,1.,.938);
   color*=mix(.91,1.04,smoothstep(.025,.85,ddEdgeLuma(color)));
   color*=1.-.19*dot(vUv-.5,vUv-.5);
   gl_FragColor=vec4(color,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   float ditherNoise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
   gl_FragColor.rgb+=(ditherNoise-.5)/255.;
 }
`;
export class ContactOcclusion {
 constructor(renderer){
  if(!renderer.extensions.has('EXT_color_buffer_float'))throw Error('Float render target unavailable');
  this.renderer=renderer;this.ground=new GroundLight();
  this.target=new THREE.WebGLRenderTarget(1,1,{type:THREE.HalfFloatType,depthBuffer:true,stencilBuffer:false});
  this.target.depthTexture=new THREE.DepthTexture(1,1,THREE.UnsignedIntType);
  this.target.depthTexture.minFilter=this.target.depthTexture.magFilter=THREE.NearestFilter;
  this.target.texture.minFilter=this.target.texture.magFilter=THREE.LinearFilter;
  this.aoTarget=new THREE.WebGLRenderTarget(1,1,{type:THREE.UnsignedByteType,depthBuffer:false,stencilBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});
  this.scene=new THREE.Scene();this.camera=new THREE.Camera();
  this.uniforms={radiance:{value:this.target.texture},depthTexture:{value:this.target.depthTexture},inverseProjection:{value:new THREE.Matrix4()},projection:{value:new THREE.Matrix4()},resolution:{value:new THREE.Vector2(1,1)},orthographic:{value:0},sampleCount:{value:16}};
  this.aoMaterial=new THREE.ShaderMaterial({vertexShader:vertex,fragmentShader:aoFragment,depthTest:false,depthWrite:false,toneMapped:false,uniforms:this.uniforms});
  this.material=new THREE.ShaderMaterial({vertexShader:vertex,fragmentShader:compositeFragment,depthTest:false,depthWrite:false,toneMapped:true,uniforms:{...this.uniforms,
   focalDepth:{value:0},aperture:{value:0},viewToRoom:{value:new THREE.Matrix4()},underside:{value:this.ground.target.depthTexture},colorTexture:{value:this.target.texture},aoTexture:{value:this.aoTarget.texture},aoResolution:{value:new THREE.Vector2(1,1)}
  }});
  this.quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),this.material);this.quad.frustumCulled=false;this.scene.add(this.quad);
 }
 resize(){
  const size=this.renderer.getDrawingBufferSize(new THREE.Vector2()),w=Math.max(1,Math.ceil(size.x*.5)),h=Math.max(1,Math.ceil(size.y*.5));
  if(this.target.width!==size.x||this.target.height!==size.y){this.target.setSize(size.x,size.y);this.aoTarget.setSize(w,h)}
  this.uniforms.resolution.value.copy(size);this.material.uniforms.aoResolution.value.set(w,h);
 }
 render(scene,camera,ultra=false,moving=false,focus=0,blur=0){
  this.material.uniforms.focalDepth.value=focus;
  this.material.uniforms.aperture.value=blur;
  if(this.renderer.shadowMap.needsUpdate||!this.groundReady){this.ground.capture(this.renderer,scene);this.groundReady=true}
  camera.updateMatrixWorld();this.material.uniforms.viewToRoom.value.copy(camera.matrixWorld);
  this.resize();this.uniforms.sampleCount.value=moving?8:ultra?24:16;
  this.uniforms.inverseProjection.value.copy(camera.projectionMatrixInverse);
  this.uniforms.projection.value.copy(camera.projectionMatrix);
  this.uniforms.orthographic.value=camera.isOrthographicCamera?1:0;
  this.renderer.setRenderTarget(this.target);this.renderer.render(scene,camera);
  this.quad.material=this.aoMaterial;this.renderer.setRenderTarget(this.aoTarget);this.renderer.render(this.scene,this.camera);
  this.quad.material=this.material;this.renderer.setRenderTarget(null);this.renderer.render(this.scene,this.camera);
 }
 dispose(){this.ground.dispose();this.target.dispose();this.aoTarget.dispose();this.quad.geometry.dispose();this.material.dispose();this.aoMaterial.dispose()}
}
