import React,{useState,useEffect,useRef} from 'react'
import {remote,repo} from './github.mjs'
import {derive,error,publicData,receipts,checkPassphrase,minPassLength} from './vault.mjs'
import {currentDevice,currentPair,currentVersion,prepareDevice,idleStore,validate,save,backup,unlock,recoverFile} from './store.mjs'
import {Lock,RefreshCw,CloudCheck,CloudOff,ShieldCheck,KeyRound,ChevronRight,Eye,EyeOff} from 'lucide-react'

const message={
 legacy:'예전 브라우저 저장소에 별도 사본이 있습니다. 두 자료를 백업·정리한 뒤 연결하세요.',
 network:'GitHub 연결을 확인할 수 없습니다. 이 기기의 자료를 유지하며 다시 시도합니다.',
 token:'이 저장소에 사용할 수 있는 유효한 세분화 토큰을 입력하세요.',
 private:'지정된 비공개 저장소와 일치하지 않아 중단했습니다. 공개 설정과 기본 브랜치를 확인하세요.',
 permission:'저장소 접근이 거부됐습니다. 토큰의 대상과 Contents 읽기·쓰기 권한을 확인하세요.',
 locked:'암호가 맞지 않거나 암호화 파일이 손상되었습니다. 원본은 그대로 유지됩니다.',
 attachment:'영수증을 확인하지 못해 동기화를 중단했습니다.',
 size:'암호화 자료가 전송 한도를 넘었습니다. 이 기기에서 백업하고 첨부 파일을 정리하세요.',
 storage:'기기의 안전한 저장 공간이 부족하거나 사용할 수 없습니다. 백업을 먼저 보관하세요.',
 invalid:'자료 형식을 확인할 수 없습니다. 기존 계획을 유지합니다.',
 limit:'GitHub 요청 한도에 도달했습니다. 잠시 후 다시 시도하세요.',
 conflict:'두 기기의 변경이 겹칩니다. 다른 기기의 내용은 덮어쓰지 않았습니다.',
 wrongVault:'이전과 다른 보관함입니다. 연결을 해제하기 전 기기의 자료를 백업하세요.',
 missing:'연결된 보관함 파일이 없어 자동 업로드를 중단했습니다.',
 changed:'검토 중 자료가 바뀌었습니다. 최신 상태를 다시 확인하세요.',
 offline:'인터넷 연결 후 다시 시도하세요.',
 wait:'저장이 끝나면 다시 시도하세요.',
 unsupported:'HTTPS와 Web Crypto를 지원하는 최신 브라우저가 필요합니다.'
}
const titles={off:'기기에만 저장',locked:'기기 암호화',ready:'동기화 완료',pending:'업로드 대기',checking:'GitHub 확인 중',sending:'암호화 전송 중',receiving:'기기로 가져오는 중',conflict:'변경 충돌',offline:'오프라인',token:'인증 필요',paused:'동기화 보류',network:'연결 재시도',deferred:'새 자료 도착'}
const stamp=at=>at?new Date(at).toLocaleString('ko-KR'):'아직 없음'
const why=e=>e?.stale?'changed':typeof e?.code==='string'&&Object.hasOwn(message,e.code)?e.code:e?.name==='QuotaExceededError'?'storage':'invalid'
const summary=data=>data.plans.length+'개 계획 · '+data.plans.reduce((n,p)=>n+p.roster.length,0)+'명 · 영수증 '+receipts(data).length+'건'
const tokenUrl='https://github.com/settings/personal-access-tokens/new?name=SwimPlan&description=SwimPlan%20private%20sync&target_name=gmlduqzhd123-lab&contents=write&expires_in=90'
function checked(data){
 if(!data||!Array.isArray(data.plans)||!data.plans.some(p=>p.id===data.id)||data.plans.length>200)throw error('invalid')
 for(const p of data.plans){
  if(!p.phases?.length||p.phases.length>60||!p.phases.some(v=>v.id===p.selected)||!Array.isArray(p.roster)||p.roster.length>500)throw error('invalid')
 }
 return validate(data)
}
const deviceMode=()=>currentDevice()?'locked':'off'
const initial=()=>currentPair()?currentPair().token?'pending':'token':deviceMode()
export function useCloud(context){
 const latest=useRef(context);latest.current=context
 const [state,State]=useState(initial),[problem,Problem]=useState(''),[shown,Show]=useState(false),[busy,Busy]=useState(false)
 const [preview,Preview]=useState(null),[stampAt,Stamp]=useState(currentPair()?.at)
 const running=useRef(false),temporary=useRef(''),blocked=useRef(''),dialog=useRef(false),lastError=useRef(0)
 const saving=useRef(false)
 const token=()=>temporary.current||currentPair()?.token
 const show=v=>{if(!running.current){dialog.current=v;Preview(null);if(!currentPair())Problem('');Show(v)}}
 function status(x,msg=''){State(x);Problem(msg)}
 async function operation(fn){
  if(running.current)return
  running.current=true;Busy(true)
  try{
   await idleStore()
   if(latest.current.saved!=='ok')throw error('wait')
   await fn()
   return true
  }catch(e){
   const code=why(e)
   if(code==='network'||code==='limit')lastError.current=Date.now()
   if(currentPair()&&['conflict','private','wrongVault','missing','invalid','locked','attachment','token','permission','size'].includes(code))blocked.current=code
   status(code==='token'||code==='permission'?'token':code==='conflict'?'conflict':code==='offline'?'offline':code==='network'?'network':'paused',message[code])
   Preview(null)
  }finally{Busy(false);running.current=false}
 }
 async function apply(data,device,pair,expected,replace){
  if(latest.current.saved!=='ok'||currentVersion()!==expected||replace&&latest.current.modal)throw error('changed')
  saving.current=true
  try{
   await save(data,{device,pair,expected})
   if(replace)latest.current.replace(data)
   blocked.current='';Stamp(pair?.at)
   status(pair?pair.dirty?'pending':'ready':deviceMode())
  }finally{saving.current=false}
 }
 async function examine({credential,remember,password}){
  return operation(async()=>{
   if(!navigator.onLine)throw error('offline')
   status('checking')
   const device=currentDevice()||await prepareDevice(password)
   const service=remote(credential)
   const expected=currentVersion(),local=latest.current.db
   const head=await service.head()
   if(currentPair()){
    if(!head)throw error('missing')
    temporary.current=credential
    await apply(local,device,{...currentPair(),token:remember?credential:''},expected,false)
    showAfter();setTimeout(()=>tick.current(),500);return
   }
   const incoming=head?await service.pull(head,device.material,local):null
   if(incoming)checked(incoming.data)
   else checked(local)
   Preview({incoming,head,device,expected,credential,remember,local})
   status(deviceMode())
  })
 }
 function showAfter(){Preview(null);dialog.current=false;Show(false)}
 async function confirm(){
  if(!preview)return
  await operation(async()=>{
   const {incoming,head,device,expected,credential,remember,local}=preview
   if(currentVersion()!==expected)throw error('changed')
   const service=remote(credential)
   const current=await service.head()
   if((current?.sha||'')!==(head?.sha||''))throw error('changed')
   let info
   if(incoming){
    status('receiving')
    info={sha:incoming.sha,salt:incoming.keys.salt,refs:incoming.refs}
   }else{
    status('sending')
    info=await service.upload(local,await derive(device.material,undefined,'cloud'))
   }
   await apply(incoming?.data||local,device,{...info,token:remember?credential:'',dirty:false,at:Date.now()},expected,!!incoming)
   temporary.current=credential
   showAfter()
  })
 }
 async function synchronize(manual=false,resolve=false){
  if(!currentPair()||running.current||!manual&&(blocked.current||dialog.current||document.hidden||latest.current.modal||Date.now()-lastError.current<60000))return
  if(latest.current.saved!=='ok')return
  if(!token()){status('token');return}
  if(!navigator.onLine){status('offline');return}
  await operation(async()=>{
   const device=currentDevice(),pair=currentPair(),local=latest.current.db,expected=currentVersion()
   const service=remote(token())
   status('checking')
   const head=await service.head()
   if(!head)throw error('missing')
   if(expected!==currentVersion()||latest.current.db!==local){status('pending');return}
   if(head.sha!==pair.sha){
    if(pair.dirty&&!resolve)throw error('conflict')
    const editing=()=>!manual&&(dialog.current||latest.current.modal||document.activeElement?.matches('input,select,textarea,[contenteditable]'))
    if(editing()){status('deferred');return}
    status('receiving')
    const result=await service.pull(head,device.material,local,pair.salt)
    checked(result.data)
    if(positiveChange()||editing()){status('deferred');return}
    await apply(result.data,device,{...pair,sha:result.sha,refs:result.refs,dirty:false,at:Date.now()},expected,true)
    if(manual)showAfter()
   }else if(pair.dirty){
    status('sending')
    const keys=await derive(device.material,pair.salt,'cloud')
    if(positiveChange()){status('pending');return}
    const info=await service.upload(local,keys,pair)
    await idleStore()
    const changed=positiveChange()
    await apply(changed?latest.current.db:local,device,{...pair,...info,at:Date.now(),dirty:changed},currentVersion(),false)
   }else{
    blocked.current='';Stamp(Date.now());status('ready')
   }
   function positiveChange(){return expected!==currentVersion()||latest.current.db!==local}
  })
 }
 function disconnect(){
  return operation(async()=>{
   await apply(latest.current.db,currentDevice(),null,currentVersion(),false)
   temporary.current='';showAfter()
  })
 }
 const tick=useRef(()=>{});tick.current=synchronize
 useEffect(()=>{
  const run=()=>tick.current()
  const offline=()=>{if(currentPair())status('offline')}
  const resume=()=>{lastError.current=0;run()}
  const timer=setInterval(run,30000)
  window.addEventListener('online',resume);window.addEventListener('offline',offline)
  window.addEventListener('focus',run);document.addEventListener('visibilitychange',run)
  return ()=>{clearInterval(timer);window.removeEventListener('online',resume);window.removeEventListener('offline',offline);window.removeEventListener('focus',run);document.removeEventListener('visibilitychange',run)}
 },[])
 useEffect(()=>{
  if(!currentPair()||context.saved!=='ok'||shown||blocked.current||context.modal)return
  if(currentPair().dirty)State(navigator.onLine?'pending':'offline')
  if(!currentPair().dirty&&state==='ready')return
  const id=setTimeout(()=>tick.current(),currentPair().dirty?2200:350)
  return ()=>clearTimeout(id)
 },[context.db,context.saved,context.modal,shown])
 const secured=!!currentDevice()
 useEffect(()=>{
  if(!secured)return
  let mark=Date.now()
  const lock=()=>{if(!document.hidden&&Date.now()-mark>=600000&&latest.current.saved==='ok'&&!running.current)latest.current.lock()}
  const activity=()=>{lock();mark=Date.now()}
  const timer=setInterval(lock,10000)
  for(const k of ['pointerdown','keydown','scroll'])window.addEventListener(k,activity)
  document.addEventListener('visibilitychange',lock)
  return ()=>{clearInterval(timer);for(const k of ['pointerdown','keydown','scroll'])window.removeEventListener(k,activity);document.removeEventListener('visibilitychange',lock)}
 },[secured])
 return {lock:context.lock,shown,show,busy,preview,examine,confirm,synchronize,disconnect,problem,state,stampAt,saving,secured,waiting:!!currentPair()?.dirty,label:titles[state],canSync:!!token(),db:context.db,saved:context.saved,conflict:blocked.current==='conflict'}
}
export function CloudBar({cloud:s}){
 const Icon=s.busy?RefreshCw:s.secured?Lock:s.state==='offline'?CloudOff:CloudCheck
 return <div className={'cloudBar '+s.state}>
 <button onClick={()=>s.show(true)} aria-label="GitHub 동기화"><Icon size={16}/><b>GitHub 동기화</b><span>{s.label}</span><ChevronRight size={15}/></button>
 {s.secured&&<button disabled={s.busy||s.saved!=='ok'} aria-label="지금 잠그기" onClick={s.lock}><Lock size={14}/>잠금</button>}
 </div>
}
function PassField({name,value,set,info,disabled,onBlur}){
 const [shown,reveal]=useState(false)
 useEffect(()=>{
  if(!shown)return
  const hide=()=>reveal(false)
  const timer=setTimeout(hide,8000)
  window.addEventListener('blur',hide)
  document.addEventListener('visibilitychange',hide)
  return ()=>{clearTimeout(timer);window.removeEventListener('blur',hide);document.removeEventListener('visibilitychange',hide)}
 },[shown])
 const Icon=shown?EyeOff:Eye
 return <div className="syncPass" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))reveal(false)}}>
  <label className="field"><span>{name}</span>
   <input type={shown&&!disabled?'text':'password'} autoComplete="new-password" autoCapitalize="none" autoCorrect="off" spellCheck={false} disabled={disabled}
    aria-describedby="pass-status" value={value} onChange={e=>set(e.target.value)} onBlur={onBlur}/>
  </label>
  {info&&<small>{info}</small>}
  <button type="button" disabled={disabled||!value} aria-label={name.split(' ·')[0]+(shown?' 숨기기':' 보기')} onClick={()=>reveal(v=>!v)}><Icon size={18}/></button>
 </div>
}
function PassFeedback({check,entered,confirming}){
 const {equal,remaining,valid,prefix,edgeSpace}=check
 const partial=confirming&&prefix&&!equal
 let hint='두 칸에 같은 암호를 입력하세요.'
 if(remaining)hint=(equal&&entered?'두 암호는 같습니다. ':'')+'동기화 암호에 '+remaining+'자 더 입력하세요.'
 else if(valid)hint='두 암호가 일치합니다.'
 else if(!entered)hint='암호 확인란에도 같은 암호를 입력하세요.'
 else if(partial)hint='확인 암호를 입력하고 있습니다.'
 else hint='두 암호가 다릅니다. 한/영과 대소문자를 확인하세요.'
 return <div id="pass-status" role="status" className={'passFeedback '+(valid?'match':entered&&!partial?'warn':'')}>
  {hint}{edgeSpace&&<div>앞뒤 공백이 있습니다. 공백은 길이에서 제외되며 두 칸에 똑같이 입력해야 합니다.</div>}
 </div>
}
export function CloudPanel({cloud:s,Dialog}){
 const [pass,P]=useState(''),[again,A]=useState(''),[credential,T]=useState(''),[remember,R]=useState(false)
 const [consent,C]=useState(false),[reAuth,renew]=useState(false),[disconnect,D]=useState(false),[resolution,Z]=useState(false),[backed,B]=useState(false)
 const paired=!!currentPair(),newKey=!s.secured,auth=!paired||reAuth||!s.canSync||s.state==='token'
 const supported=!!crypto?.subtle&&location.protocol==='https:'
 const [askClose,ask]=useState(false),[typing,typingNow]=useState(false)
 const draft=!!(s.preview||pass||again||credential)
 const hide=()=>{if(!s.busy){if(draft)ask(true);else s.show(false)}}
 useEffect(()=>{
  if(!draft)return
  const warn=e=>{e.preventDefault();e.returnValue=true}
  window.addEventListener('beforeunload',warn)
  return ()=>window.removeEventListener('beforeunload',warn)
 },[draft])
 const check=checkPassphrase(pass,again)
 const passOK=!newKey||check.valid
 const use=async()=>{
  if(s.busy||!passOK||!consent)return
  if(await s.examine({credential:credential.trim(),remember,password:pass})){P('');A('')}
 }
 const download=async()=>{await backup(s.db);B(true)}
 if(askClose)return <Dialog title="동기화 설정을 닫을까요?" backdropClose={false} onClose={()=>ask(false)} actions={<>
  <button className="btn light" onClick={()=>ask(false)}>계속 입력</button>
  <button className="btn danger" onClick={()=>s.show(false)}>입력 지우고 닫기</button>
 </>}>
  <p>닫으면 이번에 입력한 토큰과 암호가 지워집니다. 저장된 계획은 그대로 유지됩니다.</p>
 </Dialog>
 return <Dialog title="GitHub 동기화" backdropClose={false} onClose={hide} actions={<>
 <button className="btn" disabled={s.busy} onClick={hide}>닫기</button>
 {s.preview?<button className="btn primary" disabled={s.busy} onClick={s.confirm}>{s.preview.incoming?'암호화하고 가져오기':'첫 동기화 시작'}</button>
 :disconnect?<button className="btn danger" disabled={s.busy||s.waiting&&!backed} onClick={s.disconnect}>연결 해제 확인</button>
 :resolution?<button className="btn primary" disabled={!backed||s.busy} onClick={()=>s.synchronize(true,true)}>최신본 가져오기</button>
 :auth?<button className="btn primary" disabled={s.busy||!supported||s.saved!=='ok'||!consent||!credential.trim()||!passOK} onClick={use}>{paired?'인증 갱신':'연결 검토'}</button>
 :<button className="btn primary" disabled={s.busy} onClick={()=>s.synchronize(true)}>지금 동기화</button>}
 </>}>
 <div className="syncHero"><ShieldCheck size={27}/><div><strong>{s.label}</strong><p>비공개 전용 · {repo}</p></div></div>
 {s.problem&&<p className="syncAlert" role="alert">{s.problem}</p>}
 {!supported&&<p className="syncAlert">온라인 GitHub Pages 주소를 최신 브라우저에서 여세요.</p>}
 {s.preview?<><h3>{s.preview.incoming?'기기에 최신본 가져오기':'새 보관함 만들기'}</h3>
 <p>이 기기 · {summary(s.db)}</p>
 {s.preview.incoming?<><p>보관함 · {summary(s.preview.incoming.data)}</p><p>가져오면 기기의 현재 자료가 교체됩니다. 기존 저장 자료는 암호화한 최근 저장본에서 복구할 수 있습니다.</p></>:
 <p>현재 기기의 모든 계획, 명단, 지출, 영수증 및 연간 예산을 암호화해 처음 올립니다. 학교에서 허용된 자료만 사용하세요.</p>}
 <p>암호를 잊으면 복구할 수 없습니다. 안전한 곳에 별도로 보관하세요.</p></>
 :disconnect?<><p>이 기기에서 인증 정보를 제거합니다. 기기 자료와 GitHub 자료는 암호화된 상태로 남습니다. GitHub 설정에서 해당 기기의 토큰도 폐기하세요.</p>
 {s.waiting&&<><p className="syncAlert">아직 전송하지 않은 자료가 있습니다. 해제 전 암호화 백업 파일을 보관하세요.</p><button className="btn" onClick={download}>이 기기 암호화 백업</button></>}</>
 :resolution?<><h3>두 기기의 수정 내용 보호</h3><p>이 기기 내용을 먼저 암호화 백업하고 GitHub 최신본을 가져옵니다. 이후 백업 및 복원에서 사본을 불러와 차이를 확인하세요.</p>
 <button className="btn light" onClick={download}>이 기기 암호화 백업</button></>
 :auth?<><p>{paired?'새 토큰으로 이 기기의 인증을 갱신합니다.':'PC에서 먼저 연결한 뒤 스마트폰도 같은 암호로 연결하세요. 기기별 토큰은 서로 다르게 발급하세요.'}</p>
 <div className="authGuide"><b>1. GitHub 접근 권한 설정</b>
 <p><a href={tokenUrl} target="_blank" rel="noreferrer noopener">세분화 토큰 발급 열기 ↗</a>에서 이름과 만료일을 지정하세요. Only select repositories에서 Swim-Plan-Data 한 곳만 선택하고, Contents는 Read and write로 설정하세요.</p></div>
 <label className="field"><span>이 기기의 GitHub 토큰</span><input type="password" autoComplete="off" autoCapitalize="none" spellCheck={false} value={credential} disabled={s.busy} onChange={e=>T(e.target.value)} placeholder="github_pat_…"/></label>
 <label className="tick"><input type="checkbox" checked={remember} disabled={s.busy} onChange={e=>R(e.target.checked)}/>개인 기기에서만 토큰을 암호화해 기억</label>
 <p>기억하지 않으면 잠금 해제 후 토큰이 다시 필요합니다. 토큰은 채팅에 붙여넣지 마세요.</p>
 {newKey?<><b>2. 두 기기에서 사용할 암호</b>
 <PassField name={'동기화 암호 · '+minPassLength+'자 이상'} value={pass} set={P} disabled={s.busy} info={check.length+'자 입력'}/>
 <PassField name="암호 확인" value={again} set={v=>{typingNow(true);A(v)}} disabled={s.busy} onBlur={()=>typingNow(false)}
  info={again&&(check.equal?'두 암호 일치':Array.from(again.normalize('NFC')).length+'자 입력')}/>
 <PassFeedback check={check} entered={!!again} confirming={typing}/>
 </>:<p>현재 기기의 암호로 보관함을 엽니다.</p>}
 <label className="tick"><input type="checkbox" disabled={s.busy} checked={consent} onChange={e=>C(e.target.checked)}/>권한과 학교의 자료 보관 기준을 확인했습니다.</label>
 {newKey&&<p>다른 곳에서 쓰지 않는 긴 암호를 정하세요. 기존 보관함에 연결할 때는 처음 만든 암호를 사용합니다. 암호를 잊으면 복구할 수 없습니다.</p>}</>
 :<><p>마지막 확인 · {stamp(s.stampAt)}</p><p>{summary(s.db)} · {s.waiting?'이 기기의 변경 사항이 대기 중입니다.':'전송 대기 중인 변경이 없습니다.'}</p>
 {s.conflict&&<button className="btn light" onClick={()=>Z(true)}>충돌 해결</button>}
 <p>앱이 열린 동안 변경 후 자동 전송하고, 30초 간격과 화면 복귀 시 새 자료를 확인합니다. 10분간 활동하지 않으면 잠깁니다.</p>
 <button className="btn" onClick={()=>renew(true)}>토큰 변경</button></>}
 {paired&&!disconnect&&!resolution&&<button className="textLink" disabled={s.busy} onClick={()=>D(true)}>이 기기 연결 해제</button>}
 <p className="caption">기기와 GitHub 자료는 AES-256-GCM으로 암호화됩니다. GitHub에는 저장 시각과 파일 크기, 이전 암호문이 남습니다. 엑셀과 PDF는 암호화되지 않습니다.</p>
 </Dialog>
}
export function Unlock({done}){
 const [pass,P]=useState(''),[bad,E]=useState(false),[busy,B]=useState(false)
 return <div className="lockedScreen"><form className="box" onSubmit={async e=>{
  e.preventDefault();B(true)
  try{done(await unlock(pass))}catch{E(true);B(false)}
 }}>
 <div className="lockMark"><Lock size={28}/></div><h2>SwimPlan 잠금 해제</h2>
 <p>이 기기에 암호화해 저장된 계획을 엽니다. 인터넷 없이도 열 수 있습니다.</p>
 <label className="field"><span>동기화 암호</span><input type="password" autoComplete="current-password" required value={pass} onChange={e=>P(e.target.value)}/></label>
 {bad&&<p role="alert" className="syncAlert">암호 또는 저장 자료를 확인하세요. 원본을 유지했습니다.</p>}
 <button className="btn primary" type="submit" disabled={busy||!pass}>{busy?'확인 중':'잠금 해제'}</button></form></div>
}
export function UnlockFile({file,Dialog,done}){
 const [pass,P]=useState(''),[bad,E]=useState(false)
 return <Dialog title="암호화 백업 열기" actions={<button className="btn primary" disabled={!pass} onClick={async()=>{
  try{done(await recoverFile(file,pass))}catch{E(true)}
 }}>백업 확인</button>}>
 <label className="field"><span>백업을 저장할 때 사용한 암호</span><input autoComplete="off" type="password" value={pass} onChange={e=>P(e.target.value)}/></label>
 {bad&&<p className="syncAlert">암호 또는 파일을 확인하세요.</p>}
 {!currentDevice()&&<p>동기화를 연결하기 전에는 복원 자료가 이 브라우저에 일반 형식으로 저장됩니다.</p>}
 </Dialog>
}
