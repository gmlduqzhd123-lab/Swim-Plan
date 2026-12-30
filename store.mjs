import {initial,active,cost,calculate,days,id,cats} from './engine.mjs'
const key=globalThis.location?.protocol==='file:'?'swimplan-offline-v1':'swimplan-Swim-Plan-v1'
function db(){
 return new Promise((resolve,reject)=>{
  const open=indexedDB.open(key,1)
  open.onupgradeneeded=()=>open.result.createObjectStore('plans')
  open.onsuccess=()=>resolve(open.result)
  open.onerror=()=>reject(open.error)
 })
}
let store
export async function read(){
 try{
  store=await db()
  return await new Promise((res,rej)=>{
   const q=store.transaction('plans').objectStore('plans').get('data')
   q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)
  })
 }catch{
  store=null
  try{return JSON.parse(localStorage.getItem(key))}catch{return null}
 }
}
export async function save(data){
 if(!store){localStorage.setItem(key,JSON.stringify(data));return}
 return new Promise((res,rej)=>{
  const tx=store.transaction('plans','readwrite')
  tx.objectStore('plans').put(data,'data')
  tx.oncomplete=res;tx.onabort=()=>rej(tx.error);tx.onerror=()=>rej(tx.error)
 })
}
export function download(blob,name){
 const url=URL.createObjectURL(blob),a=document.createElement('a')
 a.href=url;a.download=name.replace(/[<>:"/\\|?*]/g,'_');document.body.appendChild(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(url),30000)
}
export function backup(data){
 download(new Blob([JSON.stringify({schema:1,plans:data.plans})],{type:'application/json'}),'SwimPlan_'+new Date().toISOString().slice(0,10)+'_백업.json')
}
export function restore(raw){
 let d=JSON.parse(raw,(k,v)=>{
  if(['__proto__','constructor','prototype'].includes(k))throw Error('key')
  if(typeof v==='number'&&(!Number.isSafeInteger(v)||v<0||v>1e12))throw Error('number')
  return v
 })
 if(d.schema!==1||!d.plans?.length||d.plans.length>200)throw Error('format')
 for(const p of d.plans){
  if(!p.phases?.length||p.phases.length>60||p.roster.length>500||typeof p.name!=='string')throw Error('plan')
  for(const r of p.phases){
   if(!(days(r.start,r.end)>=0&&days(r.start,r.end)<=90)||!r.rooms?.length||r.rooms.some(t=>!t.capacity||t.capacity>50)||r.snacks>20||r.items.some(x=>!cats[x.cat]))throw Error('range')
   if(r.expenses.some(e=>!cats[e.cat]||e.file&&!/^data:(image\/(jpeg|png|webp)|application\/pdf);base64,/.test(e.file.url)))throw Error('file')
   const c=calculate(p,r)
   if(!Number.isSafeInteger(c.total))throw Error('budget')
  }
  p.id=id();p.name+=' (복원)'
 }
 return d.plans
}
