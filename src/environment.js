import * as THREE from 'three';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';

const BASE=import.meta.env?.BASE_URL || './';
// Real, CC0 HDR photographic radiance and a high-resolution rooftop photo.
export function loadPhotographicEnvironment(){
 const lighting=new HDRLoader().loadAsync(BASE+'scans/studio-light.hdr?v=04').then(t=>{t.mapping=THREE.EquirectangularReflectionMapping;return t});
 const backdrop=new THREE.TextureLoader().loadAsync(BASE+'scans/city-panorama.jpg?v=04').then(t=>{t.mapping=THREE.EquirectangularReflectionMapping;t.colorSpace=THREE.SRGBColorSpace;return t});
 return {lighting,backdrop};
}

const v=new THREE.Vector3();
const dummy=new THREE.Object3D();
function rng(seed){return()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296)}
function material(hex,roughness=.85,metalness=0){return new THREE.MeshStandardMaterial({color:hex,roughness,metalness})}
function batch(group,geo,mat,instances){
 if(!instances.length)return;
 const mesh=new THREE.InstancedMesh(geo,mat,instances.length);
 for(let i=0;i<instances.length;i++){
  const {p,s,r,c}=instances[i];dummy.position.set(...p);dummy.scale.set(...s);dummy.rotation.set(...(r||[0,0,0]));dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);if(c)mesh.setColorAt(i,new THREE.Color(c));
 }
 mesh.computeBoundingSphere();group.add(mesh);return mesh;
}
// Original HDR sky & ground radiance. This is not an imported photograph.
// The extended light source supports warm highlights and cool window reflections.
export function createDaylightEnvironment(renderer){
 const w=256,h=128,data=new Float32Array(w*h*4),sun=new THREE.Vector3(.55,.48,-.69).normalize();
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const theta=(y+.5)/h*Math.PI,phi=(x+.5)/w*2*Math.PI;
  v.set(-Math.cos(phi)*Math.sin(theta),Math.cos(theta),Math.sin(phi)*Math.sin(theta));
  const horizon=Math.pow(Math.max(0,1-Math.abs(v.y)),3),sky=Math.max(0,v.y);
  const disc=Math.pow(Math.max(0,v.dot(sun)),240)*33;
  const i=(y*w+x)*4;
  if(v.y>0){data[i]=.38+.55*horizon+.20*sky+disc;data[i+1]=.53+.45*horizon+.20*sky+disc*.82;data[i+2]=.78+.27*horizon+.25*sky+disc*.57}
  else {data[i]=.25+.30*horizon;data[i+1]=.21+.31*horizon;data[i+2]=.15+.34*horizon}
  data[i+3]=1;
 }
 const hdr=new THREE.DataTexture(data,w,h,THREE.RGBAFormat,THREE.FloatType);
 hdr.mapping=THREE.EquirectangularReflectionMapping;hdr.needsUpdate=true;
 const pmrem=new THREE.PMREMGenerator(renderer),map=pmrem.fromEquirectangular(hdr);hdr.dispose();pmrem.dispose();return map;
}
export function makeCityExterior(scene){
 const group=new THREE.Group();group.name='Exterior city and planted terrace';scene.add(group);
 const random=rng(876),boxes=[],frames=[],glazing=[],roof=[],trunks=[],leaves=[];
 const color=['#a6aeab','#b7b3a8','#9dabab','#c9c7bd','#929f9f'];
 const glass=['#708992','#a2b5bc','#b1c0c1','#5d7883','#c4cbc6'];
 // Buildings with horizontal slabs, mullions, roof plant, alternating window reflections.
 for(let i=0;i<18;i++){
  const xx=-36+i*4.2+(random()-.5)*1.6,zz=-19-(i%4)*3.7-random()*5;
  const width=2.8+random()*2.4,depth=2.2+random()*2.3,height=5+random()*13;
  boxes.push({p:[xx,height/2,zz],s:[width,height,depth],c:color[i%color.length]});
  roof.push({p:[xx,height+.13,zz],s:[width+.18,.26,depth+.18]},{p:[xx+.35,height+.60,zz-.20],s:[width*.45,.75,depth*.42]});
  const columns=Math.max(2,Math.floor(width/.79)),floors=Math.floor(height/1.08);
  for(let floor=1;floor<floors;floor++){
   const y=.45+floor*1.08;frames.push({p:[xx,y-.44,zz+depth/2+.035],s:[width+.055,.075,.10]});
   for(let col=0;col<columns;col++){
    const x=xx-width/2+(col+.5)*width/columns;
    glazing.push({p:[x,y,zz+depth/2+.017],s:[width/columns*.76,.84,.035],c:glass[Math.floor(random()*glass.length)]});
    frames.push({p:[x,y,zz+depth/2+.041],s:[.035,.84,.04]});
   }
  }
 }
 batch(group,new THREE.BoxGeometry(1,1,1),material('#ffffff'),boxes);
 batch(group,new THREE.BoxGeometry(1,1,1),material('#e2e0d7'),frames);
 batch(group,new THREE.BoxGeometry(1,1,1),material('#c7c8bd'),roof);
 batch(group,new THREE.BoxGeometry(1,1,1),material('#ffffff',.26,.13),glazing);
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(90,65),material('#9da487'));
 ground.position.set(0,-.17,-24);ground.rotation.x=-Math.PI/2;group.add(ground);
 // Layered tree canopies: original irregular clustered leaves instead of giant spherical crowns.
 for(let i=0;i<26;i++){
  const x=(random()-.5)*48,z=-7.5-random()*15,h=2.1+random()*2.0;
  trunks.push({p:[x,h*.34,z],s:[.095,h*.68,.095],r:[0,0,(random()-.5)*.13]});
  const radius=.68+random()*.57;
  for(let j=0;j<120;j++){
   const a=random()*Math.PI*2,b=Math.acos(2*random()-1),r=radius*Math.cbrt(random()),scale=.13+random()*.23;
   const c=new THREE.Color(['#526837','#768543','#61733d','#969d62','#465f38'][Math.floor(random()*5)]);
   leaves.push({p:[x+r*Math.sin(b)*Math.cos(a),h*.76+r*Math.cos(b)*1.08,z+r*Math.sin(b)*Math.sin(a)],s:[scale,scale*(.8+random()*.45),scale],r:[random()*3,random()*3,random()*3],c:c.getHex()});
  }
 }
 batch(group,new THREE.CylinderGeometry(.80,1,1,7),material('#716149'),trunks);
 const foliage=batch(group,new THREE.IcosahedronGeometry(1,0),material('#fff',.98),leaves);
 // Preserve the procedural landscape as a loading/offline fallback.
 group.userData.fallbackScenery=[...group.children];
 // A slim dark balcony rail just beyond the back glazing, with physical spacing.
 const rail=[];
 for(let i=0;i<19;i++)rail.push({p:[-4.5+i*.5,.55,-4.43],s:[.042,1.1,.042]});
 rail.push({p:[0,1.12,-4.43],s:[9.15,.065,.065]},{p:[0,.14,-4.43],s:[9.15,.047,.047]});
 batch(group,new THREE.BoxGeometry(1,1,1),material('#4c4d45',.39,.47),rail);
 const balcony=new THREE.Mesh(new THREE.BoxGeometry(9.1,.14,1.18),material('#b6afa2'));balcony.position.set(0,-.085,-4.09);group.add(balcony);
 return group;
}
