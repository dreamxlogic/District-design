import * as T from 'three';
// One folded, cupped petal, instanced around the normal of each floret.
// Local +Y follows the petal midrib and local +Z faces out of the flower.
function blade(leaf){
 const p=[],idx=[],colors=[];
 for(let j=0;j<=10;j++)for(let i=0;i<=4;i++){
  const u=i/2-1,v=j/10,span=Math.sin(Math.PI*v);
  const x=u*(.01+Math.pow(span,leaf?.82:.54))*(leaf?.34:.43)*(leaf?1+.05*Math.sin(j*2.4):.65+.65*v);
  p.push(x,v,leaf?.15*Math.sin(v*3.7)-.11*Math.abs(x):.23*v*v+.14*x*x+.025*Math.sin(u*5+v*4));
  const c=(leaf?.68:.55)+v*.36+.03*Math.sin(j*4);
  colors.push(c,c,leaf?c:c*(.78+.22*v));
  const k=j*5+i;if(j<10&&i<4)idx.push(k,k+1,k+5,k+1,k+6,k+5);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(idx);g.computeVertexNormals();return g;
}
export function hydrangea(group,colour,rand,stem){
 const V=T.Vector3,up=new V(0,1,0),face=new V(0,0,1);
 const petals=[],leaves=[],centres=[];
 for(let j=0;j<7;j++){
  const t=j*Math.PI/3,r=j?.112:0;
  const origin=new V(Math.cos(t)*r,j?.404+rand()*.035:.465,Math.sin(t)*r);
  stem([origin.x*.18,.014,origin.z*.18],origin.toArray());
  for(let m=0;m<3;m++){
   const a=t+(m-1)*.83,base=origin.clone().multiplyScalar(.73+m*.06);
   const q=new T.Quaternion().setFromUnitVectors(up,new V(Math.cos(a),.34-m*.32,Math.sin(a)).normalize());
   const roll=new T.Quaternion().setFromAxisAngle(up,a*.37+m);
   leaves.push([base,q.multiply(roll),.10+rand()*.055,.55+rand()*.66]);
  }
  for(let n=0;n<44;n++){
   const y=1-1.32*(n+.4)/44,a=n*2.39996+t,s=Math.sqrt(1-y*y);
   const axis=new V(s*Math.cos(a),y,s*Math.sin(a));
   const p=origin.clone().addScaledVector(axis,.078+.009*rand());
   const q=new T.Quaternion().setFromUnitVectors(face,axis);
   centres.push([p,q,.004,.55+rand()*.35]);
   for(let m=0;m<4;m++){
    const rot=new T.Quaternion().setFromAxisAngle(face,a+m*Math.PI/2+.18*rand());
    petals.push([p,q.clone().multiply(rot),.018+rand()*.011,.75+rand()*.42]);
   }
  }
 }
 for(const [geo,tint,data] of [[blade(false),colour,petals],[blade(true),'#52612e',leaves],[new T.SphereGeometry(1,6,4),'#a9ac5a',centres]]){
  const mesh=new T.InstancedMesh(geo,new T.MeshStandardMaterial({color:tint,vertexColors:!!geo.attributes.color,side:T.DoubleSide,roughness:.78}),data.length);
  const mat=new T.Matrix4();
  data.forEach(([point,q,size,value],i)=>{
   mesh.setMatrixAt(i,mat.compose(point,q,new V(size,size,size)));
   mesh.setColorAt(i,new T.Color().setScalar(value));
  });
  group.add(mesh);
 }
}
