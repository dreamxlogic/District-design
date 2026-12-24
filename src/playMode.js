// This URL is a session override. Never rewrite the player's quality setting
// just for trying a different rendering budget.
export const lightSession=typeof location!=='undefined' && location.pathname.endsWith('/play.html');
export function modelFiles(id,files,light=lightSession){
 return light&&['sonoma','aline'].includes(id)?[id+'.glb.gz']:files;
}
