import * as THREE from 'three';
// Capture the lowest surface of each object from underneath the room. Unlike
// screen-space AO, this sees the far legs and the hidden underside of a sofa.
export class GroundLight {
 constructor(){
  this.camera=new THREE.OrthographicCamera(-4.5,4.5,3.5,-3.5,.1,2.1);
  this.camera.position.set(0,-.1,0);this.camera.up.set(0,0,1);this.camera.lookAt(0,0,0);
  this.target=new THREE.WebGLRenderTarget(1024,800,{depthTexture:new THREE.DepthTexture(1024,800)});
  this.depth=new THREE.MeshDepthMaterial({side:THREE.DoubleSide});
  this.depth.colorWrite=false;
 }
 capture(renderer,scene){
  const hidden=[],bg=scene.background,override=scene.overrideMaterial,shadow=renderer.shadowMap.needsUpdate;
  scene.traverseVisible(o=>{
   if(o.isLine||o.isPoints||o.userData.skipGround||o.isMesh&&o.material?.transparent)hidden.push(o);
  });
  try{
   hidden.forEach(o=>o.visible=false);
   renderer.shadowMap.needsUpdate=false;scene.background=null;scene.overrideMaterial=this.depth;
   renderer.setRenderTarget(this.target);renderer.render(scene,this.camera);
  }finally{
   hidden.forEach(o=>o.visible=true);scene.background=bg;scene.overrideMaterial=override;
   renderer.shadowMap.needsUpdate=shadow;renderer.setRenderTarget(null);
  }
 }
 dispose(){this.depth.dispose();this.target.dispose()}
}
export const groundShader=`
 uniform mat4 viewToRoom;
 uniform sampler2D underside;
 uniform float sampleCount;
 float groundShade(vec3 world){
   vec2 uv=world.xz/vec2(9.,7.)+.5;
   if(any(lessThan(uv,vec2(.0)))||any(greaterThan(uv,vec2(1.))))return 1.;
   float blocked=0.;
   for(int i=0;i<24;i++){
    float f=(float(i)+.5)/24.;
    float r=.012+.48*f*f;
    float a=float(i)*2.399963;
    float height=texture2D(underside,uv+r*vec2(cos(a)/9.,sin(a)/7.)).r*2.;
    blocked+=1.-smoothstep(.0,.055+r*1.65,max(0.,height-world.y));
   }
   return exp(-1.95*blocked/24.);
 }
 // Trace the reflected view through the opaque depth buffer. Fade near
 // disocclusions, frame boundaries and grazing misses to retain the HDR probe.
 vec3 floorReflection(vec3 p,vec3 base){
   vec3 up=vec3(viewToRoom[0].y,viewToRoom[1].y,viewToRoom[2].y);
   vec3 dir=reflect(normalize(p),up);
   float fresnel=pow(1.-clamp(dot(dir,up),0.,1.),4.);
   for(int i=1;i<=32;i++){
     float k=float(i);vec3 q=p+dir*(.065*k+.006*k*k);
     vec4 clip=projection*vec4(q,1.);
     if(clip.w<=.0)break;
     vec2 tc=clip.xy/clip.w*.5+.5;
     float edge=min(min(tc.x,tc.y),min(1.-tc.x,1.-tc.y));
     if(edge<=0.)break;
     float gap=positionAt(tc).z-q.z;
     if(gap>=0.&&gap<.16+.011*k){
       vec2 blur=vec2(.0006,.0012)*k;
       vec3 reflected=texture2D(colorTexture,tc).rgb*.28;
       for(int j=0;j<6;j++){float a=float(j)*2.39996;
        reflected+=.12*texture2D(colorTexture,tc+blur*vec2(cos(a),sin(a))).rgb;}
       return mix(base,min(reflected,vec3(3.)),(.085+.45*fresnel)*smoothstep(0.,.08,edge));
     }
   }
   return base;
 }
`;
