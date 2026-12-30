import {initial,active,cost,calculate,days,id,cats} from './engine.mjs'
import {keyMaterial,derive,seal,unseal,publicData,error} from './vault.mjs'
let safe=null,pair=null
export function forgetSession(){safe=null;pair=null}
export const currentDevice=()=>safe
export const currentPair=()=>pair
export const currentVersion=()=>revision
export const idleStore=()=>queue
export async function prepareDevice(pass){
 if(!store||blocked)throw error('storage')
 const material=await keyMaterial(pass)
 return {material,keys:await derive(material)}
}
async function encode(data,device){
 const wrapper=await seal(device.keys,'device',publicData(data))
 return {...wrapper,revision:data.revision,savedAt:data.savedAt}
}
async function decode(data){
 if(!data?.sealed)return data
 if(!safe)throw error('locked')
 const inner=await unseal(safe.keys,'device',data)
 return {...inner,revision:data.revision,savedAt:data.savedAt}
}
const key=globalThis.location?.protocol==='file:'?'swimplan-offline-v1':'swimplan-Swim-Plan-v1'
function db(){
 return new Promise((resolve,reject)=>{
  const open=indexedDB.open(key,1)
  open.onupgradeneeded=()=>open.result.createObjectStore('plans')
  open.onsuccess=()=>resolve(open.result)
  open.onerror=()=>reject(open.error)
 })
}
let store,revision='',queue=Promise.resolve(),blocked=false,local=false
const get=(keyName)=>new Promise((ok,no)=>{
 const q=store.transaction('plans').objectStore('plans').get(keyName)
 q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)
})
const version=v=>v?.revision||''
const conflict=()=>Object.assign(new Error('다른 탭에서 변경됨'),{stale:true})
export function validate(data){
 if(!data?.plans?.length)throw Error('plan')
 for(const p of data.plans){
  if(!Array.isArray(p.phases)||!p.phases.length||!Array.isArray(p.roster)||!Array.isArray(p.funds))throw Error('structure')
  for(const r of p.phases){
   if(!r.rooms?.length||p.roster.some(x=>!r.people[x.id])||!Number.isSafeInteger(calculate(p,r).total))throw Error('amount')
  }
 }
 return data
}
export async function snapshots(){
 if(!store)return []
 const history=await get('history')||[],valid=[]
 for(const s of history)try{valid.push({at:s.at,data:validate(await decode(s.data))})}catch{}
 return valid
}
export async function read(){
 let current
 try{
  store=await db()
 }catch{
  local=true
  const raw=localStorage.getItem(key)
  current=raw&&JSON.parse(raw)
 }
 if(store)current=await get('data')
 revision=version(current)
 if(!current)return {}
 if(current.sealed||current.cipher)return {locked:true}
 try{return {data:validate(current)}}
 catch{
  const last=(await snapshots())[0]
  if(last)return {data:last.data,recovered:true}
  blocked=true
  return {damaged:current}
 }
}
export async function unlock(pass){
 const s=await get('data')
 const material=await keyMaterial(pass),keys=await derive(material,s.salt)
 let data
 try{data=validate(await unseal(keys,'device',s))}catch{
  // A valid older encrypted copy can be recovered only under the same passphrase.
  const h=await get('history')||[]
  for(const item of h){
   try{data=validate(await unseal(keys,'device',item.data));break}catch{}
  }
  if(!data)throw error('locked')
  safe={material,keys};pair=null;revision=version(s)
  return {data,recovered:true}
 }
 const sync=await get('pair')
 pair=sync?await unseal(keys,'pair/'+s.revision,sync):null
 safe={material,keys};revision=version(s)
 return {data}
}
async function write(data,options={}){
 if(blocked)throw conflict()
 if(options.expected!==undefined&&options.expected!==revision)throw error('changed')
 const device=options.device||safe
 const link='pair' in options?options.pair:pair?{...pair,dirty:true}:null
 const next={...data,revision:id(),savedAt:Date.now()}
 if(device&&(!store||local))throw error('storage')
 if(device&&!safe){
  // Do not silently leave a second, legacy plaintext store on this origin.
  try{if(localStorage.getItem(key))throw error('legacy')}catch(e){throw e.code==='legacy'?e:error('storage')}
 }
 if(local){
  const update=()=>{
   if(version(JSON.parse(localStorage.getItem(key)))!==revision){blocked=true;throw conflict()}
   localStorage.setItem(key,JSON.stringify(next));revision=next.revision
  }
  if(!navigator.locks)throw Error('storage')
  return navigator.locks.request(key,update)
 }
 if(!store)throw Error('db')
 let converted=null
 const writable=device?await encode(next,device):next
 const config=device&&link?await seal(device.keys,'pair/'+next.revision,link):null
 if(device&&!safe){
  converted=[]
  for(const s of await snapshots())converted.push({at:s.at,data:await encode(s.data,device)})
  const existing=await get('data')
  if(existing)converted.unshift({at:existing.savedAt||Date.now(),data:await encode(existing,device)})
 }
 return new Promise((res,rej)=>{
  const tx=store.transaction('plans','readwrite'),box=tx.objectStore('plans')
  const request=box.get('data')
  request.onsuccess=()=>{
   const old=request.result
   if(version(old)!==revision){blocked=true;tx.abort();return}
   if(converted)box.put(converted.slice(0,5),'history')
   else if(old){
    const q=box.get('history')
    q.onsuccess=()=>{
     const items=q.result||[]
     const tail=items.filter((s,i)=>i===0||i===items.length-1||s.at-items[i+1].at>15000)
     box.put([{at:old.savedAt||Date.now(),data:old},...tail].slice(0,5),'history')
    }
   }
   box.put(writable,'data')
   if(config)box.put(config,'pair');else box.delete('pair')
  }
  tx.oncomplete=()=>{revision=next.revision;safe=device;pair=link;res()}
  tx.onabort=()=>rej(blocked?conflict():tx.error||Error('write'))
 })
}
export function save(data,options){
 const task=queue.then(()=>write(data,options))
 queue=task.catch(()=>{})
 return task
}
export function clearSnapshots(){
 return queue.then(()=>!store?undefined:new Promise((ok,no)=>{
  const tx=store.transaction('plans','readwrite')
  tx.objectStore('plans').delete('history')
  tx.oncomplete=ok;tx.onabort=()=>no(tx.error)
 }))
}
export function download(blob,name){
 const url=URL.createObjectURL(blob),a=document.createElement('a')
 a.href=url;a.download=name.replace(/[<>:"/\\|?*]/g,'_');document.body.appendChild(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(url),30000)
}
export async function backup(data){
 const file={schema:1,plans:data.plans,activeId:data.id,annual:data.annual}
 const output=safe?await seal(safe.keys,'backup',file):file
 download(new Blob([JSON.stringify(output)],{type:'application/json'}),'SwimPlan_'+new Date().toISOString().slice(0,19).replaceAll(':','-')+(safe?'_암호화':'')+'_백업.json')
}
export async function recoverFile(value,password){
 const keys=password?await derive(await keyMaterial(password),value.salt):safe?.keys
 if(!keys)throw error('locked')
 return restore(JSON.stringify(await unseal(keys,'backup',value)))
}
export function restore(raw){
 let d=JSON.parse(raw,(k,v)=>{
  if(['__proto__','constructor','prototype'].includes(k))throw Error('key')
  if(typeof v==='number'&&(!Number.isSafeInteger(v)||v<0||v>1e12))throw Error('number')
  return v
 })
 if(d.schema!==1||!d.plans?.length||d.plans.length>200)throw Error('format')
 if(d.annual&&Object.entries(d.annual).some(([k,v])=>!/^\d{4}-(?:[1-9]|1[012])$/.test(k)||!Number.isSafeInteger(v)))throw Error('annual')
 if(d.activeId)d.plans.sort((a,b)=>Number(b.id===d.activeId)-Number(a.id===d.activeId))
 for(const p of d.plans){
  if(!p.phases?.length||p.phases.length>60||p.roster.length>500||typeof p.name!=='string')throw Error('plan')
  for(const r of p.phases){
   if(!(days(r.start,r.end)>=0&&days(r.start,r.end)<=90)||!r.rooms?.length||r.rooms.some(t=>!t.capacity||t.capacity>50)||r.snacks>20||r.items.some(x=>!cats[x.cat]))throw Error('range')
   if([...r.expenses,...(r.reservations||[])].some(e=>!cats[e.cat]||e.file&&!/^data:(image\/(jpeg|png|webp)|application\/pdf);base64,/.test(e.file.url)))throw Error('file')
   const c=calculate(p,r)
   if(!Number.isSafeInteger(c.total))throw Error('budget')
  }
  p.id=id();p.name+=' (복원)'
 }
 validate(d)
 return Object.assign(d.plans,{annual:d.annual||{}})
}
