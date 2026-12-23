import * as THREE from 'three';

export const QUALITY_PROFILES=Object.freeze({
 performance:{label:'Performance',pixelRatio:1,shadow:1024,occlusion:false,description:'Lower graphics load for smoother placement.'},
 high:{label:'High',pixelRatio:1.5,shadow:2048,occlusion:false,description:'Detailed materials and sunlight shadows.'},
 ultra:{label:'Ultra',pixelRatio:1.8,shadow:3072,occlusion:true,description:'Finer shadows and screen-space contact shading on supported devices.'},
});
export function validQuality(value){return Object.hasOwn(QUALITY_PROFILES,value)?value:'high'}
export function photoSize(w,h,longEdge=2048){
 const ratio=longEdge/Math.max(1,w,h);
 return {width:Math.max(1,Math.round(w*ratio)),height:Math.max(1,Math.round(h*ratio))};
}
const vertex=`
 varying vec2 vUv;
 void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}
`;
// Small-radius depth-based ambient occlusion. Shadowing is localized to
// nearby visible surfaces; open sky and distant architecture are left alone.
const fragment=`
 uniform sampler2D colorTexture;
 uniform sampler2D depthTexture;
 uniform mat4 inverseProjection;
 uniform mat4 projection;
 uniform vec2 resolution;
 uniform float orthographic;
 varying vec2 vUv;
 vec3 viewPosition(vec2 uv,float depth){
   vec4 p=inverseProjection*vec4(uv*2.-1.,depth*2.-1.,1.);
   return p.xyz/p.w;
 }
 void main(){
   vec3 color=texture2D(colorTexture,vUv).rgb;
   float depth=texture2D(depthTexture,vUv).r;
   if(depth<.99995){
     vec3 p=viewPosition(vUv,depth);
     vec3 N=normalize(cross(dFdx(p),dFdy(p)));
     if(N.z<0.)N=-N;
     float worldRadius=.36;
     float radius=clamp(worldRadius*abs(projection[1][1])*.5*resolution.y/mix(max(.2,-p.z),1.,orthographic),2.,34.);
     float occ=0.;
     float phi=mod(gl_FragCoord.x+gl_FragCoord.y*2.,4.)*.392699;
     for(int i=0;i<16;i++){
       float t=(float(i)+.5)/16.;
       float a=float(i)*2.399963+phi;
       vec2 uv=vUv+vec2(cos(a),sin(a))*radius*sqrt(t)/resolution;
       if(uv.x<=0.||uv.x>=1.||uv.y<=0.||uv.y>=1.)continue;
       float d=texture2D(depthTexture,uv).r;
       if(d>=.99995)continue;
       vec3 delta=viewPosition(uv,d)-p;
       float distance=length(delta);
       float f=max(0.,dot(N,delta)/max(distance,.0001)-.10);
       occ+=f*(1.-smoothstep(.09,worldRadius,distance));
     }
     color*=1.-clamp(occ*.14,0.,.34);
   }
   gl_FragColor=vec4(color,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }
`;
export class ContactOcclusion {
 constructor(renderer){
  if(!renderer.extensions.has('EXT_color_buffer_float'))throw Error('Float render target unavailable');
  this.renderer=renderer;
  this.target=new THREE.WebGLRenderTarget(1,1,{type:THREE.HalfFloatType,depthBuffer:true,stencilBuffer:false});
  this.target.depthTexture=new THREE.DepthTexture(1,1,THREE.UnsignedIntType);
  this.target.texture.minFilter=THREE.LinearFilter;this.target.texture.magFilter=THREE.LinearFilter;
  this.scene=new THREE.Scene();this.camera=new THREE.Camera();
  this.material=new THREE.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,depthTest:false,depthWrite:false,toneMapped:true,uniforms:{
   colorTexture:{value:this.target.texture},depthTexture:{value:this.target.depthTexture},inverseProjection:{value:new THREE.Matrix4()},projection:{value:new THREE.Matrix4()},resolution:{value:new THREE.Vector2(1,1)},orthographic:{value:0}
  }});
  this.quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),this.material);this.quad.frustumCulled=false;this.scene.add(this.quad);
 }
 resize(){
  const size=this.renderer.getDrawingBufferSize(new THREE.Vector2());
  if(this.target.width!==size.x||this.target.height!==size.y)this.target.setSize(size.x,size.y);
  this.material.uniforms.resolution.value.copy(size);
 }
 render(scene,camera){
  this.resize();
  this.material.uniforms.inverseProjection.value.copy(camera.projectionMatrixInverse);
  this.material.uniforms.projection.value.copy(camera.projectionMatrix);
  this.material.uniforms.orthographic.value=camera.isOrthographicCamera?1:0;
  this.renderer.setRenderTarget(this.target);this.renderer.render(scene,camera);
  this.renderer.setRenderTarget(null);this.renderer.render(this.scene,this.camera);
 }
 dispose(){this.target.dispose();this.quad.geometry.dispose();this.material.dispose()}
}
