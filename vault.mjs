// Web Crypto only. Context binding separates local storage, credentials,
// portable backups, cloud snapshots and immutable receipt objects.
const encoder=new TextEncoder(),decoder=new TextDecoder('utf-8',{fatal:true})
export const error=(code)=>Object.assign(new Error(code),{code})
export function base64(bytes){
 let binary=''
 for(let i=0;i<bytes.length;i+=24576)binary+=String.fromCharCode(...bytes.subarray(i,i+24576))
 return btoa(binary)
}
export const bytes=s=>Uint8Array.from(atob(s),char=>char.charCodeAt(0))
export const text64=s=>base64(encoder.encode(s))
export const decode64=s=>decoder.decode(bytes(s))
const random=n=>crypto.getRandomValues(new Uint8Array(n))
export const newSalt=()=>base64(random(16))
export const newId=()=>Array.from(random(16),x=>x.toString(16).padStart(2,'0')).join('')
// Match key derivation exactly. Edge spaces do not count toward the minimum,
// but are part of the secret and must never be stripped from the derived key.
const canonicalPass=value=>value.normalize('NFC')
export const minPassLength=16
export function checkPassphrase(first,second){
 const a=canonicalPass(first),b=canonicalPass(second)
 const length=Array.from(a.trim()).length
 const remaining=Math.max(0,minPassLength-length)
 const equal=a===b
 return {length,remaining,equal,valid:equal&&!remaining,prefix:a.startsWith(b),
  edgeSpace:a!==a.trim()||b!==b.trim()}
}
export async function keyMaterial(password){
 if(!globalThis.crypto?.subtle)throw error('unsupported')
 return crypto.subtle.importKey('raw',encoder.encode(canonicalPass(password)),'PBKDF2',false,['deriveKey'])
}
export async function derive(material,salt=newSalt(),purpose='device'){
 if(typeof salt!=='string'||salt.length!==24||bytes(salt).length!==16)throw error('invalid')
 const key=await crypto.subtle.deriveKey({name:'PBKDF2',salt:encoder.encode('SwimPlan/v1/'+purpose+'/'+salt),iterations:600000,hash:'SHA-256'},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
 return {key,salt}
}
const params=(iv,label)=>({name:'AES-GCM',iv,tagLength:128,additionalData:encoder.encode('SwimPlan/v1/'+label)})
export async function seal(keys,label,value){
 const iv=random(12)
 const cipher=await crypto.subtle.encrypt(params(iv,label),keys.key,encoder.encode(JSON.stringify(value)))
 return {sealed:1,salt:keys.salt,iv:base64(iv),cipher:base64(new Uint8Array(cipher))}
}
export async function unseal(keys,label,value){
 try{
  if(!value||value.sealed!==1||value.salt!==keys.salt||typeof value.iv!=='string'||value.iv.length!==16||typeof value.cipher!=='string')throw error('invalid')
  const data=await crypto.subtle.decrypt(params(bytes(value.iv),label),keys.key,bytes(value.cipher))
  return JSON.parse(decoder.decode(data),(k,v)=>{
   if(['__proto__','constructor','prototype'].includes(k))throw error('invalid')
   return v
  })
 }catch{throw error('locked')}
}
export async function digest(value){
 const hash=await crypto.subtle.digest('SHA-256',encoder.encode(value))
 return base64(new Uint8Array(hash))
}
export const publicData=data=>({plans:data.plans,id:data.id,annual:data.annual||{}})
export function validReceipt(url){
 return typeof url==='string'&&url.length<11200000&&/^data:(image\/(jpeg|png|webp)|application\/pdf);base64,[a-zA-Z0-9+/]+=*$/.test(url)
}
export function receipts(data){
 return data.plans.flatMap(p=>p.phases.flatMap(r=>[...r.expenses,...(r.reservations||[])].map(x=>x.file).filter(Boolean)))
}
export async function packageData(data,keys,known,upload){
 const shared=structuredClone(publicData(data))
 const refs={}
 for(const file of receipts(shared)){
  if(!validReceipt(file.url))throw error('attachment')
  const hash=await digest(file.url)
  let name=refs[hash]||known?.[hash]
  if(!name){
   name=newId()
   await upload(name,await seal(keys,'receipt/'+name,file.url))
  }
  refs[hash]=name
  delete file.url
  file.object=name
  file.digest=hash
 }
 return {sealed:await seal(keys,'manifest',shared),refs}
}
export async function unpackData(encrypted,keys,local,download){
 const shared=await unseal(keys,'manifest',encrypted)
 const refs={},cache=new Map()
 for(const file of receipts(local))if(file.url)cache.set(await digest(file.url),file.url)
 for(const file of receipts(shared)){
  const name=file.object
  if(!/^[0-9a-f]{32}$/.test(name)||typeof file.digest!=='string')throw error('attachment')
  const url=cache.get(file.digest)||await unseal(keys,'receipt/'+name,await download(name))
  if(!validReceipt(url)||await digest(url)!==file.digest)throw error('attachment')
  cache.set(file.digest,url);refs[file.digest]=name
  file.url=url;delete file.digest;delete file.object
 }
 return {data:shared,refs}
}
