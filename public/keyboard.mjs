// Gameplay uses physical, non-modifier keys, independent of keyboard layout.
const MAP=Object.freeze({KeyW:'w',KeyA:'a',KeyS:'s',KeyD:'d',ArrowUp:'w',ArrowLeft:'a',ArrowDown:'s',ArrowRight:'d',Space:'run',KeyC:'crouch',KeyE:'e',KeyQ:'q'});
export function createKeyboard(){
 const pressed=new Set();
 return {
  clear(){pressed.clear()},
  down(event,{playing,locked}){
   if(!playing){pressed.clear();return false}
   const modifier=event.ctrlKey||event.altKey||event.metaKey||event.shiftKey||/^(Control|Alt|Meta|Shift)(Left|Right)$/.test(event.code);
   if(modifier){pressed.clear();return event.code!=='Escape'}
   // Escape remains the browser's deliberate pointer-lock exit.
   if(event.code==='Escape'){pressed.clear();return false}
   // Function keys and navigation shortcuts can interrupt the match.
   if(/^F(?:[1-9]|1[0-2])$/.test(event.code)||event.code==='BrowserBack'||event.code==='BrowserForward'||event.code==='BrowserRefresh')return true;
   if(!locked){pressed.clear();return false}
   if(Object.hasOwn(MAP,event.code)){pressed.add(event.code);return true}
   return ['Tab','Backspace','Enter','Home','End','PageUp','PageDown','ContextMenu'].includes(event.code);
  },
  up(event){pressed.delete(event.code)},
  snapshot(){const state={};for(const code of pressed)state[MAP[code]]=true;return state}
 };
}
