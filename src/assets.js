import * as THREE from 'three';
import { surfaceMaterial as photographicMaterial } from './scannedMaterials.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const colors = {
 cream:'#d7c9b5', linen:'#e4ddce', taupe:'#aba18e', moss:'#657050', caramel:'#a66c43', charcoal:'#403e39',
 walnut:'#69462d', oak:'#ba9062', black:'#32322f', white:'#f1eee7', clay:'#b57564', blue:'#5c7880', brass:'#ad8d53'
};
const assets=[
 ['linden','Furnish','Chairs','Linden Armchair',1290,'lounge','caramel',1.03,.90,1.02],
 ['vale','Furnish','Chairs','Vale Accent Chair',890,'barrel','linen',1.02,.94,.96],
 ['rivermere','Furnish','Chairs','Rivermere Lounge',760,'wovenchair','cream',.90,.90,.98],
 ['huxley','Furnish','Chairs','Huxley Swivel Chair',1120,'barrel','moss',.96,.93,.88],
 ['orwell','Furnish','Chairs','Orwell Lounge Chair',980,'metalchair','linen',.91,.88,.92],
 ['marlow','Furnish','Chairs','Marlow Accent Chair',1050,'tubchair','cream',1.02,.93,.84],
 ['sonoma','Furnish','Sofas','Sonoma Sectional',3100,'sectional','linen',3.25,1.65,.86],
 ['aline','Furnish','Sofas','Aline Sofa',2450,'sofa','cream',2.70,1.04,.93],
 ['luna','Furnish','Sofas','Luna Curved Sofa',2700,'curvedsofa','moss',2.75,1.05,.91],
 ['harbor','Furnish','Sofas','Harbor Loveseat',1650,'sofa','taupe',1.85,.96,.92],
 ['caspian','Furnish','Tables','Caspian Stone Coffee Table',990,'sculpturaltable','oak',1.22,.73,.43],
 ['archer','Furnish','Tables','Archer Round Table',790,'roundtable','walnut',1.35,1.35,.42],
 ['milo','Furnish','Tables','Milo Side Table',320,'sidetable','oak',.55,.55,.56],
 ['atlas','Furnish','Tables','Atlas Dining Table',1450,'diningtable','oak',1.8,.94,.76],
 ['nook','Furnish','Tables','Nook Writing Desk',870,'desk','walnut',1.4,.65,.77],
 ['lark','Furnish','Beds','Lark Upholstered Bed',1850,'bed','linen',1.9,2.22,1.25],
 ['bento','Furnish','Storage','Bento Sideboard',1320,'sideboard','oak',1.9,.49,.78],
 ['shelf','Furnish','Storage','Alder Bookshelf',1050,'bookcase','walnut',1.3,.39,2.15],
 ['walldiv','Build','Walls','Interior Wall',250,'wall','cream',2.5,.14,3.0],
 ['halfwall','Build','Walls','Half Wall',145,'halfwall','cream',2.2,.16,1.12],
 ['glassdiv','Build','Partitions','Glass Partition',410,'glassdiv','black',2.5,.12,2.8],
 ['slats','Build','Partitions','Oak Slat Divider',520,'slats','oak',1.9,.23,2.7],
 ['door','Build','Doors','Panel Door',550,'door','oak',.96,.17,2.15],
 ['window','Build','Windows','Picture Window',820,'window','black',2.2,.18,1.55],
 ['panoramic','Build','Windows','Panoramic Glazing',1890,'window','black',3.65,.18,3.10],
 ['casement','Build','Windows','Double Casement',680,'window','white',1.6,.18,1.35],
 ['frenchdoor','Build','Doors','Glazed French Door',980,'door','black',1.64,.18,2.25],
 ['arc','Lighting','Floor lamps','Arc Floor Lamp',340,'arclamp','brass',1.35,.6,2.13],
 ['mushroom','Lighting','Table lamps','Mushroom Lamp',145,'tablelamp','cream',.43,.43,.55],
 ['pendant','Lighting','Ceiling lights','Opal Pendant',280,'pendant','cream',.62,.62,.48],
 ['sconce','Lighting','Wall lights','Halo Wall Sconce',195,'sconce','brass',.32,.24,.42],
 ['pillar','Lighting','Floor lamps','Pillar Floor Lamp',270,'floorlamp','black',.46,.46,1.76],
 ['havenplant','Decor','Plants','Haven Potted Plant',180,'ficus','moss',.88,.88,1.12],
 ['olive','Decor','Plants','Olive Tree',195,'tree','moss',.82,.82,2.2],
 ['ficus','Decor','Plants','Fiddle Leaf Fig',160,'ficus','moss',.72,.77,1.78],
 ['palm','Decor','Plants','Palm',220,'palm','moss',.91,.91,2.1],
 ['wool','Decor','Rugs','Woven Wool Rug',475,'rug','cream',2.95,2.14,.035],
 ['woolgrand','Decor','Rugs','Grand Woven Wool Rug',675,'rug','cream',4.40,3.22,.035],
 ['jute','Decor','Rugs','Natural Jute Runner',195,'rug','oak',1.32,2.38,.03],
 ['abstract','Decor','Artwork','Olive Horizon',280,'art','moss',.87,.06,1.0],
 ['mirror','Decor','Mirrors','Ellipse Mirror',230,'mirror','brass',.64,.09,1.05],
 ['ceramic','Decor','Accessories','Alba Ceramic Vessel',85,'vase','cream',.27,.27,.36],
 ['vase','Decor','Accessories','Stoneware Vase',55,'vase','white',.28,.28,.45],
 ['bloom','Decor','Accessories','Hydrangea Arrangement',145,'vase','cream',.46,.46,.57],
 ['bowl','Decor','Accessories','Travertine Catchall',75,'bowl','cream',.34,.34,.12],
 ['scatter','Decor','Accessories','Tailored Linen Pillow',85,'pillow','moss',.49,.22,.445],
 ['books','Decor','Accessories','Table Books',65,'books','cream',.4,.28,.14],
 ['curtain','Decor','Curtains','Linen Drapes',380,'curtain','linen',1.08,.19,2.65],
 ['sheer','Decor','Curtains','Full Height Sheer',460,'curtain','linen',.64,.19,3.12],
 ['cedar','Furnish','Tables','Cedar Sculptural Table',640,'sculpturaltable','oak',1.24,.73,.42],
 ['boucle','Furnish','Chairs','Alba Bouclé Lounge',1190,'tubchair','cream',1.14,1.0,.92],
].map(([id,mode,category,name,price,type,color,w,d,h])=>({id,mode,category,name,price,type,color:colors[color]||color,w,d,h}));
export const CATALOG=assets;
export const BY_ID=Object.fromEntries(assets.map(a=>[a.id,a]));
export const PALETTES={
 fabric:[colors.linen,colors.cream,colors.taupe,colors.moss,colors.clay,colors.blue,colors.charcoal],
 leather:[colors.caramel,'#79523d','#c6a582','#4f5845','#343530'],
 wood:[colors.oak,colors.walnut,'#927456','#d0b08a','#4a392d',colors.white],
 metal:[colors.brass,colors.black,'#797e7d',colors.white],
 decor:[colors.cream,colors.moss,colors.clay,colors.blue,colors.charcoal,colors.white],
 build:[colors.cream,colors.white,colors.oak,colors.black]
};
export function paletteFor(a){if(['lounge'].includes(a.type))return PALETTES.leather;if(['roundtable','sidetable','diningtable','desk','sideboard','bookcase','door','slats'].includes(a.type))return PALETTES.wood;if(a.mode==='Build')return PALETTES.build;if(a.mode==='Lighting')return PALETTES.metal;if(a.mode==='Decor')return PALETTES.decor;return PALETTES.fabric}
export const FINISHES=[
 {id:'oat',category:'Paint',name:'Oat Milk',color:'#e0d6c5',price:3,pattern:'paint'},
 {id:'white',category:'Paint',name:'Gallery White',color:'#f4f0e7',price:3,pattern:'paint'},
 {id:'sage',category:'Paint',name:'Soft Sage',color:'#9ca68b',price:4,pattern:'paint'},
 {id:'clay',category:'Paint',name:'Clay Rose',color:'#b77f6c',price:4,pattern:'paint'},
 {id:'night',category:'Paint',name:'Midnight',color:'#38484e',price:5,pattern:'paint'},
 {id:'sand',category:'Paint',name:'Warm Sand',color:'#c6ad90',price:4,pattern:'paint'},
 {id:'flax',category:'Wallpaper',name:'Flax Linen',color:'#d3c2a7',price:24,pattern:'linen'},
 {id:'claypaper',category:'Wallpaper',name:'Clay Texture',color:'#cdb49b',price:28,pattern:'plaster'},
 {id:'botanical',category:'Wallpaper',name:'Soft Botanical',color:'#d2dcc3',price:26,pattern:'botanical'},
 {id:'stripe',category:'Wallpaper',name:'Pale Stripe',color:'#e0d2bc',price:22,pattern:'stripe'},
 {id:'mist',category:'Wallpaper',name:'Mist Landscape',color:'#a9b19a',price:30,pattern:'plaster'},
 {id:'arc',category:'Wallpaper',name:'Arc Pattern',color:'#d9cbb5',price:27,pattern:'arc'},
 {id:'oakfloor',category:'Flooring',name:'Natural Oak',color:'#be9a72',price:18,pattern:'wood'},
 {id:'walnutfloor',category:'Flooring',name:'Smoked Walnut',color:'#705139',price:22,pattern:'wood'},
 {id:'bleachfloor',category:'Flooring',name:'Bleached Oak',color:'#d5c2a4',price:20,pattern:'wood'},
 {id:'stone',category:'Tile',name:'Warm Travertine',color:'#c9bda9',price:30,pattern:'tile'},
 {id:'ivory',category:'Tile',name:'Ivory Ceramic',color:'#e1dfd1',price:24,pattern:'tile'},
 {id:'terracotta',category:'Tile',name:'Terracotta',color:'#a26042',price:26,pattern:'tile'},
 {id:'crown',category:'Molding',name:'Classic Cream',color:'#f1eee3',price:5,pattern:'paint'},
 {id:'base',category:'Molding',name:'Warm White',color:'#e7e1d4',price:5,pattern:'paint'},
];
const textureCache={};
function rng(seed) {let s=seed;return()=>((s=(s*1664525+1013904223)>>>0)/4294967296)}
function tex(kind){
 if(textureCache[kind])return textureCache[kind];
 const c=document.createElement('canvas');const n=512;c.width=c.height=n;const g=c.getContext('2d');const rand=rng(29),data=g.getImageData(0,0,n,n);
 const row=new Float32Array(n);for(let i=0;i<n;i++)row[i]=rand();
 for(let i=0;i<data.data.length;i+=4){
  const x=(i/4)%n,y=Math.floor(i/(4*n)),noise=(rand()-.5)*12;let k=194;
  if(kind==='wood'){
   const warp=y+5*Math.sin(x*.012)+2.2*Math.sin(x*.032+y*.018);
   const f=Math.sin(warp*.29+Math.sin(x*.009)*.8),g1=Math.sin(warp*1.7+Math.sin(x*.025)*.35);
   k=194+f*11+g1*5+(row[Math.max(0,Math.min(n-1,Math.round(warp)))]-.5)*10+noise*.32;
  }else if(kind==='fabric'){
   const warp=Math.sin(x*1.35+Math.sin(y*.12)*.30),weft=Math.sin(y*1.49+Math.sin(x*.16)*.35);
   k=218+warp*7+weft*7+warp*weft*5+noise*.8;
  }else if(kind==='rug'){
   const rowWave=Math.sin(y*1.05+Math.sin(x*.17)*.44),loops=Math.cos(x*.88+Math.sin(y*.29)*.75);
   k=206+rowWave*13+loops*9+rowWave*loops*12+noise*1.2;
  }
  else if(kind==='stone'){k=204+Math.sin(x*.035+y*.061+Math.sin(y*.020)*2)*5+noise*.65;}
  else{k=195+noise*.8;}
  data.data[i]=data.data[i+1]=data.data[i+2]=k;data.data[i+3]=255;
 }
 g.putImageData(data,0,0);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;textureCache[kind]=t;return t;
}
export function finishTexture(pattern,color){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const g=canvas.getContext('2d');g.fillStyle=color;g.fillRect(0,0,256,256);const random=rng(74);
 if(pattern==='stripe'){g.fillStyle='rgba(255,255,255,.30)';for(let x=0;x<256;x+=64)g.fillRect(x,0,24,256)}
 if(pattern==='arc'){g.strokeStyle='rgba(113,87,58,.25)';g.lineWidth=2;for(let x=-64;x<320;x+=64)for(let y=32;y<320;y+=64)for(let r=8;r<40;r+=8){g.beginPath();g.arc(x,y,r,Math.PI,0);g.stroke()}}
 if(pattern==='botanical'){for(let i=0;i<20;i++){let x=random()*256,y=random()*256;g.fillStyle='rgba(74,110,66,.24)';g.save();g.translate(x,y);g.rotate(random()*3.14);g.beginPath();g.ellipse(0,0,8,27,0,0,Math.PI*2);g.fill();g.restore()}}
 if(pattern==='tile'){g.strokeStyle='rgba(255,255,255,.60)';g.lineWidth=3;for(let i=0;i<256;i+=64){g.beginPath();g.moveTo(i,0);g.lineTo(i,256);g.stroke();g.beginPath();g.moveTo(0,i);g.lineTo(256,i);g.stroke();}}
 if(pattern==='linen'||pattern==='plaster'||pattern==='wood'){g.globalCompositeOperation='multiply';g.globalAlpha=.37;g.drawImage(tex(pattern==='wood'?'wood':'fabric').image,0,0,256,256);g.globalAlpha=1;g.globalCompositeOperation='source-over'}
 const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t;
}
const materialCache=new Map();
export function mat(color,kind='flat'){
 const k=color+kind;if(materialCache.has(k))return materialCache.get(k);
 const scan={fabric:'linen',leather:'leather',wood:'wood',plaster:'plaster',stone:'stone',rug:'wool'}[kind];
 if(scan&&typeof window!=='undefined'&&typeof document?.createElementNS==='function'){
  const m=photographicMaterial(color,scan,kind==='fabric'?3:1,kind==='fabric'?3:1,kind==='plaster'?.08:kind==='stone'?.25:.42);
  materialCache.set(k,m);return m;
 }
 const opts={color,roughness:.68,metalness:0};
 if(kind==='fabric'){opts.map=tex('fabric');opts.bumpMap=tex('fabric');opts.bumpScale=.0038;opts.roughness=.88}
 if(kind==='rug'){opts.map=tex('rug');opts.bumpMap=tex('rug');opts.bumpScale=.009;opts.roughness=.98}
 if(kind==='leather'){opts.map=tex('noise');opts.bumpMap=tex('noise');opts.bumpScale=.002;opts.roughness=.55}
 if(kind==='wood'){opts.map=tex('wood');opts.roughness=.62}
 if(kind==='plaster'){opts.map=tex('noise');opts.bumpMap=tex('noise');opts.bumpScale=.0015;opts.roughness=.94}
 if(kind==='stone'){opts.map=tex('stone');opts.bumpMap=tex('stone');opts.bumpScale=.003;opts.roughness=.58}
 if(kind==='metal'){opts.metalness=.65;opts.roughness=.31}
 if(kind==='glass'){opts.transparent=true;opts.opacity=.18;opts.roughness=.12;opts.metalness=.07;opts.side=THREE.DoubleSide;opts.depthWrite=false}
 if(kind==='shine'){opts.roughness=.25;opts.metalness=.1}
 const m=new THREE.MeshStandardMaterial(opts);materialCache.set(k,m);return m;
}
const geometryCache=new Map();
function box(w,h,d,r=.025){const key=[w,h,d,r].join(',');if(!geometryCache.has(key)){geometryCache.set(key,r>0?new RoundedBoxGeometry(w,h,d,4,Math.min(r,w/2,h/2,d/2)):new THREE.BoxGeometry(w,h,d))}return geometryCache.get(key)}
function cylinder(rt,rb,h,segments=48){const key=['c',rt,rb,h,segments].join(',');if(!geometryCache.has(key))geometryCache.set(key,new THREE.CylinderGeometry(rt,rb,h,segments));return geometryCache.get(key)}
function sphere(x,y,z){return new THREE.SphereGeometry(1,32,20)}
function mesh(g,geo,m,x=0,y=0,z=0){const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;g.add(o);return o}
function b(g,w,h,d,m,x,y,z,r=.025){return mesh(g,box(w,h,d,r),m,x,y,z)}
function cy(g,rt,rb,h,m,x,y,z,seg=48){return mesh(g,cylinder(rt,rb,h,seg),m,x,y,z)}
function ell(g,w,h,d,m,x,y,z){const o=mesh(g,sphere(),m,x,y,z);o.scale.set(w/2,h/2,d/2);return o}
function rod(g,start,end,r,m){const a=new THREE.Vector3(...start),bb=new THREE.Vector3(...end),dir=bb.clone().sub(a);const o=mesh(g,cylinder(r,r,dir.length(),16),m);o.position.copy(a).add(bb).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());return o;}
function pillow(g,w,h,d,m,x,y,z,rz=0){const o=b(g,w,h,d,m,x,y,z,Math.min(.12,d/2));o.rotation.z=rz;return o}
function legs(g,w,d,h,m){for(const x of [-w*.40,w*.40])for(const z of [-d*.38,d*.38])rod(g,[x*.95,h,z*.95],[x*1.08,.02,z*1.08],.038,m)}
function tuft(g,w,d,m,y){for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)ell(g,.026,.007,.026,m,i*w*.24,y,j*d*.24)}
// A knitted throw follows the chaise cushion and falls in soft folds to the floor.
function addThrow(group,x){
 const vertices=[],uv=[],indices=[];
 const profile=[[.10,.60],[.45,.60],[.74,.59],[.82,.54],[.84,.38],[.85,.19],[.91,.055],[1.02,.035]];
 const nx=36;
 for(let j=0;j<profile.length;j++)for(let i=0;i<=nx;i++){
  const u=i/nx,t=j/(profile.length-1),wave=Math.sin(u*28+t*.9)+.42*Math.sin(u*53-t);
  vertices.push(x+(u-.5)*.57,profile[j][1]+wave*.016*(1-t),profile[j][0]+wave*(.009+.022*t));
  uv.push(u,t);
  if(i<nx&&j<profile.length-1){const k=j*(nx+1)+i;indices.push(k,k+nx+1,k+1,k+1,k+nx+1,k+nx+2)}
 }
 const geo=new THREE.BufferGeometry();
 geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
 geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals();
 const knit=mat('#bea48a','fabric').clone();knit.side=THREE.DoubleSide;mesh(group,geo,knit);
}
export function makeAsset(a,colour=a.color){
 const g=new THREE.Group(),w=a.w,d=a.d,h=a.h;
 const upholstery=mat(colour,a.type==='lounge'?'leather':'fabric'), wood=mat(['roundtable','sidetable','diningtable','desk','sideboard','bookcase','door','slats'].includes(a.type)?colour:'#805634','wood'), dark=mat('#34352f','metal'), foot=mat('#5f412d','wood'), cream=mat('#e2d6c0','fabric');
 switch(a.type){
 case 'curvedsofa':{
 for(let j=0;j<5;j++){
  const t=(j-2)/2,x=t*w*.36,z=.16*t*t-.12,angle=-t*.34;
  for(const [ww,hh,dd,yy,zz] of [[w/5+.055,.26,.85,.24,z],[w/5+.03,.21,.67,.47,z+.035],[w/5+.045,.55,.25,.70,z-.30]]){
   const o=b(g,ww,hh,dd,upholstery,x,yy,zz,.12);o.rotation.y=angle;
  }
  cy(g,.09,.10,.12,foot,x,.06,z);
 }
 for(let side of [-1,1]){let arm=b(g,.26,.44,.69,upholstery,side*w*.43,.50,.10,.13);arm.rotation.y=-side*.34}
 break}
 case 'sectional':case 'sofa':{
 const chaise=a.type==='sectional',baseD=chaise?1.02:d,baseW=w; legs(g,w,baseD,.14,foot);
 b(g,baseW,.25,baseD,upholstery,0,.25,chaise?-.27:0,.1);
 b(g,baseW,.58,.22,upholstery,0,.60,-baseD/2-.005-(chaise?.27:0),.12);
 b(g,.20,.49,baseD,upholstery,-w/2+.1,.47,chaise?-.27:0,.11);
 b(g,.20,.49,baseD,upholstery,w/2-.1,.47,chaise?-.27:0,.11);
 let n=w>2.3?3:2,sw=(w-.46)/n;for(let i=0;i<n;i++){let x=-w/2+.23+sw/2+sw*i;let z=chaise?-.18:.06;let cz=chaise&&i===0?1.36:baseD-.29;
 b(g,sw-.018,.19,cz,upholstery,x,.49,chaise&&i===0?.13:z,.085);
 const seam=mat(new THREE.Color(colour).multiplyScalar(.79).getStyle(),'fabric');
 rod(g,[x-sw*.43,.474,(chaise&&i===0?.13:z)+cz*.496],[x+sw*.43,.474,(chaise&&i===0?.13:z)+cz*.496],.0045,seam);
 let back=pillow(g,sw-.025,.50,.25,upholstery,x,.78,-baseD/2+.14-(chaise?.27:0));back.rotation.x=-.15;}
 if(chaise){addThrow(g,-w/2+.23+sw/2);b(g,sw-.018,.24,1.32,upholstery,-w/2+.23+sw/2,.25,.17,.08)}
 for(const [x,z,rz,c] of [[-w/2+.44,-baseD/2+.25-(chaise?.27:0),.15,'#9a9e7d'],[w/2-.46,-baseD/2+.27-(chaise?.27:0),-.12,'#b6a484']])pillow(g,.42,.44,.18,mat(c,'fabric'),x,.78,z,rz);
 break}
 case 'lounge':case 'wovenchair':case 'metalchair':{
 const frame=a.type==='metalchair'?dark:wood;const s=w*.78;
 for(const x of [-w*.39,w*.39]){rod(g,[x,.02,.36],[x,.64,.23],.04,frame);rod(g,[x,.02,-.37],[x,.72,-.31],.04,frame);rod(g,[x,.64,.24],[x,.69,-.33],.041,frame);rod(g,[x,.34,.31],[x,.35,-.32],.04,frame)}
 rod(g,[-w*.4,.35,.3],[w*.4,.35,.3],.035,frame);rod(g,[-w*.4,.35,-.3],[w*.4,.35,-.3],.035,frame);
 const seat=b(g,s,.17,d*.68,upholstery,0,.42,.07,.065);seat.rotation.x=-.035;
 let back=b(g,s,.61,.15,upholstery,0,.72,-.29,.075);back.rotation.x=-.20;
 if(a.type==='lounge'){
 for(const x of [-w*.39,w*.39])b(g,.094,.058,.72,frame,x,.66,-.045,.025);
 const lumbar=pillow(g,.53,.32,.18,mat('#797e56','fabric'),.035,.66,-.13,-.095);lumbar.rotation.x=-.18;
 const welt=mat('#875c3e','leather');rod(g,[-s*.42,.435,.365],[s*.42,.435,.365],.005,welt);
 }
 if(a.type==='wovenchair'){for(let i=0;i<12;i++)rod(g,[-s*.48+i*s*.087,.52,-.31],[-s*.48+i*s*.087,.95,-.39],.007,mat('#c5ab7b','wood'))}
 break}
 case 'barrel':case 'tubchair':{
 const radius=w*.43,inner=radius-(a.type==='tubchair'?.125:.18);
 cy(g,w*.34,w*.34,.095,foot,0,.065,0);ell(g,w*.94,.30,d*.90,upholstery,0,.265,0);
 const shape=new THREE.Shape();let start=-.32,end=Math.PI+.32;
 shape.moveTo(Math.cos(start)*radius,Math.sin(start)*radius*d/w);
 for(let k=0;k<=60;k++){let t=start+(end-start)*k/60;shape.lineTo(Math.cos(t)*radius,Math.sin(t)*radius*d/w)}
 for(let k=60;k>=0;k--){let t=start+(end-start)*k/60;shape.lineTo(Math.cos(t)*inner,Math.sin(t)*inner*d/w)}
 shape.closePath();let geo=new THREE.ExtrudeGeometry(shape,{depth:a.type==='tubchair'?.47:.48,bevelEnabled:true,bevelSize:.065,bevelThickness:.075,bevelSegments:5,steps:1,curveSegments:48});geo.computeVertexNormals();
 let shell=mesh(g,geo,upholstery,0,.37,0);shell.rotation.x=-Math.PI/2;
 ell(g,w*.75,.17,d*.68,upholstery,0,.43,.055);
 if(a.type==='tubchair'){for(let i=0;i<11;i++){let t=.14+i/10*(Math.PI-.28);rod(g,[Math.cos(t)*(radius-.06),.43,-Math.sin(t)*(radius-.06)*d/w],[Math.cos(t)*(radius-.06),.82,-Math.sin(t)*(radius-.06)*d/w],.006,mat('#bcb09b','fabric'))}}
 break}
 case 'roundtable':case 'sidetable':{
 const rad=w/2;cy(g,rad*.70,rad*.72,h-.08,wood,0,(h-.08)/2,0);cy(g,rad,rad,.075,wood,0,h-.04,0);
 for(let i=0;i<48;i++){const t=i*Math.PI*2/48;if(a.type==='roundtable')rod(g,[Math.cos(t)*rad*.711,.025,Math.sin(t)*rad*.711],[Math.cos(t)*rad*.711,h-.09,Math.sin(t)*rad*.711],.007,mat('#65452e','wood'))}
 break}
 case 'diningtable':case 'desk':b(g,w,.085,d,wood,0,h-.043,0,.045);legs(g,w,d,h-.08,wood);if(a.type==='desk')b(g,.38,.20,d*.78,wood,w*.26,h-.19,0,.022);break;
 case 'sideboard':{
 b(g,w,h-.12,d,wood,0,h/2+.045,0,.05);legs(g,w,d,.13,wood);
 for(let j=0;j<3;j++){let x=(j-1)*w/3;b(g,w/3-.019,h-.21,.031,wood,x,h*.52,d/2+.017,.02);for(let i=0;i<12;i++)rod(g,[x-w/6+.02+i*(w/3-.04)/12,.17,d/2+.04],[x-w/6+.02+i*(w/3-.04)/12,h-.06,d/2+.04],.007,mat('#725135','wood'));b(g,.017,.085,.024,mat('#3a322a','metal'),x+.21,h*.65,d/2+.07,.004)}
 break}
 case 'bookcase':{
 b(g,w,h,.05,wood,0,h/2,-d/2,.01);for(const x of [-w/2+.035,w/2-.035])b(g,.07,h,d,wood,x,h/2,0,.01);for(let i=0;i<5;i++)b(g,w,.07,d,wood,0,.05+i*(h-.07)/4,0,.02);
 for(let i=0;i<3;i++)for(let j=0;j<6;j++)b(g,.105,.22+(j%3)*.045,.18,mat(['#c2b298','#5b6451','#8b6b55','#ebe2d2'][j%4]),-w*.40+j*.12,.22+i*(h-.07)/4,-.03,.006);
 break}
 case 'bed':{
 legs(g,w,d,.12,foot);b(g,w,.30,d,upholstery,0,.25,0,.12);b(g,w,.96,.18,upholstery,0,.76,-d/2+.07,.1);b(g,w-.11,.23,d-.14,mat('#f2e8d4','fabric'),0,.48,.02,.08);
 b(g,w-.14,.10,d*.70,upholstery,0,.67,d*.13,.075);
 for(let x of [-w*.25,w*.25])pillow(g,w*.43,.20,.36,cream,x,.70,-d*.33);break}
 case 'wall':case 'halfwall': b(g,w,h,d,mat(colour),0,h/2,0,.008);b(g,w,.10,d+.05,mat('#e6dfcf'),0,.055,0,.007);break;
 case 'glassdiv':case 'window':{
 let fr=mat(colour,'metal'),seal=mat('#424743','flat'),glass=mat('#dcecf0','glass'),div=a.id==='panoramic'?3:a.id==='casement'?2:a.type==='glassdiv'?2:1;
 // The glazing itself is transparent and does not cast solid window-shaped shadows.
 const clear=glass.clone();clear.opacity=.055;clear.roughness=.08;const lite=b(g,w-.10,h-.10,.014,clear,0,h/2,0,.001);lite.castShadow=false;lite.receiveShadow=false;
 for(let j=0;j<=div;j++){let x=-w/2+.031+j*(w-.062)/div;b(g,.062,h,d,fr,x,h/2,0,.012);b(g,.016,h-.05,.045,seal,x+.023,h/2,d/2-.008,.003)}
 for(let y of [.033,h-.033])b(g,w,.066,d,fr,0,y,0,.012);
 if(a.id==='casement'){for(let x of [-.12,.12])b(g,.024,.13,.055,fr,x,h*.47,d/2+.02,.008)}
 if(a.type==='window'){b(g,w+.06,.045,.23,mat('#ddd9cd','flat'),0,.023,.027,.006)}
 break}
 case 'slats':for(let i=0;i<17;i++)b(g,.057,h,d,wood,-w/2+.03+i*(w-.06)/16,h/2,0,.006);break;
 case 'door':{
 const fr=mat(colour,'metal'),panel=mat(colour,'wood'),glazed=a.id==='frenchdoor';
 for(const x of [-w/2+.038,w/2-.038])b(g,.076,h,d,glazed?fr:panel,x,h/2,0,.009);
 b(g,w,.08,d,glazed?fr:panel,0,h-.04,0,.009);
 const leafW=glazed?(w-.16)/2:w-.15;
 for(let j=0;j<(glazed?2:1);j++){
  const x=glazed?(j-.5)*leafW:0;
  if(glazed){const glass=b(g,leafW-.08,h-.14,.018,mat('#d2e0df','glass'),x,(h-.08)/2,0,.003);glass.castShadow=false;for(let y of [.04,.9,1.48,h-.12])b(g,leafW,.055,.105,fr,x,y,0,.006);for(let xx of [x-leafW/2+.03,x+leafW/2-.03])b(g,.06,h-.08,.10,fr,xx,(h-.08)/2,0,.009)}
  else{b(g,leafW,h-.08,.085,panel,x,(h-.08)/2,0,.012);for(let y of [.53,1.58]){b(g,leafW-.19,.68,.012,mat('#87613f','wood'),x,y,.047,.02);b(g,leafW-.23,.64,.022,panel,x,y,.053,.015)}}
  const hx=glazed?x+(j===0?leafW*.39:-leafW*.39):leafW*.33;
  b(g,.10,.025,.058,mat('#ad8d53','metal'),hx,h*.47,.083,.008);
 }
 break}
 case 'sconce':{
 cy(g,.12,.12,.045,mat(colour,'metal'),0,.18,-.08).rotation.x=Math.PI/2;
 rod(g,[0,.18,-.08],[0,.18,.025],.026,mat(colour,'metal'));
 ell(g,.26,.31,.20,mat('#f4e9d5','shine'),0,.22,.033);
 break}
 case 'bowl':{
 const pts=[new THREE.Vector2(0,.015),new THREE.Vector2(.09,.012),new THREE.Vector2(.16,.085),new THREE.Vector2(.158,.105),new THREE.Vector2(.14,.102),new THREE.Vector2(.112,.05),new THREE.Vector2(0,.028)];mesh(g,new THREE.LatheGeometry(pts,64),mat(colour,'stone'));break}
 case 'sculpturaltable':{
 const top=b(g,w,.07,d,mat(colour,'wood'),0,h-.035,0,.032);
 for(let x of [-w*.27,w*.27]){const leg=cy(g,.13,.20,h-.07,mat(colour,'wood'),x,(h-.07)/2,0,48);leg.scale.z=1.22}
 break}
 case 'arclamp':case 'floorlamp':{
 const metal=mat(colour,'metal'),rim=mat('#927953','metal'),cloth=mat('#ddcbb0','fabric');
 cy(g,.23,.24,.045,metal,0,.026,0,96);cy(g,.082,.09,.035,metal,0,.059,0,64);
 let sx=0,sy=1.55;
 if(a.type==='arclamp'){
  const pts=[new THREE.Vector3(0,.052,0),new THREE.Vector3(0,1.27,0),new THREE.Vector3(.10,1.79,0),new THREE.Vector3(.39,2.04,0),new THREE.Vector3(.77,2.12,0),new THREE.Vector3(.99,2.05,0),new THREE.Vector3(1.02,1.97,0)];
  mesh(g,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),90,.019,16,false),metal);sx=1.02;sy=1.80;
 }else{rod(g,[0,.068,0],[0,1.66,0],.016,metal)}
 const bottom=.265,top=.225,hh=.32;
 const shade=cloth.clone();shade.side=THREE.DoubleSide;shade.roughness=.92;
 shade.emissive.set('#ffce87');shade.emissiveIntensity=.46;shade.userData.shade=true;
 const shell=mesh(g,new THREE.CylinderGeometry(top,bottom,hh,100,10,true),shade,sx,sy,0);
 const lining=mat('#faf1df','fabric').clone();lining.side=THREE.BackSide;
 mesh(g,new THREE.CylinderGeometry(top-.003,bottom-.003,hh-.005,80,2,true),lining,sx,sy,0);
 for(const [r,y] of [[top,sy+hh/2],[bottom,sy-hh/2]]){
  const hoop=mesh(g,new THREE.TorusGeometry(r,.0037,8,100),rim,sx,y,0);hoop.rotation.x=Math.PI/2;
  for(let j=0;j<3;j++){const t=j*Math.PI*2/3;rod(g,[sx,y,0],[sx+r*.98*Math.cos(t),y,r*.98*Math.sin(t)],.0028,rim)}
 }
 cy(g,.035,.035,.054,rim,sx,sy+.08,0,32);
 ell(g,.085,.12,.085,new THREE.MeshPhysicalMaterial({color:'#fff2d1',roughness:.32,emissive:'#f7ce87',emissiveIntensity:.18}),sx,sy-.015,0);
 break}
 case 'tablelamp':{
 const ceramic=mat('#d1c5ae','stone');
 const profile=[[0,0],[.07,0],[.103,.014],[.113,.06],[.11,.11],[.10,.17],[.077,.23],[.052,.27],[.037,.285],[.025,.30],[.014,.30]].map(([r,y])=>new THREE.Vector2(r,y));
 mesh(g,new THREE.LatheGeometry(profile,96),ceramic);
 const collar=mat('#b49a66','metal');cy(g,.034,.038,.025,collar,0,.313,0);
 const dome=new THREE.SphereGeometry(.209,96,32,0,Math.PI*2,0,Math.PI*.53);
 const shade=mat('#eaddc6','fabric').clone();shade.side=THREE.DoubleSide;
 shade.emissive.set('#ffce87');shade.emissiveIntensity=.46;shade.userData.shade=true;
 const top=mesh(g,dome,shade,0,.335,0);top.scale.y=.80;
 const rim=mesh(g,new THREE.TorusGeometry(.208,.0035,8,96),collar,0,.314,0);rim.rotation.x=Math.PI/2;
 ell(g,.084,.095,.084,new THREE.MeshPhysicalMaterial({color:'#fff0c9',emissive:'#ffcb7d',emissiveIntensity:.18,roughness:.4}),0,.36,0);
 break}
 case 'pendant':rod(g,[0,0,0],[0,.48,0],.014,dark);ell(g,.55,.34,.55,mat('#efe4cc','shine'),0,.19,0);break;
 case 'rug':{
 b(g,w,.025,d,mat(colour,'rug'),0,.014,0,.01);for(let j=0;j<2;j++)for(let i=0;i<44;i++)rod(g,[-w/2+.025+i*(w-.05)/43,.011,(j?1:-1)*(d/2-.004)],[-w/2+.025+i*(w-.05)/43,.011,(j?1:-1)*(d/2+.035)],.004,mat('#cbbfa6','fabric'));break}
 case 'tree':case 'ficus':case 'palm':{
 const pot=mat('#b8a48e','stone');cy(g,.23,.18,.46,pot,0,.23,0);cy(g,.21,.21,.02,mat('#5b4531'),0,.45,0);
 const trunk=mat('#705739','wood'),rand=rng(97+a.id.length);
 rod(g,[0,.45,0],[.035,h*.85,-.01],.035,trunk);
 const count=24,per=a.type==='tree'?14:9;
 const leaves=new THREE.InstancedMesh(new THREE.SphereGeometry(1,12,8),mat('#ffffff'),count*per);
 const o=new THREE.Object3D();let index=0;
 for(let i=0;i<count;i++){
  const t=i*2.39996,yy=.82+(i/count)*(h-.82),r=(.18+rand()*.28)*Math.sin(Math.PI*(.20+i/count*.72));
  const x=Math.cos(t)*r,z=Math.sin(t)*r;
  rod(g,[.02,yy-.14,0],[x,yy+.13,z],.009+(.008*(1-i/count)),trunk);
  for(let j=0;j<per;j++){
   const a1=t+(rand()-.5)*2.2,spread=.06+rand()*.18,size=(a.type==='tree'?.095:a.type==='ficus'?.19:.23)*(.75+rand()*.5);
   o.position.set(x+Math.cos(a1)*spread,Math.min(h,yy+.08+rand()*.24),z+Math.sin(a1)*spread);
   o.scale.set(size,.012,size*(a.type==='tree'?.26:.59));o.rotation.set((rand()-.5)*1.6,a1,(rand()-.5)*1.6);o.updateMatrix();
   leaves.setMatrixAt(index,o.matrix);leaves.setColorAt(index,new THREE.Color(colour).multiplyScalar(.64+rand()*.57));index++;
  }
 }
 leaves.castShadow=true;leaves.receiveShadow=true;g.add(leaves);
 break}
 case 'art':{
 b(g,w,h,.052,wood,0,h/2,0,.009);const cv=document.createElement('canvas');cv.width=256;cv.height=300;const c=cv.getContext('2d');c.fillStyle='#e7dac5';c.fillRect(0,0,256,300);c.fillStyle='#b9b39e';c.fillRect(0,60,256,90);c.fillStyle=colour;c.fillRect(0,175,256,60);c.fillStyle='#8d8970';c.fillRect(0,233,256,67);
 const brush=rng(394);for(let k=0;k<2200;k++){
 const yy=brush()*300,xx=brush()*256;c.globalAlpha=.05+brush()*.19;
 c.fillStyle=yy<150?['#efe6d6','#c9bda4','#ded1bb'][k%3]:['#778069','#ece0c7',colour,'#aaa58c'][k%4];
 c.fillRect(xx,yy,3+brush()*48,1+brush()*8)
 }c.globalAlpha=1;const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;mesh(g,new THREE.PlaneGeometry(w-.055,h-.055),new THREE.MeshStandardMaterial({map:t,roughness:.91}),0,h/2,.03);break}
 case 'mirror':ell(g,w,h,.06,mat(colour,'metal'),0,h/2,0);ell(g,w-.055,h-.06,.065,mat('#b7c8c5','metal'),0,h/2,.018);break;
 case 'vase':{
 if(a.id==='bloom'){
  const vasePts=[new THREE.Vector2(.0,.012),new THREE.Vector2(.086,.012),new THREE.Vector2(.100,.052),new THREE.Vector2(.09,.20),new THREE.Vector2(.075,.231),new THREE.Vector2(.081,.235),new THREE.Vector2(.089,.227),new THREE.Vector2(.10,.048),new THREE.Vector2(0,.012)];
  const glass=mat('#b6c4b4','glass').clone();glass.opacity=.42;mesh(g,new THREE.LatheGeometry(vasePts,48),glass);cy(g,.086,.086,.115,mat('#b9c7b4','glass'),0,.09,0);
  const rand=rng(183),green=mat('#61734b'),petals=[],leafPositions=[];
  for(let j=0;j<9;j++){
   const t=j*2.39996,r=j===0?0:.08+rand()*.06,x=r*Math.cos(t),z=r*Math.sin(t),yy=.41+rand()*.085;
   rod(g,[(rand()-.5)*.08,.04,(rand()-.5)*.08],[x,yy,z],.005,green);
   for(let k=0;k<3;k++){const az=t+k*2.09,ly=.24+k*.06;leafPositions.push([x*.65+Math.cos(az)*.07,ly,z*.65+Math.sin(az)*.07,az])}
   for(let k=0;k<12;k++){let ang=k*2.39996,rad=.053*Math.sqrt(k/12),px=x+Math.cos(ang)*rad,pz=z+Math.sin(ang)*rad,py=yy+.043*Math.sqrt(1-k/12);for(let m=0;m<4;m++){let p=m*Math.PI/2+ang;petals.push([px+Math.cos(p)*.012,py,pz+Math.sin(p)*.012,p]);}}
  }
  const dummy=new THREE.Object3D(),petalMesh=new THREE.InstancedMesh(new THREE.SphereGeometry(1,9,6),mat(colour,'flat'),petals.length);
  petals.forEach(([x,y,z,a],i)=>{dummy.position.set(x,y,z);dummy.rotation.set(.2,a,.16);dummy.scale.set(.020,.008,.014);dummy.updateMatrix();petalMesh.setMatrixAt(i,dummy.matrix);petalMesh.setColorAt(i,new THREE.Color().setScalar(.80+rand()*.20));});g.add(petalMesh);
  const leaves=new THREE.InstancedMesh(new THREE.SphereGeometry(1,12,7),green,leafPositions.length);
  leafPositions.forEach(([x,y,z,a],i)=>{dummy.position.set(x,y,z);dummy.rotation.set(.24,a,.4);dummy.scale.set(.077,.013,.035);dummy.updateMatrix();leaves.setMatrixAt(i,dummy.matrix)});g.add(leaves);break
 }

 const pts=[new THREE.Vector2(0,0),new THREE.Vector2(.09,0),new THREE.Vector2(.125,.10),new THREE.Vector2(.13,.22),new THREE.Vector2(.085,.31),new THREE.Vector2(.055,.37),new THREE.Vector2(.058,.43),new THREE.Vector2(.042,.43),new THREE.Vector2(.04,.35)];mesh(g,new THREE.LatheGeometry(pts,64),mat(colour,'shine'));break}
 case 'pillow':pillow(g,w,h,d,upholstery,0,h/2,0);break;
 case 'books':{
 const paper=mat('#e7e0d0','flat'),edge=mat('#c2b9a5','flat');
 for(let i=0;i<3;i++){
  const book=new THREE.Group(),bw=w-i*.024,bd=d-i*.015,hh=.043;
  const cover=mat(['#cfc4af','#786a56','#a2ad96'][i],'fabric');
  b(book,bw,.0048,bd,cover,0,.0027,0,.0014);b(book,bw,.005,bd,cover,0,hh-.0027,0,.0015);
  b(book,bw-.014,hh-.011,bd-.014,paper,.003,hh*.5,0,.0018);
  b(book,.012,hh,bd,cover,-bw/2+.006,hh/2,0,.004);
  // Sculpted page edges: minute irregular lines, spine hinge and cover boards.
  for(let j=1;j<13;j++){let yy=.006+j*(hh-.012)/13;let shift=.0006*Math.sin(j*4.1+i);
   b(book,bw-.020,.00065,.0011,edge,.004+shift,yy,bd/2-.0068,.00025);
   b(book,.0011,.00065,bd-.017,edge,bw/2-.0068,yy,shift,.00025);
  }
  const foil=mat(i===1?'#b8a17b':'#787b69','metal');
  for(let j=0;j<3;j++)b(book,bw*(.35-j*.08),.0007,.0028,foil,-bw*.08,hh+.0003,-bd*.15+j*.018,.0003);
  book.position.set(i*.005,i*.046,0);book.rotation.y=i*.08-.035;g.add(book);
 }
 break}

 case 'curtain':{
 const vertices=[],indices=[],uvs=[],nx=152,ny=90;
 const folds=a.id==='sheer'?5.6:7.3;
 for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
  const u=i/nx,v=j/ny,theta=u*Math.PI*folds*2+.15*Math.sin(v*5+u*4);
  // Gathered header relaxes under gravity, with varying pleat widths and
  // folds that become broader near the heavier sewn hem.
  const fold=Math.sin(theta)+.21*Math.sin(theta*2+.7)+.09*Math.sin(theta*3-v*2);
  const hem=Math.sin(theta+.65)*.011,amp=.056*(.89+.20*Math.sin(v*2.6)+.13*(1-v));
  const x=(u-.5)*w*(1+.025*(1-v))+.005*Math.sin(v*6+u*11)*(1-v);
  const y=h*v+hem*(1-v)**4;
  const z=amp*fold+.013*Math.sin(v*Math.PI*2+u*3)+.003*Math.sin(u*80+v*6)*Math.exp(-13*(1-v));
  vertices.push(x,y,z);uvs.push(u*w/.28,v*h/.28);
 }
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const k=j*(nx+1)+i;indices.push(k,k+1,k+nx+1,k+1,k+nx+2,k+nx+1)}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geo.setIndex(indices);geo.computeVertexNormals();
 const drape=typeof window!=='undefined'?photographicMaterial(colour,'linen',1,1,.60).clone():upholstery.clone();drape.side=THREE.DoubleSide;
 const tones=[];for(let i=0;i<vertices.length;i+=3){
  const ridge=THREE.MathUtils.clamp(.78+vertices[i+2]*3.5,.5,1.);
  tones.push(ridge,ridge*.98,ridge*.95);
 }
 geo.setAttribute('color',new THREE.Float32BufferAttribute(tones,3));drape.vertexColors=true;mesh(g,geo,drape);
 const stitch=mat(new THREE.Color(colour).multiplyScalar(.86).getStyle(),'fabric');
 for(let edge of [0,nx]){let pts=[];for(let j=0;j<=ny;j++){const k=(j*(nx+1)+edge)*3;pts.push(new THREE.Vector3(...vertices.slice(k,k+3)))}mesh(g,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),ny,.0029,5,false),stitch)}
 rod(g,[-w/2-.06,h,.005],[w/2+.06,h,.005],.012,mat('#9c886e','metal'));
 break}

 }
 // Consistent real-world floor datum and physical envelope across placeholder
 // and detailed model; architectural anchors and foliage keep their special bounds.
 if(!['window','door','art','mirror','curtain','sconce','pendant'].includes(a.type)&&a.category!=='Plants'){
   g.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(g,true),d=b.getSize(new THREE.Vector3()),c=b.getCenter(new THREE.Vector3());
   const wrapper=new THREE.Group();wrapper.add(g);g.position.sub(new THREE.Vector3(c.x,b.min.y,c.z));
   wrapper.scale.set(a.w/Math.max(d.x,1e-6)*.994,a.h/Math.max(d.y,1e-6),a.d/Math.max(d.z,1e-6)*.994);
   return wrapper;
 }
 return g;
}
export const DEFAULT_ITEMS=[
 {id:'s1',asset:'sonoma',x:-1.03,z:-1.72,y:0,rotation:0,color:'#e4ddce'},
 {id:'s2',asset:'linden',x:1.83,z:-.68,y:0,rotation:-.6,color:'#915734'},
 {id:'s3',asset:'archer',x:-.60,z:.32,y:0,rotation:0,color:'#69462d'},
 {id:'s4',asset:'woolgrand',x:-.04,z:.02,y:0,rotation:0,color:'#d7c9b5'},
 {id:'s5',asset:'olive',x:2.34,z:-2.04,y:0,rotation:0,color:'#657050'},
 {id:'s6',asset:'arc',x:1.18,z:-2.43,y:0,rotation:.98,color:'#34332d'},
 {id:'s7',asset:'bento',x:-1.22,z:-3.12,y:0,rotation:0,color:'#825738'},
 {id:'s8',asset:'abstract',x:-1.11,z:-3.43,y:1.36,rotation:0,color:'#657050'},
 {id:'s9',asset:'bloom',x:-.72,z:.17,y:.43,rotation:0,color:'#e7dfc4'},
 {id:'s10',asset:'books',x:-.23,z:.49,y:.43,rotation:.15,color:'#d7c9b5'},
 {id:'s11',asset:'mushroom',x:-1.88,z:-3.12,y:.78,rotation:0,color:'#e1d3ba'},
 {id:'s12',asset:'bowl',x:-.58,z:-3.12,y:.78,rotation:0,color:'#b29d80'}
];
