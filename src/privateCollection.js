import {loadRiverside,heroLoaded} from './heroModels.js';

function storage(bytes){
 return new Promise((resolve,reject)=>{
  const request=indexedDB.open('district-private-collections',1);
  request.onupgradeneeded=()=>request.result.createObjectStore('packs');
  request.onerror=()=>reject(request.error);
  request.onsuccess=()=>{
   const db=request.result,tx=db.transaction('packs',bytes?'readwrite':'readonly');
   const store=tx.objectStore('packs');
   const op=bytes?store.put(bytes,'riverside'):store.get('riverside');
   tx.oncomplete=()=>{db.close();resolve(op.result)};
   tx.onabort=()=>{db.close();reject(tx.error)};
  };
 });
}
export async function restorePack(){
 const data=await storage();
 if(data)await loadRiverside(data);
 return !!data;
}
export function importButton(container,done,notify){
 if(heroLoaded('selene'))return;
 const pick=document.createElement('input');pick.type='file';pick.hidden=true;
 const button=document.createElement('button');button.className='muted-btn';
 button.style.cssText='width:calc(100% - 24px);margin:4px 12px 10px;justify-content:center';
 button.textContent='Import Riverside.glb';
 button.onclick=()=>pick.click();
 pick.onchange=async()=>{
  const file=pick.files[0];if(!file)return;
  button.disabled=true;button.textContent='Opening collection…';
  try{
   if(file.size>10*1024*1024)throw Error('Choose the optimized Riverside.glb file.');
   const bytes=await file.arrayBuffer();
   await loadRiverside(bytes);
   try{await storage(bytes);notify('Three pieces saved on this device')}
   catch{notify('Session only · reimport next time')}
   done();
  }catch(error){notify(error.message);button.disabled=false;button.textContent='Import Riverside.glb';pick.value=''}
 };
 container.append(pick,button);
}
