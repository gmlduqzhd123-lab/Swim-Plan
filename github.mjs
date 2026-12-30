import {text64,decode64,error,packageData,unpackData,derive} from './vault.mjs'
export const repo='gmlduqzhd123-lab/Swim-Plan-Data'
const base='https://api.github.com/repos/'+repo,repositoryId=1517519856
const manifest='vault/plan.v1',receipt=name=>'vault/objects/'+name+'.enc'
const hex=/^[a-f0-9]{40}$/
const wait=ms=>new Promise(ok=>setTimeout(ok,ms))

// All requests go to one owner and private repo. Never follow an API redirect.
export function remote(token,signal){
 if(!/^github_pat_[a-zA-Z0-9_]{32,240}$/.test(token))throw error('token')
 let lastWrite=0
 async function request(path,opts={}){
  if(signal?.aborted)throw error('cancel')
  const controller=new AbortController()
  const stop=()=>controller.abort(),timer=setTimeout(stop,90000)
  signal?.addEventListener('abort',stop,{once:true})
  try{
   const res=await fetch(base+path,{method:opts.body?'PUT':'GET',signal:controller.signal,
    cache:'no-store',redirect:'error',credentials:'omit',referrerPolicy:'no-referrer',
    headers:{Authorization:'Bearer '+token,Accept:opts.raw?'application/vnd.github.raw+json':'application/vnd.github+json',
     ...(opts.body?{'Content-Type':'application/json'}:{})},
    body:opts.body?JSON.stringify(opts.body):undefined})
   if(res.status===404&&opts.optional)return null
   if(res.status===401)throw error('token')
   if(res.status===403&&res.headers.get('x-ratelimit-remaining')==='0'||res.status===429)throw error('limit')
   if(res.status===403||res.status===404)throw error('permission')
   if(res.status===409||res.status===422)throw error('conflict')
   if(res.status===413)throw error('size')
   if(!res.ok)throw error('network')
   return await res.json()
  }catch(e){
   if(typeof e.code==='string')throw e
   throw error(signal?.aborted?'cancel':'network')
  }finally{clearTimeout(timer);signal?.removeEventListener('abort',stop)}
 }
 async function check(){
  const meta=await request('')
  if(meta.id!==repositoryId||meta.full_name!==repo||meta.private!==true||meta.visibility!=='private'||meta.archived||meta.default_branch!=='main')throw error('private')
 }
 async function load(entry){
  if(!entry||entry.type!=='file'||!hex.test(entry.sha))throw error('invalid')
  if(entry.size>22*1024*1024)throw error('size')
  if(entry.encoding==='base64'&&entry.content)return JSON.parse(decode64(entry.content))
  return request('/git/blobs/'+entry.sha,{raw:true})
 }
 async function head(){
  await check()
  const entry=await request('/contents/'+manifest+'?ref=main',{optional:true})
  if(entry&&(!hex.test(entry.sha)||entry.type!=='file'))throw error('invalid')
  return entry
 }
 async function put(path,envelope,sha){
  if(lastWrite)await wait(Math.max(0,1050-(Date.now()-lastWrite)))
  const text=JSON.stringify(envelope)
  if(text.length>22*1024*1024)throw error('size')
  await check()
  const result=await request('/contents/'+path,{body:{message:'SwimPlan encrypted update',branch:'main',content:text64(text),...(sha?{sha}:{})}})
  lastWrite=Date.now()
  if(!hex.test(result?.content?.sha))throw error('invalid')
  return result.content.sha
 }
 async function upload(data,keys,previous){
  const {sealed,refs}=await packageData(data,keys,previous?.refs,async(name,object)=>put(receipt(name),object))
  const sha=await put(manifest,sealed,previous?.sha)
  return {sha,refs,salt:keys.salt}
 }
 async function pull(entry,material,local,previousSalt){
  const encrypted=await load(entry)
  if(!encrypted?.salt||previousSalt&&previousSalt!==encrypted.salt)throw error('wrongVault')
  const keys=await derive(material,encrypted.salt,'cloud')
  const result=await unpackData(encrypted,keys,local,async name=>load(await request('/contents/'+receipt(name)+'?ref=main')))
  return {...result,keys,sha:entry.sha}
 }
 return {head,upload,pull}
}
