// Only reserve browser shortcuts, never Escape: the player can always leave fullscreen.
export const PROTECTED_CODES=Object.freeze([
 ...Array.from({length:26},(_,i)=>'Key'+String.fromCharCode(65+i)),
 ...Array.from({length:10},(_,i)=>'Digit'+i),
 ...Array.from({length:12},(_,i)=>'F'+(i+1)),
 'ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Tab','Backspace','Space',
 'Home','End','PageUp','PageDown','Minus','Equal','BracketLeft','BracketRight',
 'BrowserBack','BrowserForward','BrowserRefresh'
]);
export function createShortcutLock(doc,keyboard,report=()=>{}){
 let generation=0,enabled=false;
 function release(){
  generation++;enabled=false;
  keyboard?.unlock?.();report('off');
 }
 async function enable(){
  const token=++generation;
  enabled=false;
  if(!doc.documentElement?.requestFullscreen||!keyboard?.lock){report('unsupported');return false}
  try{
   if(!doc.fullscreenElement)await doc.documentElement.requestFullscreen();
   if(token!==generation)return false;
   await keyboard.lock([...PROTECTED_CODES]);
   if(token!==generation){if(!doc.fullscreenElement)keyboard.unlock();return false}
   if(!doc.fullscreenElement){keyboard.unlock();report('off');return false}
   enabled=true;report('on');return true;
  }catch{
   if(token===generation){keyboard.unlock?.();report('unavailable')}
   return false;
  }
 }
 return {enable,release,fullscreenChanged(){if(!doc.fullscreenElement)release()},get enabled(){return enabled}};
}
