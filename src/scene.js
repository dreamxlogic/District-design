import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { makeAsset, BY_ID, mat, finishTexture } from './assets.js';

import { ROOM as SIZE, GRID, movePlacement } from './placement.js';
function geometry(w,h,d){return new THREE.BoxGeometry(w,h,d)}
function box(group,w,h,d,material,x,y,z){const m=new THREE.Mesh(geometry(w,h,d),material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;group.add(m);return m}
function makeOutside(scene){
 const group=new THREE.Group();scene.add(group);
 const park=box(group,55,.12,35,mat('#a0aa80'),0,-.15,-16);
 const ground=mat('#8f9e76'),treeMat=mat('#687d52'),tree2=mat('#82945f'),trunk=mat('#826b50');
 let seed=43;const rnd=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
 for(let i=0;i<15;i++){let x=(rnd()-.5)*46,z=-7-rnd()*18,h=2+rnd()*3; const t=new THREE.Mesh(new THREE.CylinderGeometry(.09,.15,h,9),trunk);t.position.set(x,h/2,z);group.add(t);
 for(let k=0;k<3;k++){let leaf=new THREE.Mesh(new THREE.IcosahedronGeometry(.75+rnd()*.65,2),k%2?treeMat:tree2);leaf.position.set(x+(rnd()-.5)*1.6,h+(rnd()-.6)*1.2,z+(rnd()-.5)*1.6);leaf.scale.y=1.1;group.add(leaf)}}
 for(let i=0;i<7;i++){let x=-32+i*9.8,z=-35-rnd()*5,h=6+rnd()*13;const m=mat(['#b9c4c2','#c4c1b5','#a7b6ba'][i%3]);box(group,3.4,h,3.2,m,x,h/2,z);for(let y=2;y<h-.5;y+=3.0)for(let j=0;j<2;j++)box(group,.52,.66,.025,mat('#8ea4a6','shine'),x-1+j,y,z+1.62)}
 return group;
}
function setShadows(obj){obj.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}})}
function cloneFinish(finish,color,repeatX,repeatY){
 const t=finishTexture(finish.pattern,color); t.repeat.set(repeatX,repeatY);return new THREE.MeshStandardMaterial({map:t,roughness:finish.pattern==='tile'?.49:.87,side:THREE.DoubleSide})
}
export class StudioScene {
 constructor(container,handlers={}){
 this.container=container;this.handlers=handlers;
 this.scene=new THREE.Scene();this.scene.background=new THREE.Color('#d3e1df');this.scene.fog=new THREE.Fog('#d3e1df',27,66);
 this.renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:false});this.renderer.setPixelRatio(Math.min(1.65,window.devicePixelRatio||1));this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;this.renderer.shadowMap.autoUpdate=false;this.dirty=true;this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.12;this.renderer.outputColorSpace=THREE.SRGBColorSpace;container.appendChild(this.renderer.domElement);
 this.camera=new THREE.PerspectiveCamera(47,1,.05,100);this.controls=null;this.cameraMode='walk';
 this.root=new THREE.Group();this.scene.add(this.root);
 this.ambient=new THREE.HemisphereLight('#fff4e1','#b7c0b7',2.2);this.scene.add(this.ambient);
 this.sun=new THREE.DirectionalLight('#ffdbad',3.45);this.sun.position.set(6.5,8,-5.3);this.sun.castShadow=true;this.sun.shadow.mapSize.set(1024,1024);this.sun.shadow.camera.left=-8;this.sun.shadow.camera.right=8;this.sun.shadow.camera.top=8;this.sun.shadow.camera.bottom=-8;this.sun.shadow.camera.near=.5;this.sun.shadow.camera.far=27;this.sun.shadow.normalBias=.035;this.sun.shadow.bias=-.00015;this.sun.target.position.set(0,0,0);this.scene.add(this.sun,this.sun.target);
 this.fill=new THREE.DirectionalLight('#f3e8d7',1.05);this.fill.position.set(-4,6,7); this.scene.add(this.fill);
 this.warmLight=new THREE.PointLight('#ffd39a',9,7,2);this.warmLight.position.set(-3.0,1.9,-1.5);this.scene.add(this.warmLight);
 this.outside=makeOutside(this.scene);this.objects=new Map();this.itemData=[];this.ray=new THREE.Raycaster();this.ndc=new THREE.Vector2();this.selectedId=null;this.drag=null;this.pointerMap=new Map();this.snap=false;this.allowOverlap=false;this.mode='Furnish';this.finishSurface='back';
 this.floorGroup=new THREE.Group();this.root.add(this.floorGroup);this.walls=new Map();this.arch=new THREE.Group();this.root.add(this.arch);this._makeRoom();this._makeGrid();
 this.selectedHelper=null;this.setCamera('walk',true);
 this.resizeObserver=new ResizeObserver(()=>this.resize());this.resizeObserver.observe(container);this.resize();
 const canvas=this.renderer.domElement;canvas.addEventListener('pointerdown',this.onDown.bind(this),{capture:true});canvas.addEventListener('pointermove',this.onMove.bind(this),{capture:true});canvas.addEventListener('pointerup',this.onUp.bind(this),{capture:true});canvas.addEventListener('pointercancel',this.onUp.bind(this),{capture:true});
 window.addEventListener('keydown',this.onKey.bind(this));
 this.animate();
 }
 _makeRoom(){
 const w=SIZE.w,d=SIZE.d,h=SIZE.h;
 box(this.floorGroup,w,.15,d,mat('#b19373','wood'),0,-.09,0);
 let seed=9;const rnd=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
 this.planks=[];
 for(let r=0;r<35;r++){let z=-d/2+.1+r*.20, x=-w/2, len=.65+(r%4)*.34;while(x<w/2-.001){let end=Math.min(w/2,x+len);let tone=new THREE.Color('#c49b6c').multiplyScalar(.84+rnd()*.24);let m=box(this.floorGroup,end-x-.008,.021,.192,mat(tone.getStyle(),'wood'),(x+end)/2,-.002,z);this.planks.push(m);x=end;len=1.6+rnd()*.95}}
 let wallM=mat('#dfd1bb');
 const back=box(this.arch,5.2,h,.13,wallM,-1.9,h/2,-d/2);back.userData.surface='back';this.walls.set('back',back);
 const left=box(this.arch,.13,h,d,wallM,-w/2,h/2,0);left.userData.surface='left';this.walls.set('left',left);
 const right=box(this.arch,.13,h,d,wallM,w/2,h/2,0);right.userData.surface='right';this.walls.set('right',right);right.visible=false;
 this.ceiling=box(this.arch,w,.12,d,mat('#f2ebda'),0,h+.065,0);this.ceiling.castShadow=false;this.ceiling.receiveShadow=true;
 const baseM=mat('#dbd3c3');this.trim=[];
 this.trim.push(box(this.arch,5.1,.09,.07,baseM,-1.9,.047,-d/2+.1));
 this.trim.push(box(this.arch,.07,.09,d,baseM,-w/2+.1,.047,0));
 let windowW=3.8,leftX=.72,center=leftX+windowW/2,z=-d/2;let wm=mat('#333837','metal');
 box(this.arch,windowW,.20,.18,wallM,center,h-.10,z);box(this.arch,windowW,.10,.18,wallM,center,.055,z);
 for(let i=0;i<4;i++){let x=leftX+i*windowW/3;box(this.arch,.052,h-.23,.14,wm,x,(h-.12)/2,z);if(i<3){const glass=box(this.arch,windowW/3-.05,h-.27,.015,mat('#b8d5d7','glass'),x+windowW/6,(h-.12)/2,z);glass.castShadow=false;glass.receiveShadow=false}}
 for(let y of [.12,h-.22])box(this.arch,windowW,.05,.12,wm,center,y,z);
 // folded curtains at the edges of glazing
 for(let side of [0,1]){let x=side?4.35:.87;const c=new THREE.Group();c.position.set(x,0,z+.14);for(let i=0;i<11;i++){let xx=(i-5)*.047;box(c,.055,h-.09,.08+Math.cos(i*1.7)*.041,mat('#ded1b8','fabric'),xx,(h-.09)/2,Math.sin(i*1.7)*.04)}this.arch.add(c)}
 }
 _makeGrid(){
 const vertices=[],major=[];
 for(let x=-SIZE.w/2;x<=SIZE.w/2+.001;x+=GRID){const p=Math.abs(x*2-Math.round(x*2))<.001?major:vertices;p.push(x,.018,-SIZE.d/2,x,.018,SIZE.d/2)}
 for(let z=-SIZE.d/2;z<=SIZE.d/2+.001;z+=GRID){const p=Math.abs(z*2-Math.round(z*2))<.001?major:vertices;p.push(-SIZE.w/2,.018,z,SIZE.w/2,.018,z)}
 this.grid=new THREE.Group();
 for(const [points,opacity] of [[vertices,.17],[major,.37]]){let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));const line=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:'#61734e',transparent:true,opacity,depthWrite:false}));this.grid.add(line)}
 this.grid.visible=false;this.root.add(this.grid);
 }
 setSnap(value){this.snap=!!value;this.grid.visible=this.snap;this.dirty=true}
 resize(){
 let w=Math.max(1,this.container.clientWidth),h=Math.max(1,this.container.clientHeight);this.renderer.setSize(w,h,false);this.dirty=true;if(this.camera.isPerspectiveCamera){this.camera.aspect=w/h;this.camera.updateProjectionMatrix()}else{let ratio=w/h,scale=this.cameraMode==='overhead'?8.5:7.8;this.camera.left=-scale*ratio/2;this.camera.right=scale*ratio/2;this.camera.top=scale/2;this.camera.bottom=-scale/2;this.camera.updateProjectionMatrix()}
 }
 setCamera(mode,initial=false){
 this.cameraMode=mode;
 if(this.controls)this.controls.dispose();let camera;
 if(mode==='overhead'||mode==='iso'||mode==='cut'){
 camera=new THREE.OrthographicCamera(-5,5,5,-5,.1,100);
 if(mode==='overhead'){camera.position.set(0,14,.001);camera.up.set(0,0,-1)}
 else if(mode==='iso'){camera.position.set(10,10,11)}
 else{camera.position.set(9,8,10)}
 }else{camera=new THREE.PerspectiveCamera(63,1,.05,100);camera.position.set(3.90,1.92,3.22)}
 this.camera=camera;this.controls=new OrbitControls(camera,this.renderer.domElement);this.controls.enableDamping=true;this.controls.dampingFactor=.24;this.controls.rotateSpeed=.32;this.controls.panSpeed=.45;this.controls.zoomSpeed=.42;this.controls.enablePan=true;this.controls.minDistance=1.15;this.controls.maxDistance=18;this.controls.minZoom=.65;this.controls.maxZoom=2.6;this.controls.target.set(mode==='walk'?-0.68:0,mode==='walk'?1.0:.10,mode==='walk'?-1.4:-.4);this.controls.maxPolarAngle=Math.PI/2-.025;this.controls.minPolarAngle=.001;
 if(mode==='overhead'){this.controls.enableRotate=false;this.controls.target.set(0,0,0);this.controls.screenSpacePanning=true}
 this.controls.addEventListener("change",()=>{this.dirty=true});this.controls.update();this.resize();
 this.walls.get('left').visible=true;this.walls.get('right').visible=false;
 if(mode==='overhead')this.walls.get('back').visible=false;else this.walls.get('back').visible=true;
 this.outside.visible=mode==='walk';this.ceiling.visible=mode==='walk';if(mode==='cut')this.controls.target.set(0,.25,-.4);
 if(!initial)this.handlers.onCamera?.(mode)
 }
 zoom(delta){if(this.camera.isOrthographicCamera){this.camera.zoom=THREE.MathUtils.clamp(this.camera.zoom*delta,this.controls.minZoom,this.controls.maxZoom);this.camera.updateProjectionMatrix();this.dirty=true}else{const d=this.camera.position.clone().sub(this.controls.target);this.camera.position.copy(this.controls.target).add(d.setLength(THREE.MathUtils.clamp(d.length()/delta,this.controls.minDistance,this.controls.maxDistance)));this.controls.update()}}
 setTime(value,lamps=true){let light=Number(value);let f=light/100;this.sun.intensity=.16+f*3.3;this.ambient.intensity=.8+f*1.25;this.fill.intensity=.4+f*.65;this.warmLight.intensity=lamps?13*(1.6-f):0;this.scene.background.set(new THREE.Color('#737a8d').lerp(new THREE.Color('#d3e1df'),f));this.renderer.toneMappingExposure=1.1;this.dirty=true}
 setItems(items){
 this.dirty=true;this.itemData=items;
 let ids=new Set(items.map(i=>i.id));
 for(let [id,o] of this.objects)if(!ids.has(id)){this.root.remove(o);this.objects.delete(id);}
 for(const item of items){let a=BY_ID[item.asset];if(!a)continue;let obj=this.objects.get(item.id);
 if(!obj||obj.userData.color!==item.color){if(obj)this.root.remove(obj);obj=makeAsset(a,item.color);obj.userData.entityId=item.id;obj.userData.color=item.color;obj.userData.asset=item.asset;setShadows(obj);this.root.add(obj);this.objects.set(item.id,obj);}
 obj.position.set(item.x,item.y||0,item.z);obj.rotation.y=item.rotation||0;}
 if(this.selectedId)this.select(this.selectedId);
 }
 setFinish(state,finishes){
 const finishKey=JSON.stringify(state);if(this.finishKey===finishKey)return;this.finishKey=finishKey;this.dirty=true;
 const find=id=>finishes.find(f=>f.id===id);
 for(const [side,m]of this.walls){const f=find(state[side]?.id);if(f){m.material=cloneFinish(f,state[side]?.color||f.color,side==='back'?3:4,2)}else m.material=mat('#dfd1bb');}
 const floor=find(state.floor?.id);if(floor){let col=state.floor.color||floor.color;for(let i=0;i<this.planks.length;i++){let c=new THREE.Color(col).multiplyScalar(.88+(i%11)*.021);this.planks[i].material=mat(c.getStyle(),floor.pattern==='tile'?'flat':'wood')}}
 else{for(let i=0;i<this.planks.length;i++){let c=new THREE.Color('#c49b6c').multiplyScalar(.84+(i%11)*.022);this.planks[i].material=mat(c.getStyle(),'wood')}}
 const molding=find(state.molding?.id);for(const t of this.trim)t.material=mat(state.molding?.color||molding?.color||'#dbd3c3');
 }
 select(id){
 this.selectedId=id;this.dirty=true;
 if(this.selectedHelper){this.scene.remove(this.selectedHelper);this.selectedHelper.geometry.dispose();this.selectedHelper.material.dispose();this.selectedHelper=null;}
 const obj=this.objects.get(id);if(!obj)return;
 this.selectedHelper=new THREE.BoxHelper(obj,'#a5c57c');this.selectedHelper.material.depthTest=false;this.selectedHelper.material.transparent=true;this.selectedHelper.material.opacity=.92;this.selectedHelper.renderOrder=99;this.scene.add(this.selectedHelper)
 }
 coords(e){const r=this.renderer.domElement.getBoundingClientRect();this.ndc.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);this.ray.setFromCamera(this.ndc,this.camera)}
 pick(e){
 this.coords(e);let intersections=this.ray.intersectObjects([...this.objects.values()],true);
 for(const hit of intersections){let o=hit.object;while(o&&!o.userData.entityId)o=o.parent;if(o)return {obj:o,point:hit.point}}
 return null;
 }
 onDown(e){
 this.pointerMap.set(e.pointerId,[e.clientX,e.clientY]);
 if(this.pointerMap.size>1){if(this.drag){this.cancelDrag();}return}
 if(e.button===2||e.button===1)return;
 if(this.mode==='Finishes'){this.coords(e);let hits=this.ray.intersectObjects([...this.walls.values()].filter(o=>o.visible),false);if(hits.length){this.finishSurface=hits[0].object.userData.surface;this.handlers.onSurface?.(this.finishSurface);return}}
 let hit=this.pick(e);
 if(!hit){return}
 e.stopImmediatePropagation();e.preventDefault();this.controls.enabled=false;let obj=hit.obj,id=obj.userData.entityId;let item=this.itemData.find(i=>i.id===id);
 const plane=new THREE.Plane(new THREE.Vector3(0,1,0),-(item.y||0));let point=new THREE.Vector3();this.ray.ray.intersectPlane(plane,point);
 this.drag={id,plane,pointerId:e.pointerId,ox:obj.position.x-point.x,oz:obj.position.z-point.z,startX:obj.position.x,startZ:obj.position.z,clientX:e.clientX,clientY:e.clientY,moved:false};
 this.renderer.domElement.setPointerCapture(e.pointerId);this.handlers.onSelect?.(id);
 }
 onMove(e){
 if(!this.drag||e.pointerId!==this.drag.pointerId||this.pointerMap.size>1)return;
 e.preventDefault();e.stopImmediatePropagation();let o=this.objects.get(this.drag.id);if(!o)return;this.coords(e);const p=new THREE.Vector3();if(!this.ray.ray.intersectPlane(this.drag.plane,p))return;
 if(Math.hypot(e.clientX-this.drag.clientX,e.clientY-this.drag.clientY)>(e.pointerType==='touch'?9:5))this.drag.moved=true;
 if(!this.drag.moved)return;
 const item=this.itemData.find(i=>i.id===this.drag.id);if(!item)return;
 const next=movePlacement({...item,x:o.position.x,z:o.position.z},p.x+this.drag.ox,p.z+this.drag.oz,this.itemData,this.snap,this.allowOverlap);
 o.position.x=next.x;o.position.z=next.z;if(this.selectedHelper)this.selectedHelper.update();this.dirty=true;
 }
 cancelDrag(){const d=this.drag;if(!d)return;const o=this.objects.get(d.id);if(o){o.position.x=d.startX;o.position.z=d.startZ;this.selectedHelper?.update();this.dirty=true}this.drag=null;this.controls.enabled=true;try{this.renderer.domElement.releasePointerCapture(d.pointerId)}catch{}}
 onUp(e){this.pointerMap.delete(e.pointerId);if(!this.drag)return;if(e.pointerId!==this.drag.pointerId)return;e.stopImmediatePropagation();e.preventDefault();if(e.type==='pointercancel'){this.cancelDrag();return}let d=this.drag,o=this.objects.get(d.id);this.drag=null;this.controls.enabled=true;try{this.renderer.domElement.releasePointerCapture(e.pointerId)}catch{}if(d.moved&&o&&(Math.abs(o.position.x-d.startX)>.0001||Math.abs(o.position.z-d.startZ)>.0001))this.handlers.onMove?.(d.id,o.position.x,o.position.z);}
 onKey(e){if(e.target.tagName==='INPUT'||e.target.tagName==='TEXTAREA'||e.target.tagName==='SELECT')return;if(this.cameraMode==='walk'&&['w','a','s','d'].includes(e.key.toLowerCase())){const forward=new THREE.Vector3();this.camera.getWorldDirection(forward);forward.y=0;forward.normalize();const right=new THREE.Vector3().crossVectors(forward,new THREE.Vector3(0,1,0));let v=e.key.toLowerCase()==='w'?forward:e.key.toLowerCase()==='s'?forward.multiplyScalar(-1):e.key.toLowerCase()==='a'?right.multiplyScalar(-1):right;v.multiplyScalar(.09);this.camera.position.add(v);this.controls.target.add(v)}}
 animate(){requestAnimationFrame(()=>this.animate());this.controls?.update();if(this.dirty){this.renderer.shadowMap.needsUpdate=true;this.renderer.render(this.scene,this.camera);this.dirty=false}}
}
export function createThumbnailRenderer(){
 let renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true});renderer.setSize(256,220);renderer.setPixelRatio(1);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;renderer.outputColorSpace=THREE.SRGBColorSpace;
 let scene=new THREE.Scene();scene.background=new THREE.Color('#efede8');scene.add(new THREE.HemisphereLight('#fff8ed','#c5c0b5',2.5));let light=new THREE.DirectionalLight('#fff3dc',3.5);light.position.set(3,5,4);light.castShadow=true;light.shadow.mapSize.set(512,512);light.shadow.camera.left=-3;light.shadow.camera.right=3;light.shadow.camera.top=3;light.shadow.camera.bottom=-3;light.shadow.normalBias=.04;scene.add(light);let fill=new THREE.DirectionalLight('#e1e6ee',1.2);fill.position.set(-4,2,-2);scene.add(fill);
 let plane=new THREE.Mesh(new THREE.PlaneGeometry(30,30),new THREE.ShadowMaterial({color:'#9b998f',opacity:.22}));plane.rotation.x=-Math.PI/2;plane.position.y=-.012;plane.receiveShadow=true;scene.add(plane);
 let camera=new THREE.OrthographicCamera(-1.8,1.8,1.55,-1.55,.1,30);
 function thumbnail(a,color=a.color){let model=makeAsset(a,color);scene.add(model);let size=new THREE.Box3().setFromObject(model);let center=size.getCenter(new THREE.Vector3()),dims=size.getSize(new THREE.Vector3());let scale=Math.max(dims.x,dims.y)*.76+Math.min(dims.z,dims.x)*.19;camera.left=-scale;camera.right=scale;camera.top=scale*.86;camera.bottom=-scale*.86;camera.position.copy(center).add(new THREE.Vector3(3.3,2.2,4.6));camera.lookAt(center);camera.updateProjectionMatrix();renderer.render(scene,camera);let img=renderer.domElement.toDataURL('image/webp',.85);scene.remove(model);return img;}
 return {thumbnail,dispose:()=>renderer.dispose()};
}
