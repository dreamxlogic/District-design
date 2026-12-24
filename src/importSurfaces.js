import * as T from 'three';
import {scannedTexture} from './scannedMaterials.js';

// Keep the original atlas for broad color. A second UV set in physical
// units lets the yarn/grain repeat independently of the atlas islands.
export function prepareSurfaces(mesh,id){
 const g=mesh.geometry,{position:p,normal:n,uv}=g.attributes,index=g.index.array;
 g.computeBoundingBox();
 const bounds=g.boundingBox,size=bounds.getSize(new T.Vector3());
 const source=mesh.material;
 if(id==='rowan')softenDrape(p,n,index,bounds);
 const bins=[[],[]],count=p.count;
 const lookup=new Int32Array(count*3).fill(-1);
 const pos=[],norm=[],tex=[],detail=[],shade=[];
 const woodOnly=id==='pebble';
 const scale=({selene:2.27,rowan:2.24,pebble:1.38})[id]/size.x;
 const start=bounds.min;
 // Directional changes between adjacent normals distinguish an inward seam
 // from the exposed crown of a cushion. Restrict the shading to local folds.
 const folds=new Float32Array(count);
 const a=new T.Vector3(),b=new T.Vector3(),face=new T.Vector3();
 for(let i=0;i<index.length;i+=3){
  for(let k=0;k<3;k++){
   const j=index[i+k],l=index[i+(k+1)%3];
   a.fromBufferAttribute(p,l).sub(b.fromBufferAttribute(p,j));
   const length=a.length();
   if(length<1e-6||length*scale>.115)continue;
   a.divideScalar(length);
   const inward=a.dot(b.fromBufferAttribute(n,j))-a.dot(b.fromBufferAttribute(n,l));
   if(inward>0){folds[j]=Math.max(folds[j],inward);folds[l]=Math.max(folds[l],inward)}
  }
 }
 for(let i=0;i<index.length;i+=3){
  const j=index[i],l=index[i+1],m=index[i+2];
  a.fromBufferAttribute(p,l).sub(face.fromBufferAttribute(p,j));
  b.fromBufferAttribute(p,m).sub(face);
  face.crossVectors(a,b);
  const x=Math.abs(face.x),y=Math.abs(face.y),z=Math.abs(face.z);
  const axis=y>=x&&y>=z?1:x>=z?0:2;
  const h=((p.getY(j)+p.getY(l)+p.getY(m))/3-start.y)*scale;
  const depth=((p.getZ(j)+p.getZ(l)+p.getZ(m))/3-start.z)*scale;
  const wood=woodOnly||(id==='selene'?h<.215:depth<.127||h<.247);
  for(let k=i;k<i+3;k++){
   const v=index[k],key=axis*count+v;
   if(lookup[key]<0){
    lookup[key]=pos.length/3;
    const X=p.getX(v),Y=p.getY(v),Z=p.getZ(v);
    pos.push(X,Y,Z);norm.push(n.getX(v),n.getY(v),n.getZ(v));
    tex.push(uv.getX(v),uv.getY(v));
    detail.push((axis===0?Z:X)*scale,(axis===1?-Z:Y)*scale);
    const f=1-Math.min(.29,folds[v]*.24);
    shade.push(f,f,f);
   }
   bins[wood?1:0].push(lookup[key]);
  }
 }
 const out=new T.BufferGeometry();
 for(const [key,values,stride] of [['position',pos,3],['normal',norm,3],['uv',tex,2],['uv1',detail,2],['color',shade,3]])
  out.setAttribute(key,new T.Float32BufferAttribute(values,stride));
 out.setIndex(bins[0].concat(bins[1]));
 const materials=[];
 let offset=0;
 bins.forEach((indices,k)=>{
  if(!indices.length)return;
  out.addGroup(offset,indices.length,materials.length);offset+=indices.length;
  const mat=source.clone();mat.name=k?'import_wood':'import_linen';
  materials.push(mat);
 });
 mesh.geometry=out;mesh.material=materials;
 g.dispose();
}

export function finishImport(original,asset,color,light){
 const wood=original.name==='import_wood',kind=wood?'wood':'linen';
 const rep=wood?1.18:3.1;
 const channel=key=>scannedTexture(kind,key,rep,rep,0,1);
 const tint=new T.Color(0xffffff);
 if(color!==asset.color&&(!wood||asset.id==='pebble')){
  const rgb=new T.Color(color),ref=new T.Color(asset.color);
  for(const k of ['r','g','b'])tint[k]=T.MathUtils.clamp(rgb[k]/ref[k],.065,3.4);
 }
 const map=original.map;
 map.anisotropy=light?2:8;
 const opts={map,color:tint,metalness:0,roughness:wood?.59:.96,
  normalMap:channel('normal'),normalScale:new T.Vector2().setScalar(wood?.42:.79),
  roughnessMap:channel('rough'),vertexColors:true};
 if(light)return new T.MeshStandardMaterial(opts);
 opts.aoMap=channel('base');opts.aoMapIntensity=wood?.24:.44;
 if(wood){opts.clearcoat=.19;opts.clearcoatRoughness=.37}
 else {opts.sheen=.32;opts.sheenColor=new T.Color('#d0c5b5').multiply(tint);opts.sheenRoughness=.82}
 return new T.MeshPhysicalMaterial(opts);
}

// Average the drape's short, noisy edges across duplicate UV seams. Keep
// the frame, mattress top, feet and contact outline fixed.
function softenDrape(p,n,index,bounds){
 const size=bounds.getSize(new T.Vector3()),lo=bounds.min;
 const ids=new Int32Array(p.count).fill(-1),lookup=new Map(),rows=[];
 for(let i=0;i<p.count;i++){
  const x=(p.getX(i)-lo.x)/size.x,y=(p.getY(i)-lo.y)/size.y,z=(p.getZ(i)-lo.z)/size.z;
  if(Math.abs(x-.5)<.416||y<.16||y>.675||z<.4||z>.67)continue;
  const key=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*1e6)).join(',');
  if(!lookup.has(key)){
   lookup.set(key,rows.length);
   rows.push({point:new T.Vector3().fromBufferAttribute(p,i),sum:new T.Vector3(),normal:new T.Vector3(),count:0});
  }
  ids[i]=lookup.get(key);
 }
 const tmp=new T.Vector3();
 for(let k=0;k<index.length;k+=3)for(let j=0;j<3;j++){
  const i=index[k+j],row=rows[ids[i]];
  if(!row)continue;
  for(const q of [index[k+(j+1)%3],index[k+(j+2)%3]]){
   if(tmp.fromBufferAttribute(p,q).distanceToSquared(row.point)>.00029)continue;
   row.sum.add(tmp);row.normal.add(tmp.fromBufferAttribute(n,q));row.count++;
  }
 }
 for(const r of rows)if(r.count){
  r.point.add(r.sum.divideScalar(r.count).sub(r.point).multiplyScalar(.48).clampLength(0,.0016));
  r.normal.normalize();
 }
 for(let i=0;i<p.count;i++){
  const r=rows[ids[i]];if(!r?.count)continue;
  r.point.toArray(p.array,i*3);
  tmp.fromBufferAttribute(n,i).lerp(r.normal,.35).normalize().toArray(n.array,i*3);
 }
}
