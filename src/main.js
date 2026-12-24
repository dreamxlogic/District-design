import {lightSession} from './playMode.js';
import {privateIds} from './heroModels.js';
import {restorePack,importButton} from './privateCollection.js';
import {sunKey} from './daylight.js';
import './styles.css';
import { CATALOG, BY_ID, FINISHES, DEFAULT_ITEMS, paletteFor, finishTexture } from './assets.js';
import { StudioScene,createThumbnailRenderer } from './scene.js';
import { onHeroReady,onTextureReady,heroLoaded } from './heroModels.js';
import { QUALITY_PROFILES,validQuality,canRayTrace } from './quality.js';
import { GRID, ROTATION_STEP, fitRoom, obstruction, movePlacement } from './placement.js';
import { ROOM,WALLS,isWallMount,isOpening,isSurfaceAsset,canSupport,defaultWallHeight,mountWall,nearestWall,wallLocal,searchWallPlacement,mountSurface,followSurface,detachSurface,reconcileSurfaces } from './mounts.js';
const icons={
 photo:'<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M8 6l2-3h4l2 3"/><circle cx="12" cy="13" r="4"/>',home:'<path d="m3 10 9-7 9 7v10h-6v-6H9v6H3z"/>',sofa:'<path d="M4 12V7a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v5M4 16v4m16-4v4M5 10a2 2 0 0 0-3 2v4h20v-4a2 2 0 0 0-3-2v3H5z"/>',
 build:'<path d="m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5"/>',paint:'<path d="M3 4h14v5H3zM17 6h4v6h-9v3M10 15h4v7h-4z"/>',light:'<path d="M9 18h6M10 22h4M9 15c0-2-4-3-4-7a7 7 0 1 1 14 0c0 4-4 5-4 7z"/>',plant:'<path d="M7 13h10l-1 8H8zM12 13V6M12 9C5 10 4 4 4 4c6-1 8 5 8 5M12 6c1-5 7-4 8-4-1 5-4 7-8 7"/>',
 search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',filter:'<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="8" cy="6" r="2" fill="white"/><circle cx="15" cy="12" r="2" fill="white"/><circle cx="10" cy="18" r="2" fill="white"/>',
 chevron:'<path d="m7 10 5 5 5-5"/>',left:'<path d="m14 6-6 6 6 6"/>',right:'<path d="m10 6 6 6-6 6"/>',save:'<path d="M4 3h13l4 4v14H3V3zM7 3v6h10V3M7 21v-8h10v8"/>',undo:'<path d="m8 6-5 5 5 5M3 11h11a6 6 0 0 1 0 12" transform="translate(0 -2)"/>',redo:'<path d="m16 6 5 5-5 5M21 11H10a6 6 0 0 0 0 12" transform="translate(0 -2)"/>',
 cube:'<path d="m12 2 10 5.5v9L12 22 2 16.5v-9zM2 7.5 12 13l10-5.5M12 13v9"/>',overhead:'<path d="m12 3 10 6-10 6L2 9zM2 14l10 6 10-6"/>',walk:'<circle cx="13" cy="4" r="2"/><path d="m7 21 4-8m1-7-3 5-4 1m7-6 3 5 4 2m-8 0 5 4 1 4"/>',cut:'<path d="m12 2 9 5v10l-9 5-9-5V7zM12 2v10l9 5M3 7l9 5v10"/>',
 move:'<path d="M12 2v20M2 12h20m-6-6-4-4-4 4m8 12-4 4-4-4M6 8l-4 4 4 4m12-8 4 4-4 4"/>',rotate:'<path d="M20 8a8 8 0 1 0 1.3 8M20 3v6h-6"/>',trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 10v8m4-8v8"/>',copy:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/>',
 arrowLeft:'<path d="M20 12H4m7-7-7 7 7 7"/>',arrowRight:'<path d="M4 12h16m-7-7 7 7-7 7"/>',up:'<path d="M12 20V4m-7 7 7-7 7 7"/>',down:'<path d="M12 4v16m-7-7 7 7 7-7"/>',minus:'<path d="M5 12h14"/>',plus:'<path d="M5 12h14M12 5v14"/>',expand:'<path d="M4 10V4h6M14 4h6v6M20 14v6h-6M10 20H4v-6"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>',check:'<path d="m5 12 4 4L19 6"/>',circle:'<circle cx="12" cy="12" r="8"/>',room:'<path d="M3 3h18v18H3zM12 3v8M3 11h10"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 2"/>'
};
const icon=(n)=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[n]+'</svg>';
const money=n=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}).format(n);
const clone=x=>JSON.parse(JSON.stringify(x));
const STORE='district-design-v01';
let stored=null;try{stored=JSON.parse(localStorage.getItem(STORE)||'null')}catch{}
let state=stored&&Array.isArray(stored.items)?stored:{items:clone(DEFAULT_ITEMS),finishes:{},finishCost:0,snap:true,overlap:false,time:90,lamps:true,client:false};
state.sun=sunKey(state.sun||(!stored?'golden':'afternoon'));
state.ev=Math.min(1.5,Math.max(-1.5,+state.ev||0));
state.blur=Math.min(1,Math.max(0,+state.blur||0));
state.finishes=state.finishes||{};state.finishCost=state.finishCost||0;
const includedWindow=()=>mountWall({id:'arch-window',asset:'panoramic',color:BY_ID.panoramic.color,included:true},'back',2.48,.10,false);
const includedCurtain=(id,u)=>mountWall({id,asset:'sheer',color:BY_ID.sheer.color,included:true},'back',u,.14,false);
function migrateItems(items,legacy=false,starter=false){
 const result=[];
 if(starter)result.push(mountWall({id:'arch-west',asset:'panoramic',color:BY_ID.panoramic.color,included:true},'right',-1.13,.10,false));
 if(legacy&&!items.some(i=>i.id==='arch-window'))result.push(includedWindow());
 for(const raw of items.filter(i=>BY_ID[i.asset])){
  const a=BY_ID[raw.asset];
  if(isWallMount(a)){
   const wall=raw.wall&&WALLS[raw.wall]?raw.wall:nearestWall(raw.x,raw.z);
   const q=mountWall(raw,wall,raw.along??wallLocal(wall,raw.x,raw.z).along,raw.y??defaultWallHeight(a),false);
   const fitted=legacy&&obstruction(q,result,true)?(searchWallPlacement(q,result,wall,false)||q):q;
   result.push(fitted);
  }else result.push(fitRoom(raw,false));
 }
 if(legacy){
  for(const q of [includedCurtain('arch-curtain-l',.78),includedCurtain('arch-curtain-r',4.04)])if(!obstruction(q,result,true))result.push(q);
  for(let k=0;k<result.length;k++){
   const i=result[k];if(!isSurfaceAsset(BY_ID[i.asset])||i.supportId||!i.y)continue;
   const parent=result.filter(p=>canSupport(BY_ID[p.asset],BY_ID[i.asset])).sort((a,b)=>Math.hypot(a.x-i.x,a.z-i.z)-Math.hypot(b.x-i.x,b.z-i.z))[0];
   const q=parent&&mountSurface(i,parent,i.x,i.z,false);if(q)result[k]=q;else result[k]=detachSurface(i);
  }
 }
 return reconcileSurfaces(result);
}
state.items=migrateItems(state.items,!state.architectureVersion,!stored);state.architectureVersion=2;
let selected=state.items.find(i=>i.id==='s2')?.id||state.items.find(i=>!i.included)?.id||state.items[0]?.id||null,mode='Furnish',category='Chairs',query='',tab='item',currentFinish=null,finishColor=null,applyAll=false,selectedWall='back',history=[],future=[],leftCollapsed=false,rightCollapsed=false;
let thumbs=new Map(),thumbQueue=new Set(),thumbRenderer=null,thumbBusy=false,toastTimer;
const modes=[['Furnish','sofa'],['Build','build'],['Finishes','paint'],['Lighting','light'],['Decor','plant']];
const groups={Furnish:['Sofas','Chairs','Tables','Beds','Storage','My collection'],Build:['Walls','Doors','Windows','Partitions'],Finishes:['Paint','Wallpaper','Flooring','Tile','Molding'],Lighting:['Floor lamps','Table lamps','Ceiling lights','Wall lights'],Decor:['Plants','Artwork','Rugs','Mirrors','Curtains','Accessories']};
const app=document.getElementById('app');
app.innerHTML='<main id="studio"><header class="topbar"><button class="home" id="homeBtn" aria-label="Project menu">'+icon('home')+'</button><button class="project" id="projectBtn">Riverside Apartment '+icon('chevron')+'</button><div class="divider"></div><nav class="modes" id="modes"></nav><div class="divider"></div><div class="budget"><div class="budget-label"><span id="budgetLabel">Project total</span><b id="budgetValue"></b></div><div class="bar"><div id="budgetBar"></div></div></div><div class="top-actions"><button class="icon-btn" id="undo" aria-label="Undo" title="Undo">'+icon('undo')+'</button><button class="icon-btn" id="redo" aria-label="Redo" title="Redo">'+icon('redo')+'</button></div><button class="primary" id="save">'+icon('save')+'<span>Save</span></button></header><div class="layout" id="layout"><aside class="panel catalog" id="leftPanel"><div class="panel-head"><div class="search">'+icon('search')+'<input id="catalogSearch" placeholder="Search furniture…"></div><button class="icon-btn" id="collapseLeft" title="Collapse catalog" aria-label="Collapse catalog">'+icon('left')+'</button></div><div class="categories" id="categories"></div><div id="modeTools"></div><div class="catalog-grid" id="catalog"></div></aside><section class="viewport" id="viewport"><div class="canvas-host" id="scene"></div><div class="canvas-top"><div class="floating"><button class="icon-btn" id="showLeft" title="Show/hide catalog" aria-label="Toggle catalog">'+icon('room')+'</button><div class="room-tag"><div class="status-dot"></div>Living Room</div></div><div class="floating"><button class="icon-btn" id="showRight" aria-label="Toggle details" title="Show/hide details">'+icon('filter')+'</button><button class="icon-btn" id="graphics" aria-label="Graphics and photo mode" title="Graphics and photo mode">'+icon('photo')+'</button><button class="icon-btn" id="fullView" aria-label="Toggle full workspace" title="Full workspace">'+icon('expand')+'</button></div></div><div class="canvas-tip" id="canvasTip"></div><div class="canvas-bottom"><div class="floating" id="cameraBar"></div></div></section><aside class="panel inspector" id="rightPanel"><div class="tabs" id="inspectorTabs"></div><div class="inspector-body" id="inspector"></div></aside></div></main><div class="toast" id="toast" role="status"></div><div id="modal"></div>';
const el=id=>document.getElementById(id);
function notify(message){let t=el('toast');t.textContent=message;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),2200)}
function tip(message){const t=el('canvasTip');t.textContent=message;t.classList.add('visible');setTimeout(()=>t.classList.remove('visible'),3000)}
let scene;
try{scene=new StudioScene(el('scene'),{lightSession,onSelect(id){selected=id;tab='item';mode=== 'Finishes'?null:renderInspector();scene.select(id);},onMove(id,next){commitPlacement(id,next)},onSurface(side){selectedWall=side;previewFinish();renderInspector();},onCamera(){renderCamera()}});}
catch(e){el('scene').innerHTML='<div style="padding:30px;color:#34382f">This device could not initialize WebGL. Try a different browser or enable hardware acceleration.</div>';console.error(e);throw e}
let textureRefresh;
onHeroReady(id=>{scene.refreshHero(id);thumbs.delete(id);if(document.querySelector('[data-thumb="'+id+'"]'))scheduleThumb(BY_ID[id])});
onTextureReady(()=>{scene.dirty=true;clearTimeout(textureRefresh);textureRefresh=setTimeout(()=>{for(const id of [...thumbs.keys()])if(heroLoaded(id)){thumbs.delete(id);if(document.querySelector('[data-thumb="'+id+'"]'))scheduleThumb(BY_ID[id])}},180)});
let savedQuality='high';try{savedQuality=validQuality(localStorage.getItem('district-graphics'))}catch{}
scene.setQuality(lightSession?'performance':savedQuality);
function push(){history.push(clone(state));if(history.length>70)history.shift();future=[]}
function mutate(action){push();action();state.items=reconcileSurfaces(state.items);sync()}
function total(){return state.items.reduce((s,i)=>s+(i.included?0:(BY_ID[i.asset]?.price||0)),0)+state.finishCost}
function applyLight(){
 scene.ev=state.ev;scene.blur=state.blur;
 scene.setTime(state.time,state.lamps,state.sun);
}
function sync(){scene.setSnap(state.snap);scene.allowOverlap=state.overlap;scene.mode=mode;scene.setItems(state.items);scene.setFinish(state.finishes,FINISHES);applyLight();if(!state.items.some(i=>i.id===selected))selected=null;scene.select(selected);renderBudget();renderInspector();el('undo').disabled=!history.length;el('redo').disabled=!future.length;}
function renderBudget(){const t=total();el('budgetValue').textContent=state.client?money(t)+' / $15,000':money(t);el('budgetLabel').textContent=state.client?'Budget':'Project total';el('budgetBar').style.width=Math.min(t/15000*100,100)+'%';el('budgetBar').style.background=t>15000&&state.client?'#b77861':'var(--accent)'}
function undo(){if(!history.length)return;future.push(clone(state));state=history.pop();sync();notify('Undone')}
function redo(){if(!future.length)return;history.push(clone(state));state=future.pop();sync();notify('Redone')}
function save(){try{localStorage.setItem(STORE,JSON.stringify(state));notify('Project saved on this device')}catch{notify('Could not save project')}}
function renderHeader(){el('modes').innerHTML=modes.map(([m,ico])=>'<button class="mode '+(m===mode?'active':'')+'" data-mode="'+m+'" title="'+m+'">'+icon(ico)+'<span>'+m+'</span></button>').join('');el('modes').querySelectorAll('button').forEach(b=>b.onclick=()=>setMode(b.dataset.mode));}
function setMode(m){mode=m;scene.mode=m;category=groups[m][0];query='';el('catalogSearch').value='';el('catalogSearch').placeholder=m==='Finishes'?'Search materials…':m==='Build'?'Search building items…':'Search '+m.toLowerCase()+'…';if(m==='Finishes'){currentFinish=FINISHES.find(f=>f.category===category);finishColor=currentFinish.color;scene.select(null)}else{scene.select(selected)}renderHeader();renderCatalog();renderInspector();if(m==='Build')scene.setCamera('cut');}
function scheduleThumb(a){if(thumbs.has(a.id)||thumbQueue.has(a.id))return;thumbQueue.add(a.id);if(!thumbBusy){thumbBusy=true;setTimeout(processThumb,20)}}
function processThumb(){
 if(scene.pointerMap.size||scene.wheeling){setTimeout(processThumb,100);return}
 const id=thumbQueue.values().next().value;if(!id){thumbBusy=false;return}thumbQueue.delete(id);
 if(!document.querySelector('[data-thumb="'+id+'"]')){setTimeout(processThumb,0);return}
 try{thumbRenderer=thumbRenderer||createThumbnailRenderer(lightSession);const a=BY_ID[id];const url=thumbRenderer.thumbnail(a);thumbs.set(id,url);document.querySelectorAll('[data-thumb="'+id+'"]').forEach(node=>{node.innerHTML='<img alt="" src="'+url+'">'});}catch(e){console.error(e)}if(thumbQueue.size)setTimeout(processThumb,22);else thumbBusy=false}
function thumb(a){if(thumbs.has(a.id))return '<img alt="" src="'+thumbs.get(a.id)+'">';scheduleThumb(a);return '<span class="loading">…</span>'}
function finishThumb(f){let x=finishTexture(f.pattern,f.color).image;return '<img alt="" src="'+x.toDataURL('image/jpeg',.77)+'">'}
function renderCatalog(){
 const categorySelect=el('categorySelect');
 if(!categorySelect){el('categories').innerHTML='<div class="category-select"><select id="categorySelect" aria-label="Item type"></select>'+icon('chevron')+'</div>'}
 const menu=el('categorySelect'),options=['All types',...groups[mode]];
 if(menu.dataset.mode!==mode){menu.innerHTML=options.map(c=>'<option value="'+c+'">'+c+'</option>').join('');menu.dataset.mode=mode}
 menu.value=category;
 menu.onchange=()=>{category=menu.value;renderCatalog()};
 el('modeTools').innerHTML=mode==='Lighting'?'<div class="mode-tools"><label for="sunMode">Sun position</label><select id="sunMode" class="detail-select"><option value="morning">Morning</option><option value="noon">Midday</option><option value="afternoon">Afternoon</option><option value="golden">Golden hour</option></select><label>Daylight <span id="dayPct">'+state.time+'%</span></label><input id="daylight" type="range" min="0" max="100" value="'+state.time+'"><label for="ev">Exposure <span id="evValue">'+state.ev+' EV</span></label><input id="ev" type="range" min="-1.5" max="1.5" step=".1" value="'+state.ev+'"><label for="blur">Focus on selection · Walkthrough</label><input id="blur" type="range" min="0" max="1" step=".05" value="'+state.blur+'"><small>Blur requires High or Ultra</small><label class="switch">Room lights <input id="lamps" type="checkbox" '+(state.lamps?'checked':'')+'></label></div>':'';
 if(mode==='Lighting'){
  el('sunMode').value=state.sun;
  el('sunMode').onchange=e=>{state.sun=sunKey(e.target.value);applyLight()};
  el('ev').oninput=e=>{state.ev=+e.target.value;el('evValue').textContent=state.ev+' EV';scene.renderer.toneMappingExposure=1.025*2**state.ev;scene.dirty=true};
  el('blur').oninput=e=>{state.blur=scene.blur=+e.target.value;scene.dirty=true};
  el('daylight').oninput=e=>{state.time=+e.target.value;el('dayPct').textContent=state.time+'%';applyLight()};el('lamps').onchange=e=>{state.lamps=e.target.checked;applyLight()}}
 if(mode==='Furnish')importButton(el('modeTools'),()=>{
  if(mode==='Furnish'){category='My collection';query='';el('catalogSearch').value='';renderCatalog();renderInspector()}
 },notify);
 let arr=(mode==='Finishes'?FINISHES:CATALOG.filter(a=>a.mode===mode&&(!privateIds.includes(a.id)||heroLoaded(a.id)))).filter(a=>(category==='All types'||a.category===category||category==='My collection'&&privateIds.includes(a.id))&&(!query||a.name.toLowerCase().includes(query.toLowerCase())));
 el('catalog').innerHTML=arr.map(a=>'<button class="asset '+(mode==='Finishes'&&currentFinish?.id===a.id?'selected':'')+'" data-asset="'+a.id+'"><div class="thumb" '+(mode==='Finishes'?'':'data-thumb="'+a.id+'"')+'>'+(mode==='Finishes'?finishThumb(a):thumb(a))+'</div><div class="name">'+a.name+'</div><div class="price">'+money(a.price)+(mode==='Finishes'?' / unit':'')+'</div></button>').join('')||'<p class="empty">No items found</p>';
 el('catalog').querySelectorAll('button').forEach(b=>b.onclick=()=>{if(mode==='Finishes'){currentFinish=FINISHES.find(f=>f.id===b.dataset.asset);finishColor=currentFinish.color;tab='item';renderCatalog();renderInspector();previewFinish()}else addItem(b.dataset.asset)});
}
function cannotPlace(i){return obstruction(i,state.items,state.overlap)}
function newItem(a){
 let i={id:'obj-'+Date.now()+'-'+Math.random().toString(36).slice(2,6),asset:a.id,x:0,z:1.45,y:0,rotation:0,color:a.color};
 if(isWallMount(a)){
   i.y=defaultWallHeight(a);const preferred=selectedWall||'back';
   const first=searchWallPlacement(i,state.items,preferred,state.snap);
   if(first&&!cannotPlace(first))return first;
   for(const wall of Object.keys(WALLS))for(let u=-WALLS[wall].length/2;u<WALLS[wall].length/2;u+=GRID){
    const q=mountWall(i,wall,u,i.y,state.snap);if(q&&!cannotPlace(q))return q;
   }
   return null;
 }
 if(isSurfaceAsset(a)){
   for(const parent of state.items.filter(j=>canSupport(BY_ID[j.asset],a))){
    for(const [dx,dz] of [[0,0],[.20,0],[-.20,0],[0,.20],[0,-.20],[.32,.18],[-.32,-.18]]){
      const q=mountSurface(i,parent,parent.x+dx,parent.z+dz,state.snap);
      if(q&&!cannotPlace(q))return q;
    }
   }
 }
 if(a.type==='pendant'){i.y=ROOM.h-a.h-.02;i.z=-.7}
 i=fitRoom(i,state.snap);if(!cannotPlace(i))return i;
 const spacing=state.snap?GRID:.35;
 for(let z=2.75;z>=-3;z-=spacing)for(let x=-4;x<=4;x+=spacing){
   const candidate=fitRoom({...i,x,z},state.snap);if(!cannotPlace(candidate))return candidate;
 }
 return null;
}
function addItem(id){const a=BY_ID[id];if(!a)return;let i=newItem(a);if(!i){notify(isWallMount(a)?'No suitable open wall space. Move another wall item first.':'No available space. Clear an area before adding this item.');return}
 mutate(()=>{state.items.push(i);selected=i.id;tab='item';});
 notify(a.name+' added');tip(i.wall?'Snapped to '+WALLS[i.wall].name.toLowerCase()+' · change wall or height in Details':i.supportId?'Snapped to furniture surface · drag to another surface':'Drag the selected item to position it');}
function commitPlacement(id,next){
 let i=state.items.find(j=>j.id===id);if(!i||!next)return;
 if(cannotPlace(next)){scene.setItems(state.items);notify('Placement is blocked.');return}
 for(const child of state.items.filter(q=>q.supportId===id)){
  if(obstruction(followSurface(child,next),state.items.filter(q=>q.id!==id&&q.supportId!==id),state.overlap)){scene.setItems(state.items);notify('An item on this surface would be blocked.');return}
 }
 if(JSON.stringify(i)===JSON.stringify(next))return;
 mutate(()=>{Object.assign(i,next)});
}
function moveItem(id,x,z){
 let i=state.items.find(j=>j.id===id);if(!i)return;let next;
 if(i.wall){const wall=i.wall;next=mountWall(i,wall,wallLocal(wall,x,z).along,i.y,state.snap)}
 else if(i.supportId){const parent=state.items.find(j=>j.id===i.supportId);next=parent&&mountSurface(i,parent,x,z,state.snap)}
 else next=movePlacement(i,x,z,state.items,state.snap,state.overlap);
 if(!next||JSON.stringify(next)===JSON.stringify(i)){notify('Placement is blocked.');return}commitPlacement(id,next)
}
function rotateTo(angle){
 let i=state.items.find(j=>j.id===selected);if(!i||i.wall)return;
 if(state.snap)angle=Math.round(angle/ROTATION_STEP)*ROTATION_STEP;
 let next={...i,rotation:angle};
 if(i.supportId){const parent=state.items.find(j=>j.id===i.supportId);next=mountSurface(next,parent,i.x,i.z,state.snap)}else next=fitRoom(next,state.snap);
 if(!next||cannotPlace(next)){notify('Not enough room to rotate here.');renderInspector();return}
 commitPlacement(i.id,next);
}
function rotate(delta){let i=state.items.find(j=>j.id===selected);if(i)rotateTo((i.rotation||0)+delta)}
function nudge(dx,dz){
 let i=state.items.find(j=>j.id===selected);if(!i)return;
 const step=state.snap?GRID:.15;
 if(i.wall){const a=BY_ID[i.asset],q=mountWall(i,i.wall,i.along+Math.sign(dx)*step,i.y-Math.sign(dz)*(state.snap?.125:.10),state.snap);if(a.type==='door'&&dz)return;commitPlacement(i.id,q);return}
 moveItem(i.id,i.x+Math.sign(dx)*step,i.z+Math.sign(dz)*step)
}
function duplicate(){let i=state.items.find(j=>j.id===selected);if(!i)return;let j=newItem(BY_ID[i.asset]);if(!j){notify('No available space');return}j.color=i.color;mutate(()=>{state.items.push(j);selected=j.id});notify('Item duplicated')}
function remove(){
 if(!selected)return;
 const id=selected,remaining=state.items.filter(i=>i.id!==id&&i.supportId!==id);
 const children=state.items.filter(i=>i.supportId===id);
 for(const child of children){
  const bare=detachSurface(child),candidates=[fitRoom(bare,state.snap)];
  const step=state.snap?GRID:.22;
  for(let r=step;r<=3.6;r+=step)for(let j=0;j<16;j++){const t=j*Math.PI/8;candidates.push(fitRoom({...bare,x:bare.x+r*Math.cos(t),z:bare.z+r*Math.sin(t)},state.snap))}
  const q=candidates.find(i=>!obstruction(i,remaining,state.overlap));
  if(!q){notify('Move the attached decor before removing this item.');return}
  remaining.push(q);
 }
 mutate(()=>{state.items=remaining;selected=null});
 notify(children.length?'Item removed; attached decor placed safely on the floor':'Item removed');
}
function changeWall(i,wall){
 const q=mountWall(i,wall,i.along,i.y,state.snap);
 if(q&&!cannotPlace(q)){commitPlacement(i.id,q);return}
 const test=searchWallPlacement({...i,wall},state.items,wall,state.snap);
 if(test?.wall===wall&&!cannotPlace(test)){commitPlacement(i.id,test);return}
 notify('No open placement on this wall');renderInspector();
}
function changeSurface(i,id){
 if(!id){commitPlacement(i.id,fitRoom(detachSurface(i),state.snap));return}
 const parent=state.items.find(p=>p.id===id);if(!parent)return;
 for(const [dx,dz] of [[0,0],[.2,0],[-.2,0],[0,.2],[0,-.2],[.32,.18],[-.32,-.18]]){
  const q=mountSurface(i,parent,parent.x+dx,parent.z+dz,state.snap);if(q&&!cannotPlace(q)){commitPlacement(i.id,q);return}
 }
 notify('No available space on that surface');renderInspector();
}
function brief(){let arr=state.items.map(i=>BY_ID[i.asset]);let seating=arr.filter(a=>a.category==='Chairs'||a.category==='Sofas').reduce((n,a)=>n+(a.category==='Sofas'?3:1),0);return [['Seating for at least 5',seating>=5],['Dedicated workspace',arr.some(a=>a.type==='desk')],['Concealed storage',arr.some(a=>a.type==='sideboard')],['Plants or artwork',arr.some(a=>a.category==='Plants'||a.category==='Artwork')],['Within $15,000 budget',total()<=15000]]}
function score(){return brief().filter(x=>x[1]).length}
function renderInspector(){let i=state.items.find(j=>j.id===selected),a=i?BY_ID[i.asset]:null;let label=mode==='Finishes'?'Selected finish':'Selected item';
 el('inspectorTabs').innerHTML='<button data-tab="item" class="'+(tab==='item'?'active':'')+'">'+label+'</button><button data-tab="brief" class="'+(tab==='brief'?'active':'')+'">'+(state.client?'Client brief':'Room details')+'</button>';el('inspectorTabs').querySelectorAll('button').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;renderInspector()});
 const body=el('inspector');
 if(tab==='brief'){body.innerHTML=state.client?'<h3>Olivia Bennett</h3><p class="muted">A warm, functional home with room to work and host friends.</p><div class="section"><h3>Requirements · '+score()+' of 5 met</h3><div class="brief-list">'+brief().map(([s,b])=>'<div>'+icon(b?'check':'circle')+'<span>'+s+'</span></div>').join('')+'</div></div><div class="section"><h3>Designer fee</h3><div class="selected-title">$1,800</div><p class="muted">Prototype brief only. Full career scoring and payments will be added in a later checkpoint.</p></div>':'<h3>Riverside Apartment</h3><p class="muted">Living room · Free Design</p><div class="section"><h3>Project total</h3><div class="selected-title">'+money(total())+'</div></div><div class="section"><h3>Room items</h3>'+state.items.length+' placed</div><div class="section"><h3>Demo client brief</h3><p class="muted">Test how client requirements respond to the objects in your room.</p><button class="primary" id="clientStart">Try brief</button></div>';if(el('clientStart'))el('clientStart').onclick=()=>mutate(()=>{state.client=true;tab='brief'});return}
 if(mode==='Finishes'){renderFinishInspector(body);return}
 if(!a){body.innerHTML='<div class="inspector-empty">'+icon('sofa')+'<strong>Select an item</strong><span>Choose an item in the room or add one from the catalog.</span></div><div class="section"><label class="switch">Snap to grid <input id="snap" type="checkbox" '+(state.snap?'checked':'')+'></label><label class="switch">Layer rugs <input id="overlap" type="checkbox" '+(state.overlap?'checked':'')+'></label></div>';wireSwitches();return}
 const replaceControls=isOpening(a)?'<div class="section"><h3>Change '+(a.type==='window'?'window':'door')+'</h3><select class="detail-select" id="openingStyle" aria-label="Opening style">'+CATALOG.filter(q=>q.type===a.type).map(q=>'<option value="'+q.id+'" '+(q.id===a.id?'selected':'')+'>'+q.name+'</option>').join('')+'</select></div>':'';
 const mountControls=i.wall?'<div class="section mount-controls"><h3>Wall placement</h3><label class="field-label" for="mountWall">Wall</label><select id="mountWall" class="detail-select">'+Object.entries(WALLS).map(([k,w])=>'<option value="'+k+'" '+(i.wall===k?'selected':'')+'>'+w.name+'</option>').join('')+'</select><label class="field-label" for="mountAlong">Position along wall <span>'+i.along.toFixed(2)+' m</span></label><input class="range" id="mountAlong" type="range" min="'+(-WALLS[i.wall].length/2+a.w/2+.1)+'" max="'+(WALLS[i.wall].length/2-a.w/2-.1)+'" step="0.05" value="'+i.along+'">'+(a.type==='door'?'':'<label class="field-label" for="mountHeight">Height above floor <span>'+i.y.toFixed(2)+' m</span></label><input class="range" id="mountHeight" type="range" min=".04" max="'+(ROOM.h-a.h-.08)+'" step=".05" value="'+i.y+'">')+'<p class="muted">Automatically aligned to the wall.</p></div>':isSurfaceAsset(a)?'<div class="section"><h3>Placement surface</h3><select class="detail-select" id="supportSelect" aria-label="Placement surface"><option value="" '+(!i.supportId?'selected':'')+'>Floor</option>'+state.items.filter(p=>canSupport(BY_ID[p.asset],a)).map(p=>'<option value="'+p.id+'" '+(i.supportId===p.id?'selected':'')+'>'+BY_ID[p.asset].name+'</option>').join('')+'</select></div>':'';
 let palette=paletteFor(a);if(!palette.includes(i.color))palette=[i.color,...palette];
 body.innerHTML='<div class="selected-preview" data-thumb="'+a.id+'">'+thumb(a)+'</div><div class="selected-title">'+a.name+'</div><div class="selected-price">'+(i.included?'Included with property':money(a.price))+'</div><div class="section"><h3>Material & color</h3><div class="swatches">'+palette.map(c=>'<button title="'+c+'" aria-label="Apply '+c+'" class="swatch '+(i.color===c?'active':'')+'" style="background:'+c+'" data-color="'+c+'"></button>').join('')+'</div></div><button class="muted-btn focus-item" id="focusItem">'+icon('expand')+' Focus selected</button>'+replaceControls+mountControls+(i.wall?'':'<div class="section"><h3>Move</h3><div class="control-row"><button class="small-btn" id="moveLeft" aria-label="Move left">'+icon('arrowLeft')+'</button><button class="small-btn" id="moveUp" aria-label="Move up">'+icon('up')+'</button><button class="small-btn" id="moveDown" aria-label="Move down">'+icon('down')+'</button><button class="small-btn" id="moveRight" aria-label="Move right">'+icon('arrowRight')+'</button></div></div><div class="section"><h3>Rotate</h3><div class="control-row"><button class="small-btn" id="rotL" aria-label="Rotate left">'+icon('rotate')+'</button><input class="range" id="rotateSlider" type="range" min="-180" max="180" step="'+(state.snap?15:1)+'" value="'+(((i.rotation*180/Math.PI+180)%360+360)%360-180)+'" aria-label="Rotation"><button class="small-btn" id="rotR" aria-label="Rotate right">'+icon('rotate')+'</button></div></div>')+'<div class="section"><div class="control-row"><button class="small-btn" id="dup">'+icon('copy')+' Duplicate</button><button class="small-btn" id="delete">'+icon('trash')+' Remove</button></div></div><div class="section"><label class="switch">Snap to grid <input id="snap" type="checkbox" '+(state.snap?'checked':'')+'></label><label class="switch">Layer rugs <input id="overlap" type="checkbox" '+(state.overlap?'checked':'')+'></label></div>';
 body.querySelectorAll('[data-color]').forEach(b=>b.onclick=()=>mutate(()=>{i.color=b.dataset.color}));
 if(el('moveLeft')){
 el('moveLeft').onclick=()=>nudge(-.15,0);el('moveRight').onclick=()=>nudge(.15,0);el('moveUp').onclick=()=>nudge(0,-.15);el('moveDown').onclick=()=>nudge(0,.15);el('rotL').onclick=()=>rotate(-Math.PI/12);el('rotR').onclick=()=>rotate(Math.PI/12);el('rotateSlider').onchange=e=>rotateTo(Number(e.target.value)*Math.PI/180);
 }
 if(el('openingStyle'))el('openingStyle').onchange=e=>{
 const asset=BY_ID[e.target.value];if(!asset||asset.id===i.asset)return;
 const next=mountWall({...i,asset:asset.id,color:asset.color,included:false},i.wall,i.along,asset.type==='door'?0:Math.min(i.y,ROOM.h-asset.h-.08),state.snap);
 if(next&&!cannotPlace(next)){commitPlacement(i.id,next);notify(asset.name+' installed')}else{notify('This style does not fit the opening here.');renderInspector()}
 };
 if(el('mountWall'))el('mountWall').onchange=e=>changeWall(i,e.target.value);
 if(el('mountAlong'))el('mountAlong').onchange=e=>{commitPlacement(i.id,mountWall(i,i.wall,+e.target.value,i.y,state.snap));renderInspector()};
 if(el('mountHeight'))el('mountHeight').onchange=e=>{commitPlacement(i.id,mountWall(i,i.wall,i.along,+e.target.value,state.snap));renderInspector()};
 if(el('supportSelect'))el('supportSelect').onchange=e=>changeSurface(i,e.target.value);
 el('focusItem')?.addEventListener('click',()=>scene.focusSelected());el('dup').onclick=duplicate;el('delete').onclick=remove;wireSwitches();
}
function wireSwitches(){el('snap').onchange=e=>{state.snap=e.target.checked;scene.setSnap(state.snap);renderInspector()};el('overlap').onchange=e=>{state.overlap=e.target.checked;scene.allowOverlap=state.overlap}}
function finishTarget(){if(currentFinish.category==='Flooring'||currentFinish.category==='Tile')return 'floor';if(currentFinish.category==='Molding')return 'molding';return selectedWall}
function previewFinish(){if(!currentFinish)return;let temp=clone(state.finishes),t=finishTarget();temp[t]={id:currentFinish.id,color:finishColor};if(applyAll&&t!=='floor'&&t!=='molding')for(let w of ['left','back','right'])temp[w]={id:currentFinish.id,color:finishColor};scene.setFinish(temp,FINISHES)}
function renderFinishInspector(body){if(!currentFinish){body.innerHTML='<div class="inspector-empty">Select a finish from the catalog.</div>';return}let f=currentFinish;const palette=[f.color,'#e4d9c9','#adad94','#b8a38c','#7a8471'];let t=finishTarget(),unit=t==='floor'?63:t==='molding'?16:applyAll?53:17;
 body.innerHTML='<div class="selected-preview">'+finishThumb({...f,color:finishColor})+'</div><div class="selected-title">'+f.name+'</div><div class="selected-price">'+money(f.price)+' / unit</div><div class="section"><h3>Color</h3><div class="swatches">'+palette.map(c=>'<button class="swatch '+(finishColor===c?'active':'')+'" data-color="'+c+'" style="background:'+c+'" aria-label="Select '+c+'"></button>').join('')+'</div></div><div class="section"><h3>Apply to</h3>'+(t==='floor'?'Entire room floor':t==='molding'?'Room trim':'<label class="radio-line"><input name="applyTo" type="radio" value="wall" '+(!applyAll?'checked':'')+'> Selected '+selectedWall+' wall</label><label class="radio-line"><input name="applyTo" type="radio" value="all" '+(applyAll?'checked':'')+'> All room walls</label><p class="muted">Tap a wall in the room to select it.</p>')+'</div><div class="section"><h3>Estimated cost</h3><div class="selected-title" id="finishCost">'+money(unit*f.price)+'</div></div><button class="primary" style="width:100%" id="applyFinish">Apply finish</button><button class="muted-btn" style="width:100%;margin-top:8px" id="cancelFinish">Cancel preview</button>';
 body.querySelectorAll('[data-color]').forEach(b=>b.onclick=()=>{finishColor=b.dataset.color;previewFinish();renderFinishInspector(body)});body.querySelectorAll('[name=applyTo]').forEach(b=>b.onchange=()=>{applyAll=b.value==='all';previewFinish();renderFinishInspector(body)});
 el('applyFinish').onclick=()=>{mutate(()=>{state.finishes[t]={id:f.id,color:finishColor};if(applyAll&&!['floor','molding'].includes(t))for(let side of ['left','back','right'])state.finishes[side]={id:f.id,color:finishColor};state.finishCost+=unit*f.price});notify('Finish applied')};el('cancelFinish').onclick=()=>{scene.setFinish(state.finishes,FINISHES);notify('Preview cancelled')};
}
function renderCamera(){let buttons=[['walk','walk','Walkthrough'],['iso','cube','Isometric'],['overhead','overhead','Overhead'],['cut','cut','Cutaway']];el('cameraBar').innerHTML=buttons.map(([key,ico,label])=>'<button class="cam '+(scene.cameraMode===key?'active':'')+'" data-cam="'+key+'" title="'+label+'">'+icon(ico)+'<span>'+label+'</span></button>').join('')+'<button class="icon-btn" id="zoomOut" title="Zoom out">'+icon('minus')+'</button><button class="icon-btn" id="zoomIn" title="Zoom in">'+icon('plus')+'</button><button class="icon-btn" id="resetView" title="Reset camera" aria-label="Reset camera">'+icon('rotate')+'</button>';el('cameraBar').querySelectorAll('[data-cam]').forEach(b=>b.onclick=()=>scene.setCamera(b.dataset.cam));el('zoomIn').onclick=()=>scene.zoom(1.22);el('zoomOut').onclick=()=>scene.zoom(1/1.22);el('resetView').onclick=()=>scene.resetView()}
function collapse(){el('layout').classList.toggle('left-hidden',leftCollapsed);el('layout').classList.toggle('right-hidden',rightCollapsed);el('leftPanel').classList.toggle('collapsed',leftCollapsed);el('rightPanel').classList.toggle('collapsed',rightCollapsed);scene.resize()}
function showGraphics(){
 const raySupported=canRayTrace(scene.renderer);
 const body=Object.entries(QUALITY_PROFILES).map(([key,p])=>'<button class="quality-option '+(scene.quality===key?'active':'')+'" data-quality="'+key+'"><span><strong>'+p.label+'</strong><small>'+p.description+'</small></span>'+icon(scene.quality===key?'check':'circle')+'</button>').join('');
 el('modal').innerHTML='<div class="modal-backdrop"><div class="modal graphics-modal"><div class="control-row" style="justify-content:space-between"><h2>Graphics & photo</h2><button class="icon-btn" id="closeGraphics" aria-label="Close">'+icon('close')+'</button></div>'+(lightSession?'<p class="muted">Light play · compact sofa models and reduced preview detail. Quality changes apply to this session.</p>':'')+'<div class="quality-options">'+body+'</div>'+(scene.aoAvailable?'':'<p class="muted">Contact shading is not supported on this device. Ultra retains its higher resolution and shadow quality.</p>')+'<div class="section"><h3>Photo mode</h3><p class="muted">Capture your current view at up to 2048 px, without the selection box or placement grid.</p><button class="primary" id="capturePhoto">'+icon('photo')+' Capture room</button><div class="section"><h3>Photoreal render (experimental)</h3><p class="muted">'+(raySupported?'Calculates light bouncing between surfaces. Recommended for desktop; may take two minutes for a preview or five minutes for a detailed render.':'Your browser does not report the required GPU capabilities for ray tracing. Use Capture room for a high-resolution image.')+'</p><label class="field-label" for="renderDetail">Render quality</label><select class="detail-select" id="renderDetail" '+(raySupported?'':'disabled')+'><option value="quick">Preview · up to 24 samples</option><option value="detail">Detailed · up to 96 samples</option></select><button class="muted-btn" id="pathPhoto" '+(raySupported?'':'disabled')+'>Render with ray tracing</button></div></div></div></div>';
 el('closeGraphics').onclick=()=>el('modal').innerHTML='';
 el('modal').querySelectorAll('[data-quality]').forEach(btn=>btn.onclick=()=>{
  const q=validQuality(btn.dataset.quality);scene.setQuality(q);if(!lightSession)try{localStorage.setItem('district-graphics',q)}catch{}showGraphics();
 });
 el('pathPhoto').onclick=async()=>{
  if(!raySupported)return;
  const detailed=el('renderDetail')?.value==='detail';
  let fallbackPhoto=null;
  const controller=new AbortController();
  el('modal').innerHTML='<div class="modal-backdrop"><div class="modal photo-modal"><div class="control-row" style="justify-content:space-between"><h2>Rendering your design</h2><button class="icon-btn" id="cancelRender" aria-label="Cancel rendering">'+icon('close')+'</button></div><div id="renderCanvas" class="render-canvas"></div><p class="muted" id="renderStatus" role="status">Loading advanced renderer…</p><progress id="renderProgress" max="1" value="0" style="width:100%"></progress><button class="muted-btn" id="cancelRenderBtn">Cancel</button></div></div>';
  const cancel=()=>{controller.abort();showGraphics()};
  el('cancelRender').onclick=cancel;el('cancelRenderBtn').onclick=cancel;
  try{
   const {renderPathPhoto}=await import('./pathPhoto.js');
   if(controller.signal.aborted)return;
   fallbackPhoto=scene.capturePhoto();
   const photo=await renderPathPhoto(scene,el('renderCanvas'),(message,progress)=>{if(!controller.signal.aborted){el('renderStatus').textContent=message;el('renderProgress').value=progress}},controller.signal,detailed);
   if(controller.signal.aborted)return;
   el('modal').innerHTML='<div class="modal-backdrop"><div class="modal photo-modal"><div class="control-row" style="justify-content:space-between"><h2>Ray-traced room photo</h2><button class="icon-btn" id="closePhoto" aria-label="Close">'+icon('close')+'</button></div><img class="captured-room" alt="Ray-traced room design" src="'+photo.url+'"><p class="muted">'+photo.samples+' light samples · '+photo.width+' × '+photo.height+' pixels</p><div class="modal-actions"><button class="muted-btn" id="backPhoto">Back</button><a class="primary photo-download" download="district-design-ray-traced.png" href="'+photo.url+'">'+icon('save')+' Save photo</a></div></div></div>';el('closePhoto').onclick=()=>el('modal').innerHTML='';el('backPhoto').onclick=showGraphics;
  }catch(error){if(!controller.signal.aborted){
    console.warn('Ray tracing unavailable',error);
    try{
     const photo=fallbackPhoto||scene.capturePhoto();
     el('modal').innerHTML='<div class="modal-backdrop"><div class="modal photo-modal"><div class="control-row" style="justify-content:space-between"><h2>High-quality room photo</h2><button class="icon-btn" id="closePhoto" aria-label="Close">'+icon('close')+'</button></div><img class="captured-room" alt="Rendered room design" src="'+photo.url+'"><p class="muted">Ray tracing was unavailable on this GPU; this image uses the high-quality interactive renderer.</p><div class="modal-actions"><button class="muted-btn" id="backPhoto">Back</button><a class="primary photo-download" download="district-design-room.png" href="'+photo.url+'">'+icon('save')+' Save photo</a></div></div></div>';
     el('closePhoto').onclick=()=>el('modal').innerHTML='';el('backPhoto').onclick=showGraphics;
    }catch{showGraphics();notify(error.message||'Ray tracing unavailable; use Capture room instead')}
   }}
 };
 el('capturePhoto').onclick=()=>{
  el('capturePhoto').disabled=true;el('capturePhoto').textContent='Capturing…';
  setTimeout(()=>{
    try{const photo=scene.capturePhoto();el('modal').innerHTML='<div class="modal-backdrop"><div class="modal photo-modal"><div class="control-row" style="justify-content:space-between"><h2>Room photo</h2><button class="icon-btn" id="closePhoto" aria-label="Close">'+icon('close')+'</button></div><img class="captured-room" alt="Captured room design" src="'+photo.url+'"><div class="modal-actions"><button class="muted-btn" id="backPhoto">Back</button><a class="primary photo-download" download="district-design-room.png" href="'+photo.url+'">'+icon('save')+' Save photo</a></div></div></div>';el('closePhoto').onclick=()=>el('modal').innerHTML='';el('backPhoto').onclick=showGraphics}
    catch(error){console.warn(error);notify('Photo capture unavailable on this device');showGraphics()}
  },30);
 };
}
function showHome(){el('modal').innerHTML='<div class="modal-backdrop"><div class="modal"><div class="control-row" style="justify-content:space-between"><h2>District Design</h2><button class="icon-btn" id="closeModal" aria-label="Close">'+icon('close')+'</button></div><p>Riverside Apartment · V0.5</p><div class="section"><h3>Start a new design</h3><p class="muted">Choose a furnished starter room or a completely blank space. Save your current design first if you want to keep it.</p><div class="control-row"><button class="small-btn" id="newStarter">Furnished starter</button><button class="small-btn" id="newBlank">Empty room</button></div></div><div class="section"><h3>Project settings</h3><label class="switch">Demo client brief<input id="clientToggle" type="checkbox" '+(state.client?'checked':'')+'></label></div><div class="modal-actions"><button class="muted-btn" id="export">Export project</button><button class="primary" id="closeDone">Continue designing</button></div></div></div>';
 for(let x of ['closeModal','closeDone'])el(x).onclick=()=>el('modal').innerHTML='';el('clientToggle').onchange=e=>{mutate(()=>{state.client=e.target.checked});};
 function newProject(starter){mutate(()=>{state.items=starter?migrateItems(clone(DEFAULT_ITEMS),true,true):[includedWindow()];state.finishes={};state.finishCost=0;selected=state.items.find(i=>i.id==='s2')?.id||state.items[0]?.id||null;state.client=false});el('modal').innerHTML='';notify('New project started')}
 el('newStarter').onclick=()=>newProject(true);el('newBlank').onclick=()=>newProject(false);
 el('export').onclick=()=>{let blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'});let url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='district-design-project.json';a.click();URL.revokeObjectURL(url);notify('Project export created')}
}
el('catalogSearch').oninput=e=>{query=e.target.value;renderCatalog()};
el('undo').onclick=undo;el('redo').onclick=redo;el('save').onclick=save;
el('graphics').onclick=showGraphics;el('homeBtn').onclick=showHome;el('projectBtn').onclick=showHome;
el('collapseLeft').onclick=()=>{leftCollapsed=true;collapse()};el('showLeft').onclick=()=>{leftCollapsed=!leftCollapsed;collapse()};el('showRight').onclick=()=>{rightCollapsed=!rightCollapsed;collapse()};el('fullView').onclick=()=>{let show=leftCollapsed&&rightCollapsed;leftCollapsed=rightCollapsed=!show;collapse()};
window.addEventListener('keydown',e=>{if(['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName))return;if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?redo():undo()}else if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='s'){e.preventDefault();save()}else if(e.key==='Delete')remove();else if(e.key==='ArrowLeft')nudge(-.15,0);else if(e.key==='ArrowRight')nudge(.15,0);else if(e.key==='ArrowUp')nudge(0,-.15);else if(e.key==='ArrowDown')nudge(0,.15)});
renderHeader();renderCatalog();renderCamera();sync();
restorePack().then(ok=>{
 if(ok){renderCatalog();renderInspector()}
 else if(state.items.some(i=>privateIds.includes(i.asset)))notify('Import Riverside.glb to restore your pieces');
}).catch(()=>{if(state.items.some(i=>privateIds.includes(i.asset)))notify('Reimport Riverside.glb to restore your pieces')});
window.__district={getState:()=>clone(state),scene};
