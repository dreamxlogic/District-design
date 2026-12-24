import {SUNLIGHT,sunKey} from './daylight.js';
import {updateBounce} from './daylight.js';
import { CameraRig,floorPointer } from './cameraRig.js';
import * as THREE from 'three';
import { meshContactY,settlePillow } from './meshContact.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { createDaylightEnvironment, makeCityExterior, loadPhotographicEnvironment } from './environment.js';
import { QUALITY_PROFILES,validQuality,ContactOcclusion,photoSize } from './quality.js';
import { BY_ID, mat, finishTexture } from './assets.js';
import { makeDisplayAsset, heroLoaded, surfaceMaterial } from './heroModels.js';

import { ROOM as SIZE, GRID, dragPlacement, obstruction, fitRoom } from './placement.js';
import { WALLS,WALL_THICKNESS,wallPanels,isOpening,isWallMount,isSurfaceAsset,canSupport,supportHeight,renderY,wallLocal,nearestWall,mountWall,mountSurface,followSurface,surfaceLocal,detachSurface } from './mounts.js';
function geometry(w,h,d){return new THREE.BoxGeometry(w,h,d)}
function box(group,w,h,d,material,x,y,z){const m=new THREE.Mesh(geometry(w,h,d),material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;group.add(m);return m}
function setShadows(obj){obj.traverse(o=>{if(o.isMesh){const mats=Array.isArray(o.material)?o.material:[o.material];const solid=mats.some(m=>m&&!m.transparent);o.castShadow=solid;o.receiveShadow=solid;}})}
function cloneFinish(finish,color,repeatX,repeatY){
 if(finish.pattern==='paint')return surfaceMaterial(color,'plaster',repeatX,repeatY,.10);
 if(finish.pattern==='wood')return surfaceMaterial(color,'floor',repeatX,repeatY,.65);
 if(finish.pattern==='linen')return surfaceMaterial(color,'linen',repeatX,repeatY,.40);
 if(finish.pattern==='plaster')return surfaceMaterial(color,'plaster',repeatX,repeatY,.22);
 const t=finishTexture(finish.pattern,color); t.repeat.set(repeatX,repeatY);return new THREE.MeshStandardMaterial({map:t,roughness:finish.pattern==='tile'?.49:.87,side:THREE.DoubleSide})
}
export class StudioScene {
 constructor(container,handlers={}){
 this.container=container;this.handlers=handlers;this.quality='high';this.ao=null;this.aoAvailable=true;
 this.shaderFailure=null;
 this.scene=new THREE.Scene();this.scene.background=new THREE.Color('#cbdceb');this.scene.fog=new THREE.Fog('#d5e0e7',21,68);
 this.renderer=new THREE.WebGLRenderer({antialias:!handlers.lightSession,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:false});this.renderer.setPixelRatio(handlers.lightSession?1:Math.min(1.65,window.devicePixelRatio||1));this.renderer.debug.onShaderError=(gl,program,vs,fs)=>{this.shaderFailure=gl.getShaderInfoLog(fs)||gl.getProgramInfoLog(program)||'Shader compilation failed';console.warn('Graphics shader unavailable',this.shaderFailure)};this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=THREE.PCFShadowMap;this.renderer.shadowMap.autoUpdate=false;this.dirty=true;this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=.98;this.renderer.outputColorSpace=THREE.SRGBColorSpace;container.appendChild(this.renderer.domElement);
 try{this.reflectionMap=createDaylightEnvironment(this.renderer);this.scene.environment=this.reflectionMap.texture;this.scene.environmentIntensity=.58;}catch(e){console.warn('Reflection environment unavailable',e)}
 this.camera=new THREE.PerspectiveCamera(47,1,.05,100);this.controls=null;this.cameraMode='walk';
 this.root=new THREE.Group();this.scene.add(this.root);
 this.ambient=new THREE.HemisphereLight('#fff4e1','#b7c0b7',2.2);this.scene.add(this.ambient);
 this.sun=new THREE.DirectionalLight('#ffe7ce',3.45);this.sun.position.set(10.9,5.55,-9.5);this.sun.castShadow=true;this.sun.shadow.mapSize.set(2048,2048);this.sun.shadow.camera.left=-6.7;this.sun.shadow.camera.right=6.7;this.sun.shadow.camera.top=6.7;this.sun.shadow.camera.bottom=-6.7;this.sun.shadow.camera.near=.5;this.sun.shadow.camera.far=27;this.sun.shadow.normalBias=.006;this.sun.shadow.bias=-.00012;this.sun.shadow.radius=3.1;this.sun.target.position.set(0,0,0);this.scene.add(this.sun,this.sun.target);
 // A small sampled sun disc for Ultra: independent shadow maps blend the
 // edges of cast shadows instead of adding an artificial gray blur.
 this.sunTaps=[];
 for(const [dx,dy,dz] of [[.085,.04,.045],[-.07,.055,.03],[.014,-.075,-.08]]){
  const l=new THREE.DirectionalLight('#ffe7ce',0);l.userData.offset=new THREE.Vector3(dx,dy,dz);l.position.copy(this.sun.position).add(l.userData.offset);l.target.position.copy(this.sun.target.position);
  l.castShadow=true;l.shadow.camera.copy(this.sun.shadow.camera);l.shadow.mapSize.set(2048,2048);l.shadow.normalBias=.006;l.shadow.bias=-.00012;l.shadow.radius=2.7;this.sunTaps.push(l);
 }
 this.fill=new THREE.DirectionalLight('#f3e8d7',1.05);this.fill.position.set(-4,6,7); this.scene.add(this.fill);
 RectAreaLightUniformsLib.init();this.windowLights=new Map();
 this.bounce=new THREE.RectAreaLight('#ffe2bb',0,2,2);this.scene.add(this.bounce);
 this.warmLight=new THREE.PointLight('#ffd39a',9,7,2);this.warmLight.position.set(-3.0,1.9,-1.5);this.scene.add(this.warmLight);this.fixtureLights=new Map();this.lampsOn=true;
 this.outside=makeCityExterior(this.scene);this.daylight=90;this.photoSky=null;this.photographicLight=false;
 const photographs=loadPhotographicEnvironment();
 photographs.lighting.then(hdr=>{const pmrem=new THREE.PMREMGenerator(this.renderer);const map=pmrem.fromEquirectangular(hdr);pmrem.dispose();this.rawHDR=hdr;this.reflectionMap?.dispose();this.reflectionMap=map;this.scene.environment=map.texture;this.scene.environmentRotation.y=.35;this.photographicLight=true;this.setTime(this.daylight,this.lampsOn);}).catch(e=>console.warn('Using original sky lighting',e));
 photographs.backdrop.then(texture=>{this.photoSky=texture;for(const obj of this.outside.userData.fallbackScenery)obj.visible=false;this.applyBackdrop();this.dirty=true}).catch(e=>console.warn('Using original city view',e));
 this.objects=new Map();this.contacts=new Map();this.itemData=[];this.ray=new THREE.Raycaster();this.ndc=new THREE.Vector2();this.selectedId=null;this.drag=null;this.pointerMap=new Map();this.gesture='idle';this.snap=false;this.allowOverlap=false;this.mode='Furnish';this.finishSurface='back';
 this.floorGroup=new THREE.Group();this.floorGroup.userData.skipGround=true;this.root.add(this.floorGroup);this.walls=new Map();this.arch=new THREE.Group();this.root.add(this.arch);this._makeRoom();this._makeGrid();this._makeContactTexture();
 this.selectedHelper=null;this.setCamera('walk',true);
 this.resizeObserver=new ResizeObserver(()=>this.resize());this.resizeObserver.observe(container);this.resize();
 const canvas=this.renderer.domElement;
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();this.contextLost=true});
 canvas.addEventListener('webglcontextrestored',()=>{this.contextLost=false;this.ao?.dispose();this.ao=null;this.aoAvailable=true;this.setQuality(this.quality);this.shadowDirty=true;this.dirty=true});
 const studio=container.closest('#studio');
 const preventSelection=e=>{if(!e.target.closest('input,textarea'))e.preventDefault()};
 studio?.addEventListener('selectstart',preventSelection);
 studio?.addEventListener('dragstart',preventSelection);
 canvas.addEventListener('contextmenu',e=>e.preventDefault());
 canvas.addEventListener('lostpointercapture',e=>{if(this.pointerMap.has(e.pointerId))this.onUp(e,true)});
 canvas.addEventListener('wheel',e=>{e.preventDefault();e.stopImmediatePropagation();this.wheeling=true;clearTimeout(this.settle);this.settle=setTimeout(()=>{this.wheeling=false;this.dirty=true},150);if(!this.drag)this.zoom(Math.exp(-THREE.MathUtils.clamp(e.deltaY,-160,160)*.0024))},{passive:false});
 canvas.addEventListener('pointerdown',this.onDown.bind(this),{capture:true});canvas.addEventListener('pointermove',e=>{
  if(this.drag?.pointerId!==e.pointerId){this.onMove(e);return}
  e.preventDefault();e.stopImmediatePropagation();
  // Coalesce high-frequency pen and touch samples to one placement per frame.
  this.drag.sample={pointerId:e.pointerId,pointerType:e.pointerType,clientX:e.clientX,clientY:e.clientY,preventDefault(){},stopImmediatePropagation(){}};
 },{capture:true});canvas.addEventListener('pointerup',this.onUp.bind(this),{capture:true});canvas.addEventListener('pointercancel',this.onUp.bind(this),{capture:true});
 window.addEventListener('keydown',this.onKey.bind(this));
 this.animate();
 }
 _makeRoom(){
 const w=SIZE.w,d=SIZE.d,h=SIZE.h;
 box(this.floorGroup,w,.15,d,mat('#b19373'),0,-.085,0);
 // Material contains real photographed planks at their native scale. A single
 // continuous surface prevents repetitive seams and hundreds of floor draw calls.
 this.floorSurface=new THREE.Mesh(new THREE.PlaneGeometry(w,d),surfaceMaterial('#b89472','floor',w/1.7,d/1.7,.66));
 this.floorSurface.rotation.x=-Math.PI/2;this.floorSurface.position.y=.001;this.floorSurface.receiveShadow=true;this.floorGroup.add(this.floorSurface);
 this.ceiling=box(this.arch,w,.12,d,mat('#cbbfad'),0,h+.065,0);this.ceiling.castShadow=true;this.ceiling.receiveShadow=true;
 // Recessed pairs with a shadow gap, brushed trim and a warm diffuser.
 this.downlight=new THREE.MeshStandardMaterial({color:'#e4d6bc',emissive:'#ffdc9a',emissiveIntensity:1.6});
 const rim=new THREE.CylinderGeometry(.053,.053,.009,40);
 const cavity=new THREE.CylinderGeometry(.042,.042,.011,40);
 const lens=new THREE.CylinderGeometry(.027,.027,.013,40);
 for(const x of [-2.4,.4,3.2])for(const z of [-2.15,.85])for(const shift of [-.115,.115]){
  for(const [geo,m] of [[rim,mat('#ab9b80','metal')],[cavity,mat('#372e21')],[lens,this.downlight]]){
   const part=new THREE.Mesh(geo,m);part.position.set(x+shift,-.061,z);this.ceiling.add(part);
  }
 }
 this.trim=[];this.wallMaterials={};this.openingKey=null;
 for(const [name,def] of Object.entries(WALLS)){
  const group=new THREE.Group();group.position.set(def.x,0,def.z);group.rotation.y=def.angle;group.userData.surface=name;this.arch.add(group);this.walls.set(name,group);
  this.wallMaterials[name]=surfaceMaterial('#d8cbbb','plaster',3,3,.045);
 }
 this.rebuildWalls([]);
 }
 rebuildWalls(items){this.shadowDirty=true;
 const key=JSON.stringify(items.filter(i=>i.wall&&isOpening(BY_ID[i.asset])).map(i=>[i.id,i.asset,i.wall,i.along,i.y]));
 if(key===this.openingKey)return;
 this.openingKey=key;this.trim=[];
 for(const [name,group] of this.walls){
  for(const child of [...group.children]){group.remove(child);child.geometry?.dispose()}
  const panels=wallPanels(name,items);
  for(const p of panels){const w=p.x1-p.x0,h=p.y1-p.y0;
   const mesh=box(group,w,h,WALL_THICKNESS,this.wallMaterials[name],(p.x0+p.x1)/2,(p.y0+p.y1)/2,0);
   mesh.userData.surface=name;
   if(p.y0<.001){
    const trim=box(group,w,.095,.045,this.trimMaterial||mat('#e4dfd5'),(p.x0+p.x1)/2,.0475,WALL_THICKNESS/2+.02);trim.userData.surface=name;this.trim.push(trim)
    const cap=box(group,w,.018,.026,trim.material,trim.position.x,.103,WALL_THICKNESS/2+.012);cap.userData.surface=name;
    if(h>.42&&w>1.4){
     const x=p.x0+.48,z=WALL_THICKNESS/2;
     const plate=box(group,.082,.126,.009,mat('#ede9df'),x,.31,z+.004);plate.userData.surface=name;
     for(const dy of [-.028,.028])for(const dx of [-.009,.009]){
      const slot=box(group,.003,.013,.002,mat('#49433d'),x+dx,.31+dy,z+.009);slot.userData.surface=name;
     }
    }
   }
   if(p.y1>SIZE.h-.001){
    const crown=box(group,w,.072,.065,this.trimMaterial||mat('#e4dfd5'),(p.x0+p.x1)/2,SIZE.h-.027,WALL_THICKNESS/2+.02);crown.userData.surface=name;this.trim.push(crown)
    const lip=box(group,w,.022,.085,crown.material,crown.position.x,SIZE.h-.013,WALL_THICKNESS/2+.034);lip.userData.surface=name;
   }
  }
  for(const i of items.filter(i=>i.wall===name&&isOpening(BY_ID[i.asset]))){
   const a=BY_ID[i.asset],frame=mat('#ddd7c9','flat');
   // Finished reveals bridge the frame to the freshly cut wall.
   for(const x of [i.along-a.w/2,i.along+a.w/2]){const q=box(group,.012,a.h,.18,frame,x,i.y+a.h/2,0);q.userData.surface=name}
   const lintel=box(group,a.w,.012,.18,frame,i.along,i.y+a.h,0);lintel.userData.surface=name;
  }
 }
 this.applyWallVisibility();this.dirty=true;
 }
 applyWallVisibility(){
 for(const [name,group] of this.walls){
  // Near-side walls are cut away without changing their collision or saved architecture.
  const selected=this.itemData.find(i=>i.id===this.selectedId);const visible=this.cameraMode==='walk'||this.cameraMode!=='overhead'&&(name!=='right'||selected?.wall===name);
  group.visible=visible;
 }
 for(const [id,obj] of this.objects){const i=this.itemData.find(v=>v.id===id);
  obj.visible=!i?.wall||this.cameraMode==='overhead'||this.walls.get(i.wall)?.visible||id===this.selectedId;
  // In overhead keep architectural frames visible as plan markers.
 }
 this.shadowDirty=true;this.dirty=true;
 }
 _makeContactTexture(){
 const cv=document.createElement('canvas');cv.width=cv.height=128;const ctx=cv.getContext('2d');
 const gradient=ctx.createRadialGradient(64,64,7,64,64,62);gradient.addColorStop(0,'rgba(47,37,24,.53)');gradient.addColorStop(.45,'rgba(47,37,24,.25)');gradient.addColorStop(1,'rgba(47,37,24,0)');ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128);
 this.contactTexture=new THREE.CanvasTexture(cv);
 }
 updateContact(item,items=this.itemData){
 const a=BY_ID[item.asset],eligible=!item.wall&&((item.y||0)<.02||item.supportId)&&!['rug','pillow','pendant','wall','halfwall','glassdiv','slats'].includes(a.type);
 let mesh=this.contacts.get(item.id);
 if(!eligible){if(mesh){this.root.remove(mesh);mesh.geometry.dispose();mesh.material.dispose();this.contacts.delete(item.id)}return}
 if(!mesh){mesh=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:this.contactTexture,transparent:true,opacity:.38,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));mesh.rotation.x=-Math.PI/2;this.root.add(mesh);this.contacts.set(item.id,mesh)}
 const base=meshContactY(item,items,this.objects),pot=a.category==='Plants';
 mesh.position.set(item.x,base+.002,item.z);mesh.rotation.set(-Math.PI/2,0,item.rotation||0);
 mesh.scale.set(pot?.56:a.w*1.15,pot?.56:a.d*1.15,1);
 mesh.material.opacity=item.supportId?.48:.42;
 }
 _makeGrid(){
 const vertices=[],major=[];
 for(let x=-SIZE.w/2;x<=SIZE.w/2+.001;x+=GRID){const p=Math.abs(x*2-Math.round(x*2))<.001?major:vertices;p.push(x,.018,-SIZE.d/2,x,.018,SIZE.d/2)}
 for(let z=-SIZE.d/2;z<=SIZE.d/2+.001;z+=GRID){const p=Math.abs(z*2-Math.round(z*2))<.001?major:vertices;p.push(-SIZE.w/2,.018,z,SIZE.w/2,.018,z)}
 this.grid=new THREE.Group();
 for(const [points,opacity] of [[vertices,.17],[major,.37]]){let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));const line=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:'#61734e',transparent:true,opacity,depthWrite:false}));this.grid.add(line)}
 this.grid.visible=false;this.root.add(this.grid);
 }
 setSnap(value){this.snap=!!value;this.grid.visible=this.snap&&Boolean(this.drag);this.dirty=true}
 resize(){
 let w=Math.max(1,this.container.clientWidth),h=Math.max(1,this.container.clientHeight);this.renderer.setSize(w,h,false);this.dirty=true;if(this.camera.isPerspectiveCamera){this.camera.aspect=w/h;this.camera.fov=THREE.MathUtils.clamp(2*Math.atan(.565/(w/h))*180/Math.PI,44,78);this.camera.updateProjectionMatrix()}else{let ratio=w/h,scale=this.cameraMode==='overhead'?Math.max(8.25,10.1/ratio):Math.max(8.1,10.8/ratio);this.camera.left=-scale*ratio/2;this.camera.right=scale*ratio/2;this.camera.top=scale/2;this.camera.bottom=-scale/2;this.camera.updateProjectionMatrix()}
 }
 setQuality(value){
  const name=validQuality(value),profile=QUALITY_PROFILES[name];this.quality=name;
  for(const l of this.sunTaps){
   if(name==='ultra'){if(!l.parent)this.scene.add(l,l.target)}
   else{if(l.parent)this.scene.remove(l,l.target);l.shadow.map?.dispose();l.shadow.map=null;}
  }
  this.updateSunWeights();
  // Supersample fine edges on lower-density panels, keeping Performance
  // native and leaving high-DPI tablets below the existing pixel cap.
  const density=window.devicePixelRatio||1;
  const extra=name==='ultra'?1.45:name==='high'?1.23:1;
  this.renderer.setPixelRatio(Math.min(profile.pixelRatio,Math.max(density,extra)));
  const size=Math.min(profile.shadow,this.renderer.capabilities.maxTextureSize);
  if(this.sun.shadow.mapSize.x!==size){this.sun.shadow.map?.dispose();this.sun.shadow.map=null;this.sun.shadow.mapSize.set(size,size)}
  if(profile.occlusion&&!this.ao&&this.aoAvailable){
   try{this.ao=new ContactOcclusion(this.renderer)}catch(error){this.aoAvailable=false;console.warn('Contact shading unavailable',error)}
  }else if(!profile.occlusion&&this.ao){this.ao.dispose();this.ao=null}
  this.shadowDirty=true;this.dirty=true;this.resize();return this.aoAvailable;
 }
 renderFrame(){
  if(this.contextLost)return;
  this.renderer.shadowMap.needsUpdate=!!this.shadowDirty;this.shadowDirty=false;
  if(this.ao){
   try{this.shaderFailure=null;const moving=!this.capturing&&(this.pointerMap.size>0||this.wheeling);
    let focus=0;
    const target=this.objects.get(this.selectedId);
    if(!moving&&target&&this.blur&&this.camera.isPerspectiveCamera){
     this.camera.updateMatrixWorld();
     const point=target.getWorldPosition(new THREE.Vector3());
     point.y+=BY_ID[target.userData.asset].h*.5;
     focus=Math.max(.2,-point.applyMatrix4(this.camera.matrixWorldInverse).z);
    }
    this.ao.render(this.scene,this.camera,this.quality==='ultra',moving,focus,this.blur||0);if(this.shaderFailure)throw Error(this.shaderFailure);return}catch(error){
    console.warn('Contact shading disabled',error);this.ao.dispose();this.ao=null;this.aoAvailable=false;this.renderer.setRenderTarget(null);this.renderer.shadowMap.needsUpdate=true;
   }
  }
  this.renderer.render(this.scene,this.camera);
 }
 capturePhoto(){
  if(this.drag)this.cancelDrag();
  const oldQuality=this.quality,oldSize=this.renderer.getSize(new THREE.Vector2()),oldRatio=this.renderer.getPixelRatio(),oldShadow=this.sun.shadow.mapSize.x;
  const selected=this.selectedHelper?.visible,grid=this.grid.visible;
  const {width,height}=photoSize(oldSize.x,oldSize.y);
  try{
   if(this.selectedHelper)this.selectedHelper.visible=false;this.grid.visible=false;
   this.capturing=true;this.setQuality('ultra');this.renderer.setPixelRatio(1);this.renderer.setSize(width,height,false);
   const fine=Math.min(4096,this.renderer.capabilities.maxTextureSize);
   if(this.sun.shadow.mapSize.x!==fine){this.sun.shadow.map?.dispose();this.sun.shadow.map=null;this.sun.shadow.mapSize.set(fine,fine)}
   this.shadowDirty=true;this.renderFrame();
   const gl=this.renderer.getContext(),pixel=new Uint8Array(4);let low=255,high=0;
   if(gl.isContextLost())throw Error('Graphics context unavailable.');
   for(let j=1;j<6;j++)for(let i=1;i<6;i++){gl.readPixels(Math.floor(width*i/6),Math.floor(height*j/6),1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);low=Math.min(low,...pixel.slice(0,3));high=Math.max(high,...pixel.slice(0,3))}
   if(high-low<6)throw Error('The graphics device did not return a usable image. Try High or Performance.');
   return {url:this.renderer.domElement.toDataURL('image/png'),width,height};
  }finally{
   this.capturing=false;this.setQuality(oldQuality);this.renderer.setPixelRatio(oldRatio);this.renderer.setSize(oldSize.x,oldSize.y,false);
   if(this.sun.shadow.mapSize.x!==oldShadow){this.sun.shadow.map?.dispose();this.sun.shadow.map=null;this.sun.shadow.mapSize.set(oldShadow,oldShadow)}
   if(this.selectedHelper)this.selectedHelper.visible=selected;this.grid.visible=grid;
   this.shadowDirty=true;this.dirty=true;
  }
 }
 setCamera(mode,initial=false){if(this.drag)this.cancelDrag();this.gesture='idle';this.pointerMap?.clear();this.shadowDirty=true;
 this.cameraMode=mode;
 if(this.controls)this.controls.dispose();let camera;
 if(mode==='overhead'||mode==='iso'||mode==='cut'){
 camera=new THREE.OrthographicCamera(-5,5,5,-5,.1,100);
 if(mode==='overhead'){camera.position.set(0,14,.001);camera.up.set(0,0,-1)}
 else if(mode==='iso'){camera.position.set(10,10,11)}
 else{camera.position.set(9,8,10)}
 }else{camera=new THREE.PerspectiveCamera(60,1,.05,100);camera.position.set(-1.05,1.32,3.23)}
 this.camera=camera;this.controls=new CameraRig(camera,mode,()=>this.container.clientHeight,()=>{this.dirty=true});this.controls.update();this.resize();
 this.applyWallVisibility();this.outside.visible=mode==='walk';this.ceiling.visible=mode==='walk';this.applyBackdrop();
 if(!initial)this.handlers.onCamera?.(mode)
 }
 zoom(delta){if(!this.drag)this.controls.zoom(delta)}
 focusSelected(){const obj=this.objects.get(this.selectedId);if(!obj)return false;obj.updateMatrixWorld(true);this.controls.focus(new THREE.Box3().setFromObject(obj,true));return true}
 resetView(){this.setCamera(this.cameraMode)}

 applyBackdrop(){
  const f=this.daylight/100;
  if(this.photoSky&&this.cameraMode==='walk'){
   this.scene.background=this.photoSky;this.scene.backgroundRotation.set(0,2.4,0);this.scene.backgroundIntensity=.38+f*2.65;
  }else{
   this.scene.background=new THREE.Color('#737a8d').lerp(new THREE.Color('#cbdceb'),f);this.scene.backgroundIntensity=1;this.scene.backgroundRotation.set(0,0,0);
  }
 }
 updateSunWeights(){const f=this.daylight/100,total=f*SUNLIGHT[sunKey(this.sunMode)].power,n=this.quality==='ultra'?4:1;
  this.sun.intensity=total/n;for(const l of this.sunTaps)l.intensity=n>1?total/n:0;
 }
 placeEmitter(id){
  const obj=this.objects.get(id),light=this.fixtureLights.get(id);
  if(!light||!obj)return;
  const bulb=obj.getObjectByName('Emitter');
  if(bulb)bulb.getWorldPosition(light.position);
  else obj.getWorldPosition(light.position);
 }
 lightShade(obj){
  obj.traverse(o=>{if(o.material?.userData?.shade)o.material.emissiveIntensity=this.lampsOn?.67:0;
   if(o.name==='Emitter'){
     if(!o.userData.localBulb){o.material=o.material.clone();o.userData.localBulb=true}
     o.material.emissive.set('#ffda97');o.material.emissiveIntensity=this.lampsOn?1.85:0;
   }});
 }
 relight(items){
  const glass=items.filter(i=>this.windowLights.has(i.id));
  for(const i of glass){
   const l=this.windowLights.get(i.id),a=BY_ID[i.asset];
   const n=new THREE.Vector3(Math.sin(i.rotation||0),0,Math.cos(i.rotation||0));
   l.position.set(i.x+n.x*.06,i.y+a.h/2,i.z+n.z*.06);l.lookAt(l.position.clone().add(n));
  }
  updateBounce(this.bounce,glass,this.sun.position,this.daylight/100,this.floorSurface.material.color);
 }
 setTime(value,lamps=true,mode=this.sunMode){
  this.sunMode=sunKey(mode);
  const preset=SUNLIGHT[this.sunMode];
  this.sun.position.fromArray(preset.position);this.sun.color.set(preset.color);
  for(const light of this.sunTaps){
   light.position.copy(this.sun.position).add(light.userData.offset);
   light.color.copy(this.sun.color);
  }
  for(const light of this.windowLights.values())light.color.set(preset.sky);
  this.ambient.color.set(preset.sky);
  this.shadowDirty=true;this.daylight=Number(value);let f=this.daylight/100;
  this.updateSunWeights();this.ambient.intensity=.08+f*.125;this.fill.intensity=.045+f*.09;
  this.scene.environmentIntensity=this.photographicLight?.082+f*.22:.12+f*.27;
  this.lampsOn=lamps;this.downlight.emissiveIntensity=lamps?1.65:0;
  for(const obj of this.objects.values())this.lightShade(obj);this.warmLight.intensity=0;
  for(const light of this.fixtureLights.values())light.intensity=lamps?light.userData.power*(1.25-.5*f):0;
  for(const light of this.windowLights.values())light.intensity=.05+f*4.4;
  this.relight(this.itemData);this.applyBackdrop();this.renderer.toneMappingExposure=1.025*2**(this.ev||0);this.dirty=true
 }
 setItems(items){this.shadowDirty=true;
 this.dirty=true;this.itemData=items;
 let ids=new Set(items.map(i=>i.id));
 for(let [id,o] of this.objects)if(!ids.has(id)){this.root.remove(o);this.objects.delete(id);const contact=this.contacts.get(id);if(contact){this.root.remove(contact);contact.geometry.dispose();contact.material.dispose();this.contacts.delete(id)}const l=this.fixtureLights.get(id);if(l){this.scene.remove(l);this.fixtureLights.delete(id)}}
 for(const item of items){let a=BY_ID[item.asset];if(!a)continue;let obj=this.objects.get(item.id);
 if(!obj||obj.userData.color!==item.color||obj.userData.asset!==item.asset||heroLoaded(a.id)&&!obj.userData.hero){if(obj)this.root.remove(obj);obj=makeDisplayAsset(a,item.color);obj.userData.skipGround=a.type==="rug";obj.userData.entityId=item.id;obj.userData.color=item.color;obj.userData.asset=item.asset;setShadows(obj);this.root.add(obj);this.objects.set(item.id,obj);}
 obj.position.set(item.x,renderY(item,items),item.z);obj.rotation.y=item.rotation||0;this.updateContact(item);
 if(a.mode==='Lighting'){this.lightShade(obj);
  let light=this.fixtureLights.get(item.id);if(!light){light=new THREE.PointLight('#ffcf94',this.lampsOn?5:0,4.5,2);light.userData.power=a.type==='sconce'?5:a.type==='pendant'?12:a.type==='tablelamp'?1.65:4.6;this.scene.add(light);this.fixtureLights.set(item.id,light)}
  this.placeEmitter(item.id);
 }}
 // Every installed opening becomes its own broad, directional daylight source.
 const windows=items.filter(i=>i.wall&&(BY_ID[i.asset].type==='window'||i.asset==='frenchdoor'));
 for(const [id,l] of this.windowLights)if(!windows.some(i=>i.id===id)){this.scene.remove(l);this.windowLights.delete(id)}
 for(const i of windows){const a=BY_ID[i.asset];let l=this.windowLights.get(i.id);
  if(!l){l=new THREE.RectAreaLight('#e4efff',.05+this.daylight/100*4.4);this.windowLights.set(i.id,l);this.scene.add(l)}
  l.width=Math.max(.1,a.w-.12);l.height=Math.max(.1,a.h-.12);
 }
 this.relight(items);
 for(const i of items.filter(q=>q.supportId)){const obj=this.objects.get(i.id);if(obj){obj.position.y=meshContactY(i,items,this.objects);this.placeEmitter(i.id);this.updateContact(i,items)}}
 for(const i of items)if(i.asset==='scatter')settlePillow(i,items,this.objects);
 this.rebuildWalls(items);this.applyWallVisibility();
 if(this.selectedId)this.select(this.selectedId);
 }
 setFinish(state,finishes){
 const finishKey=JSON.stringify(state);if(this.finishKey===finishKey)return;this.finishKey=finishKey;this.dirty=true;
 const find=id=>finishes.find(f=>f.id===id);
 for(const [side,m]of this.walls){const f=find(state[side]?.id);this.wallMaterials[side]=f?cloneFinish(f,state[side]?.color||f.color,side==='back'?3:4,2):surfaceMaterial('#d8cbbb','plaster',3,3,.045);}this.openingKey=null;
 const floor=find(state.floor?.id);
 if(floor?.pattern==='tile'){const tile=cloneFinish(floor,state.floor.color||floor.color,SIZE.w/1.5,SIZE.d/1.5);this.floorSurface.material=tile;}
 else this.floorSurface.material=surfaceMaterial(state.floor?.color||floor?.color||'#b89472','floor',SIZE.w/1.7,SIZE.d/1.7,.66);
 const molding=find(state.molding?.id);this.trimMaterial=mat(state.molding?.color||molding?.color||'#e4dfd5');this.rebuildWalls(this.itemData);
 }
 select(id){
 this.selectedId=id;this.dirty=true;this.applyWallVisibility();
 if(this.selectedHelper){this.scene.remove(this.selectedHelper);this.selectedHelper.geometry.dispose();this.selectedHelper.material.dispose();this.selectedHelper=null;}
 const obj=this.objects.get(id);if(!obj)return;
 this.selectedHelper=new THREE.BoxHelper(obj,'#a5c57c');this.selectedHelper.material.depthTest=false;this.selectedHelper.material.transparent=true;this.selectedHelper.material.opacity=.58;this.selectedHelper.renderOrder=99;this.scene.add(this.selectedHelper)
 }
 coords(e){const r=this.renderer.domElement.getBoundingClientRect();this.ndc.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);this.camera.updateMatrixWorld(true);this.root.updateMatrixWorld(true);this.ray.setFromCamera(this.ndc,this.camera)}
 pick(e){
 this.coords(e);let intersections=this.ray.intersectObjects([...this.objects.values()].filter(o=>o.visible),true);
 for(const hit of intersections){let o=hit.object,visible=true;while(o&&!o.userData.entityId){if(!o.visible)visible=false;o=o.parent}if(o&&visible&&o.visible)return {obj:o,point:hit.point}}
 return null;
 }
 onDown(e){
 if(e.cancelable)e.preventDefault();e.stopImmediatePropagation();
 this.pointerMap.set(e.pointerId,{x:e.clientX,y:e.clientY,button:e.button});
 try{this.renderer.domElement.setPointerCapture(e.pointerId)}catch{}
 if(this.pointerMap.size>1){
  if(this.drag)this.cancelDrag(false);
  this.controls.enabled=true;this.gesture='pinch';this.pinch=this.pinchState();return;
 }
 if(e.button===2||e.button===1||e.shiftKey){this.gesture='pan';return}
 if(this.mode==='Finishes'){this.coords(e);let hits=this.ray.intersectObjects([...this.walls.values()].filter(o=>o.visible),true);if(hits.length){this.finishSurface=hits[0].object.userData.surface||hits[0].object.parent.userData.surface;this.handlers.onSurface?.(this.finishSurface);this.gesture='idle';return}}
 const hit=this.pick(e);
 if(!hit){this.gesture='orbit';return}
 this.gesture='item';this.controls.enabled=false;let obj=hit.obj,id=obj.userData.entityId;let item=this.itemData.find(i=>i.id===id);
 const plane=new THREE.Plane(new THREE.Vector3(0,1,0),-hit.point.y);let point=new THREE.Vector3();if(!this.ray.ray.intersectPlane(plane,point))point.copy(hit.point);
 const offset=new THREE.Vector3(item.x,0,item.z).project(this.camera);
 this.drag={id,plane,floorOffset:new THREE.Vector2(offset.x-this.ndc.x,offset.y-this.ndc.y),current:{...item},origin:{...item},grabY:hit.point.y-item.y,pointerId:e.pointerId,ox:obj.position.x-point.x,oz:obj.position.z-point.z,startX:obj.position.x,startZ:obj.position.z,clientX:e.clientX,clientY:e.clientY,moved:false};
 this.handlers.onSelect?.(id);
 }
 pinchState(){const [a,b]=[...this.pointerMap.values()];return b?{distance:Math.hypot(a.x-b.x,a.y-b.y),x:(a.x+b.x)/2,y:(a.y+b.y)/2}:null}
 onMove(e){
 const prev=this.pointerMap.get(e.pointerId);if(!prev)return;
 e.preventDefault();e.stopImmediatePropagation();
 this.pointerMap.set(e.pointerId,{...prev,x:e.clientX,y:e.clientY});
 if(this.gesture==='pinch'){
  const now=this.pinchState();if(now&&this.pinch&&this.pinch.distance>4){this.controls.zoom(THREE.MathUtils.clamp(now.distance/this.pinch.distance,.7,1.4));this.controls.pan((now.x-this.pinch.x)*.5,(now.y-this.pinch.y)*.5)}this.pinch=now;return;
 }
 if(this.gesture==='orbit'||this.gesture==='pan'){const dx=e.clientX-prev.x,dy=e.clientY-prev.y;if(this.gesture==='orbit')this.controls.orbit(dx,dy);else this.controls.pan(dx,dy);return}
 if(!this.drag||e.pointerId!==this.drag.pointerId||this.pointerMap.size>1)return;
 let o=this.objects.get(this.drag.id);if(!o)return;this.coords(e);const p=floorPointer(new THREE.Raycaster(),this.camera,this.ndc,this.drag.floorOffset);
 if(isWallMount(BY_ID[this.drag.current.asset]))this.ray.ray.intersectPlane(this.drag.plane,p);
 if(Math.hypot(e.clientX-this.drag.clientX,e.clientY-this.drag.clientY)>(e.pointerType==='touch'?5:3))this.drag.moved=true;
 if(!this.drag.moved)return;
 this.grid.visible=this.snap;
 const item=this.drag.current;if(!item)return;
 let next;
 const a=BY_ID[item.asset];
 if(isWallMount(a)){
  let mount=null;
  // In perspective, cast directly onto a visible vertical wall. Overhead uses
  // the projected X/Z coordinate so placement works in both view systems.
  if(this.cameraMode==='walk'){
   let best=Infinity;
   for(const [wall,w] of Object.entries(WALLS)){
    if(!this.walls.get(wall).visible)continue;
    const normal=new THREE.Vector3(Math.sin(w.angle),0,Math.cos(w.angle));
    const plane=new THREE.Plane().setFromNormalAndCoplanarPoint(normal,new THREE.Vector3(w.x,0,w.z));
    const q=new THREE.Vector3();if(!this.ray.ray.intersectPlane(plane,q))continue;
    const u=wallLocal(wall,q.x,q.z).along,dist=q.distanceTo(this.ray.ray.origin);
    if(Math.abs(u)>w.length/2+.15||q.y<-.15||q.y>SIZE.h+.15||dist>=best)continue;
    best=dist;mount=mountWall(item,wall,u,q.y-this.drag.grabY,this.snap);
   }
  }
  if(!mount){const x=p.x+this.drag.ox,z=p.z+this.drag.oz,wall=nearestWall(x,z);mount=mountWall(item,wall,wallLocal(wall,x,z).along,item.y,this.snap)}
  next=mount&&!obstruction(mount,this.itemData,this.allowOverlap)?mount:item;
 }else if(isSurfaceAsset(a)){
  let best=null,dist=Infinity;
  for(const parent of this.itemData.filter(i=>canSupport(BY_ID[i.asset],a))){
   const pa=BY_ID[parent.asset];const pt=new THREE.Vector3();const plane=new THREE.Plane(new THREE.Vector3(0,1,0),-(renderY(parent,this.itemData)+supportHeight(pa,a)));
   if(!this.ray.ray.intersectPlane(plane,pt))continue;
   const loc=surfaceLocal(parent,pt.x,pt.z);
   if(Math.abs(loc.u)>pa.w/2+.12||Math.abs(loc.v)>pa.d/2+.12)continue;
   const candidate=mountSurface(item,parent,pt.x,pt.z,this.snap),d=pt.distanceTo(this.ray.ray.origin);
   if(candidate&&d<dist&&!obstruction(candidate,this.itemData,this.allowOverlap)){best=candidate;dist=d}
  }
  if(best)next=best;
  else if(item.supportId)next=item;
  else next=dragPlacement(item,p.x,p.z,this.itemData,this.snap,this.allowOverlap);
 }else next=dragPlacement(item,p.x,p.z,this.itemData,this.snap,this.allowOverlap);
 if(next===item||next.x===item.x&&next.y===item.y&&next.z===item.z&&next.wall===item.wall&&next.supportId===item.supportId&&next.rotation===item.rotation)return;
 this.drag.current=next;this.shadowDirty=true;
 const previewItems=this.itemData.map(i=>i.id===next.id?next:i.supportId===next.id?followSurface(i,next):i);
 const changed=a.type==='rug'?previewItems:previewItems.filter(q=>q.id===next.id||q.supportId===next.id);
 for(const q of changed){const obj=this.objects.get(q.id);if(obj){obj.position.set(q.x,renderY(q,previewItems),q.z);obj.rotation.y=q.rotation||0;}this.updateContact(q,previewItems);this.placeEmitter(q.id);}
 for(const q of changed.filter(i=>i.supportId)){const obj=this.objects.get(q.id);if(obj){obj.position.y=meshContactY(q,previewItems,this.objects);this.placeEmitter(q.id);this.updateContact(q,previewItems)}}
 if(isOpening(a)){this.rebuildWalls(previewItems);this.relight(previewItems)}
 if(this.selectedHelper)this.selectedHelper.update();this.dirty=true;
 }
 cancelDrag(release=true){const d=this.drag;if(!d)return;this.drag=null;this.grid.visible=false;this.setItems(this.itemData);this.controls.enabled=true;if(release){this.pointerMap.delete(d.pointerId);try{this.renderer.domElement.releasePointerCapture(d.pointerId)}catch{}}}
 onUp(e,unexpected=false){
 const prev=this.pointerMap.get(e.pointerId);
 if(!unexpected&&e.type==='pointerup'&&prev&&this.drag?.pointerId===e.pointerId&&(prev.x!==e.clientX||prev.y!==e.clientY))this.onMove(e);
 this.dirty=true;const was=this.pointerMap.delete(e.pointerId);if(!was&&!this.drag)return;
 if(e.cancelable)e.preventDefault();e.stopImmediatePropagation?.();
 if(this.drag?.pointerId===e.pointerId){
  if(e.type==='pointercancel'||unexpected){this.cancelDrag(false)}
  else{const d=this.drag;this.drag=null;this.grid.visible=false;this.dirty=true;this.controls.enabled=true;if(d.moved&&JSON.stringify(d.current)!==JSON.stringify(d.origin))this.handlers.onMove?.(d.id,d.current)}
 }
 if(this.pointerMap.size<2){this.gesture='idle';this.pinch=null}
 if(!unexpected)try{this.renderer.domElement.releasePointerCapture(e.pointerId)}catch{}
 }
 onKey(e){if(e.target.tagName==='INPUT'||e.target.tagName==='TEXTAREA'||e.target.tagName==='SELECT')return;if(this.cameraMode==='walk'&&['w','a','s','d'].includes(e.key.toLowerCase())){const forward=new THREE.Vector3();this.camera.getWorldDirection(forward);forward.y=0;forward.normalize();const right=new THREE.Vector3().crossVectors(forward,new THREE.Vector3(0,1,0));let v=e.key.toLowerCase()==='w'?forward:e.key.toLowerCase()==='s'?forward.multiplyScalar(-1):e.key.toLowerCase()==='a'?right.multiplyScalar(-1):right;v.multiplyScalar(.09);this.camera.position.add(v);this.controls.target.add(v);this.controls.update();this.dirty=true}}
 refreshHero(id){if(!this.itemData.some(i=>i.asset===id))return;if(this.drag){this.pendingHero=true;return}this.setItems(this.itemData)}
 animate(){
 if(this.drag?.sample){const sample=this.drag.sample;this.drag.sample=null;this.onMove(sample)}
 if(this.pendingHero&&!this.drag){this.pendingHero=false;this.setItems(this.itemData)}requestAnimationFrame(()=>this.animate());if(this.dirty){this.renderFrame();this.dirty=false}}
}
export function createThumbnailRenderer(compact=false){
 let renderer=new THREE.WebGLRenderer({antialias:!compact,alpha:false,preserveDrawingBuffer:true});renderer.setSize(compact?160:256,compact?138:220);renderer.setPixelRatio(1);renderer.shadowMap.enabled=!compact;renderer.shadowMap.type=THREE.PCFShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.04;renderer.outputColorSpace=THREE.SRGBColorSpace;
 let scene=new THREE.Scene();scene.background=new THREE.Color('#efede8');try{if(!compact)scene.environment=createDaylightEnvironment(renderer).texture;scene.environmentIntensity=.6}catch{}scene.add(new THREE.HemisphereLight('#fff8ed','#c5c0b5',1.05));let light=new THREE.DirectionalLight('#fff3dc',3.2);light.position.set(3,5,4);light.castShadow=true;light.shadow.mapSize.set(512,512);light.shadow.camera.left=-3;light.shadow.camera.right=3;light.shadow.camera.top=3;light.shadow.camera.bottom=-3;light.shadow.normalBias=.04;scene.add(light);let fill=new THREE.DirectionalLight('#e1e6ee',1.2);fill.position.set(-4,2,-2);scene.add(fill);
 let plane=new THREE.Mesh(new THREE.PlaneGeometry(30,30),new THREE.ShadowMaterial({color:'#9b998f',opacity:.22}));plane.rotation.x=-Math.PI/2;plane.position.y=-.012;plane.receiveShadow=true;scene.add(plane);
 let camera=new THREE.OrthographicCamera(-1.8,1.8,1.55,-1.55,.1,30);
 function thumbnail(a,color=a.color){let model=makeDisplayAsset(a,color,!compact);setShadows(model);scene.add(model);let size=new THREE.Box3().setFromObject(model);let center=size.getCenter(new THREE.Vector3()),dims=size.getSize(new THREE.Vector3());let scale=Math.max(dims.x,dims.y)*.76+Math.min(dims.z,dims.x)*.19;camera.left=-scale;camera.right=scale;camera.top=scale*.86;camera.bottom=-scale*.86;camera.position.copy(center).add(new THREE.Vector3(3.3,2.2,4.6));camera.lookAt(center);camera.updateProjectionMatrix();renderer.render(scene,camera);let img=renderer.domElement.toDataURL('image/webp',.85);scene.remove(model);return img;}
 return {thumbnail,dispose:()=>renderer.dispose()};
}
