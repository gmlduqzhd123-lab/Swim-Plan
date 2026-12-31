import React,{useState,useMemo,useEffect,useRef,useContext,createContext} from 'react'
import {createRoot} from 'react-dom/client'
import {produce} from 'immer'
import {LayoutDashboard,Users,Hotel,Calculator,Wallet,ReceiptText,Files,ChevronDown,ChevronRight,ChevronLeft,Plus,Minus,Undo2,CloudCheck,Database,HelpCircle,CalendarDays,MapPin,Pencil,ArrowRight,ArrowUpRight,Download,Upload,Copy,Trash2,X,Check,FileText,CircleAlert,UserPlus,Settings2,ArrowRightLeft,Utensils,Bus,Lock,LockOpen,Coins,HandCoins,UserRound,ChartPie,ArrowDownToLine,Save,ClipboardList,ClipboardPaste,Printer,FileSpreadsheet,CheckCircle2,AlertTriangle,Phone,Menu,FolderOpen,Scale,RefreshCw,SlidersHorizontal,Info,Eye,Table2,FolderPlus,CalendarRange,ChevronUp,LifeBuoy,BedDouble,RotateCcw,Landmark,Filter,ChartNoAxesCombined,ArrowDown,Paperclip,BadgeCheck,Ticket} from 'lucide-react'
import {id,fmt,won,sum,clamp,day,today,days,short,cats,colors,modes,meals,mealTypes,split,person,participant,roomType,item,fund,phase,initial,active,addPerson,changeDates,group,staff,members,menuAt,nightRate,roomsFor,cost,allocate,sourcesFor,calculate,changeGuests,compareGuests,adjustMeal,propose,reverse,mergeRoster,identity,setEventDefaults,sessionAt,payers,rideCost,outsideRide,cashflow,priceReview,raceSummary} from './engine.mjs'
import {read,save,download,backup,restore,snapshots,clearSnapshots,validate,currentDevice,recoverFile,forgetSession} from './store.mjs'
import {reports,exportExcel,plain,convert,show,familyFile,familyArchive} from './reports.mjs'
import {agenda,docDefaults,hangulMoney} from './teacher.mjs'
import {seasonOf,season} from './season.mjs'
import {useCloud,CloudPanel,CloudBar,Unlock,UnlockFile} from './sync.jsx'
import Pool from './pool.jsx'
import './ys-install.js'
import './ys-qr.js'

const nav=['종합 현황','참가자 관리','숙박·식사','경비 계산','예산 설계','지출 정산','문서 출력','일정·기안','대회 관리','연간 예산']
const icons=[LayoutDashboard,Users,Hotel,Calculator,Wallet,ReceiptText,Files,CalendarRange,Ticket,ChartNoAxesCombined]
const types=['전지훈련','전국대회','지역대회','관내훈련']
const roles=['학생','감독교사','코치','인솔자']
const Ctx=createContext(null),useApp=()=>useContext(Ctx)
const online=location.protocol!=='file:'
function KitButtons(){return <div className="kit">{online&&<button type="button" data-ys-install aria-label="앱 설치">📲 <span><i>앱 </i>설치</span></button>}<button type="button" data-qr aria-label="QR 코드로 접속">📱 QR</button></div>}
function Btn({icon:I,children,kind='',className='',...props}){
 return <button type="button" className={'btn '+kind+' '+className} {...props}>{I&&<I size={16}/>}{children}</button>
}
function Icon({i:I,title,...props}){return <button type="button" className="icon" title={title} aria-label={title} {...props}><I size={17}/></button>}
function Text({v,set,...props}){return <input value={v??''} onChange={e=>set(e.target.value)} {...props}/>}
function Num({v,set,min=0,max=999999999,unit='',label,disabled,raw=false,placeholder}){
 const ref=useRef(null)
 return <div className={'number '+(disabled?'disabled':'')}><input type="text" inputMode="numeric" ref={ref} aria-label={label} disabled={disabled} placeholder={placeholder}
 value={v==null?'':raw?v:fmt(v)} onFocus={e=>e.currentTarget.select()} onChange={e=>{
 const el=e.target,s=el.value.replace(/[^0-9]/g,''),offset=el.value.slice(el.selectionStart).replace(/\D/g,'').length
 set(clamp(Number(s)||0,min,max))
 requestAnimationFrame(()=>{if(el===document.activeElement&&ref.current){let pos=el.value.length,n=offset;while(pos>0&&n>0){if(/\d/.test(el.value[--pos]))n--}el.setSelectionRange(pos,pos)}})
 }}/>{unit&&<span>{unit}</span>}</div>
}
function Sel({v,options,set,number=false,...props}){return <select value={v} onChange={e=>set(number?Number(e.target.value):e.target.value)} {...props}>{options.map(o=>{const [k,t]=Array.isArray(o)?o:[o,o];return <option key={k} value={k}>{t}</option>})}</select>}
function F({name,children,wide=false}){return <label className={'field '+(wide?'wide':'')}><span>{name}</span>{children}</label>}
function Tick({v,set,children,disabled}){return <label className="tick"><input type="checkbox" checked={!!v} onChange={e=>set(e.target.checked)} disabled={disabled}/>{children}</label>}
function Seg({list,v,set}){return <div className="seg">{list.map((x,i)=><button type="button" key={x} className={i===v?'on':''} onClick={()=>set(i)}>{x}</button>)}</div>}
function Panel({title,action,children,className='',sub}){return <section className={'box '+className}>{title&&<div className="boxHead"><div><h3>{title}</h3>{sub&&<p>{sub}</p>}</div>{action}</div>}{children}</section>}
function Tip({children,warn=false}){return <div className={'tip '+(warn?'warn':'')} role="note">{warn?<CircleAlert size={17}/>:<Info size={17}/>}<div>{children}</div></div>}
function Tag({children,color=''}){return <span className={'tag '+color}>{children}</span>}
function Table({cols,children,foot,compact=false,cards=false}){
 const rows=cards?React.Children.map(children,row=>row&&React.cloneElement(row,{},React.Children.toArray(row.props.children).map((cell,i)=>React.cloneElement(cell,{'data-label':typeof cols[i]==='string'?cols[i]:cols[i]?.props?.children?.[0]||''})))):children
 return <div className={'scroll'+(cards?' cards':'')}><table className={compact?'compact':''}><thead><tr>{cols.map((x,i)=><th key={i}>{x}</th>)}</tr></thead><tbody>{rows}</tbody>{foot&&<tfoot>{foot}</tfoot>}</table></div>}
function Empty({children}){return <div className="empty">{children}</div>}
function Modal({title,children,actions,onClose,wide=false,backdropClose=true}){
 const {close}=useApp(),el=useRef(null)
 const dismiss=onClose||close
 useEffect(()=>{const b=el.current;b.showModal();return ()=>b.close()},[])
 return <dialog ref={el} className={wide?'wideDialog':''} onCancel={e=>{e.preventDefault();dismiss()}} onClick={e=>{if(backdropClose&&e.target===el.current)dismiss()}} aria-label={title}><div className="inside"><div className="modalHead"><h2>{title}</h2><Icon i={X} title="닫기" onClick={dismiss}/></div><div className="body">{children}</div>{actions&&<div className="actions">{actions}</div>}</div></dialog>
}
function Confirm({children,action,text='삭제',kind='danger',title='삭제할까요?'}){
 const {close}=useApp()
 return <Modal title={title} actions={<><Btn onClick={close}>취소</Btn><Btn kind={kind} onClick={()=>{action();close()}}>{text}</Btn></>}>{children}</Modal>
}
function Logo(){return <div className="logo"><svg aria-hidden="true" viewBox="0 0 42 40"><circle cx="32" cy="8" r="6" fill="#ffb327"/><path d="M3 21Q9 20 15 10Q21 3 28 4Q21 8 21 12Q25 24 40 16Q35 26 23 23Q16 22 14 17Q8 24 3 21" fill="#1568f1"/><path d="M1 29Q8 30 14 23Q26 32 40 23Q29 38 14 30Q6 35 1 29" fill="#13bcd1"/><path d="M6 36Q12 36 15 33Q21 37 28 36Q21 41 15 38Q11 40 6 36" fill="#1568f1"/></svg><strong>Swim<span>Plan</span></strong></div>}
function PhaseSelect(){
 const {p,r,choosePhase,open}=useApp()
 return <div className="phaseSelect"><select aria-label="차수 선택" value={r.id} onChange={e=>e.target.value==='add'?open(<EditPhase add/>):choosePhase(e.target.value)}>{p.phases.map(x=><option key={x.id} value={x.id}>{x.label} · {x.type}</option>)}<option value="add">＋ 차수 추가</option></select><ChevronDown size={15}/></div>
}
function App({data,failed,recovered,damaged,lock}){
 const [reminded,remind]=useState(false)
 const [db,setDb]=useState(data),[page,setPage]=useState(0),[sub,setSub]=useState(0),[modal,open]=useState(null),[note,setNote]=useState(''),[saved,setSaved]=useState(failed?'error':'ok'),[drawer,setDrawer]=useState(false)
 const writing=useRef(false)
 useEffect(()=>{
  const leaving=e=>{if(writing.current){e.preventDefault();e.returnValue=''}}
  window.addEventListener('beforeunload',leaving)
  return ()=>window.removeEventListener('beforeunload',leaving)
 },[])
 const timer=useRef(),history=useRef([]),last=useRef(0),files=useRef(null),version=useRef(0)
 const cloud=useCloud({db,saved,modal,lock,replace:next=>{
  history.current=[];last.current=0;version.current++
  setDb(next);open(null);setDrawer(false)
  if(!next.plans.some(p=>p.id===db.id)){setPage(0);setSub(0)}
  notify('GitHub의 최신 자료를 기기에 저장했습니다.')
 }})
 const p=db.plans.find(x=>x.id===db.id)||db.plans[0],r=active(p),c=useMemo(()=>calculate(p,r),[p,r])
 function notify(t){setNote(t);clearTimeout(timer.current);timer.current=setTimeout(()=>setNote(''),3200)}
 function persist(next){
  if(cloud.saving.current){notify('동기화 중입니다. 잠시 후 다시 입력하세요.');return}
  if(saved==='conflict'){notify('다른 탭의 변경 사항을 먼저 불러오세요.');return}
  try{for(const plan of next.plans)if(!db.plans.includes(plan))validate({plans:[plan]})}catch{notify('계산할 수 없는 변경입니다. 직전 상태를 유지합니다.');return}
  setDb(next);if(failed)return
  setSaved('pending')
  const v=++version.current
  writing.current=true
  return save(next).then(()=>{if(version.current===v)setSaved('ok')},e=>{if(version.current===v)setSaved(e.stale?'conflict':'error')}).finally(()=>{if(version.current===v)writing.current=false})
 }
 function commit(fn,skip=false){
  const next=produce(db,d=>{const a=d.plans.find(x=>x.id===p.id);fn(a,active(a),d)})
  if(next===db)return
  const now=Date.now()
  if(!skip&&(now-last.current>500||!['text','number'].includes(document.activeElement?.type))){
   history.current.push(db);if(history.current.length>50)history.current.shift()
  }
  last.current=now
  return persist(next)
 }
 const edit=fn=>commit((_,r)=>{fn(r)})
 const close=()=>open(null)
 const go=(i,s=0)=>{setPage(i);setSub(s);close();setDrawer(false);window.scrollTo(0,0)}
 function undo(){if(!history.current.length)return;persist(history.current.pop());close();notify('마지막 변경을 취소했습니다.')}
 const choosePhase=k=>{commit(a=>{a.selected=k},true);close();window.scrollTo(0,0)}
 async function copy(text){try{await navigator.clipboard.writeText(text);notify('클립보드에 복사했습니다.')}catch{open(<Modal title="내용 복사"><textarea rows={14} readOnly value={text} onFocus={e=>e.target.select()}/></Modal>)}}
 const confirmRestore=loaded=>open(<Confirm title="계획 복원" text="복원" kind="primary" action={()=>{commit((a,b,d)=>{importCopies(d,loaded)});go(0)}}>기존 자료를 유지하고 백업에서 계획 {loaded.length}개를 새로 추가합니다.</Confirm>)
 const ctx={p,r,c,db,saved,remind,commit,edit,open,close,go,notify,copy,sub,setSub,choosePhase}
 const Pages=[Home,Participants,Lodging,Costs,Budget,Spending,Documents,Teacher,Races,Annual], Page=Pages[page]
 const current=!!history.current.length
 return <Ctx.Provider value={ctx}>
 <div className={'shell '+(drawer?'open':'')}>
 {drawer&&<button className="veil" aria-label="메뉴 닫기" onClick={()=>setDrawer(false)}/>}
 <aside className="sidebar">
 <div className="logos"><Logo/><span className="mobile"><Icon i={X} title="메뉴 닫기" onClick={()=>setDrawer(false)}/></span></div>
 <button className="project" onClick={()=>{open(<PlanList/>);setDrawer(false)}}><FolderOpen size={18}/><span>{p.name||'새 계획'}</span><ChevronDown size={15}/></button>
 <nav>{nav.map((n,i)=>{const I=icons[i];return <button key={n} onClick={()=>go(i)} aria-current={page===i?'page':undefined} className={page===i?'active':''}><I size={20}/>{n}</button>})}</nav>
 <div className="sideFoot"><button onClick={()=>open(<Backup files={files}/>)}><Database size={18}/>백업 및 복원</button><button onClick={()=>open(<Guide/>)}><HelpCircle size={18}/>사용 가이드</button>
 <div className="status"><i className={saved}/>{saved==='ok'?'이 기기에 저장됨':saved==='pending'?'저장 중':'저장 오류 · 백업 필요'}<small className="push">v2.1.1</small></div></div>
 </aside>
 <input type="file" ref={files} hidden accept=".json,application/json" onChange={async e=>{
 const file=e.target.files[0];e.target.value='';if(!file)return
 try{
  const raw=await file.text(),value=JSON.parse(raw)
  if(value.sealed){
   try{confirmRestore(await recoverFile(value))}
   catch{open(<UnlockFile file={value} Dialog={Modal} done={confirmRestore}/>)}
  }else confirmRestore(restore(raw))
 }catch{notify('올바른 스윔플랜 백업 파일을 선택해 주세요.')}
 }}/>
 <main><div className="wrap">
 <div className="brandBar"><Logo/><KitButtons/></div>
 <header><div className="hgroup"><span className="mobile"><Icon i={Menu} title="메뉴 열기" onClick={()=>setDrawer(true)}/></span><h1>{nav[page]}</h1>{page!==0&&<PhaseSelect/>}</div><div className="row"><KitButtons/><Icon i={Undo2} title="실행 취소" disabled={!current} onClick={undo}/><Btn kind="light hideSmall" icon={FolderOpen} onClick={()=>open(<PlanList/>)}>계획 관리</Btn><Btn icon={Plus} kind="primary" onClick={()=>open(<NewPlan/>)}>새 계획</Btn></div></header>
 <CloudBar cloud={cloud}/>
 {page===5&&!reminded&&c.spent>0&&<Tip>영수증과 지출은 이 브라우저에 저장됩니다. 큰 변경 뒤에 <button onClick={()=>{backup(db);remind(true)}}>지금 백업</button> · <button onClick={()=>remind(true)}>나중에</button></Tip>}
 {saved==='pending'&&<div className="writing" role="status">기기에 저장 중</div>}
 {saved==='conflict'&&<Tip warn>다른 탭에서 먼저 저장했습니다. 이 탭의 변경은 저장되지 않았습니다. <button onClick={()=>backup(db)}>이 탭 사본 저장</button> · <button onClick={()=>location.reload()}>최신 자료 불러오기</button></Tip>}
 {recovered&&<Tip warn>가장 최근 정상 저장본을 불러왔습니다. 내용을 확인하고 전체 백업을 저장하세요.</Tip>}
 {damaged&&<Tip warn>원본을 보호하기 위해 저장을 중단했습니다. <button onClick={()=>backup(damaged)}>기존 원본 내려받기</button></Tip>}
 {saved==='error'&&<Tip warn>기기에 자동 저장할 수 없습니다. 창을 닫기 전에 백업 파일을 내려받으세요. <button onClick={()=>backup(db)}>백업</button></Tip>}
 {page!==0&&page!==9&&<div className="pagebar"><button onClick={()=>open(<EditPhase/>)}><Pencil size={14}/>{p.name} · {r.label}</button><span>학생 {c.kids.length}명</span><span>{r.type==='관내훈련'?'':c.n+'박 '}{c.n+1}일</span><strong className="push">{c.invalid?'객실 확인 필요':'예상 '+won(c.total)}</strong><span className={c.gap?'red':'green'}>{c.invalid?'산출 보류':c.gap?'부족 '+won(c.gap):'잔여 '+won(c.unused)}</span></div>}
 {page!==9&&c.invalid&&<Tip warn>{c.eventIssue?'참가 기간이나 출전 명단을 다시 확인할 종목이 있습니다.':c.unresolved?'대상을 다시 지정할 경비가 있습니다.':'미확보 객실이 포함된 잠정 추계입니다.'} 문서 확정 및 출력이 제한됩니다. <button onClick={()=>go(c.eventIssue?8:c.unresolved?3:2)}>{c.eventIssue?'종목 확인':c.unresolved?'경비 확인':'객실 확인'}</button></Tip>}
 {page!==9&&r.estimate&&<Tip warn>단가 인하를 가정한 계획입니다. 숙소와 식당의 견적을 확인하세요. <button onClick={()=>open(<Confirm title="견적을 확인하셨나요?" text="확인 완료" kind="primary" action={()=>edit(v=>{v.estimate=false})}>단가 협의가 끝났다면 가정 표시를 해제합니다.</Confirm>)}>견적 확인 처리</button></Tip>}
 <Page key={p.id+r.id+page}/>
 <footer className="credit">© 2026 엽쌤. All rights reserved. · <a href="https://gmlduqzhd123-lab.github.io/YScode/">엽쌤의 다른 앱 보기 →</a></footer>
 </div></main>
 <div className="mobileNav">{[0,1,2,3,4,5,6].map((n,i)=>{const I=icons[n];return <button className={page===n?'on':''} key={i} onClick={()=>go(n)}><I size={19}/>{['현황','참가자','숙식','경비','예산','정산','문서'][i]}</button>})}</div>
 {modal}{cloud.shown&&<CloudPanel cloud={cloud} Dialog={Modal}/>}{note&&<div className="toast" role="status">{note}</div>}
 </div></Ctx.Provider>
}
function Backup({files}){
 const {db,commit,go,open,notify,remind}=useApp(),[versions,V]=useState([])
 useEffect(()=>{snapshots().then(V).catch(()=>{})},[])
 return <Modal title="백업 및 복원"><Tip>모든 계획, 명단, 지출과 영수증을 JSON 파일 하나에 저장합니다. {currentDevice()?'현재 동기화 암호로 백업을 암호화합니다.':'현재 기기 전용 백업은 암호화되지 않습니다. 안전한 곳에 보관하세요.'}</Tip><div className="two"><Btn kind="primary" icon={Download} onClick={()=>{backup(db);remind(true)}}>전체 백업 저장</Btn><Btn icon={Upload} onClick={()=>files.current.click()}>백업 파일 불러오기</Btn></div><p>이 기기에서 같은 브라우저와 파일 경로를 이용하세요. 파일을 이동하거나 브라우저 데이터를 지우기 전에 백업하세요. 복원은 기존 계획을 유지합니다. 큰 변경이나 지출 입력 뒤에는 파일 백업을 권장합니다.</p>
 <div className="rule"/><h3>이 기기의 최근 저장본</h3>
 <p>최대 5개를 보관합니다. 삭제한 자료와 증빙도 포함될 수 있어 공용 기기에서는 기록도 지워 주세요.</p>
 {versions.map((x,i)=><div className="listItem" key={i}><div><b>{x.data.plans.find(t=>t.id===x.data.id)?.name}</b><p>{new Date(x.at).toLocaleString('ko-KR')} · 계획 {x.data.plans.length}개</p></div><Btn onClick={()=>backup(x.data)}>파일 저장</Btn><Btn onClick={()=>open(<Confirm title="저장본 복구" text="사본 복구" kind="primary" action={()=>{const list=restore(JSON.stringify({plans:x.data.plans,schema:1,activeId:x.data.id,annual:x.data.annual}));commit((a,b,q)=>{importCopies(q,list)});go(0)}}>기존 계획을 유지하고 선택한 저장본의 모든 계획을 복원합니다.</Confirm>)}>복구</Btn></div>)}
 {versions.length>0&&<Btn onClick={()=>open(<Confirm title="자동 저장 기록 삭제" action={()=>clearSnapshots().then(()=>notify('이전 저장본을 삭제했습니다.'))}>현재 계획은 유지하고 이 기기에 보관한 이전 저장본을 지웁니다.</Confirm>)}>이전 저장본 지우기</Btn>}
 </Modal>
}
function Guide(){
 return <Modal title="스윔플랜 사용 가이드"><div className="guide">{[
 ['계획 시작','새 계획에서 학생 수를 입력하세요. 계획 이름 옆 연필을 눌러 출발·복귀와 실제 훈련 기간을 지정하고, 차수 선택에서 일정을 추가하세요.'],
 ['참가자 등록','엑셀 명단 붙여넣기에서 예시 인원을 교체하거나 추가합니다. 참가 예정과 확정만 포함되며, 학생·인솔자별 이용 조건을 따로 설정할 수 있습니다.'],
 ['숙박과 식사','숙박은 매일 성별과 학생·인솔자로 나눕니다. 식사는 출발·복귀 시각으로 기본 설정하며, 개인별 합류일과 복귀일에는 식사별 제외 명단을 확인하세요.'],
 ['예산 잡기','경비 계산에서 단가와 항목을 확인하세요. 차수 전용 지원금 또는 공통 재원을 입력하고 예산 설계에서 조건별 제안과 한도를 비교하세요.'],
 ['정산과 출력','실제 지출은 계획액과 구분해서 기록합니다. 문서 출력에서 엑셀로 저장하거나 인쇄 창에서 PDF로 저장할 수 있습니다.'],
 ['일정·기안','오전·오후 훈련과 식사 일정을 편집한 뒤 계획서·품의서에서 학교명과 붙임을 확인하세요. 초안은 문서 출력에서 복사·저장할 수 있습니다.'],
 ['대회와 연간 예산','개인전·계영과 경기장 이동 비용을 등록하세요. 연간 예산은 이 브라우저에 저장된 행사를 기준으로 집계합니다. 복사·복원한 계획은 포함 여부를 확인하세요.'],
 ['GitHub 동기화','PC에서 GitHub 동기화를 먼저 연결하고 두 번째 기기에서 같은 암호로 최신 자료를 받으세요. 개별 토큰만 사용하고 자동 잠금 후에는 암호를 다시 입력하세요.'],
 ['자료 보관','공용 PC에서는 사용 후 계획을 삭제하고 창을 닫으세요. 연결 전 자료는 이 브라우저에만 저장됩니다. 장치 변경 전 백업을 권장합니다.']
 ].map(([t,desc],i)=><div key={t}><b>{i+1}. {t}</b><p>{desc}</p></div>)}</div></Modal>
}

function NewPlan(){
 const {commit,go,open}=useApp(),[name,N]=useState(''),[b,B]=useState(0),[g,G]=useState(0),[money,M]=useState(0)
 const [start,A]=useState(today()),[n,L]=useState(6),[type,T]=useState('전지훈련')
 function create(){
  const x=initial(false,name.trim(),b,g)
  const t=active(x)
  t.type=type
  changeDates(t,start,day(start,n))
  setEventDefaults(t)
  if(type==='관내훈련')t.items=[]
  x.funds[0].amount=money;x.funds[0].phase=x.selected
  commit((a,r,d)=>{d.plans.push(x);d.id=x.id});go(0)
 }
 return <Modal title="새 계획 만들기" actions={<Btn kind="primary" icon={Plus} disabled={!name.trim()||!start} onClick={create}>계획 만들기</Btn>}>
 <F name="계획 이름"><Text v={name} set={N} placeholder="예) 여름 전지훈련" maxLength={60} autoFocus/></F>
 <div className="two">
 <F name="행사 유형"><Sel options={types} v={type} set={x=>{T(x);if(x==='관내훈련')L(0)}}/></F>
 <F name="시작일"><Text type="date" v={start} set={A}/></F>
 <F name="전체 기간"><Num v={n+1} min={1} max={91} set={x=>L(x-1)} unit="일"/></F>
 <F name="종료일"><Text type="date" disabled={!start} min={start} max={start?day(start,90):undefined} v={start?day(start,n):''} set={d=>{if(d&&d>=start)L(clamp(days(start,d),0,90))}}/></F>
 </div>
 <div className="two"><F name="남학생"><Num v={b} set={B} unit="명" max={150}/></F><F name="여학생"><Num v={g} set={G} unit="명" max={150}/></F></div>
 <F name="1차 확정 예산"><Num v={money} set={M} unit="원"/></F>
 <Tip>명단은 나중에 붙여넣을 수 있습니다. {type==='관내훈련'?'관내훈련은 통학과 주 1회 간식을 기본으로 합니다. 제공일은 식사 일정에서 조정하세요.':n+'박 '+(n+1)+'일과 전년도 참고 단가로 시작합니다. 일정과 단가를 실제 조건에 맞게 수정하세요.'}</Tip></Modal>
}
function PlanList(){
 const {db,p,open,commit,go,choosePhase}=useApp()
 return <Modal title="계획 관리" actions={<><Btn onClick={()=>{commit((a,r,d)=>{const s=initial();d.plans.push(s);d.id=s.id});go(0)}}>예시 불러오기</Btn><Btn kind="primary" icon={Plus} onClick={()=>open(<NewPlan/>)}>새 계획</Btn></>}>
 {db.plans.map(x=><div key={x.id} className="listItem"><button className="itemName" onClick={()=>{commit((a,b,d)=>{d.id=x.id},true);go(0)}}><b>{x.name} {x.id===p.id&&<Tag>선택됨</Tag>}</b><p>{x.phases.length}개 차수 · 명단 {x.roster.length}명</p></button>
 <Icon i={Copy} title="계획 복제" onClick={()=>{const y=structuredClone(x);y.id=id();y.name+=' (복사)';y.demo=false;y.scenario=true;y.phases.forEach(r=>{r.expenses=[];r.reservations=[];r.inSeason=false});commit((a,b,d)=>{d.plans.push(y);d.id=y.id});go(0)}}/>
 <Icon i={Trash2} title="계획 삭제" onClick={()=>open(<Confirm action={()=>{commit((a,r,d)=>{d.plans=d.plans.filter(t=>t.id!==x.id);if(!d.plans.length)d.plans=[initial(false,'새 훈련 계획',0,0)];if(d.id===x.id)d.id=d.plans[0].id});go(0)}}>‘{x.name}’의 모든 차수와 명단, 지출을 삭제합니다.</Confirm>)}/></div>)}
 <p>계획을 복제할 때 지출 내역과 영수증은 제외됩니다.</p>
 <div className="rule"/><h3>현재 계획의 차수</h3>
 {p.phases.map(t=><div key={t.id} className="listItem"><button className="itemName" onClick={()=>choosePhase(t.id)}><b>{t.label} · {t.type}</b><p>{t.start} ~ {t.end}</p></button><Icon i={Pencil} title="차수 수정" onClick={()=>open(<EditPhase target={t}/> )}/>{p.phases.length>1&&<Icon i={Trash2} title="차수 삭제" onClick={()=>open(<Confirm action={()=>commit(a=>{a.phases=a.phases.filter(z=>z.id!==t.id);a.funds=a.funds.filter(f=>f.phase!==t.id);if(a.selected===t.id)a.selected=a.phases[0].id})}>‘{t.label}’ 일정과 전용 재원, 지출을 삭제합니다.</Confirm>)}/>}</div>)}
 <Btn icon={Plus} onClick={()=>open(<EditPhase add/>)}>차수 추가</Btn>
 </Modal>
}
function EditPhase({add=false,target}){
 const {p,r,commit,close}=useApp()
 const [v,set]=useState(()=>{
  if(!add)return structuredClone(target||r)
  const x=structuredClone(r)
  Object.assign(x,{id:id(),label:(p.phases.length+1)+'차',expenses:[],reservations:[],entries:[],inSeason:!p.demo&&!p.scenario,manual:{},share:0,quotes:[]})
  changeDates(x,day(r.end,1),day(r.end,1+days(r.start,r.end)))
  return x
 })
 const [name,N]=useState(p.name),[defaults,Defaults]=useState(true)
 const changedType=v.type!==(target||r).type
 const put=(key,y)=>set({...v,[key]:y})
 const valid=v.start&&v.end&&days(v.start,v.end)>=0&&days(v.start,v.end)<=90&&v.trainStart>=v.start&&v.trainEnd<=v.end&&v.trainStart<=v.trainEnd&&v.trainStart&&v.trainEnd&&v.leave&&v.back&&(v.start!==v.end||v.leave<=v.back)
 const dates=(k,d)=>{
  if(!d||d.length!==10)return
  const y=structuredClone(v)
  const start=k==='start'?d:v.start,end=k==='start'?day(d,days(v.start,v.end)):d
  if(end<start){changeDates(y,start,start)}
  else changeDates(y,start,end)
  set(y)
 }
 return <Modal title={add?'차수 추가':'계획 및 일정 수정'} actions={<><Btn onClick={close}>취소</Btn><Btn kind="primary" icon={Check} disabled={!name.trim()||!v.label.trim()||!valid} onClick={()=>{
 const next=structuredClone(v)
 if(changedType&&defaults)setEventDefaults(next)
 commit(a=>{a.name=name.trim();if(add)a.phases.push(next);else a.phases[a.phases.findIndex(t=>t.id===next.id)]=next;a.selected=next.id});close()
 }}>저장</Btn></>}>
 <div className="two">
 <F name="계획 이름" wide><Text v={name} set={N} maxLength={60}/></F>
 <F name="차수 이름"><Text v={v.label} set={y=>put('label',y)}/></F><F name="행사 유형"><Sel v={v.type} set={y=>put('type',y)} options={types}/></F>
 <F name="출발일"><Text type="date" v={v.start} set={y=>dates('start',y)}/></F><F name="복귀일"><Text type="date" min={v.start} max={day(v.start,90)} v={v.end} set={y=>dates('end',y)}/></F>
 <F name="출발 시각"><Text type="time" v={v.leave} set={y=>put('leave',y)}/></F><F name="복귀 시각"><Text type="time" v={v.back} set={y=>put('back',y)}/></F>
 {['trainStart','trainEnd'].map((k,i)=><F key={k} name={'실제 훈련·대회 '+(i?'종료일':'시작일')}><Text type="date" min={v.start} max={v.end} v={v[k]} set={y=>put(k,y)}/></F>)}
 <F name="훈련·대회 장소" wide><Text v={v.site} set={y=>put('site',y)} placeholder="장소 입력"/></F>
 <F name="숙소명"><Text v={v.hotel} set={y=>put('hotel',y)}/></F><F name="식당명"><Text v={v.restaurant} set={y=>put('restaurant',y)}/></F>
 </div>
 {changedType&&<Tip warn><Tick v={defaults} set={Defaults}>변경한 행사 유형의 기본 일정 적용</Tick>숙박·수동 객실·식사·출발/복귀 시각과 훈련 기간을 초기화합니다. 경비 항목은 유지됩니다. 해제하면 기존 설정을 유지합니다.</Tip>}
 <Tip warn={!valid}>{valid?(add?'현재 차수의 참가자와 단가, 식사 설정을 복사합니다. 전용 예산과 지출은 복사하지 않습니다.':'출발일을 바꾸면 기간은 유지됩니다. 복귀일로 박 수를 조절하세요. 한 차수는 최대 90박입니다.'):'훈련 기간과 출발·복귀 시각을 확인하세요.'}</Tip>
 </Modal>
}
function Quick({k,t,u='원',v,set,min,max,locked=false}){
 return <div className="quickLine"><span>{t}</span><Num label={t} unit={u} v={v} set={set} min={min} max={max} disabled={locked}/></div>
}
function locked(r,key){return r.lock.includes(key)}
function LockBtn({k}){
 const {r,edit}=useApp(),is=locked(r,k)
 return <Icon i={is?Lock:LockOpen} title={is?'잠금 해제':'금액 잠금'} onClick={()=>edit(v=>{v.lock=is?r.lock.filter(x=>x!==k):[...r.lock,k]})}/>
}
function Home(){
 const {p,r,c,open,go,edit,commit}=useApp()
 const rows=useMemo(()=>p.phases.map(v=>({r:v,...(v===r?c:calculate(p,v))})),[p,r,c])
 const boy=c.kids.filter(x=>x.sex==='남').length,girl=c.kids.length-boy
 const data=[[Wallet,'확정 예산',c.budget,'blue',4],[ReceiptText,'예상 지출',c.total,'cyan',3],[HandCoins,c.invalid?'예산 검토':c.gap?'부족 금액':'남는 예산',c.gap||c.unused,c.gap?'coral':'mint',4],[UserRound,'학생 1인당 평균',c.avg,'violet',1]]
 const list=c.by.map((v,i)=>({i,v,t:cats[i],color:colors[i]})).filter(x=>x.v>0).sort((a,b)=>b.v-a.v)
 let offset=0
 const chart=list.length>6?[...list.slice(0,5),{t:'그 외',v:sum(list.slice(5),x=>x.v),color:'#aebed7',i:25}]:list
 const percent=c.budget?c.total/c.budget*100:0
 const first=r.rooms[0]
 return <>
 <div className="hero">
 <Pool/>
 <div className="heroText">
 <div className="row"><PhaseSelect/>{p.demo&&<span className="demo">예시 계획</span>}</div>
 <div className="heroName"><h2>{p.name}</h2><Icon i={Pencil} title="계획 및 일정 수정" onClick={()=>open(<EditPhase/>)}/></div>
 <div className="meta"><span><CalendarDays/>{short(r.start,true)} – {short(r.end,r.start.slice(0,4)!==r.end.slice(0,4))}<b>{r.type==='관내훈련'?'':c.n+'박 '}{c.n+1}일</b></span><i/><span><Users/>학생 {c.kids.length}명{c.adults.length?' · 인솔 '+c.adults.length+'명':''}</span></div>
 </div>
 </div>
 <div className="kpis">{data.map(([I,t,v,color,n])=><button key={t} className="box kpi" onClick={()=>go(n,n===1?1:0)}>
 <div><span className={'circle '+color}><I size={18}/></span>{t}<ChevronRight size={16} className="push"/></div>
 <strong className={color==='coral'?'red':color==='mint'?'green':''}>{c.invalid&&t!=='확정 예산'&&t!=='예상 지출'?'산출 보류':<>{fmt(v)}<small>원{c.invalid&&t==='예상 지출'?' (추계)':''}</small></>}</strong>
 </button>)}</div>
 <div className="workLinks"><button onClick={()=>go(7)}><CalendarRange/>일정·기안<ChevronRight/></button><button onClick={()=>go(8)}><Ticket/>대회 관리<ChevronRight/></button><button onClick={()=>go(9)}><ChartNoAxesCombined/>연간 예산<ChevronRight/></button></div>
 <div className="gridDash">
 <Panel title="항목별 예상 경비" action={<button className="link" onClick={()=>go(3)}>상세 보기 <ChevronRight/></button>}>
 <div className="chartFlex">
 <div className="chart"><svg viewBox="0 0 200 200" aria-label="예상 지출 구성"><circle cx="100" cy="100" r="84" stroke="#edf1f8" strokeWidth="24" fill="none"/>{chart.map(x=>{
 const pct=x.v/c.total*100,from=offset;offset+=pct
 return <circle key={x.i} cx="100" cy="100" r="84" pathLength="100" stroke={x.color} strokeWidth="24" fill="none" transform="rotate(-90 100 100)" strokeDasharray={Math.max(.05,pct-(chart.length>1?.48:0))+' 100'} strokeDashoffset={-from}><title>{x.t+' '+won(x.v)}</title></circle>
 })}</svg><div><span>예산 소진율</span><b>{c.budget?percent.toFixed(1)+'%':'—'}</b></div></div>
 <div className="legend">{chart.map(x=><div key={x.i}><i style={{background:x.color}}/>{x.t}<strong>{won(x.v)}</strong><span>{(x.v/c.total*100).toFixed(1)}%</span></div>)}{!chart.length&&<p>경비를 입력하면 항목별 비율을 확인할 수 있습니다.</p>}</div>
 </div>
 <button className="dashFoot" onClick={()=>go(4,1)}><span><ChartNoAxesCombined size={18}/>{c.gap?'부족한 '+won(c.gap)+'을 줄일 방법을 확인하세요.':'예산에 맞는 운영안을 비교하세요.'}</span><ArrowRight size={17}/></button>
 </Panel>
 <Panel title="빠른 계산" action={<button className="link" onClick={()=>open(<Simulate/>)}>인원 변경 비교 <ArrowRightLeft/></button>}>
 <div className="quick">
 <div className="steppers">{[['남학생',boy],['여학생',girl]].map(([t,v],i)=><div key={t}><span>{t}</span><div className="step"><Icon i={Minus} title={t+' 줄이기'} disabled={!v} onClick={()=>commit((a,b)=>changeGuests(a,b,boy-Number(!i),girl-i))}/><b>{v}명</b><Icon i={Plus} title={t+' 늘리기'} disabled={v>=150} onClick={()=>commit((a,b)=>changeGuests(a,b,boy+Number(!i),girl+i))}/></div></div>)}</div>
 {r.type==='관내훈련'?<Quick t="간식 · 1인 1회" v={r.snack} set={n=>edit(t=>{t.snack=n})} locked={locked(r,'snack')}/>:<Quick t={r.rooms.length>1?first.name+' 1박':'객실 1실 · 1박'} v={first.rate} set={n=>edit(v=>{v.rooms[0].rate=n})} locked={locked(r,'room')}/>} 
 <Quick t="일반식 · 1인 1식" v={r.normal} set={n=>edit(v=>{v.normal=n})} locked={locked(r,'normal')}/>
 <SpecialQuick/>
 <Quick t="교통비 · 총액" v={r.ride} set={n=>edit(v=>{v.ride=n})} locked={locked(r,'ride')}/>
 </div></Panel>
 </div>
 <Panel title="차수별 계획" sub={p.phases.length>1?((rows.some(x=>x.r.type==='전지훈련')?'전지훈련 합계 '+won(sum(rows.filter(x=>x.r.type==='전지훈련'),x=>x.total))+' · ':'')+'전체 예상 지출 '+won(sum(rows,x=>x.total))):undefined} action={<Btn icon={Plus} onClick={()=>open(<EditPhase add/>)}>차수 추가</Btn>}>
 <PhaseTable data={rows}/>
 </Panel>
 {c.warnings.length>0&&<Tip warn>{c.warnings.map(x=><div key={x}>{x}</div>)}</Tip>}
 {p.demo&&<p className="caption">예시에는 가상 명단과 1차 학교 예산 500만 원을 적용했습니다. 신청 중인 특별훈련비는 확정 예산에서 제외됩니다. 관내훈련 간식 제공일은 5회 예시입니다.</p>}
 </>
}
function SpecialQuick(){
 const {c,r,edit,go}=useApp()
 const slots=c.daily.flatMap((x,d)=>[2,1,0].map(i=>({d,i,m:x.entries[i]}))).filter(x=>x.m.list.length)
 const special=slots.filter(x=>[2,3].includes(x.m.kind))
 const next=slots.find(x=>x.m.kind===1&&x.m.rate==null)
 const last=special.filter(x=>x.m.kind===2&&x.m.rate==null).at(-1)
 const lock=locked(r,'special')
 return <div className="quickLine"><div className="specialAdjust"><button title="식사 일정 보기" onClick={()=>go(2,1)}>특식</button><div className="step">
 <Icon i={Minus} title="특식 1회를 일반식으로" disabled={lock||!last} onClick={()=>edit(v=>adjustMeal(v,last.d,last.i,{kind:1}))}/><b>{special.length}회</b>
 <Icon i={Plus} title="일반식 1회를 특식으로" disabled={lock||!next} onClick={()=>edit(v=>adjustMeal(v,next.d,next.i,{kind:2}))}/></div></div>
 <Num label="특식 · 1인 1식" unit="원" v={r.special} set={n=>edit(v=>{v.special=n})} disabled={lock}/></div>
}
function PhaseTable({data}){
 const {p,r,c,choosePhase,open}=useApp()
 const rows=useMemo(()=>data||p.phases.map(v=>({r:v,...(v===r?c:calculate(p,v))})),[data,p,c,r])
 return <Table cols={['차수','기간','학생','확정 예산','예상 지출','미충당액','실제 지출','']} foot={<tr><td colSpan={3}>전체 합계</td>{['budget','total','gap','spent'].map(k=><td key={k}>{won(sum(rows,x=>x[k]))}</td>)}<td/></tr>}>
 {rows.map(x=><tr key={x.r.id}><td><button className="textLink" onClick={()=>choosePhase(x.r.id)}>{x.r.label} · {x.r.type} {x.r.id===r.id?'✓':''}</button></td><td>{x.r.start} ~ {x.r.end}</td><td>{x.kids.length}명</td><td>{won(x.budget)}</td><td>{won(x.total)}{x.invalid?' *':''}</td><td className={x.gap?'red':''}>{won(x.gap)}</td><td>{won(x.spent)}</td><td><Icon i={Pencil} title="일정 수정" onClick={()=>open(<EditPhase target={x.r}/>)}/></td></tr>)}
 </Table>
}
function Simulate(){
 const {p,c,commit,close}=useApp()
 const [b,B]=useState(c.kids.filter(x=>x.sex==='남').length),[g,G]=useState(c.kids.length-b)
 const n=useMemo(()=>compareGuests(p,b,g),[p,b,g])
 return <Modal title="인원 변경 비교" actions={<><Btn onClick={close}>취소</Btn><Btn kind="primary" disabled={n.invalid} onClick={()=>{commit((a,r)=>changeGuests(a,r,b,g));close()}}>변경안 적용</Btn></>}>
 <div className="two"><F name="남학생"><Num v={b} set={B} unit="명" max={150}/></F><F name="여학생"><Num v={g} set={G} unit="명" max={150}/></F></div>
 <Table cards cols={['항목','현재','변경 후','증감']}>{[['객실 합계',x=>x.roomCount],['숙박비',x=>x.by[0]],['예상 지출',x=>x.total],['학생 평균',x=>x.avg],['미충당액',x=>x.gap]].map(([t,fn],i)=>{
 const a=fn(c),m=fn(n),w=i?won:x=>x+'실·박';return <tr key={t}><td>{t}</td><td>{w(a)}</td><td>{w(m)}</td><td className={m>a?'red':'green'}>{m>a?'+':''}{w(m-a)}</td></tr>
 })}</Table>
 <Tip warn={n.invalid}>{n.invalid?'객실 정원이나 확보 수량이 부족합니다.':'명단 뒤쪽 학생부터 참가 체크를 해제합니다. 인원을 늘릴 때는 미선택 학생을 먼저 포함하고, 부족한 수만큼 임시 학생을 추가합니다.'}</Tip></Modal>
}

function Participants(){
 const {p,r,c,open,commit,edit,sub,setSub}=useApp()
 const [q,Q]=useState('')
 const groups=[...new Set(c.kids.map(x=>x.school+' '+(x.grade?x.grade+'학년':'')))]
 const settings=(x,v)=>commit((a,t)=>Object.assign(t.people[x.id],v))
 const choices=c.people.filter(x=>x.name.includes(q)||x.school.includes(q))
 return <>
 <div className="toolbar"><Seg list={['참가 명단','개인별 경비']} v={sub} set={setSub}/><div className="row"><Btn icon={ClipboardPaste} onClick={()=>open(<ImportPeople/>)}>명단 붙여넣기</Btn><Btn kind="primary" icon={UserPlus} onClick={()=>open(<PersonModal/>)}>참가자 추가</Btn></div></div>
 <Panel title={'학생 '+c.kids.length+'명 · 인솔 '+c.adults.length+'명'} action={<Btn icon={ArrowRightLeft} onClick={()=>open(<Simulate/>)}>인원 변경 비교</Btn>}>
 <div className="tags"><Tag>남학생 {c.kids.filter(x=>x.sex==='남').length}명</Tag><Tag color="purple">여학생 {c.kids.filter(x=>x.sex==='여').length}명</Tag>{groups.map(k=><Tag key={k} color="gray">{k} {c.kids.filter(x=>x.school+' '+(x.grade?x.grade+'학년':'')===k).length}명</Tag>)}</div>
 </Panel>
 {!sub?<Panel title="참가 명단" sub="이름을 눌러 합류일, 복귀일, 숙박·식사·교통 이용 여부를 바꿀 수 있습니다." action={<Text v={q} set={Q} placeholder="이름·학교 검색" aria-label="이름·학교 검색"/>}>
 <Table cards cols={['이름','학교','학년','성별','구분',...p.phases.map(t=><button className="textLink" title="모두 선택 또는 해제" onClick={()=>commit(a=>{const z=a.phases.find(h=>h.id===t.id);const all=a.roster.every(x=>z.people[x.id].on);for(const v of Object.values(z.people))v.on=!all})}>{t.label} ↕</button>),'현재 차수 상태','숙박','식사','교통','']}>
 {p.roster.filter(x=>x.name.includes(q)||x.school.includes(q)).map(x=>{
 const v=r.people[x.id],on=v.on&&v.status!=='불참'
 return <tr key={x.id} className={on?'':'muted'}><td><button className="textLink" onClick={()=>open(<PersonModal x={x}/>)}>{x.name}</button></td><td>{x.school}</td><td>{x.grade||'—'}</td><td>{x.sex}</td><td>{x.role}</td>
 {p.phases.map(t=><td key={t.id}><input type="checkbox" aria-label={x.name+' '+t.label} checked={t.people[x.id].on} onChange={e=>commit(a=>{a.phases.find(b=>b.id===t.id).people[x.id].on=e.target.checked})}/></td>)}
 <td><Sel options={['확정','예정','불참']} v={v.status} set={s=>settings(x,{status:s})} aria-label="상태"/></td>
 <td>{v.stay?(v.to??c.n)-v.from+'박':'—'}</td>{['food','ride'].map(k=><td key={k}><input type="checkbox" aria-label={x.name+(k==='food'?' 식사':' 교통')} checked={v[k]} onChange={e=>settings(x,{[k]:e.target.checked})}/></td>)}
 <td><Icon i={Pencil} title="참가자 수정" onClick={()=>open(<PersonModal x={x}/>)}/><Icon i={Trash2} title="명단에서 삭제" onClick={()=>open(<Confirm action={()=>commit(a=>{a.roster=a.roster.filter(y=>y.id!==x.id);a.phases.forEach(t=>{delete t.people[x.id]})})}>{x.name} 님을 모든 차수에서 삭제합니다.</Confirm>)}/></td></tr>
 })}</Table>
 {!p.roster.length&&<Empty>명단을 붙여넣거나 참가자를 추가하세요.</Empty>}
 </Panel>:<>
 <Panel title="비용 배분 방법" action={<Sel v={r.mode} set={n=>edit(v=>{v.mode=n})} number options={modes.map((x,i)=>[i,x])}/>}>
 <p>{['학생 숙박비는 그날 숙박한 학생끼리, 식비와 기타 경비는 각 이용자끼리 나눕니다.','학생 몫의 전체 경비를 참가 학생 전원에게 균등 배분합니다.','객실 비용은 실제 같은 방을 사용한 학생끼리 나누고, 그 외 항목은 이용 기준입니다.','항목별로 이용 학교의 가중치에 따라 나누고, 각 학교 이용자끼리 균등 배분합니다. 기본 가중치는 해당 이용 인원입니다.','이용자별 가중치의 비율로 분배합니다. 0으로 입력하면 해당 학생은 제외됩니다.'][r.mode]} 인솔자 경비는 별도로 표시합니다.</p>
 {r.mode===3&&<div className="three">{[...new Set(c.kids.map(x=>x.school))].map(k=><F key={k} name={k+' 가중치'}><Num v={Object.hasOwn(r.schoolWeights,k)?r.schoolWeights[k]:null} placeholder="인원 비례" set={n=>edit(v=>{v.schoolWeights[k]=n})} max={1000}/></F>)}<Btn onClick={()=>edit(v=>{v.schoolWeights={}})}>가중치 초기화</Btn></div>}
 <Tick v={r.family} set={n=>edit(v=>{v.family=n})}>검토용으로 학생 미충당액을 학부모 예상 부담액에 표시</Tick>
 </Panel>
 {r.ridePayer===payers[2]&&<Tip>개별 교통비 {won(r.ride)}은 학교 총액에서 제외하고 학부모 예상 부담액 표시 시 더합니다.</Tip>}
 <Panel title="개인별 경비" sub="확정 재원의 항목별 배정액을 각자의 비용에 비례해 나눕니다. 단위는 원입니다." action={<Text v={q} set={Q} placeholder="이름·학교 검색"/>}>
 <Table cards cols={['성명','학교',...(r.mode===4?['가중치']:[]),'숙박','일반식','특식','간식','교통','그 외','총액','지원액','미충당','예상 부담']}>
 {choices.map(x=><tr key={x.id}><td>{x.name}</td><td>{x.school}</td>{r.mode===4&&<td>{!staff(x)&&<Num v={x.weight} set={n=>settings(x,{weight:n})} max={1000}/>}</td>}{x.costs.slice(0,5).map((v,i)=><td key={i}>{fmt(v)}</td>)}<td>{fmt(sum(x.costs.slice(5)))}</td><td><b>{fmt(x.total)}</b></td><td className="blueText">{fmt(x.aid)}</td><td className="red">{fmt(x.due)}</td><td>{r.family&&!staff(x)?fmt(x.family):'—'}</td></tr>)}</Table>
 <div className="summary">표시 {choices.length}명 · 합계 {won(sum(choices,x=>x.total))} · 지원 {won(sum(choices,x=>x.aid))} · 미충당 {won(sum(choices,x=>x.due))}</div>
 </Panel>
 <Panel title="학교별 학생 경비"><Table cards cols={['학교','인원','합계','지원액','미충당액']}>{[...new Set(c.students.map(x=>x.school))].map(k=>{const v=c.students.filter(x=>x.school===k);return <tr key={k}><td>{k}</td><td>{v.length}명</td>{['total','aid','due'].map(t=><td key={t}>{won(sum(v,x=>x[t]))}</td>)}</tr>})}</Table></Panel>
 </>}
 </>
}
function PersonModal({x}){
 const {p,r,c,commit,close}=useApp()
 const [who,W]=useState(x||{...person(1,'남','학생',p.roster[0]?.school),name:''}),[v,V]=useState(x?r.people[x.id]:{...participant(),stay:r.type!=='관내훈련'})
 const put=(k,n)=>W({...who,[k]:n})
 const [allow,Allow]=useState(false),dup=p.roster.some(y=>y.id!==who.id&&identity(y)===identity(who))
 return <Modal title={x?'참가자 수정':'참가자 추가'} actions={<Btn kind="primary" disabled={!who.name.trim()||dup&&!allow} onClick={()=>{
 commit((a,t)=>{const row={...who,name:who.name.trim(),school:who.school.trim()||'소속 미입력'}
 if(x)a.roster[a.roster.findIndex(b=>b.id===x.id)]=row;else addPerson(a,row,t)
 t.people[row.id]=v
 });close()
 }}>저장</Btn>}>
 {dup&&<Tip warn><Tick v={allow} set={Allow}>동일한 참가자가 있습니다. 동명이인으로 확인했습니다.</Tick></Tip>}
 <div className="two">{[['name','이름'],['school','학교'],['grade','학년']].map(([k,t])=><F key={k} name={t}><Text v={who[k]} set={n=>put(k,n)} maxLength={40}/></F>)}
 <F name="성별"><Sel v={who.sex} set={n=>put('sex',n)} options={['남','여']}/></F>
 <F name="구분"><Sel v={who.role} set={n=>put('role',n)} options={roles}/></F><F name={r.label+' 상태'}><Sel v={v.status} set={status=>V({...v,status})} options={['확정','예정','불참']}/></F>
 <F name="합류일"><Text type="date" v={day(r.start,v.from)} min={r.start} max={day(r.start,v.to??c.n)} set={d=>{if(d>=r.start&&d<=day(r.start,v.to??c.n))V({...v,from:days(r.start,d)})}}/></F>
 <F name="복귀일"><Text type="date" v={day(r.start,v.to??c.n)} min={day(r.start,v.from)} max={r.end} set={d=>{if(d>=day(r.start,v.from)&&d<=r.end)V({...v,to:d===r.end?null:days(r.start,d)})}}/></F>
 </div><div className="tags">{[['on','현재 차수 참가'],['stay','숙박'],['food','식사'],['ride','교통']].map(([k,n])=><Tick key={k} v={v[k]} set={b=>V({...v,[k]:b})}>{n}</Tick>)}</div><p>이름과 학교, 학년, 성별, 구분은 모든 차수에서 공유합니다.</p>
 </Modal>
}
function parseRoster(t){
 const lines=t.trim().split(/\r?\n/).filter(x=>x.trim()).map(s=>s.trim().split(/[\t,]/.test(s)?/[\t,]/:/\s+/).map(c=>c.trim()))
 const h=lines[0]||[],head=h.some(x=>['이름','성명','성별'].includes(x))
 const field=(row,keys,i)=>row[head?h.findIndex(x=>keys.includes(x)):i]||''
 return lines.slice(head?1:0).map(row=>{
 const short=row.length===2,name=field(row,['이름','성명'],0),sex=field(row,['성별'],short?1:3).slice(0,1)
 const entry=field(row,['역할','구분','직책'],4).replaceAll(' ','')
 const alias={감독:'감독교사',감독교사:'감독교사',담당교사:'감독교사',교사:'감독교사',지도자:'코치',운동부지도자:'코치',학교운동부지도자:'코치',인솔:'인솔자',선수:'학생',학생선수:'학생'}
 const role=Object.hasOwn(alias,entry)?alias[entry]:entry||'학생'
 return {...person(1,sex,roles.includes(role)?role:'학생',short&&!head?'우리 학교':field(row,['학교','소속'],1)||'우리 학교'),name,grade:short&&!head?'':field(row,['학년'],2).replace('학년',''),error:!roles.includes(role)?'구분 확인 · '+role:!name||!['남','여'].includes(sex)?'이름과 성별(남/여) 확인':''}
 })
}
function ImportPeople(){
 const {p,c,commit,close}=useApp(),[t,T]=useState(''),[mode,M]=useState(0),rows=useMemo(()=>parseRoster(t),[t])
 const [allow,Allow]=useState(false)
 const dup=rows.filter((x,i)=>[...(!mode?p.roster:[]),...rows.slice(0,i)].some(y=>identity(x)===identity(y)))
 const valid=rows.length>0&&!rows.some(x=>x.error)&&rows.length+(mode===0?p.roster.length:0)<=300
 const preview=useMemo(()=>{
  if(!valid)return null
  const v=structuredClone(p)
  mergeRoster(v,active(v),rows,mode)
  return calculate(v)
 },[p,rows,mode,valid])
 return <Modal title="엑셀 명단 붙여넣기" actions={<Btn kind="primary" disabled={!valid||!!dup.length&&!allow} onClick={()=>{
 commit((a,r)=>mergeRoster(a,r,rows,mode));close()
 }}>{rows.length}명 {mode?'교체':'추가'}</Btn>}>
 <Seg list={['명단에 추가','전체 명단 교체']} v={mode} set={i=>{M(i);Allow(false)}}/>
 <p>성명, 학교, 학년, 성별, 구분 순서로 표를 복사해 붙여넣으세요. 첫 줄에 열 제목이 있으면 순서를 자동 인식합니다. 이름과 성별 두 열만 입력해도 됩니다.</p>
 {!!dup.length&&<Tip warn>중복 의심 {dup.length}건 · {dup.map(x=>x.name).join(', ')}<Tick v={allow} set={Allow}>동명이인으로 확인해 모두 등록</Tick></Tip>}
 <textarea rows={5} placeholder={'학생 A\t예시초\t5\t남\t학생\n학생 B\t예시초\t4\t여\t학생'} value={t} onChange={e=>{T(e.target.value);Allow(false)}}/>
 {!!rows.length&&<div className="miniList">{rows.map((x,i)=><p key={i} className={x.error?'red':''}>{i+1}. {x.name} · {x.school} · {x.grade} · {x.sex} · {x.role} {x.error}</p>)}</div>}
 {preview&&<Tip warn={preview.invalid}>현재 차수 {won(c.total)} → {won(preview.total)} {preview.unresolved?'· 대상을 잃은 경비는 보류됩니다. 재지정이 필요합니다.':''}</Tip>}
 <Tip warn={!!mode}>{mode?'성명·학교·학년·성별·구분이 같은 학생은 개인 설정을 유지합니다. 빠진 사람은 모든 차수에서 제외됩니다. 신규 등록은 현재 차수만 적용됩니다.':'현재 차수에만 참가 처리됩니다. 전체 명단은 최대 300명입니다.'}</Tip></Modal>
}

function Lodging(){
 const {p,r,c,edit,sub,setSub,open}=useApp()
 const lock=locked(r,'room')
 const plans=useMemo(()=>['저렴','여유','선호'].map((strategy,i)=>{
 const v={...r,strategy},o=cost(p,v)
 return {strategy,price:sum(o.night,x=>x.total),count:o.roomCount,missing:o.night.some(n=>n.missing),name:['최저 비용','여유 배정','선호 객실'][i],desc:['전체 숙박비 최소화','2명 이하 사용 우선','목록 위쪽 객실 우선'][i]}
 }),[p,r])
 return <>
 <div className="toolbar"><Seg list={['객실 및 배정','날짜별 식사']} v={sub} set={setSub}/><Btn icon={CalendarDays} onClick={()=>open(<EditPhase/>)}>일정·장소 수정</Btn></div>
 {sub===1?<Meals/>:<>
 <Panel title={r.hotel||'숙박 조건'} sub="금·토 추가요금은 1실당 금액입니다. 확보 수량을 0으로 두면 수량 제한 없이 계산합니다." action={<div className="row"><LockBtn k="room"/><Btn disabled={lock||r.rooms.length>=10} icon={Plus} onClick={()=>edit(v=>{v.rooms.push({...roomType(),name:'객실 '+(v.rooms.length+1)})})}>객실 유형</Btn></div>}>
 <Table cards cols={['객실 유형','최대 정원','기본 침구','1박 단가','금·토 추가','추가 침구/인','확보 수량','']}>{r.rooms.map((t,i)=>{
 const update=(k,n)=>edit(v=>{v.rooms[i][k]=n;if(k==='capacity'&&t.beds>n)v.rooms[i].beds=n})
 return <tr key={t.id}><td><Text aria-label="객실명" v={t.name} set={n=>update('name',n)} disabled={lock}/></td>
 {['capacity','beds','rate','weekend','extra','stock'].map(k=><td key={k}><Num label={k} v={t[k]} set={n=>update(k,n)} disabled={lock} min={k==='capacity'?1:0} max={k==='capacity'?20:k==='beds'?t.capacity:k==='stock'?300:99999999} unit={k==='stock'?'실':k==='capacity'||k==='beds'?'명':'원'}/></td>)}
 <td><Icon i={Trash2} title="객실 유형 삭제" disabled={lock||r.rooms.length===1} onClick={()=>edit(v=>{v.rooms.splice(i,1)})}/></td></tr>
 })}</Table>
 <div className="toolbar"><F name="숙박 목표 예산 (0은 미지정)"><Num v={r.hotelBudget} set={n=>edit(v=>{v.hotelBudget=n})} unit="원"/></F><div className="bigNum"><span>자동 배정과 수동 배정 합계</span>{won(sum(c.night,b=>b.total))}</div></div>
 <div className="three">{plans.map(x=><button key={x.strategy} disabled={lock||x.missing} className={'option '+(r.strategy===x.strategy?'chosen':'')} onClick={()=>edit(v=>{v.strategy=x.strategy})}>
 <b>{x.name} {r.strategy===x.strategy?'✓':''}</b><p>{x.desc}</p><strong>{x.missing?'배정 불가':won(x.price)}</strong><small>{x.count}실·박 {r.hotelBudget&&x.price>r.hotelBudget?' · '+won(x.price-r.hotelBudget)+' 초과':''}</small></button>)}</div>
 {r.hotelBudget>0&&plans[0].price>r.hotelBudget&&<Tip warn>최저 비용으로도 {won(plans[0].price-r.hotelBudget)}이 부족합니다. 확보 수량과 수동 배정을 확인하세요.</Tip>}
 </Panel>
 {c.night.some(n=>n.missing)&&<Panel title="객실 확보 점검" sub="재고 제한을 해제한 최저가 조합을 가정한 추계입니다. 예약처에서 실제 확보한 수량으로 변경하세요.">
 <div className="summary">확보 범위 내 {won(sum(c.night,n=>n.total-(n.pendingCost||0)))}<b>추가 확보 예상 {won(sum(c.night,n=>n.pendingCost||0))}</b></div>
 {r.rooms.map(t=>{const count=Math.max(0,...c.night.map(b=>b.rows.filter(x=>x.type===t.id&&x.pending).length));return count?<Tip key={t.id}>{t.name} 최대 {count}실 추가 필요 · {t.capacity}인실 이상 대체 견적을 확인하고 객실 유형을 추가하세요.</Tip>:null})}
 </Panel>}
 <Panel title="날짜별 객실 배정" sub="학생은 성별로, 인솔자는 학생과 분리해 배정합니다. 수동 배정한 날짜는 추천안을 변경해도 유지됩니다." action={<Btn disabled={lock} onClick={()=>edit(v=>{v.manual={}})} icon={RefreshCw}>전체 자동 배정</Btn>}>
 {!c.n?<Empty>숙박 일정이 없습니다.</Empty>:<Table cards cols={['입실일','투숙','남학생','여학생','인솔','객실 구성','금액','배정']}>{c.night.map((b,d)=><tr key={d}><td>{short(b.date)}</td><td>{b.arr.length}명</td>{['학생 남','학생 여','인솔'].map(g=><td key={g}>{b.rows.filter(t=>t.g.startsWith(g)).length}실</td>)}<td>{b.missing?<span className="red">{b.unknown?'미산정':b.missing+'실 추가 · '+won(b.pendingCost)}<br/>{b.rows.filter(x=>x.pending).map(x=>x.name).join(' · ')}</span>:r.rooms.map(t=>{const n=b.rows.filter(x=>x.type===t.id).length;return n?t.name+' '+n+'실':''}).filter(Boolean).join(' · ')||'—'}</td><td>{won(b.total)}</td><td><Btn onClick={()=>open(<RoomModal d={d}/>)}>{r.manual[d]&&!b.reset?'수동':'상세'}</Btn></td></tr>)}</Table>}
 {c.warnings.filter(w=>w.includes('객실')||w.includes('배정')).slice(0,3).map(w=><Tip warn key={w}>{w}</Tip>)}
 </Panel>
 </>}
 </>
}
function RoomModal({d}){
 const {r,c,edit,close}=useApp(),b=c.night[d],lock=locked(r,'room')
 const [rows,S]=useState(b.rows.map(x=>({type:x.type,ids:x.ids,...(x.price!=null?{price:x.price}:{})})))
 const update=fn=>S(produce(rows,fn))
 const valid=rows.every(x=>{
 const t=r.rooms.find(t=>t.id===x.type)
 return x.ids.length<=t.capacity&&(!t.stock||rows.filter(y=>y.type===x.type).length<=t.stock)&&new Set(x.ids.map(k=>group(b.arr.find(y=>y.id===k)))).size<=1
 })
 const ids=rows.flatMap(x=>x.ids)
 return <Modal wide title={short(b.date)+' 객실 배정'} actions={<><Btn disabled={lock} onClick={()=>{edit(v=>{delete v.manual[d]});close()}}>자동으로 복원</Btn><Btn disabled={lock||!valid||ids.length!==b.arr.length} kind="primary" onClick={()=>{edit(v=>{v.manual[d]=rows});close()}}>수동 배정 저장</Btn></>}>
 <div className="toolbar"><p>빈 방도 예약 수량과 금액에 포함됩니다.</p><Btn disabled={lock} icon={Plus} onClick={()=>S([...rows,{type:r.rooms[0].id,ids:[]}])}>객실 추가</Btn></div>
 {rows.map((x,i)=>{
 const t=r.rooms.find(t=>t.id===x.type)
 return <div key={i} className="listItem roomLine"><b>{i+1}호</b>
 <Sel v={x.type} disabled={lock} options={r.rooms.map(t=>[t.id,t.name+' · '+t.capacity+'인'])} set={v=>update(a=>{a[i].type=v;delete a[i].price})}/>
 <span>{x.ids.length?x.ids.length+'명':'공실 · 공통 경비'}</span>
 <Num label="확정 객실가" v={x.price??nightRate(t,b.date,x.ids.length)} set={v=>update(a=>{a[i].price=v})} unit="원" disabled={lock}/>
 <Icon i={Trash2} title="빈 객실 삭제" disabled={lock||!!x.ids.length} onClick={()=>update(a=>{a.splice(i,1)})}/></div>
 })}
 <div className="two">{b.arr.map(x=><div key={x.id} className="listItem"><span>{x.name} · {group(x)}</span><Sel v={rows.findIndex(y=>y.ids.includes(x.id))} disabled={lock} options={[[-1,'미배정'],...rows.map((_,i)=>[i,(i+1)+'호'])]} number set={n=>update(a=>{a.forEach(z=>{z.ids=z.ids.filter(k=>k!==x.id)});if(n>=0)a[n].ids.push(x.id)})}/></div>)}</div>
 {(!valid||ids.length!==b.arr.length)&&<Tip warn>성별·학생과 인솔자 구분, 정원, 확보 수량, 미배정 인원을 확인하세요.</Tip>}
 </Modal>
}
function Meals(){
 const {r,c,edit,open}=useApp()
 return <>
 <Panel title={r.restaurant||'식비 설정'} action={<Tick v={r.breakfast} set={b=>edit(v=>{v.breakfast=b})}>숙소 조식 포함</Tick>}>
 <div className="four">{[['normal','일반식 단가'],['special','특식 단가'],['snack','간식 단가'],['snacks',r.type==='관내훈련'?'주간 제공일 간식 횟수':'훈련일 간식 횟수']].map(([k,t])=><F key={k} name={t}><Num v={r[k]} set={n=>edit(v=>{v[k]=n})} unit={k==='snacks'?'회':'원'} disabled={locked(r,k==='snacks'?'snack':k)} max={k==='snacks'?10:9999999}/></F>)}</div>
 <div className="summary">일반식 {c.normal}인분 · 특식 {c.special}인분 · 간식 {c.snack}인분 <b>{won(sum(c.daily,x=>x.total))}</b></div>
 </Panel>
 {r.breakfast&&<Tip>전날 투숙한 사람만 무료입니다. 통학·합류 학생은 일반식 단가로 계산하며 끼니별로 제외할 수 있습니다.</Tip>}
 <Panel title="식사 일정" sub="인원 표시를 누르면 식사별 참석자와 식당, 단가를 수정할 수 있습니다." action={<Btn icon={RefreshCw} onClick={()=>open(<Confirm title="식사 일정을 초기화할까요?" text="초기화" kind="primary" action={()=>edit(v=>{v.menu={};if(v.type==='관내훈련'){v.weekly=true;v.snacks=1}})}>{r.type==='관내훈련'?'통학 기준으로 일반식 없이 훈련 첫날부터 주 1회 간식으로 되돌립니다.':'수정한 식사별 인원과 단가를 기본 설정으로 되돌립니다.'}</Confirm>)}>일정 초기화</Btn>}>
 <Table cards cols={['날짜',...meals,'간식','하루 합계']}>{c.daily.map(({date,entries,total},d)=><tr key={d}><td>{short(date)}</td>{entries.map((m,i)=><td key={i}><div className="foodCell">
 <Sel v={m.kind} options={i===3?Array.from({length:11},(_,j)=>[j,j+'회']):mealTypes.map((x,j)=>[j,x]).filter(([j])=>i===0||j!==4)} aria-label={date+' '+(meals[i]||'간식')} number set={k=>edit(v=>adjustMeal(v,d,i,{kind:k,rate:null}))} className={i<3&&(m.kind===2||m.kind===3)?'special':''}/>
 <button className="textLink" onClick={()=>open(<MealModal d={d} i={i}/>)}>{m.kind?m.list.length+'명 · '+won(m.total)+(m.paidBreakfast?' (유료 '+m.paidBreakfast+'명)':''):'상세 설정'} <Pencil size={12}/></button></div></td>)}<td><b>{won(total)}</b></td></tr>)}</Table>
 </Panel>
 </>
}
function MealModal({d,i}){
 const {r,c,edit,close}=useApp(),m=c.daily[d].entries[i],[skip,S]=useState(m.skip),[rate,R]=useState(m.rate),[shop,H]=useState(m.shop)
 return <Modal title={short(c.daily[d].date)+' '+(meals[i]||'간식')} actions={<Btn kind="primary" onClick={()=>{edit(v=>adjustMeal(v,d,i,{skip,rate,shop}));close()}}>저장</Btn>}>
 <F name="식당 또는 구입처"><Text v={shop} set={H} placeholder={r.restaurant}/></F>
 <F name={m.kind===3?'일반식 단가 (추가 특식은 기본 특식 단가 적용)':'적용 단가'}><Num v={rate??m.price} set={R} unit="원" disabled={m.kind===4&&i!==3}/></F>
 <button className="textLink" onClick={()=>R(null)}>기본 단가 사용 {rate==null?'✓':''}</button>
 <div className="toolbar"><b>식사 참여자</b><button className="textLink" onClick={()=>S(skip.length?[]:m.users.map(x=>x.id))}>전체 선택 / 해제</button></div>
 <div className="three">{m.users.map(x=><Tick key={x.id} v={!skip.includes(x.id)} set={b=>S(b?skip.filter(k=>k!==x.id):[...skip,x.id])}>{x.name}</Tick>)}</div></Modal>
}
function Costs(){
 const {p,r,c,edit,open,go,copy}=useApp()
 return <>
 <Panel title="기본 경비" sub="잠근 항목은 자동 조정에서 제외합니다. 상세 일정과 실제 참가자 수에 따라 산출액이 달라집니다." action={<Btn icon={Copy} disabled={c.invalid} onClick={()=>copy(plain(reports(p,r,c).find(x=>x.key==='budget'),false))}>산출 근거 복사</Btn>}>
 <Table cards cols={['항목','기준 단가','이용량','산출 금액','잠금','상세 설정']}>
 {[['room','숙박비',c.roomCount+'실·박',c.night.reduce((v,b)=>v+b.total,0)],['normal','식비',c.normal+'인분',1],['special','특식비',c.special+'인분',2],['snack','간식비',c.snack+'인분',3],['ride','교통비','차량 등 총액',4]].map(([k,t,n],i)=><tr key={k}>
 <td><b>{t}</b></td><td><Num v={i?r[k]:r.rooms[0].rate} set={a=>edit(v=>{if(i)v[k]=a;else v.rooms[0].rate=a})} disabled={locked(r,k)} unit="원" label={t}/></td><td>{n}</td>
 <td><b>{won(sum(c.lines.filter(x=>x.key===k),x=>x.amount))}</b></td>
 <td><LockBtn k={k}/></td><td>{i===4?<Sel aria-label="교통비 부담 주체" v={r.ridePayer||payers[0]} options={payers} set={v=>edit(t=>{t.ridePayer=v;t.noRide=false})}/>:<button className="textLink" onClick={()=>go(2,i===0?0:1)}>{i?'식사 일정':'객실별 단가'} ›</button>}</td></tr>)}
 </Table>
 {r.noRide&&!r.ridePayer&&<Tip warn>기존 별도 부담 표시가 있습니다. 실제 부담 주체를 선택하세요. 선택 전에는 종전 금액을 유지합니다.</Tip>}
 {r.ridePayer===payers[4]&&<F name="타 학교 분담액"><Num v={r.rideSupport||0} max={r.ride} unit="원" set={n=>edit(t=>{t.rideSupport=n})}/></F>}
 {r.ridePayer&&<Tip>{r.ridePayer} · 학교 계획 반영액 {won(rideCost(r))} {r.ridePayer===payers[2]?'· 입력한 별도 교통비를 교통 이용 학생끼리 나눠 개인 안내서에 표시합니다.':''}</Tip>}
 </Panel>
 <Panel title="세부 항목" sub="시설 이용, 레인 대여, 인솔, 종목별 참가비 등을 추가합니다. 대상과 산출 방식을 자유롭게 바꿀 수 있습니다." action={<Btn kind="primary" icon={Plus} onClick={()=>open(<Extra/>)}>경비 추가</Btn>}>
 <Table cards cols={['항목','대상','단가·비율','산출 근거','금액','관리']}>
 {r.items.map((a,i)=>{
 const v=c.extras.find(x=>x.id===a.id)
 return <tr key={a.id}><td><button className="textLink" onClick={()=>open(<Extra a={a}/>)}>{a.name}</button></td><td>{a.only.length?a.only.length+'명 지정':a.target}</td>
 <td><Num label={a.name} v={a.rate} disabled={a.locked} unit={a.mode==='비율'?'%':'원'} max={a.mode==='비율'?100:999999999} set={n=>edit(t=>{t.items[i].rate=n})}/></td>
 <td>{v.desc}</td><td><b>{won(v.value)}</b></td><td>
 <Icon title="항목 잠금 전환" i={a.locked?Lock:LockOpen} onClick={()=>edit(t=>{t.items[i].locked=!a.locked})}/>
 <Icon i={Pencil} title="경비 수정" disabled={a.locked} onClick={()=>open(<Extra a={a}/>)}/><Icon i={Trash2} disabled={a.locked} title="경비 삭제" onClick={()=>edit(t=>{t.items.splice(i,1)})}/></td></tr>
 })}</Table>
 <div className="summary">기본 경비 {won(c.total-sum(c.extras,x=>x.value))} · 세부 항목 {won(sum(c.extras,x=>x.value))}<b>합계 {won(c.total)}</b></div>
 </Panel>
 {c.events.length>0&&<Panel title="대회 참가 및 이동 경비" action={<Btn onClick={()=>go(8)}>대회 관리</Btn>}>
 {c.events.map(v=><div key={v.event.id} className="listItem"><b>{v.event.title}</b><span>{v.issue||v.desc}</span><b className="push">{won(v.value)}</b></div>)}</Panel>}
 <Panel title="참가자별 경비" action={<Btn icon={ArrowRight} onClick={()=>go(1,1)}>배분 상세</Btn>}>
 <div className="tags"><Tag>학생 {won(sum(c.students,x=>x.total))}</Tag><Tag color="gray">인솔자 {won(sum(c.people.filter(x=>staff(x)&&x.id!=='unassigned'),x=>x.total))}</Tag><Tag color="gray">미배분 {won(c.people.find(x=>x.id==='unassigned')?.total)}</Tag></div>
 </Panel>
 {c.warnings.map(w=><Tip key={w} warn>{w}</Tip>)}
 </>
}
function Extra({a}){
 const {p,c,edit,close}=useApp(),[v,S]=useState(a||item(5,'인원'))
 const orphan=v.only.some(k=>!p.roster.some(x=>x.id===k))
 const set=o=>S({...v,...o})
 return <Modal title={a?'경비 수정':'경비 추가'} actions={<Btn kind="primary" disabled={!v.name.trim()||a?.locked||orphan} onClick={()=>{edit(t=>{if(a)t.items[t.items.findIndex(x=>x.id===a.id)]=v;else t.items.push(v)});close()}}>저장</Btn>}>
 <div className="two"><F name="경비 분류"><Sel options={cats.map((x,i)=>[i,x])} number v={v.cat} set={cat=>set({cat,name:cats[cat],target:cat===11?'인솔자':'학생',mode:v.mode==='비율'?'총액':v.mode,only:[]})}/></F>
 <F name="세부 항목명"><Text v={v.name} set={name=>set({name})}/></F>
 <F name="산출 방식"><Sel options={['인원','객실','횟수','일수','실제 훈련일','훈련 횟수','개인 참가일','개인 훈련일','실제 숙박일','개인 훈련 횟수','총액',...(v.cat===12?['비율']:[])]} v={v.mode} set={mode=>set({mode,rate:mode==='비율'?5:v.rate})}/></F>
 <F name={v.mode==='비율'?'예비비 제외 합계 대비':'단가'}><Num v={v.rate} set={rate=>set({rate})} max={v.mode==='비율'?100:999999999} unit={v.mode==='비율'?'%':'원'}/></F>
 {v.mode==='횟수'&&<F name="횟수·수량"><Num v={v.count} set={count=>set({count})} max={5000}/></F>}
 {!['총액','비율'].includes(v.mode)&&<F name="추가 배수 (종목·횟수·시간)"><Num v={v.units} set={units=>set({units})} max={5000}/></F>}
 <F name="배분 대상"><Sel v={v.target} options={['학생','인솔자','전체']} set={target=>set({target,only:[]})}/></F></div>
 <p>일수는 이동일 포함 전체 기간입니다. 실제 훈련일과 훈련 횟수는 오전·오후 일정에 연동됩니다. 개인 기준은 합류·복귀일과 숙박 여부를 반영합니다.</p>
 {orphan&&<Tip warn>삭제된 대상이 있습니다. <button onClick={()=>set({only:v.only.filter(k=>p.roster.some(x=>x.id===k))})}>삭제된 지정 해제 후 다시 선택</button></Tip>}
 <p>선택한 사람에게만 적용합니다. 체크가 없으면 배분 대상 전체에 적용합니다.</p>
 <div className="three">{c.who.filter(x=>v.target==='전체'||(v.target==='학생'?!staff(x):staff(x))).map(x=><Tick key={x.id} v={v.only.includes(x.id)} set={b=>set({only:b?[...v.only,x.id]:v.only.filter(k=>k!==x.id)})}>{x.name}</Tick>)}</div>
 </Modal>
}

function Budget(){
 const {p,r,c,open,commit,edit,sub,setSub}=useApp()
 const pending=sum(p.funds.filter(f=>f.state!=='확정'),f=>f.amount)
 return <>
 <div className="toolbar"><Seg list={['재원별 배분','운영안 비교','예산 역산','견적 비교']} v={sub} set={setSub}/>{!sub&&<Btn kind="primary" icon={Plus} onClick={()=>open(<FundModal/>)}>재원 추가</Btn>}</div>
 {sub===1?<Options/>:sub===2?<Limits/>:sub===3?<QuoteComparison/>:<>
 <Panel title="예산 재원" sub="확정된 금액만 배분합니다. 공통 재원은 차수별 가중치에 따라 나누고, 사용 항목 제한을 지켜 배정합니다.">
 <Table cards cols={['재원명','상태','사용 범위','전체 금액','현재 차수 배정','편성액','미사용액','']}>
 {p.funds.map((f,i)=>{
 const source=c.sourceRows.find(s=>s.id===f.id),used=p.phases.some(v=>[...v.expenses,...(v.reservations||[])].some(e=>e.source===f.id))
 return <tr key={f.id}><td><button className="textLink" onClick={()=>open(<FundModal f={f}/>)}>{f.name}</button></td>
 <td><Sel v={f.state} options={['확정','신청 중','검토 중']} disabled={used} set={b=>commit(a=>{a.funds[i].state=b})} aria-label={f.name+' 상태'}/></td><td>{p.phases.find(v=>v.id===f.phase)?.label||'공통'} · {f.cats.length?f.cats.map(k=>cats[k]).join(', '):'전체 항목'}</td>
 <td><Num v={f.amount} set={n=>commit(a=>{a.funds[i].amount=n})} label={f.name+' 금액'} unit="원"/></td>
 <td>{source?won(source.available):'—'}</td><td>{source?won(source.used):'—'}</td><td>{source?won(source.available-source.used):'—'}</td>
 <td><Icon i={Pencil} title="재원 수정" onClick={()=>open(<FundModal f={f}/>)}/><Icon i={Trash2} title={used?'지출 연결을 먼저 해제하세요':'재원 삭제'} disabled={used} onClick={()=>open(<Confirm action={()=>commit(a=>{a.funds.splice(i,1)})}>{f.name} 재원을 삭제합니다.</Confirm>)}/></td>
 </tr>})}</Table>
 {!p.funds.length&&<Empty>확정 예산을 추가하세요.</Empty>}
 <div className="summary">계획 전체 확정 {won(sum(p.funds,f=>f.amount)-pending)} · 미확정 {won(pending)}<b>{r.label} 확정 예산 {won(c.budget)}</b></div>
 </Panel>
 <Panel title="차수별 공통 예산 분배" sub="모두 0이면 균등 배분합니다. 가중치가 2와 1이면 각각 ⅔와 ⅓을 받습니다. 전용 재원은 영향을 받지 않습니다.">
 <div className="three">{p.phases.map((t,i)=><F key={t.id} name={t.label+' 가중치'}><Num v={t.share} max={999999} set={n=>commit(a=>{a.phases[i].share=n})}/></F>)}</div>
 <PhaseTable/></Panel>
 <Panel title={r.label+' 항목별 배정 결과'} sub="지정한 사용 범위 안에서 미충당액이 가장 적은 조합을 계산합니다.">
 <Table cards cols={['경비 항목','예상액',...c.sourceRows.map(f=>f.name),'미충당액']}>{cats.map((t,j)=>c.by[j]>0&&<tr key={j}><td>{t}</td><td>{won(c.by[j])}</td>{c.sourceRows.map(f=><td key={f.id}>{won(f.amounts[j])}</td>)}<td className={c.by[j]>c.given[j]?'red':''}>{won(c.by[j]-c.given[j])}</td></tr>)}</Table>
 <div className="summary">배정 합계 {won(c.payable)} · 미사용액 {won(c.unused)} <b className={c.gap?'red':''}>추가 필요액 {won(c.gap)}</b></div>
 </Panel></>}
 </>
}
function FundModal({f}){
 const {p,r,commit,close}=useApp(),[v,S]=useState(f||{...fund(''),phase:r.id})
 const set=o=>S({...v,...o}),used=f&&p.phases.some(t=>[...t.expenses,...(t.reservations||[])].some(e=>e.source===f.id))
 return <Modal title={f?'예산 재원 수정':'예산 재원 추가'} actions={<Btn kind="primary" disabled={!v.name.trim()} onClick={()=>{commit(a=>{if(f)a.funds[a.funds.findIndex(x=>x.id===v.id)]=v;else a.funds.push(v)});close()}}>저장</Btn>}>
 <div className="two"><F name="재원명"><Text v={v.name} set={name=>set({name})} list="fundnames" placeholder="지원금 이름"/><datalist id="fundnames">{['학교운동부 운영비','교육청 지원금','특별훈련비','대회 출전 지원금','기타 지원금'].map(t=><option key={t}>{t}</option>)}</datalist></F>
 <F name="금액"><Num v={v.amount} set={amount=>set({amount})} unit="원"/></F>
 <F name="지원 상태"><Sel v={v.state} disabled={used} set={state=>set({state})} options={['확정','신청 중','검토 중']}/></F>
 <F name="사용 차수"><Sel v={v.phase} disabled={used} options={[[ '', '공통 재원'],...p.phases.map(x=>[x.id,x.label])]} set={phase=>set({phase})}/></F></div>
 <h3>사용 가능한 경비</h3><p>{used?'지출이 연결된 재원은 사용 범위를 바꿀 수 없습니다.':'선택한 경비에만 배정됩니다. 모두 해제하면 전체 항목에 사용할 수 있습니다.'}</p>
 <div className="three">{cats.map((x,i)=><Tick key={i} disabled={used} v={v.cats.includes(i)} set={b=>set({cats:b?[...v.cats,i]:v.cats.filter(j=>j!==i)})}>{x}</Tick>)}</div></Modal>
}
function Options(){
 const {p,r,c,open,edit,notify}=useApp(),[opts,S]=useState({cut:10000,foodCut:1500,negotiate:true,minSnack:1,minSpecial:0,extra:2})
 const {plans,recs}=useMemo(()=>propose(p,r,c,opts),[p,r,c,opts])
 function apply(row){
  const assumed=row.quote||row.name.includes('가정')
  open(<Confirm title={row.name+' 적용'} text={assumed?'가정으로 적용':'적용'} kind="primary" action={()=>{edit(t=>{t.menu=row.v.menu;t.strategy=row.v.strategy;t.rooms=row.v.rooms;t.normal=row.v.normal;if(assumed)t.estimate=true});notify('현재 차수에 적용했습니다.')}}>
  <p>현재 {won(c.total)} → 적용 후 {won(row.x.total)}. 원래 계획을 보관하려면 계획 관리에서 복제하세요.</p>
  {assumed&&<Tip warn>가격 협의가 필요한 시뮬레이션입니다. 실제 단가 확인 전까지 문서에 가정임을 표시합니다.</Tip>}</Confirm>)
 }
 return <>
 <Panel title="조정 조건" sub="기존 식사와 객실 정원, 수동 배정, 잠근 경비를 유지합니다. 현재 제공량이 최소값보다 적으면 새로 채우지 않습니다.">
 <div className="three">{[['minSnack','간식 유지 횟수 / 제공일'],['minSpecial','유지할 특식 횟수'],['extra','추가 제안할 저녁 특식']].map(([k,t])=><F key={k} name={t}><Num v={opts[k]} set={n=>S({...opts,[k]:n})} max={k==='minSnack'?10:300} unit="회"/></F>)}</div>
 <div className="three"><Tick v={opts.negotiate} set={n=>S({...opts,negotiate:n})}>단가 협의 가정 포함</Tick>{[['cut','객실 1박 최대 인하액'],['foodCut','일반식 1식 최대 인하액']].map(([k,t])=><F key={k} name={t}><Num v={opts[k]} set={n=>S({...opts,[k]:n})} max={999999} unit="원" disabled={!opts.negotiate}/></F>)}</div>
 </Panel>
 <div className="three">{plans.map(({v,x,name,changes},i)=><Panel key={name} title={name} className="choice">
 <p>{['간식·특식을 허용 범위 내에서 절감','현재 조건을 최대한 유지하고 부족분 조정','특식과 객실 여유를 우선 고려'][i]}</p>
 <h2>{won(x.total)}</h2><Tag color={x.gap?'red':'green'}>{x.invalid?'객실 확인':x.gap?won(x.gap)+' 부족':won(x.unused)+' 남음'}</Tag>
 <div className="lines">{[0,1,2,3].map(j=><div key={j}>{cats[j]} <b>{won(x.by[j])}</b></div>)}</div>
 <p>{changes.join(' · ')||'현재 조건 유지'}</p>
 {plans[i].quote&&<small className="red">단가 협의가 필요한 예상액</small>}
 <Btn kind="light" disabled={x.invalid||!changes.length} onClick={()=>apply(plans[i])}>이 안 적용</Btn>
 </Panel>)}</div>
 <Panel title="항목별 절감 효과" sub="아래 항목은 현재 계획에서 한 가지 조건씩 바꾼 결과입니다. 객실 단가 인하는 별도 가정입니다.">
 {recs.map(row=><div key={row.name} className="listItem"><span>{row.name}</span><b className="push green">{won(row.save)} 절감</b><Btn onClick={()=>apply(row)}>변경 검토</Btn></div>)}
 {!recs.length&&<p>허용 조건에서 더 줄일 수 있는 항목이 없습니다.</p>}
 </Panel>
 </>
}
function Limits(){
 const {p,r,c,open}=useApp()
 const v=useMemo(()=>reverse(p,r,c),[p,r,c]),extra=useMemo(()=>compareGuests(p,c.kids.filter(x=>x.sex==='남').length+1,c.kids.filter(x=>x.sex==='여').length+1),[p,c])
 const show=n=>n===undefined?'계산 대상 없음':n===null?'다른 경비 초과':won(n)
 return <>
 <Panel title="현재 예산으로 가능한 범위" sub="현재 차수의 확정 재원을 기준으로 한 번에 조건 하나만 바꿔 계산합니다.">
 <div className="three">{[
 ['최대 숙박 기간',v.nights===null?'예산 부족':v.nights+'박 '+(v.nights+1)+'일','0~30박 안에서 이동·훈련 일정을 비례 조정하지 않고 출발일부터 다시 계산'],
 ['객실당 최대 기본 단가',show(v.hotel),'자동 객실에 동일 단가 적용, 주말·추가 침구 유지'],
 ['일반식 최대 기본 단가',show(v.food),'개별 지정 단가를 제외한 1인 1식 기준'],
 ['추가 가능한 특식',r.special<=r.normal?'단가 확인':v.count+'회','일반식을 특식으로 전환, 날짜순 저녁부터 적용'],
 ['남녀 1명씩 증가 시',extra.invalid?'객실 부족':(extra.total>=c.total?'+':'')+won(extra.total-c.total),'예상 총액 '+won(extra.total)],
 ['추가로 필요한 지원금',won(c.gap),'항목 제한 없이 사용 가능한 금액']
 ].map(([t,a,b])=><div className="limit" key={t}><span>{t}</span><strong>{a}</strong><p>{b}</p></div>)}</div>
 <Btn icon={Users} onClick={()=>open(<Simulate/>)}>다른 인원으로 비교</Btn></Panel>
 <Panel title="차수별 예산과 예상액"><PhaseTable/></Panel>
 </>
}
function Spending(){
 const {r,c,open,edit}=useApp(),[choice,Q]=useState(-1)
 const flow=cashflow(r,c),{left}=flow
 const rows=r.expenses.filter(x=>choice<0||x.cat===choice).sort((a,b)=>b.date.localeCompare(a.date))
 return <>
 <div className="phoneOnly box quickPay"><b>현장 지출 빠른 등록</b><div className="row">{[1,3,4,5,0,13].map(i=><Btn key={i} kind="light" onClick={()=>open(<Expense quick={i}/>)}>{cats[i]}</Btn>)}</div><p>분류와 사용 가능한 첫 재원을 미리 선택합니다. 결제한 재원을 확인하세요.</p></div>
 <div className="three">{[['실제 지출',won(c.spent)],['확정 예산 잔액',won(c.balance)],['남은 '+left+'일 · 하루 자유 사용 한도',left?won(flow.daily):'일정 종료']].map(([t,n])=><div className="box metric" key={t}><span>{t}</span><h2>{n}</h2></div>)}</div>
 <div className="three">{[['자유 사용 잔액',flow.unrestricted],['용도 지정 잔액',flow.restricted],['결제 예정',flow.upcoming]].map(([n,v])=><div key={n} className="box metric"><span>{n}</span><h2 className={v<0?'red':''}>{won(v)}</h2></div>)}</div>
 <Panel className="bookings" title="결제 예정" sub="예약금과 미결제액을 먼저 등록한 뒤 실제 결제 시 전환하세요." action={<Btn onClick={()=>open(<Expense pending/>)}>결제 예정 추가</Btn>}>
 {(r.reservations||[]).map(x=><div className="listItem" key={x.id}><div><b>{x.shop||cats[x.cat]} · {won(x.amount)}</b><p>{x.date} · {cats[x.cat]} · {c.sourceRows.find(f=>f.id===x.source)?.name}</p></div><div className="row"><Btn onClick={()=>open(<Expense e={x} pending/>)}>수정</Btn><Btn kind="light" onClick={()=>open(<Expense e={x} paying/>)}>지출로 전환</Btn><Icon title="예약 삭제" i={Trash2} onClick={()=>open(<Confirm action={()=>edit(t=>{t.reservations=t.reservations.filter(q=>q.id!==x.id)})}>이 예약 내역을 삭제합니다.</Confirm>)}/></div></div>)}
 </Panel>
 <Panel title="지출 내역" sub="예상 경비와 구분해 실제 결제 금액만 기록합니다." action={<div className="row"><Sel v={choice} set={Q} options={[[-1,'전체 항목'],...cats.map((t,i)=>[i,t])]} number/><Btn kind="primary" icon={Plus} onClick={()=>open(<Expense/>)}>지출 추가</Btn></div>}>
 {rows.length?<Table cards cols={['날짜','분류','거래처','사용 재원','지출 금액','메모','증빙','관리']}>{rows.map(x=><tr key={x.id}><td>{x.date}</td><td>{cats[x.cat]}</td><td>{x.shop||'—'}</td><td>{c.sourceRows.find(f=>f.id===x.source)?.name||'미지정'}</td><td>{won(x.amount)}</td><td>{x.memo}</td><td>{x.file&&<Icon i={Paperclip} title="영수증 저장" onClick={()=>saveReceipt(x.file)}/>}</td><td><Icon i={Pencil} title="지출 수정" onClick={()=>open(<Expense e={x}/>)}/><Icon i={Trash2} title="지출 삭제" onClick={()=>open(<Confirm action={()=>edit(v=>{v.expenses=v.expenses.filter(y=>y.id!==x.id)})}>지출 {won(x.amount)}과 연결된 영수증을 삭제합니다.</Confirm>)}/></td></tr>)}</Table>:<Empty>기록된 지출이 없습니다. 결제한 금액을 추가하세요.</Empty>}
 <div className="summary">표시 내역 {rows.length}건 <b>합계 {won(sum(rows,x=>x.amount))}</b></div>
 </Panel>
 <div className="two">
 <Panel title="경비별 정산"><Table cards cols={['항목','계획액','실제 지출','차액']}>{cats.map((t,i)=>(c.by[i]||c.spentBy[i])?<tr key={i}><td>{t}</td><td>{fmt(c.by[i])}</td><td>{fmt(c.spentBy[i])}</td><td className={c.by[i]<c.spentBy[i]?'red':''}>{fmt(c.by[i]-c.spentBy[i])}</td></tr>:null)}</Table></Panel>
 <Panel title="재원별 잔액"><Table cards cols={['재원','배정액','지출액','결제 예정','가용 잔액']}>{flow.sources.map(f=>{
 const n=sum(r.expenses.filter(x=>x.source===f.id),x=>x.amount)
 return <tr key={f.id}><td>{f.name}</td><td>{fmt(f.available)}</td><td>{fmt(n)}</td><td>{fmt(f.reserved)}</td><td className={f.remaining<0?'red':''}>{fmt(f.remaining)}</td></tr>
 })}</Table>
 <p>하루 한도는 결제 예정액과 용도 지정액을 제외한 자유 사용 잔액을 남은 일수로 나눕니다. 총 가용액을 넘지 않습니다.</p></Panel></div>
 <Panel title="정산 분석 · 다음 훈련 단가" sub="지출을 모두 등록한 뒤 확인하세요. 실제 지출을 계획 수량으로 나눈 참고값이며 수량이 달라지면 조정이 필요합니다.">
 <Table cards cols={['항목','계획 수량','지출 합계','다음 단가 제안']}>{priceReview(c).filter(x=>x.units).map(x=><tr key={x.title}><td>{x.title}</td><td>{x.units}{x.unit}</td><td>{won(x.actual)}</td><td>{x.rate?won(x.rate):'지출 대기'}</td></tr>)}</Table></Panel>
 {flow.sources.filter(f=>f.remaining<0).map(f=><Tip warn key={f.id}>{f.name} 가용액 {won(-f.remaining)} 초과</Tip>)}
 {c.warnings.filter(x=>x.includes('지출')).map(x=><Tip warn key={x}>{x}</Tip>)}
 </>
}
function saveReceipt(file){
 const bytes=Uint8Array.from(atob(file.url.split(',')[1]),ch=>ch.charCodeAt(0))
 const type=file.url.slice(5,file.url.indexOf(';'))
 download(new Blob([bytes],{type}),'영수증_'+file.name.replace(/\.[^.]+$/,'')+'.'+type.split('/')[1])
}
function Expense({e,pending=false,paying=false,quick}){
 const {r,c,edit,close}=useApp(),[v,S]=useState(paying?{...e,date:today()}:e||{id:id(),date:today(),cat:quick??1,shop:'',source:quick==null?'':c.sourceRows.find(x=>!x.cats.length||x.cats.includes(quick))?.id||'',amount:0,memo:'',file:null}),[error,E]=useState(''),[busy,B]=useState(false)
 const small=window.matchMedia('(max-width: 670px)').matches
 const valid=c.sourceRows.filter(f=>!f.cats.length||f.cats.includes(v.cat))
 const set=o=>S(prev=>({...prev,...o}))
 const source=valid.find(f=>f.id===v.source)
 const diff=source?source.available-sum([...r.expenses,...(r.reservations||[])].filter(x=>x.source===v.source&&x.id!==v.id),x=>x.amount)-v.amount:0
 return <Modal title={paying?'실제 결제 확인':pending?'결제 예정':e?'지출 수정':'지출 추가'} actions={<Btn disabled={busy||!v.date||!v.amount||!source||!!error} kind="primary" onClick={async()=>{B(true);await edit(t=>{if(paying)t.reservations=t.reservations.filter(x=>x.id!==v.id)
 const list=pending?(t.reservations??=[]):t.expenses
 if(e&&!paying)list[list.findIndex(u=>u.id===v.id)]=v;else list.unshift(v)});close()}}>저장</Btn>}>
 <div className="two">
 {small&&<F wide name="지출 금액"><Num v={v.amount} set={amount=>set({amount})} unit="원"/></F>}
 <F name="지출일"><Text type="date" v={v.date} set={date=>set({date})}/></F><F name="분류"><Sel options={cats.map((s,i)=>[i,s])} number v={v.cat} set={cat=>set({cat,source:''})}/></F>
 <F name="사용 재원"><Sel v={v.source} options={[['','재원 선택'],...valid.map(s=>[s.id,s.name])]} set={source=>set({source})}/></F>
 {!small&&<F name="지출 금액"><Num v={v.amount} set={amount=>set({amount})} unit="원"/></F>}
 <F name="거래처"><Text v={v.shop} set={shop=>set({shop})}/></F><F name="메모"><Text v={v.memo} set={memo=>set({memo})}/></F>
 <F name={small?'영수증 촬영·사진 선택 또는 PDF (8MB 이내)':'영수증 첨부 (이미지 또는 PDF, 최대 8MB)'} wide><input type="file" accept=".png,.jpeg,.jpg,.webp,.pdf" onChange={ev=>{
 const f=ev.target.files[0];E('');if(!f)return
 if(!['image/png','image/jpeg','image/webp','application/pdf'].includes(f.type)||f.size>8388608){E('8MB 이내의 JPG, PNG, WEBP 또는 PDF 파일을 선택하세요.');return}
 const reader=new FileReader();B(true);reader.onload=()=>{set({file:{name:f.name,url:reader.result}});B(false)};reader.onerror=()=>{E('파일을 읽지 못했습니다.');B(false)};reader.readAsDataURL(f)
 }}/></F>
 </div>{v.file&&<div className="row"><Paperclip size={16}/>{v.file.name}<Icon i={X} title="영수증 제거" onClick={()=>{set({file:null});E('')}}/></div>}
 {error&&<Tip warn>{error}</Tip>}
 {!valid.length&&<Tip warn>이 항목에 사용할 수 있는 확정 재원을 예산 설계에서 추가하세요.</Tip>}
 {source&&<Tip warn={diff<0}>결제 예정 포함 재원 잔액 {won(diff)}</Tip>}
 </Modal>
}

function Documents(){
 const {p,r,c,copy}=useApp()
 const {sub}=useApp()
 const [anon,A]=useState(false),[k,K]=useState(0),[key,D]=useState(typeof sub==='string'?sub:'budget'),[student,S]=useState(c.students[0]?.id||'')
 const list=useMemo(()=>reports(p,r,c,anon,student),[p,r,c,anon,student])
 const [names,Names]=useState(false),[busy,Busy]=useState(false)
 if(c.invalid)return <Panel title="문서 출력 보류"><Tip warn>미확보 객실이나 미확정 경비·출전 대상이 남아 있습니다. 위의 확인 버튼에서 조건을 수정하세요.</Tip></Panel>
 const doc=list.find(x=>x.key===key)||list[0]

 const name=anon?'수영부_익명':p.name+'_'+r.label
 const excel=all=>download(exportExcel(all?list:[doc],!!k),name+'_'+(!all&&doc.key==='parent'?familyFile(p,r,c,student,names):(all?'전체':doc.name)+'.xlsx'))
 return <>
 <Panel title="문서 설정" className="controls" action={<Tick v={anon} set={v=>{A(v);D('budget')}}>익명 예산표만 보기</Tick>}>
 <div className="toolbar"><div className="row flex"><Sel options={list.map(d=>[d.key,d.name])} v={doc.key} set={D} aria-label="문서 종류"/>
 {doc.key==='parent'&&<Sel options={c.students.map((x,i)=>[x.id,String(i+1).padStart(3,'0')+' · '+x.name])} v={student} set={S} aria-label="안내 대상"/>}
 <Seg list={['원','천 원']} v={k} set={K}/></div>
 <Btn icon={FileSpreadsheet} kind="light" onClick={()=>excel(true)}>전체 엑셀</Btn></div>
 {doc.key==='parent'&&<div className="toolbar"><Tick v={names} set={Names}>파일명에 학생 이름 포함</Tick><Btn disabled={busy||!c.students.length} onClick={async()=>{Busy(true);try{download(await familyArchive(p,r,c,k,names),name+'_개인별_안내.zip')}finally{Busy(false)}}}>학생별 엑셀 ZIP</Btn><p>압축 파일에는 전원 자료가 있으므로 각 가정에 해당 학생 파일만 전달하세요.</p></div>}
 <div className="toolbar"><p>{anon?'학교명, 개인명, 거래처, 사용자 지정 문구를 제외한 예산표입니다.':'전체 엑셀에는 명단과 선택 학생의 개인 안내가 포함됩니다. 외부 공유 전 익명 예산표를 선택하세요.'}</p>
 <div className="row"><Btn icon={Copy} onClick={()=>copy(plain(doc,k))}>복사</Btn><Btn icon={Download} onClick={()=>excel(false)}>엑셀</Btn><Btn icon={Printer} kind="primary" onClick={()=>window.print()}>인쇄 · PDF</Btn></div></div>
 </Panel>
 <div className={'paper box '+(['plan','request'].includes(doc.key)?'writingPaper ':'')+(doc.head.length>6?'landscape':'')}>
 <div className="printBrand"><Logo/></div>
 <h2>{doc.name}</h2><p>{doc.caption}</p>{!['plan','request','schedule'].includes(doc.key)&&<div className="unit">단위 {k?'천 원':'원'}</div>}
 <Table cards cols={doc.head} compact>{convert(doc,k).map((row,i)=><tr key={i} className={row[0]==='합계'?'total':''}>{row.map((v,j)=><td key={j}>{show(v)}</td>)}</tr>)}</Table>
 {!doc.rows.length&&<Empty>현재 차수에 표시할 자료가 없습니다.</Empty>}
 <p>{doc.notes}</p>
 </div>
 <style>{'@page { size: A4 '+(doc.head.length>6?'landscape':'portrait')+'; margin: 14mm; }'}</style>
 </>
}
async function start(){
 const root=createRoot(document.getElementById('root'))
 function lock(){
  forgetSession()
  root.render(<Unlock done={props=>root.render(<App {...props} lock={lock}/>)}/>)
 }
 let data,error=false,recovered=false,damaged
 try{
  const result=await read()
  if(result.locked){lock();return}
  data=result.data;recovered=result.recovered;damaged=result.damaged;error=!!damaged
 }catch{error=true}
 if(!data){const p=initial();data={plans:[p],id:p.id}}
 root.render(<App lock={lock} data={data} failed={error} recovered={recovered} damaged={damaged}/>)
}
start()

function quotedPhase(r,q){
 const v={...r}
 for(const k of ['normal','special','snack','ride'])if(!locked(r,k))v[k]=q[k]
 if(!locked(r,'room')){
  v.rooms=r.rooms.map((t,i)=>i===0?{...t,rate:q.room,weekend:q.weekend}:t)
  v.hotel=q.hotel
 }
 if(!locked(r,'normal'))v.restaurant=q.restaurant
 return v
}
function QuoteComparison(){
 const {p,r,c,edit,open}=useApp()
 const quotes=r.quotes||[]
 const list=useMemo(()=>[{name:'현재 계획',x:c},...quotes.map(q=>({name:q.name,q,x:calculate(p,quotedPhase(r,q))}))],[p,r,c])
 return <>
 <Panel title="견적별 예상 지출" sub="같은 참가자와 일정에 여러 숙소·식당·차량 견적을 적용해 비교합니다." action={<Btn icon={Plus} kind="primary" onClick={()=>open(<QuoteModal/>)}>견적 추가</Btn>}>
 <Tip>첫 객실 유형의 기본 단가와 금·토 추가요금을 비교합니다. 나머지 객실 유형, 개별 지정 단가, 잠근 항목은 그대로 유지합니다.</Tip>
 <Table cols={['항목',...list.map(x=>x.name)]}>
 {[
  ['숙소',(x,q)=>q&&!locked(r,'room')?q.hotel:r.hotel],['식당',(x,q)=>q&&!locked(r,'normal')?q.restaurant:r.restaurant],
  ...[0,1,2,3,4].map(i=>[cats[i],x=>won(x.by[i])]),['예상 지출',x=>won(x.total)],['현재 대비',x=>(x.total>c.total?'+':'')+won(x.total-c.total)],['학생 1인당 평균',x=>won(x.avg)],['미충당액',x=>won(x.gap)]
 ].map(([name,fn])=><tr key={name} className={name==='예상 지출'?'total':''}><td>{name}</td>{list.map(({x,q},i)=><td key={i}>{fn(x,q)||'—'}</td>)}</tr>)}
 </Table>
 {!quotes.length&&<Empty>첫 견적을 추가해 현재 계획과 비교하세요.</Empty>}
 </Panel>
 {quotes.length>0&&<Panel title="저장한 견적">{quotes.map((q,i)=><div className="listItem" key={q.id}>
 <div><b>{q.name}</b><p>1박 {won(q.room)} · 일반식 {won(q.normal)} · 교통 {won(q.ride)}</p></div>
 <div className="row"><Icon i={Pencil} title="견적 수정" onClick={()=>open(<QuoteModal original={q}/>)}/><Icon title="견적 삭제" i={Trash2} onClick={()=>edit(v=>{v.quotes.splice(i,1)})}/>
 <Btn onClick={()=>open(<Confirm title="견적을 적용할까요?" kind="primary" text="견적 적용" action={()=>edit(t=>{
 const a=quotedPhase(r,q)
 for(const k of ['normal','special','snack','ride','rooms','hotel','restaurant'])t[k]=a[k]
 })}>‘{q.name}’을 적용하면 현재 차수의 예상 지출이 {won(list[i+1].x.total)}으로 변경됩니다. 잠긴 항목은 유지됩니다.</Confirm>)}>견적 적용</Btn></div>
 </div>)}</Panel>}
 </>
}
function QuoteModal({original}){
 const {r,edit,close}=useApp()
 const [v,S]=useState(original||{id:id(),name:'',hotel:r.hotel,restaurant:r.restaurant,room:r.rooms[0].rate,weekend:r.rooms[0].weekend,normal:r.normal,special:r.special,snack:r.snack,ride:r.ride})
 const put=(k,a)=>S({...v,[k]:a})
 return <Modal title={original?'견적 수정':'견적 추가'} actions={<Btn kind="primary" disabled={!v.name.trim()} onClick={()=>{edit(t=>{t.quotes??=[];if(original)t.quotes[t.quotes.findIndex(a=>a.id===original.id)]=v;else t.quotes.push(v)});close()}}>견적 저장</Btn>}>
 <F name="견적 이름"><Text v={v.name} set={a=>put('name',a)} placeholder="예) 호텔 A 단체 견적"/></F>
 <div className="two">
 {['hotel','restaurant'].map((k,i)=><F key={k} name={i?'식당명':'숙소명'}><Text v={v[k]} set={n=>put(k,n)}/></F>)}
 {[['room','객실 1박'],['weekend','금·토 추가요금'],['normal','일반식 1식'],['special','특식 1식'],['snack','간식 1회'],['ride','교통비 총액']].map(([k,t])=><F key={k} name={t}><Num v={v[k]} set={n=>put(k,n)} disabled={locked(r,k==='weekend'?'room':k)} unit="원"/></F>)}
 </div></Modal>
}
function Teacher(){
 const {p,r,c,edit,go,open,copy,sub,setSub}=useApp()
 const form={...docDefaults(p,r),...r.draft}
 const calendar=useMemo(()=>agenda(r,c),[r,c])
 const [index,select]=useState(0)
 const selected=calendar[index]||calendar[0],d=selected.d
 const session=sessionAt(r,d)
 const modify=(key,value)=>edit(v=>{v.sessions??={};v.sessions[d]??={};v.sessions[d][key]=value})
 const update=(k,v)=>edit(t=>{t.draft??={};t.draft[k]=v})
 const paper=k=>reports(p,r,c).find(doc=>doc.key===k)
 const links=(k,title)=><div className="row" key={k}>
  <Btn disabled={c.invalid} icon={Copy} onClick={()=>copy(plain(paper(k),false))}>{title} 복사</Btn>
  <Btn disabled={c.invalid} kind="light" icon={FileText} onClick={()=>go(6,k)}>{title} 보기</Btn>
 </div>
 return <>
 <div className="toolbar"><Seg list={['일정표','계획서·품의서']} v={sub} set={setSub}/><Tag>{calendar.filter(x=>x.count).length}일 · 총 {sum(calendar,x=>x.count)}회</Tag></div>
 {!sub?<><Panel title="날짜별 훈련 일정" sub="구간별 훈련 횟수와 끼니를 바꾸면 연동된 경비도 함께 바뀝니다." action={links('schedule','일정표')}>
 <div className="dateStrip">{calendar.map((x,i)=><button key={x.date} className={d===i?'current':''} onClick={()=>select(i)}>{short(x.date)}<b>{x.count?x.count+'회':'훈련 없음'}</b></button>)}</div>
 <div className="agendaLayout">
 <div className="timeline"><b>{short(selected.date,true)} · 참가 {selected.roster.length}명</b>
 {selected.events.map(([time,title,detail],i)=><div key={i}><time>{time}</time><div><b>{title}</b><p>{detail}</p></div></div>)}
 {!selected.events.length&&<Empty>등록된 일정이 없습니다.</Empty>}</div>
 <div className="editor">
 {['am','pm'].map((slot,i)=><div className="slot" key={slot}><Tick v={session[slot]} set={v=>modify(slot,v)}>{i?'오후':'오전'} 일정</Tick>
 <Text type="time" aria-label={(i?'오후':'오전')+' 시각'} v={session[slot+'Time']||(i?'14:00':'09:00')} set={v=>{if(v)modify(slot+'Time',v)}}/>
 <Text aria-label={(i?'오후':'오전')+' 내용'} v={session[slot+'Name']||''} placeholder={r.type.includes('대회')?'경기 내용':'수영훈련 내용'} set={v=>modify(slot+'Name',v)}/></div>)}
 <F name="오늘의 훈련 장소"><Text v={session.site||''} placeholder={r.site||'기본 장소 사용'} set={v=>modify('site',v)}/></F>
 <div className="two"><F name="추가 일정 시각"><Text type="time" v={session.noteTime||'16:00'} set={v=>modify('noteTime',v)}/></F><F name="추가 일정"><Text v={session.note||''} placeholder="예) 단체 사진 촬영" set={v=>modify('note',v)}/></F></div>
 {c.night[d]?.arr.length>0&&<div className="two"><F name="저녁 활동 시각"><Text type="time" v={session.eveningTime||'20:00'} set={v=>modify('eveningTime',v)}/></F><F name="저녁 활동"><Text v={session.evening||''} placeholder="영상 분석 및 생활지도" set={v=>modify('evening',v)}/></F></div>}
 <div className="row"><Btn onClick={()=>edit(t=>{if(t.sessions)delete t.sessions[d]})}>훈련 기본값 복원</Btn><Btn disabled={d===c.n} onClick={()=>{edit(t=>{t.sessions??={};t.sessions[d+1]={...session}});select(d+1)}}>다음 날로 복사</Btn></div>
 </div></div>
 {selected.events.some(([time])=>(d===0&&time<r.leave)||(d===c.n&&time>r.back))&&<Tip warn>이동 시간 밖에 있는 일정이 있습니다. 시각을 확인하세요.</Tip>}
 </Panel>
 <Panel title="오늘의 식사·간식" action={<Btn onClick={()=>go(2,1)}>전체 식사 일정</Btn>}>
 <div className="four">{c.daily[d].entries.map((m,i)=><div className="mealEdit" key={i}><b>{(meals[i]||'간식')}</b>
 <Text type="time" aria-label={(meals[i]||'간식')+' 시각'} v={session['meal'+i]||['07:30','12:00','18:00','17:00'][i]} set={v=>modify('meal'+i,v)}/>
 <Sel aria-label={(meals[i]||'간식')+' 유형'} number v={m.kind} options={i===3?Array.from({length:11},(_,j)=>[j,j+'회']):mealTypes.map((n,j)=>[j,n]).filter(([j])=>!i||j!==4)} set={kind=>edit(t=>adjustMeal(t,d,i,{kind,rate:null}))}/>
 <button className="textLink" onClick={()=>open(<MealModal d={d} i={i}/>)}>{m.kind?m.list.length+'명 · '+won(m.total):'상세 설정'}</button></div>)}</div>
 </Panel><Tip>경비 계산에서 ‘실제 훈련일’, ‘훈련 횟수’, ‘개인 훈련일’, ‘개인 훈련 횟수’를 선택해야 일정이 반영됩니다. 고정 횟수로 입력한 항목은 유지합니다.</Tip>
 </>:<>
 <Panel title="학교 결재용 운영 계획서" sub="참가 명단, 학교·학년과 인솔자, 일정, 숙식, 경비를 현재 계획에서 가져옵니다." action={links('plan','계획서')}>
 <div className="two">{[['school','학교명'],['lead','담당자'],['title','계획서 제목'],['purpose','목적'],['policy','운영 방침'],['safety','안전 관리'],['expected','기대 효과'],['memo','특이 사항']].map(([k,title],i)=><F name={title} key={k} wide={i===2||k==='safety'}>{i<3?<Text v={form[k]} set={v=>update(k,v)}/>:<textarea rows={3} value={form[k]} onChange={e=>update(k,e.target.value)}/>}</F>)}</div>
 </Panel>
 <Panel title="지출 품의서" action={links('request','품의서')}>
 <F name="품의 제목"><Text v={form.request} set={v=>update('request',v)}/></F>
 <div className="two"><F name="관련 문서 (선택)"><Text v={form.reference} set={v=>update('reference',v)}/></F><F name="실제 붙임 목록"><Text v={form.attachments} set={v=>update('attachments',v)}/></F></div>
 <div className="summary">금{won(c.total)} <b>금{hangulMoney(c.total)}</b></div>
 <div className="row"><Btn disabled={c.invalid} onClick={()=>copy(plain(paper('budget'),false))}>산출 내역 복사</Btn><Btn disabled={c.invalid} onClick={()=>copy(plain(paper('fund'),false))}>재원별 배정 복사</Btn></div>
 {c.gap>0&&<Tip warn>미충당 {won(c.gap)} · 예산 확보 여부를 확인하세요.</Tip>}
 <Tip>초안을 복사하거나 문서 출력에서 엑셀·인쇄용 PDF로 저장할 수 있습니다. 전자결재 시스템에 자동 제출되지 않습니다.</Tip>
 </Panel>
 </>}
 </>
}
function Races(){
 const {p,r,c,edit,go,open}=useApp()
 const entries=r.entries||[],students=raceSummary(r,c)
 const fees=sum(c.events.filter(v=>v.cat===9),v=>v.value),ride=sum(c.events.filter(v=>v.cat===4),v=>v.value)
 return <>
 <Panel title="종목별 출전 등록" sub="개인전은 선수 한 명당, 계영은 4인 한 팀당, 경기장 이동은 차량 한 건당 단가입니다. 이미 입력한 참가비·차량비와 중복되지 않게 확인하세요.">
 <div className="toolbar"><div className="row">{['개인전','계영','경기장 이동'].map((k,i)=><Btn key={k} icon={Plus} kind={i?'light':'primary'} onClick={()=>open(<RaceEditor kind={k}/>)}>{k} 추가</Btn>)}</div><Btn onClick={()=>open(<FundModal/>)}>대회 지원금 추가</Btn></div>
 <div className="summary">참가비 {won(fees)} · 경기장 이동 {won(ride)}<b>합계 {won(fees+ride)}</b></div>
 {entries.length?<Table cards cols={['종목·이동','일정','구분','참가자','계산','금액','관리']}>{c.events.map(({event:e,value,desc,targets,issue})=><tr key={e.id}>
 <td><b>{e.title}</b><p>{e.venue}</p></td><td>{short(day(r.start,e.offset))} {e.time}</td><td>{e.kind}</td><td>{targets.map(x=>x.name).join(', ')}</td>
 <td className={issue?'red':''}>{issue||desc}</td><td>{won(value)}</td><td>
 <Icon i={Pencil} title="종목 수정" onClick={()=>open(<RaceEditor original={e} kind={e.kind}/>)}/>
 <Icon i={Trash2} title="종목 삭제" onClick={()=>open(<Confirm action={()=>edit(t=>{t.entries=t.entries.filter(z=>z.id!==e.id)})}>{e.title} 경비와 일정을 삭제합니다.</Confirm>)}/></td>
 </tr>)}</Table>:<Empty>첫 종목을 추가하면 참가비가 경비 계산과 개인별 내역에 반영됩니다.</Empty>}
 <div className="row"><Btn onClick={()=>go(4)}>재원별 배분</Btn><Btn disabled={!entries.length||c.invalid} onClick={()=>go(6,'race')}>참가 내역 출력</Btn><Btn disabled={!entries.length||c.invalid} onClick={()=>go(6,'racePeople')}>출전표 출력</Btn></div>
 </Panel>
 <Panel title="선수별 출전·체류" sub="출전일에 맞춰 합류·복귀일을 조정하면 숙박비와 식사 인원이 갱신됩니다. 이동일과 개별 식사 여부는 따로 확인하세요." action={<Btn onClick={()=>go(1)}>명단 관리</Btn>}>
 <Table cards cols={['선수','개인전','계영','출전일','참가 기간','관리']}>{students.map(({x,individual,relays,dates})=><tr key={x.id}><td>{x.name}</td><td>{individual}종목</td><td>{relays}팀</td><td>{dates.map(d=>short(day(r.start,d))).join(', ')||'—'}</td><td>{short(day(r.start,x.from))} ~ {short(day(r.start,x.to))}</td>
 <td><Btn onClick={()=>open(<PersonModal x={p.roster.find(y=>y.id===x.id)}/>)}>체류 수정</Btn></td></tr>)}</Table>
 </Panel>
 </>
}

function RaceEditor({kind,original}){
 const {r,c,edit,close}=useApp()
 const travel=kind==='경기장 이동',relay=kind==='계영'
 const [v,V]=useState(original||{id:id(),kind,title:'',offset:Math.max(0,days(r.start,r.trainStart)),time:travel?'08:00':'10:00',rate:0,ids:[],venue:r.site})
 const patch=o=>V({...v,...o})
 const roster=travel?c.who:c.kids
 const eligible=roster.filter(x=>x.from<=v.offset&&x.to>=v.offset&&(!travel||x.ride))
 const lost=v.ids.filter(k=>!eligible.some(x=>x.id===k))
 const valid=v.title.trim()&&v.time&&v.offset<=c.n&&!lost.length&&(relay?v.ids.length===4:v.ids.length>0)
 return <Modal title={kind+(original?' 수정':' 추가')} actions={<Btn kind="primary" disabled={!valid} onClick={()=>{
  edit(t=>{t.entries??=[];if(original)t.entries[t.entries.findIndex(z=>z.id===v.id)]=v;else t.entries.push(v)})
  close()
 }}>저장</Btn>}>
 <div className="two"><F name={travel?'이동 구간':'종목명 또는 팀명'} wide><Text v={v.title} placeholder={travel?'숙소 → 경기장':relay?'혼계영 200m A팀':'자유형 50m'} set={title=>patch({title})}/></F>
 <F name="예정일"><Sel number v={v.offset} options={c.daily.map(({date},d)=>[d,date])} set={offset=>patch({offset})}/></F>
 <F name="시각"><Text type="time" v={v.time} set={time=>patch({time})}/></F>
 <F name={travel?'차량 총액':relay?'팀 참가비':'개인 참가비'}><Num unit="원" v={v.rate} set={rate=>patch({rate})}/></F>
 <F name="경기장"><Text v={v.venue} set={venue=>patch({venue})}/></F></div>
 <div className="toolbar"><b>{travel?'탑승자':'출전 선수'} {v.ids.length}명{relay?' / 4명':''}</b><button className="textLink" onClick={()=>patch({ids:relay||v.ids.length?[]:eligible.map(x=>x.id)})}>{relay||v.ids.length?'선택 해제':'모두 선택'}</button></div>
 <div className="three">{roster.map(x=><Tick key={x.id} v={v.ids.includes(x.id)} disabled={!eligible.includes(x)&&!v.ids.includes(x.id)} set={on=>patch({ids:on?[...v.ids,x.id]:v.ids.filter(k=>k!==x.id)})}>{x.name} · {x.school}</Tick>)}</div>
 {(!eligible.length||lost.length>0||v.offset>c.n)&&<Tip warn>날짜와 참가 조건에 맞는 선수를 다시 선택하세요. {lost.length>0&&<button onClick={()=>patch({ids:v.ids.filter(k=>!lost.includes(k))})}>제외 대상 정리</button>}</Tip>}
 <div className="summary">예상 경비 <b>{won(v.rate*(travel||relay?1:v.ids.length))}</b></div>
 </Modal>
}
function Annual(){
 const {db,r,commit,go,copy,open}=useApp()
 const [month,M]=useState(3),[year,Y]=useState(()=>seasonOf(r.start)),[show,S]=useState(false)
 const a=useMemo(()=>season(db,year,month),[db,year,month])
 const years=Array.from(new Set([year-1,year,year+1,seasonOf(today(),month),...db.plans.flatMap(p=>p.phases.map(v=>seasonOf(v.start,month)))])).sort((x,y)=>y-x)
 const available=a.budget-a.forecast
 const printDisabled=a.pending||!a.used.length
 const link=(p,v)=>{commit((q,t,s)=>{s.id=p.id;s.plans.find(y=>y.id===p.id).selected=v.id},true);go(0)}
 const update=(p,r,on)=>commit((q,t,s)=>{s.plans.find(v=>v.id===p.id).phases.find(z=>z.id===r.id).inSeason=on})

 return <>
 <Panel title="연간 수영부 예산" sub="이 브라우저의 모든 계획을 차수 시작일 기준으로 집계합니다. 예시와 비교용 사본은 직접 선택해 포함할 수 있습니다." action={<Btn icon={Plus} onClick={()=>open(<NewPlan/>)}>행사 만들기</Btn>}>
 <div className="three">
 <F name="집계 연도"><Sel number v={year} set={Y} options={years.map(y=>[y,y+'년'])}/></F>
 <F name="시작 월"><Sel number v={month} set={M} options={Array.from({length:12},(_,i)=>[i+1,(i+1)+'월'])}/></F>
 <F name="연간 총예산 (0은 차수 확정액 합산)"><Num v={a.cap} max={99999999999} unit="원" set={n=>commit((p,r,d)=>{d.annual??={};d.annual[a.key]=n})}/></F>
 </div>
 <div className="yearBar"><div><span>{a.caption}</span><h2>{won(a.budget)}</h2></div><div><span>실제 지출률</span><h2>{a.budget?(a.spent/a.budget*100).toFixed(1)+'%':'—'}</h2></div><div className="progress"><div style={{width:Math.min(100,a.spent/Math.max(1,a.budget)*100)+'%'}}/></div></div>
 <div className="three">{[['예상 지출',a.total],['실제 지출',a.spent],['결제 예정',a.reserved],['지출 후 잔액',a.annualBalance],['예약 차감 후 잔액',a.available],['계획까지 반영한 여유액',available]].map(([name,v])=><div key={name} className="box metric"><span>{name}</span><h2 className={v<0?'red':''}>{won(v)}</h2></div>)}</div>
 <p>계획 반영 시 각 행사 예상액과 지출·예약 합계 중 큰 금액을 사용합니다. 연간 총예산은 한도이며 각 차수의 확정 재원으로 자동 배정되지 않습니다.</p>
 {a.pending&&<Tip warn>미확정 항목이 있는 차수를 확인하세요. 합계는 잠정액이며 출력을 보류합니다.</Tip>}
 {a.gap>0&&<Tip warn>차수별로 추가 확보가 필요한 금액은 총 {won(a.gap)}입니다. 재원별 용도 제한을 확인하세요.</Tip>}
 {a.cap>0&&a.assigned>a.cap&&<Tip warn>차수별 확정 재원이 연간 총예산을 {won(a.assigned-a.cap)} 초과합니다.</Tip>}
 </Panel>
 <Panel title="행사별 집계" sub="체크한 차수만 합산합니다. 동일한 지원금을 여러 행사에 각각 등록했는지 확인하세요." action={<Tag>{a.used.length}개 선택</Tag>}>
 <div className="toolbar"><Btn disabled={printDisabled} icon={FileSpreadsheet} onClick={()=>download(exportExcel(a.docs,false),year+'년_수영부_연간예산.xlsx')}>연간 엑셀</Btn><Btn disabled={printDisabled} onClick={()=>copy(a.docs.map(d=>plain(d,false)).join('\n\n'))}>연간 내역 복사</Btn><Btn disabled={printDisabled} onClick={()=>S(!show)}>{show?'미리보기 닫기':'인쇄 미리보기'}</Btn></div>
 {a.rows.length?<Table cards cols={['계획','포함','차수·일정','확정','예상','지출','예약','미충당']}>{a.rows.map(({p,r,c,flow,included})=><tr key={p.id+r.id}>
 <td><button className="textLink" onClick={()=>link(p,r)}>{p.name}</button>{p.demo&&<Tag>예시</Tag>}{c.invalid&&<Tag color="red">확인 필요</Tag>}</td>
 <td><input type="checkbox" aria-label={p.name+' '+r.label+' 집계'} checked={included} onChange={e=>update(p,r,e.target.checked)}/></td>
 <td>{r.label} · {r.type}<p>{r.start}</p></td><td>{fmt(c.budget)}</td><td>{fmt(c.total)}</td><td>{fmt(c.spent)}</td><td>{fmt(flow.upcoming)}</td><td className={c.gap?'red':''}>{fmt(c.gap)}</td></tr>)}</Table>:<Empty>선택한 기간에 시작하는 행사가 없습니다.</Empty>}
 </Panel>
 {show&&!printDisabled&&<div className="paper box landscape">
 <div className="toolbar"><Logo/><Btn className="noPrint" kind="primary" onClick={()=>window.print()}>연간 인쇄 · PDF</Btn></div>
 {a.docs.map(d=><React.Fragment key={d.name}><h2>{d.name}</h2><p>{d.caption} · 단위 원</p><Table cards compact cols={d.head}>{d.rows.map((v,i)=><tr key={i}>{v.map((x,j)=><td key={j}>{showValue(x)}</td>)}</tr>)}</Table><p>{d.notes}</p></React.Fragment>)}
 <style>{'@page {size: A4 landscape; margin: 14mm}'}</style></div>}
 <Panel title="항목별 계획과 실적"><Table cards cols={a.docs[1].head}>{a.docs[1].rows.map((v,i)=><tr key={i}>{v.map((x,j)=><td key={j}>{showValue(x)}</td>)}</tr>)}</Table></Panel>
 </>
}
const showValue=v=>typeof v==='number'?fmt(v):v
function importCopies(db,list){
 const existing=new Set(db.plans.flatMap(p=>p.phases.map(t=>t.id)))
 for(const p of list)for(const v of p.phases){
  v.inSeason=existing.has(v.id)?false:(v.inSeason??(!p.demo&&!p.scenario))
 }
 db.plans.push(...list)
 db.id=list[0].id
 db.annual={...list.annual,...db.annual}
}
if(location.protocol!=='file:'&&'serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{})
