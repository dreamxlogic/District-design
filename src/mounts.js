// Architectural and furniture-support anchors are persisted as part of each item.
import { BY_ID } from './assets.js';
export const ROOM={w:9,d:7,h:3.4};
export const GRID=.25;
export const WALLS={
 back:{name:'Back wall',x:0,z:-ROOM.d/2,angle:0,length:ROOM.w},
 left:{name:'Left wall',x:-ROOM.w/2,z:0,angle:Math.PI/2,length:ROOM.d},
 right:{name:'Right wall',x:ROOM.w/2,z:0,angle:-Math.PI/2,length:ROOM.d}
};
export const WALL_THICKNESS=.16;
export const isOpening=a=>['window','door'].includes(a?.type);
export const isWallMount=a=>isOpening(a)||['art','mirror','curtain','sconce'].includes(a?.type);
export const isSurfaceAsset=a=>['vase','books','tablelamp','bowl','pillow'].includes(a?.type);
const isTable=a=>['roundtable','sidetable','diningtable','desk','sideboard','sculpturaltable'].includes(a?.type);
const isSeat=a=>['sofa','sectional','curvedsofa','lounge','wovenchair','metalchair','barrel','tubchair','bed'].includes(a?.type);
export const isSupport=a=>isTable(a)||isSeat(a);
export const canSupport=(parent,child)=>child?.type==='pillow'?isSeat(parent):isTable(parent)&&isSurfaceAsset(child);
export function supportHeight(parent,child,u=0,v=0){
 if(parent.id==='pebble')return u<-.12?.303:v<-.07?.374:.346;
 if(parent.id==='rowan')return .75;
 if(parent.id==='selene')return .507;
 if(child?.type!=='pillow')return parent.h;
 if(parent.id==='atelier')return .395;
 if(parent.id==='loft')return .556;
 if(parent.type==='bed')return parent.h*.56;
 return parent.h*({sectional:.575,sofa:.55,curvedsofa:.54,lounge:.51,wovenchair:.51,metalchair:.51,barrel:.52,tubchair:.52}[parent.type]||.53);
}
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
const round=(v,step)=>Math.round(v/step)*step;
const fit=(value,min,max,snap,step=GRID)=>{
 const lo=Math.ceil((min-1e-6)/step)*step,hi=Math.floor((max+1e-6)/step)*step;
 return snap&&lo<=hi?clamp(round(value,step),lo,hi):clamp(value,min,max);
};
export function wallLocal(wall,x,z){
 const w=WALLS[wall];const dx=x-w.x,dz=z-w.z,c=Math.cos(w.angle),s=Math.sin(w.angle);
 return {along:dx*c-dz*s,depth:dx*s+dz*c};
}
export function nearestWall(x,z){
 return Object.keys(WALLS).sort((a,b)=>Math.abs(wallLocal(a,x,z).depth)-Math.abs(wallLocal(b,x,z).depth))[0];
}
export function defaultWallHeight(a){
 if(a.type==='door')return 0;
 if(a.type==='window')return a.h>2.7?.10:.88;
 if(a.type==='curtain')return ROOM.h-a.h-.10;
 if(a.type==='sconce')return 1.63;
 return 1.25;
}
export function mountWall(item,wall,along,baseY,snap=false){
 const a=BY_ID[item.asset],w=WALLS[wall];if(!isWallMount(a)||!w)return null;
 const inset=isOpening(a)?0:WALL_THICKNESS/2+a.d/2+.012;
 const u=fit(along,-w.length/2+a.w/2+.10,w.length/2-a.w/2-.10,snap);
 const y=a.type==='door'?0:fit(baseY??defaultWallHeight(a),.04,ROOM.h-a.h-.08,snap,.125);
 const c=Math.cos(w.angle),s=Math.sin(w.angle);
 return {...item,wall,along:u,y,x:w.x+c*u+s*inset,z:w.z-s*u+c*inset,rotation:w.angle};
}
export function wallRect(item){
 const a=BY_ID[item.asset];if(!item.wall||!isWallMount(a))return null;
 return {x0:item.along-a.w/2,x1:item.along+a.w/2,y0:item.y,y1:item.y+a.h};
}
export function rectsOverlap(a,b,pad=0){
 return a.x0<b.x1+pad&&a.x1>b.x0-pad&&a.y0<b.y1+pad&&a.y1>b.y0-pad;
}
export function wallMountError(item,items){
 const a=BY_ID[item.asset],w=WALLS[item.wall],r=wallRect(item);
 if(!w||!r||!Number.isFinite(item.along)||!Number.isFinite(item.y))return 'wall';
 const anchored=mountWall(item,item.wall,item.along,item.y,false);
 if(Math.abs(item.x-anchored.x)>1e-5||Math.abs(item.z-anchored.z)>1e-5||Math.abs(item.y-anchored.y)>1e-5||Math.abs(item.rotation-anchored.rotation)>1e-5||Math.abs(item.along-anchored.along)>1e-5)return 'wall';
 for(const other of items){
  if(other.id===item.id||other.wall!==item.wall)continue;
  const b=BY_ID[other.asset],q=wallRect(other);if(!q)continue;
  // Curtains may cover glazing, but not doors or other curtains.
  if((a.type==='curtain'&&b.type==='window')||(b.type==='curtain'&&a.type==='window'))continue;
  if(rectsOverlap(r,q,isOpening(a)&&isOpening(b)?.08:.015))return 'wall';
 }
 return null;
}
export function searchWallPlacement(item,items,preferred='back',snap=true){
 const a=BY_ID[item.asset],walls=[preferred,...Object.keys(WALLS).filter(k=>k!==preferred)];
 for(const wall of walls){
  const w=WALLS[wall],origin=item.wall===wall&&Number.isFinite(item.along)?item.along:0;
  const offsets=[0];for(let d=GRID;d<w.length;d+=GRID)offsets.push(-d,d);
  for(const off of offsets){
   const q=mountWall(item,wall,origin+off,item.y??defaultWallHeight(a),snap);
   if(q&&!wallMountError(q,items))return q;
  }
 }
 return null;
}
// Exact rectangular cutouts: subtract openings from a continuous wall in vertical strips.
// This supplies mesh geometry as opposed to painting a rectangle over a wall.
export function wallPanels(wall,items){
 const w=WALLS[wall],lo=-w.length/2,hi=w.length/2;
 const holes=items.filter(i=>i.wall===wall&&isOpening(BY_ID[i.asset])).map(wallRect).filter(Boolean);
 const xs=[...new Set([lo,hi,...holes.flatMap(r=>[r.x0,r.x1])])].sort((a,b)=>a-b);
 const panels=[];
 for(let k=0;k<xs.length-1;k++){
  const x0=xs[k],x1=xs[k+1];if(x1-x0<1e-5)continue;
  const spans=holes.filter(r=>r.x0<x1-1e-6&&r.x1>x0+1e-6).sort((a,b)=>a.y0-b.y0);
  let y=0;
  for(const r of spans){if(r.y0>y+1e-6)panels.push({x0,x1,y0:y,y1:r.y0});y=Math.max(y,r.y1)}
  if(y<ROOM.h-1e-6)panels.push({x0,x1,y0:y,y1:ROOM.h});
 }
 return panels;
}
export function surfaceLocal(parent,x,z){
 const c=Math.cos(parent.rotation||0),s=Math.sin(parent.rotation||0),dx=x-parent.x,dz=z-parent.z;
 return {u:dx*c-dz*s,v:dx*s+dz*c};
}
export function mountSurface(item,parent,x,z,snap=false){
 const a=BY_ID[item.asset],p=BY_ID[parent?.asset];if(!canSupport(p,a))return null;
 const loc=surfaceLocal(parent,x,z),r=a.type==='books'?Math.hypot(a.w,a.d)/2:Math.max(a.w,a.d)/2;
 let u=loc.u,v=loc.v;
 if(a.type==='pillow'){
   // Only the usable seat, not the armrest/back or unsupported side of a chaise.
   const ex=a.w/2+.04,ez=a.d/2;
   const seatHalf=p.w/2-ex-(p.type==='sectional'||p.type==='sofa'?.25:.06);
   if(seatHalf<0)return null;
   u=fit(u,-seatHalf,seatHalf,snap,GRID/2);
   if(p.id==='selene'){u=fit(u,-.408,.365,snap,GRID/2);v=fit(v,.14,.254,snap,GRID/2)}
   else if(p.id==='rowan')v=fit(v,.008,.112,snap,GRID/2);
   else if(p.type==='bed')v=fit(v,-p.d*.16,p.d*.28,snap,GRID/2);
   else if(p.id==='sonoma'){
    // Integrated cushion pairs occupy the two outer seats. The throw rests
    // on the left chaise, so mounted pillows sit above it via meshContactY.
    const middle=Math.abs(u)<.18;
    v=fit(v,middle?-.267:.025,u<-.57?.52:.105,snap,GRID/2);
   }else if(p.id==='aline')v=fit(v,.295,.333,snap,GRID/2);
   else if(p.id==='atelier'){u=fit(u,-.018,.018,snap);v=fit(v,.165,.208,snap,GRID/2)}
   else if(p.id==='loft'){u=fit(u,-.66,.66,snap,GRID/2);v=fit(v,.182,.258,snap,GRID/2)}
   else if(['rivermere','orwell'].includes(p.id))v=fit(v,.208,.232,snap,GRID/2);
   else if(p.id==='vale'){u=fit(u,-.038,.038,snap);v=fit(v,.075,.195,snap,GRID/2)}
   else if(p.type==='sectional')v=fit(v,-p.d*.19,-p.d*.015,snap,GRID/2);
   else v=fit(v,p.d*.04,Math.max(p.d*.04,p.d*.28-ez*.25),snap,GRID/2);
   item={...item,rotation:parent.rotation||0};
 }else if(p.id==='pebble'){
   // Anchors on the broad base, high disc and small intermediate step.
   const anchors=[[-.335,-.126,.246],[.353,-.221,.203],[.105,.092,.096]];
   const available=anchors.filter(q=>r<=q[2]);
   if(!available.length)return null;
   const distance=([x,z])=>Math.hypot(u-x,v-z);
   [u,v]=available.sort((a,b)=>distance(a)-distance(b))[0];
 }else if(['roundtable','sidetable'].includes(p.type)){
   const radius=p.w/2-r-.015;if(radius<0)return null;
   if(snap){u=round(u,GRID/2);v=round(v,GRID/2)}
   const dist=Math.hypot(u,v);if(dist>radius&&dist>0){u*=radius/dist;v*=radius/dist}
 }else{
   const c=Math.abs(Math.cos((item.rotation||0)-(parent.rotation||0))),s=Math.abs(Math.sin((item.rotation||0)-(parent.rotation||0)));
   const ex=c*a.w/2+s*a.d/2+.015,ez=s*a.w/2+c*a.d/2+.015;
   if(ex>p.w/2||ez>p.d/2)return null;
   u=fit(u,-p.w/2+ex,p.w/2-ex,snap,GRID/2);v=fit(v,-p.d/2+ez,p.d/2-ez,snap,GRID/2);
 }
 const c=Math.cos(parent.rotation||0),s=Math.sin(parent.rotation||0);
 return {...item,supportId:parent.id,supportU:u,supportV:v,supportAngle:(item.rotation||0)-(parent.rotation||0),x:parent.x+c*u+s*v,z:parent.z-s*u+c*v,y:(parent.y||0)+supportHeight(p,a,u,v)};
}
export function followSurface(item,parent){
 if(!parent)return {...item,supportId:null,supportU:null,supportV:null,supportAngle:null,y:0};
 const c=Math.cos(parent.rotation||0),s=Math.sin(parent.rotation||0),u=item.supportU||0,v=item.supportV||0;
 return {...item,x:parent.x+c*u+s*v,z:parent.z-s*u+c*v,y:(parent.y||0)+supportHeight(BY_ID[parent.asset],BY_ID[item.asset],u,v),rotation:(parent.rotation||0)+(item.supportAngle??0)};
}
export function detachSurface(item){return {...item,supportId:null,supportU:null,supportV:null,supportAngle:null,y:0}}
export function reconcileSurfaces(items){
 const byId=new Map(items.map(i=>[i.id,i]));
 return items.map(i=>i.supportId?followSurface(i,byId.get(i.supportId)):i);
}

// Rendering-only offset: preserve a floor-relative saved transform, but support
// physical rug thickness; attachments inherit the parent's elevation.
export function renderY(item,items,seen=new Set()){
 if(seen.has(item.id))return item.y||0;
 seen.add(item.id);
 if(item.supportId){const p=items.find(q=>q.id===item.supportId);return (item.y||0)+(p?renderY(p,items,seen)-(p.y||0):0)}
 const a=BY_ID[item.asset],y=item.y||0;
 if(y>.005||isWallMount(a)||['rug','pendant','wall','halfwall','glassdiv','slats'].includes(a.type))return y;
 let lift=0;
 for(const rug of items.filter(q=>BY_ID[q.asset]?.type==='rug')){
  const r=BY_ID[rug.asset],loc=surfaceLocal(rug,item.x,item.z);
  if(Math.abs(loc.u)<r.w/2-.015&&Math.abs(loc.v)<r.d/2-.015)lift=Math.max(lift,r.h);
 }
 return y+lift;
}
