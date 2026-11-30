// Persistent generated assets, separate keys for material names and quality.
const DB='loder-generated-assets',STORE='resources';
function bounded(promise,fallback,ms=2000){
 let timer;return Promise.race([promise,new Promise(resolve=>{timer=setTimeout(()=>resolve(fallback),ms)})]).catch(()=>fallback).finally(()=>clearTimeout(timer));
}
export async function openResourceCache(factory=globalThis.indexedDB){
 if(!factory)return null;
 let abandoned=false;
 const db=await bounded(new Promise(resolve=>{
  const request=factory.open(DB,1);
  request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains(STORE))request.result.createObjectStore(STORE)};
  request.onerror=request.onblocked=()=>resolve(null);
  request.onsuccess=()=>{if(abandoned)request.result.close();else resolve(request.result)};
 }),null);
 if(!db){abandoned=true;return null}
 db.onversionchange=()=>db.close();
 function transact(mode,fn){
  return bounded(new Promise((resolve,reject)=>{
   const tx=db.transaction(STORE,mode),request=fn(tx.objectStore(STORE));
   tx.oncomplete=()=>resolve(request.result);
   tx.onerror=tx.onabort=()=>reject(tx.error||Error('Cache transaction failed'));
  }),null);
 }
 return {get:key=>transact('readonly',store=>store.get(key)),put:(key,value)=>transact('readwrite',store=>store.put(value,key)),close:()=>db.close()};
}
export async function cachedResource(cache,key,revision,generate,validate){
 if(cache&&revision){
  let record=null;try{record=await cache.get(key)}catch{}
  try{if(record?.revision===revision&&validate(record.value))return {value:record.value,hit:true}}catch{}
 }
 const value=await generate();
 if(cache&&revision){try{await cache.put(key,{revision,value})}catch{}}
 return {value,hit:false};
}
export function readAssetRevision(name,doc=globalThis.document){
 const value=doc?.querySelector('meta[name="loder-'+name+'-revision"]')?.content;
 return /^[a-f0-9]{64}$/.test(value||'')?value:null;
}
export function validTextureMaps(value,size,detail){
 const valid=arr=>arr instanceof Uint8ClampedArray&&arr.length===size*size*4;
 return !!value&&valid(value.color)&&(detail?valid(value.surface)&&valid(value.height):value.surface===null&&value.height===null);
}
