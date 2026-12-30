export const id=()=>Math.random().toString(36).slice(2,12)
export const fmt=n=>Math.round(n||0).toLocaleString('ko-KR')
export const won=n=>fmt(n)+'원'
export const sum=(xs,f=x=>x)=>xs.reduce((a,x)=>a+f(x),0)
export const clamp=(x,min,max)=>Math.min(max,Math.max(min,x))
export const day=(d,n=0)=>new Date(Date.parse(d+'T12:00:00Z')+86400000*n).toISOString().slice(0,10)
export const today=()=>new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10)
export const days=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/86400000)
export const short=(d,y=false)=>(y?d.slice(0,4)+'. ':'')+Number(d.slice(5,7))+'. '+Number(d.slice(8,10))+'. ('+'일월화수목금토'[new Date(d+'T12:00:00Z').getUTCDay()]+')'
export const cats=['숙박비','식비','특식비','간식비','교통비','수영장 이용료','레인 대여료','보험료','의료비','대회 참가비','훈련용품비','인솔자 경비','예비비','기타']
export const colors=['#2265f5','#18bfd1','#ff8c55','#ffc043','#795ef0','#30bc91','#62a2fa','#9a84ef','#ff8098','#21aaab','#8baf40','#5a7398','#9baec8','#54627b']
export const modes=['실사용 기준','균등 분배','객실별 분배','학교별 분배','사용자 지정']
export const meals=['아침','점심','저녁']
export const mealTypes=['없음','일반식','특식','일반식 + 특식','조식 포함']
export function split(total,weights){
  const s=sum(weights)
  if(!s||!total)return weights.map(()=>0)
  const raw=weights.map(n=>total*(n/s)),a=raw.map(Math.floor)
  const order=raw.map((n,i)=>[i,n-a[i]]).sort((a,b)=>b[1]-a[1])
  const remainder=total-sum(a)
  for(let j=0;j<remainder;j++)a[order[j][0]]++
  return a
}
export function person(i,sex='남',role='학생',school='우리 학교'){
  return {id:id(),name:(role==='학생'?'학생':role)+' '+String(i).padStart(2,'0'),school,grade:'',sex,role}
}
export function participant(on=true){return {on,status:'확정',from:0,to:null,stay:true,food:true,ride:true,weight:1}}
export function roomType(){return {id:id(),name:'트윈룸',capacity:2,rate:70000,extra:0,beds:2,weekend:0,stock:0}}
export function item(cat=13,mode='총액',rate=0,units=1){
 return {id:id(),cat,name:cats[cat],mode,rate,units,count:1,target:'학생',only:[],locked:false}
}
export function fund(name='학교운동부 운영비',amount=0){
 return {id:id(),name,amount,state:'확정',cats:[],phase:'',spent:0}
}
export function phase(roster,date=today(),n=6,label='1차'){
 return {id:id(),label,start:date,end:day(date,n),leave:'14:00',back:'16:00',trainStart:day(date,n?1:0),trainEnd:day(date,n),
 site:'',hotel:'',restaurant:'',type:'전지훈련',people:Object.fromEntries(roster.map(x=>[x.id,participant()])),rooms:[roomType()],manual:{},strategy:'저렴',hotelBudget:0,
 menu:{},normal:10000,special:30000,snack:5000,snacks:2,breakfast:false,ride:0,lock:[],share:0,mode:0,schoolWeights:{},family:false,items:[item(7,'인원',15000),item(8,'인원',20000),item(12,'인원',20000)],expenses:[]}
}
export function initial(demo=true,name='동계 전지훈련',boys=6,girls=5){
 const roster=Array.from({length:boys+girls},(_,i)=>person(i+1,i<boys?'남':'여','학생',demo?'예시초':'우리 학교'))
 const first=phase(roster,demo?'2025-01-19':today())
 if(demo)Object.assign(first,{site:'예시 수영장',hotel:'예시 호텔',restaurant:'예시 식당',leave:'14:30'})
 const second={...structuredClone(first),id:id(),label:'2차',start:'2025-02-16',end:'2025-02-22',trainStart:'2025-02-17',trainEnd:'2025-02-22'}
 const phases=demo?[first,second]:[first]
 if(demo){
  for(let i=0;i<4;i++){
   const x=person(roster.length+1,i%2?'남':'여','학생','예시초')
   roster.push(x)
   for(const r of phases)r.people[x.id]=participant(false)
  }
  const local=phase(roster,'2025-01-13',47,'지역')
  Object.assign(local,{type:'관내훈련',site:'시립 수영장',trainStart:local.start,leave:'09:20',back:'18:00',snacks:0,items:[{...item(5,'인원',6000,2),name:'수영장 사용료 (2개월)'}]})
  for(const x of Object.values(local.people))x.stay=false
  for(let d=0;d<=47;d++){
   for(let i=0;i<3;i++)adjustMeal(local,d,i,{kind:0})
   if([0,14,21,30,42].includes(d))adjustMeal(local,d,3,{kind:1})
  }
  phases.push(local)
 }
 return {id:id(),demo,name,roster,phases,funds:demo?[{...fund('학교운동부 운영비',5000000),phase:first.id},{...fund('특별훈련비',5000000),state:'신청 중'}]:[fund()],selected:first.id}
}
export function active(p){return p.phases.find(x=>x.id===p.selected)||p.phases[0]}
export function addPerson(p,who,r=active(p)){
 p.roster.push(who)
 for(const t of p.phases)t.people[who.id]={...participant(t.id===r.id),stay:t.type!=='관내훈련'}
}
export function changeDates(r,start,end){
 const n=clamp(days(start,end),0,90)
 const a=clamp(days(r.start,r.trainStart),0,n),b=clamp(days(r.trainEnd,r.end),0,n-a)
 r.start=start;r.end=day(start,n);r.trainStart=day(start,a);r.trainEnd=day(start,n-b)
 for(const v of Object.values(r.people)){
  v.from=clamp(v.from,0,n);if(v.to!=null)v.to=clamp(v.to,v.from,n)
 }
 for(const d of Object.keys(r.menu))if(+d>n)delete r.menu[d]
 for(const d of Object.keys(r.sessions||{}))if(+d>n)delete r.sessions[d]
 for(const d of Object.keys(r.manual))if(+d>=n)delete r.manual[d]
}
export const group=x=>!x?'공실':(x.role==='학생'?'학생':'인솔')+' '+x.sex
export const staff=x=>x.role!=='학생'
export function members(p,r){
 const n=days(r.start,r.end)
 return p.roster.filter(x=>r.people[x.id]?.on&&r.people[x.id].status!=='불참').map(x=>({...x,...r.people[x.id],to:r.people[x.id].to??n}))
}
export function menuAt(r,d){
 const n=days(r.start,r.end)
 const present=i=>((d>0||r.leave<=['08:00','13:00','19:00'][i])&&(d<n||r.back>=['07:00','12:00','18:00'][i]))
 const training=sessionAt(r,d).count>0
 const row=r.menu[d]||{}
 return [0,1,2,3].map(i=>({kind:r.type==='관내훈련'?(i===3&&(r.weekly||!Object.keys(r.menu).length)&&training&&days(r.trainStart,day(r.start,d))%7===0?(r.weekly?r.snacks:1):0):i===3?(training?r.snacks:0):present(i)?(i===0&&r.breakfast&&d?4:1):0,rate:null,shop:'',skip:[],...row[i]}))
}
export function nightRate(t,date,n){
 return t.rate+([5,6].includes(new Date(date+'T12:00:00Z').getUTCDay())?t.weekend:0)+Math.max(0,n-t.beds)*t.extra
}
const typeGroup=(t,who)=>t.restrict?group(who)===t.restrict:true
// For each group, compare all feasible room mixes. Scarce inventory is shared between groups.
function assignNight(types,who,date,strategy){
 const groups=[...new Set(who.map(group))].map(g=>who.filter(x=>group(x)===g))
 if(!groups.length)return []
 const finite=types.some(t=>t.stock>0)
 const memo=new Map()
 let calls=0
 function minCost(k,left,stock){
  if(k>=groups.length)return {rank:0,rooms:[]}
  if(!left)return minCost(k+1,groups[k+1]?.length||0,stock)
  const key=k+'-'+left+(finite?'-'+stock.join('.'):'')
  if(memo.has(key))return memo.get(key)
  if(++calls>30000)return null
  const users=groups[k],start=users.length-left
  let best=null
  for(const [i,t] of types.entries()){
   if(!typeGroup(t,users[0])||!stock[i])continue
   let next=stock
   if(t.stock){next=stock.slice();next[i]--}
   const top=Math.min(left,t.capacity)
   for(let size=top;size>0;size--){
    if(size!==top&&strategy==='저렴'&&(!t.extra||top<=t.beds))break
    const rest=minCost(k,left-size,next)
    if(!rest)continue
    const price=nightRate(t,date,size)
    const penalty=strategy==='여유'?Math.max(0,size-2)*1000000+Math.max(0,size-t.beds)*150000:strategy==='선호'?i*10000000+Math.max(0,size-t.beds)*100000:0
    const rank=price+penalty+rest.rank+0.01
    if(!best||rank<best.rank)best={rank,rooms:[{type:t.id,ids:users.slice(start,start+size).map(x=>x.id)},...rest.rooms]}
   }
  }
  memo.set(key,best)
  return best
 }
 return minCost(0,groups[0].length,types.map(x=>x.stock||999))?.rooms||null
}
function verifyRooms(rows,who,types){
 const ids=rows.flatMap(b=>b.ids)
 if(ids.length!==who.length||!who.every(x=>ids.includes(x.id)))return false
 return rows.every(b=>{
  const t=types.find(t=>t.id===b.type), ps=who.filter(x=>b.ids.includes(x.id))
  return t&&b.ids.length<=t.capacity&&(!t.stock||rows.filter(a=>a.type===t.id).length<=t.stock)&&new Set(ps.map(group)).size<=1&&ps.every(x=>typeGroup(t,x))
 })
}
export function roomsFor(r,who,d,strategy=r.strategy,manual=true,cache=new Map()){
 const date=day(r.start,d),arr=who.filter(x=>x.from<=d&&x.to>d&&x.stay)
 let rows=manual&&r.manual[d],reset=false
 if(rows&&!verifyRooms(rows,arr,r.rooms)){rows=null;reset=true}
 const key=[strategy,[5,6].includes(new Date(date+'T12:00:00Z').getUTCDay()),...arr.map(x=>x.id)].join(',')
 if(!rows){
  if(!cache.has(key))cache.set(key,assignNight(r.rooms,arr,date,strategy))
  rows=cache.get(key)
 }
 const needed=sum([...new Set(arr.map(group))],g=>Math.ceil(arr.filter(x=>group(x)===g).length/Math.max(1,...r.rooms.map(t=>t.capacity))))
 const short=Math.max(1,needed-sum(r.rooms,t=>t.stock))
 let missing=0
 if(!rows){
  const fallback=key+'-estimate'
  if(!cache.has(fallback))cache.set(fallback,assignNight(r.rooms.map(t=>({...t,stock:0})),arr,date,'저렴'))
  rows=cache.get(fallback)
  if(!rows)return {date,arr,rows:[],missing:short,reset,total:0,unknown:true}
  const stock=new Map(r.rooms.map(t=>[t.id,t.stock||Infinity]))
  rows=rows.map(b=>{
   stock.set(b.type,stock.get(b.type)-1)
   const pending=stock.get(b.type)<0
   if(pending)missing++
   return {...b,pending}
  })
  missing=missing||short
 }
 rows=rows.map(b=>{
  const t=r.rooms.find(t=>t.id===b.type)
  return {...b,ids:[...b.ids],name:t.name,rate:b.price??nightRate(t,date,b.ids.length),g:group(arr.find(x=>b.ids.includes(x.id)))}
 })
 return {date,arr,rows,reset,missing,pendingCost:sum(rows.filter(x=>x.pending),x=>x.rate),total:sum(rows,b=>b.rate)}
}
const detail=(rate,unit,count,each='')=>won(rate)+' × '+fmt(count)+unit+each
export function cost(p,r){
 const who=members(p,r),kids=who.filter(x=>!staff(x)),adults=who.filter(staff)
 const n=days(r.start,r.end),warnings=[],lines=[],cache=new Map(),night=[],daily=[]
 const add=(cat,amount,targets,desc='',key='',weights=null)=>{
  if(amount>0)lines.push({cat,amount:Math.round(amount),targets,desc,key,weights})
 }
 let normal=0,special=0,snack=0,roomCount=0
 for(let d=0;d<=n;d++){
  if(d<n){
   const b=roomsFor(r,who,d,r.strategy,true,cache);night.push(b);roomCount+=b.rows.length
   if(b.missing)warnings.push(short(b.date)+(b.unknown?' 객실 조건 확인 필요 · 숙박비 미산정':' 추천안 중 '+b.missing+'실 추가 확보 필요 · 예상 '+won(b.pendingCost)))
   if(b.reset)warnings.push(short(b.date)+' 변경된 참가자 또는 정원에 맞춰 자동 배정했습니다. 수동 배정을 다시 확인하세요.')
   for(const rm of b.rows){
    const targets=b.arr.filter(x=>rm.ids.includes(x.id))
    add(0,rm.rate,targets,short(b.date)+' '+rm.name+' 1실','room')
   }
  }
  const date=day(r.start,d)
  const users=who.filter(x=>x.from<=d&&x.to>=d&&x.food)
  const entries=menuAt(r,d).map((m,i)=>{
   const list=users.filter(x=>!m.skip.includes(x.id))
   const u=list.length,price=m.rate??(i===3?r.snack:m.kind===2?r.special:r.normal)
   let total=0
   if(i===3){
    total=price*u*m.kind;snack+=u*m.kind
    add(3,total,list,short(date)+' '+detail(price,'명',u,' × '+m.kind+'회'),'snack')
   }else{
    if(m.kind===4){
     const guests=list.filter(x=>!x.stay||x.from===d||d===0)
     normal+=guests.length;total+=guests.length*r.normal
     add(1,guests.length*r.normal,guests,short(date)+' 비투숙 조식 '+detail(r.normal,'명',guests.length),'normal')
    }
    if(m.kind===1||m.kind===3){normal+=u;total+=price*u;add(1,price*u,list,short(date)+' '+meals[i]+' '+detail(price,'명',u),'normal')}
    if(m.kind===2||m.kind===3){const s=m.kind===3?r.special:price;special+=u;total+=s*u;add(2,s*u,list,short(date)+' '+meals[i]+' '+detail(s,'명',u),'special')}
   }
   return {...m,list,users,total,price,paidBreakfast:i===0&&m.kind===4?list.filter(x=>!x.stay||x.from===d||!d).length:0}
  })
  daily.push({date,entries,total:sum(entries,e=>e.total)})
 }
 const riders=who.filter(x=>x.ride)
 add(4,rideCost(r),riders,won(r.ride)+' × 1식','ride')
 const extras=[]
 const sessions=daily.map((_,d)=>sessionAt(r,d).count)
 const events=(r.entries||[]).map(e=>raceLine(e,who,n))
 for(const row of events){
  if(row.issue){warnings.push(row.event.title+' · '+row.issue);continue}
  const {event:e,targets,value,desc,cat}=row
  add(cat,value,targets,e.title+' · '+desc,e.id)
  extras.push({...e,name:e.title,cat,value,desc,kind:e.kind})
 }
 const before=r.items.filter(a=>a.mode!=='비율')
 for(const a of [...before,...r.items.filter(a=>a.mode==='비율')]){
  if(a.only?.some(k=>!p.roster.some(x=>x.id===k))){
   extras.push({...a,desc:'대상 재지정 필요',value:0})
   warnings.push(a.name+' 경비의 기존 대상이 없어 금액을 보류했습니다. 경비 수정에서 대상을 다시 지정하세요.')
   continue
  }
  const targets=who.filter(x=>(a.target==='전체'||(a.target==='학생'?!staff(x):staff(x)))&&(a.only.length===0||a.only.includes(x.id))&&(a.cat!==4||x.ride))
  const personal={'개인 참가일':'인일','개인 훈련일':'인일','실제 숙박일':'인박','개인 훈련 횟수':'인회'}
  if(personal[a.mode]){
   const quantity=x=>a.mode==='실제 숙박일'?(x.stay?x.to-x.from:0):a.mode==='개인 참가일'?x.to-x.from+1:
    sum(sessions.slice(x.from,x.to+1),v=>a.mode==='개인 훈련일'?Number(v>0):v)
   const count=sum(targets,quantity),desc=detail(a.rate,personal[a.mode],count,a.units===1?'':' × '+a.units)
   for(const x of targets)add(a.cat,a.rate*quantity(x)*a.units,[x],a.name+' · '+x.name+' '+detail(a.rate,personal[a.mode],quantity(x),' × '+a.units),a.id)
   extras.push({...a,value:a.rate*count*a.units,desc});continue
  }
  const names={'실제 훈련일':'일','훈련 횟수':'회','인원':'명','객실':'실·박','횟수':'회','총액':'건','일수':'일','비율':'%'}
  const count=({'인원':targets.length,'객실':roomCount,'횟수':a.count,'일수':n+1,'실제 훈련일':sessions.filter(Boolean).length,'훈련 횟수':sum(sessions),'총액':1})[a.mode]??0
  const units=a.mode==='총액'?1:a.units
  const value=a.mode==='비율'?Math.round(sum(lines.filter(l=>l.cat!==12),l=>l.amount)*a.rate/100):a.rate*count*units
  const desc=a.mode==='비율'?'예비비 제외 금액 × '+a.rate+'%':detail(a.rate,names[a.mode],count,units===1?'':' × '+units)
  add(a.cat,value,targets,desc,a.id)
  extras.push({...a,value,desc})
 }
 const by=cats.map((_,i)=>sum(lines.filter(l=>l.cat===i),l=>l.amount))
 const total=sum(by),spentBy=cats.map((_,i)=>sum(r.expenses.filter(e=>e.cat===i),e=>e.amount))
 const spent=sum(spentBy)
 if(!kids.length)warnings.push('참가 학생이 없습니다. 인원이나 참가 상태를 확인하세요.')
 if(r.ridePayer===payers[4]&&r.rideSupport>r.ride)warnings.push('타 학교 분담액이 차량 견적을 넘습니다. 금액을 확인하세요.')
 if(!by[4]&&r.type!=='관내훈련'&&!r.noRide&&!outsideRide(r))warnings.push('교통비가 미산정 상태입니다. 차량 견적 또는 별도 부담 여부를 확인하세요.')
 if(who.some(x=>x.status==='예정'))warnings.push('참가 예정 인원도 계산에 포함했습니다.')
 if(r.hotelBudget&&by[0]>r.hotelBudget)warnings.push('숙박 예산을 '+won(by[0]-r.hotelBudget)+' 초과했습니다.')
 if(r.expenses.some(e=>!p.funds.some(f=>f.id===e.source&&f.state==='확정'&&(!f.phase||f.phase===r.id)&&(!f.cats.length||f.cats.includes(e.cat)))))warnings.push('지출에 연결된 재원이나 사용 범위를 다시 확인하세요.')
 return {who,kids,adults,n,night,daily,events,eventIssue:events.some(x=>x.issue),normal,special,snack,roomCount,lines,by,total,spentBy,spent,warnings,extras,unresolved:extras.some(x=>x.desc==='대상 재지정 필요'),invalid:events.some(x=>x.issue)||night.some(x=>x.missing)||extras.some(x=>x.desc==='대상 재지정 필요')}
}

// Maximum flow keeps a restricted grant usable even when other sources overlap.
export function allocate(sources,by){
 const N=sources.length+by.length+2,last=N-1
 const cap=Array.from({length:N},()=>Array(N).fill(0))
 const node=j=>1+sources.length+j
 sources.forEach((s,i)=>{
  cap[0][i+1]=s.available
  by.forEach((v,j)=>{if(!s.cats.length||s.cats.includes(j))cap[i+1][node(j)]=v})
 })
 by.forEach((v,j)=>cap[node(j)][last]=v)
 while(true){
  const prev=Array(N).fill(-1),q=[0];prev[0]=0
  for(let i=0;i<q.length&&prev[last]<0;i++){
   const u=q[i]
   for(let v=1;v<N;v++)if(prev[v]<0&&cap[u][v]>0){prev[v]=u;q.push(v)}
  }
  if(prev[last]<0)break
  let d=Infinity
  for(let v=last;v;v=prev[v])d=Math.min(d,cap[prev[v]][v])
  for(let v=last;v;v=prev[v]){cap[prev[v]][v]-=d;cap[v][prev[v]]+=d}
 }
 const given=by.map((v,j)=>v-cap[node(j)][last])
 const payable=sum(given),budget=sum(sources,s=>s.available)
 const sourceRows=sources.map((s,i)=>({...s,used:s.available-cap[0][i+1],amounts:by.map((_,j)=>cap[node(j)][i+1])}))
 return {budget,given,payable,unused:budget-payable,gap:sum(by)-payable,sourceRows}
}
export function sourcesFor(p,r){
 const i=p.phases.indexOf(r)>=0?p.phases.indexOf(r):p.phases.findIndex(t=>t.id===r.id)
 const weights=p.phases.map(t=>t.share||0)
 if(!sum(weights))weights.fill(1)
 return p.funds.filter(f=>f.state==='확정'&&(!f.phase||f.phase===r.id)).map(f=>({...f,available:f.phase?f.amount:split(f.amount,weights)[i]})).sort((a,b)=>(a.cats.length||100)-(b.cats.length||100))
}
export function distribute(c,r,a){
 const {who,kids}=c
 const all=[...who.map(x=>({...x,costs:cats.map(()=>0),aid:0})),{id:'unassigned',name:'미배분 공통 경비',role:'공통',school:'공통',costs:cats.map(()=>0),aid:0}]
 const map=new Map(all.map(x=>[x.id,x]))
 const out=all.at(-1)
 const pooled=new Map()
 // In usage, school and custom modes the students' rooms are a shared
 // nightly expense. A staff or unoccupied room is never part of that pool.
 const billLines=r.mode===2?c.lines:c.lines.filter(l=>l.key!=='room'||!l.targets.length||staff(l.targets[0]))
 if(r.mode!==2)for(const night of c.night){
  const targets=night.arr.filter(x=>!staff(x))
  if(!targets.length)continue
  const amount=sum(night.rows.filter(b=>b.g.startsWith('학생')),b=>b.rate)
  if(amount)billLines.push({cat:0,amount,targets,key:'shared'})
 }
 for(const l of billLines){
  let targets=l.targets
  if(!targets.length){out.costs[l.cat]+=l.amount;continue}
  const adults=targets.filter(staff),students=targets.filter(x=>!staff(x))
  const [childPart,adultPart]=split(l.amount,[students.length,adults.length])
  const credit=(list,amount,w=list.map(()=>1))=>{
   if(!amount)return
   if(!sum(w)){out.costs[l.cat]+=amount;return}
   const key=l.cat+'|'+list.map(x=>x.id).join(',')+'|'+w.join(',')
   if(!pooled.has(key))pooled.set(key,{list,cat:l.cat,amount:0,w})
   pooled.get(key).amount+=amount
  }
  credit(adults,adultPart)
  if(!childPart)continue
  if(r.mode===1)credit(kids,childPart)
  else if(r.mode===3){
   const schools=[...new Set(students.map(x=>x.school))]
   const groups=schools.map(s=>students.filter(x=>x.school===s))
   const weights=schools.map((s,i)=>Object.hasOwn(r.schoolWeights,s)?r.schoolWeights[s]:groups[i].length)
   if(!sum(weights))out.costs[l.cat]+=childPart
   else split(childPart,weights).forEach((n,i)=>credit(groups[i],n))
  }else if(r.mode===4)credit(students,childPart,students.map(x=>x.weight))
  else credit(students,childPart)
 }
 for(const {list,cat,amount,w} of pooled.values()){
  const portions=split(amount,w)
  list.forEach((x,i)=>map.get(x.id).costs[cat]+=portions[i])
 }
 // Rotate the remainder between categories when the cost is divided equally.
 if(r.mode===1&&kids.length){
  let offset=0
  cats.forEach((_,j)=>{
   const k=all.filter(x=>!staff(x)),v=sum(k,x=>x.costs[j])
   const slots=split(v,k.map(()=>1))
   k.forEach((x,i)=>x.costs[j]=slots[(i-offset+k.length)%k.length])
   offset=(offset+v%k.length)%k.length
  })
 }
 a.given.forEach((v,j)=>{
  const share=split(v,all.map(x=>x.costs[j]))
  all.forEach((x,i)=>x.aid+=share[i])
 })
 return all.map(x=>{
  const total=sum(x.costs)
  return {...x,total,due:total-x.aid,family:!staff(x)&&r.family?total-x.aid:0}
 }).filter(x=>x!==out&&(x.id!==out.id||x.total))
}
export function calculate(p,r=active(p)){
 const c=cost(p,r),a=allocate(sourcesFor(p,r),c.by),people=distribute(c,r,a)
 const fares=people.filter(x=>x.ride&&!staff(x))
 if(r.ridePayer==='학부모 개별 부담')split(r.ride,fares.map(()=>1)).forEach((v,i)=>{fares[i].direct=v;if(r.family)fares[i].family+=v})
 const students=people.filter(x=>!staff(x)),avg=students.length?Math.round(sum(students,x=>x.total)/students.length):0
 const warnings=[...c.warnings]
 if(r.ridePayer==='학부모 개별 부담'&&r.ride&&!fares.length)warnings.push('교통을 이용하는 학생이 없어 별도 교통비를 배분할 수 없습니다.')
 if(people.some(x=>x.id==='unassigned'))warnings.push('대상자가 없는 경비는 공통 경비로 분리했습니다.')
 if(a.unused&&a.gap)warnings.push('사용 항목 제한으로 '+won(a.unused)+'을 배정하지 못했습니다.')
 for(const f of a.sourceRows)if(sum(r.expenses.filter(x=>x.source===f.id),x=>x.amount)>f.available)warnings.push(f.name+' 실제 지출이 배정액을 초과했습니다.')
 return {...c,...a,people,students,avg,warnings,balance:a.budget-c.spent}
}
export function changeGuests(p,r,b,g){
 for(const [sex,count] of [['남',b],['여',g]]){
  const arr=members(p,r).filter(x=>!staff(x)&&x.sex===sex)
  if(count<arr.length)for(const x of arr.slice(count))r.people[x.id].on=false
  if(count>arr.length){
   let need=count-arr.length
   for(const x of p.roster){
    if(!need)break
    if(!staff(x)&&x.sex===sex&&!r.people[x.id].on&&r.people[x.id].status!=='불참'){
     r.people[x.id].on=true;need--
    }
   }
   for(let i=0;i<need;i++)addPerson(p,person(p.roster.length+1,sex,'학생',arr[0]?.school||p.roster.find(x=>!staff(x))?.school),r)
  }
 }
}
export function compareGuests(p,b,g){
 const v=structuredClone(p);changeGuests(v,active(v),b,g);return calculate(v)
}
export function adjustMeal(r,d,i,patch){
 r.menu[d]??={};r.menu[d][i]={...r.menu[d][i],...patch}
}
export function propose(p,r,c,opts){
 const src=sourcesFor(p,r)
 const sim=v=>{const x=cost(p,v);return {...x,...allocate(src,x.by)}}
 const action=(name,change)=>{
  const v=structuredClone(r);change(v);const x=sim(v)
  return {name,v,x,save:c.total-x.total}
 }
 const recs=[]
 if(!r.lock.includes('room')&&r.rooms.length>1)recs.push(action('이용 가능한 최저가 객실로 조합',v=>{v.strategy='저렴'}))
 if(opts.negotiate&&!r.lock.includes('room')&&opts.cut>0&&r.rooms.every(t=>t.rate>opts.cut))recs.push(action('객실 1박당 '+won(opts.cut)+' 인하 가정',v=>v.rooms.forEach(t=>t.rate-=opts.cut)))
 const special=c.daily.flatMap(({entries},d)=>entries.slice(0,3).map((m,i)=>({m,d,i}))).filter(({m})=>m.kind===2||m.kind===3)
 const snack=c.daily.flatMap(({entries},d)=>entries[3].kind>opts.minSnack?[d]:[])
 const downgrade=(v,where)=>adjustMeal(v,where.d,where.i,{kind:1,rate:where.m.kind===3?where.m.rate:null})
 if(!r.lock.includes('special')&&special.length>opts.minSpecial)recs.push(action('특식 1회를 일반식으로 변경',v=>downgrade(v,special.at(-1))))
 if(!r.lock.includes('snack')&&snack.length)recs.push(action('간식 1회 줄이기',v=>{const d=snack.at(-1);adjustMeal(v,d,3,{kind:menuAt(v,d)[3].kind-1})}))
 const plans=['절약형','균형형','선수지원형'].map((name,k)=>{
  const v=structuredClone(r)
  const changes=[]
  if(!r.lock.includes('room')){
   v.strategy=k===2?'여유':'저렴'
   if(sim(v).gap>sim({...v,strategy:'저렴'}).gap)v.strategy='저렴'
   if(v.strategy!==r.strategy)changes.push(v.strategy==='여유'?'객실 여유 우선':'최저가 객실')
  }
  const possible=()=>k===0||sim(v).gap>0
  const snacksToCut=()=>{
   if(r.lock.includes('snack'))return
   let count=0
   for(const d of snack.slice().reverse()){
    const m=menuAt(v,d)[3]
    if(!possible())break
    let num=m.kind
    while(num>opts.minSnack&&possible()){adjustMeal(v,d,3,{kind:--num});count++}
   }
   if(count)changes.push('간식 '+count+'회 감소')
  }
  // Negotiated rates stay within the explicitly displayed ranges. They are
  // hypothetical until the user confirms the quotes.
  let quote=false
  const baseRates=v.rooms.map(t=>t.rate)
  const reduceRates=(room,food,progressive)=>{
   const cut=room&&!r.lock.includes('room')?Math.min(opts.cut||0,Math.max(0,Math.min(...baseRates)-1000)):0
   const meal=food&&!r.lock.includes('normal')?Math.min(opts.foodCut||0,Math.max(0,r.normal-1000)):0
   if((!cut&&!meal)||!possible())return
   const setRate=f=>{
    if(cut)v.rooms.forEach((t,i)=>{t.rate=baseRates[i]-Math.round(cut*f)})
    if(meal)v.normal=r.normal-Math.round(meal*f)
   }
   const old=sim(v)
   let fraction=1
   if(progressive){
    let lo=0,hi=100
    while(lo+1<hi){const mid=Math.floor((lo+hi)/2);setRate(mid/100);if(sim(v).gap)lo=mid;else hi=mid}
    fraction=hi/100
   }
   setRate(fraction)
   const after=sim(v)
   if(after.total>=old.total||after.invalid){setRate(0);return}
   if(cut&&after.by[0]<old.by[0]){changes.push('객실당 '+won(baseRates[0]-v.rooms[0].rate)+' 인하');quote=true}
   else if(cut)v.rooms.forEach((t,i)=>{t.rate=baseRates[i]})
   if(meal&&after.by[1]<old.by[1]){changes.push('일반식 '+won(v.normal)+' 가정');quote=true}
   else if(meal)v.normal=r.normal
  }
  if(opts.negotiate)reduceRates(true,k!==2,k!==0)
  if(k===2)snacksToCut()
  if(!r.lock.includes('special')){
   let count=0
   for(let i=special.length-1;i>=opts.minSpecial&&possible();i--){
    if(special[i].m.kind===2&&special[i].m.price<=v.normal)continue
    downgrade(v,special[i]);count++
   }
   if(count)changes.push('특식 '+count+'회 → 일반식')
  }
  if(k!==2)snacksToCut()
  if(k===2&&opts.negotiate)reduceRates(false,true,true)
  if(k===2&&!r.lock.includes('special')&&r.special>r.normal){
   let num=0
   for(let d=0;d<=c.n&&num<opts.extra;d++){
    const m=menuAt(v,d)[2]
    if(m.kind!==1||m.rate!=null||!c.daily[d].entries[2].list.length)continue
    const test=structuredClone(v);adjustMeal(test,d,2,{kind:2})
    if(!sim(test).gap){adjustMeal(v,d,2,{kind:2});num++}
   }
   if(num)changes.push('저녁 특식 '+num+'회 추가')
  }
  return {name,v,x:sim(v),changes,quote}
 })
 return {plans,recs:recs.filter(x=>x.save>0&&!x.x.invalid)}
}
export function reverse(p,r,c){
 const src=sourcesFor(p,r)
 const ok=v=>{const t=cost(p,v);return !t.invalid&&!allocate(src,t.by).gap}
 function limit(tweak){
  let lo=0,hi=100000001,v=structuredClone(r)
  tweak(v,0);if(!ok(v))return null
  while(lo+1<hi){const m=Math.floor((lo+hi)/2);tweak(v,m);if(ok(v))lo=m;else hi=m}
  return lo
 }
 const hotel=c.roomCount&&r.rooms.length&&c.night.some((_,i)=>!r.manual[i])?limit((v,x)=>v.rooms.forEach(t=>t.rate=x)):undefined
 const food=c.normal&&c.daily.some(x=>x.entries.slice(0,3).some(m=>[1,3].includes(m.kind)&&m.rate===null))?limit((v,x)=>v.normal=x):undefined
 let nights=null
 for(let i=30;i>=0;i--){
  const v=structuredClone(r)
  changeDates(v,v.start,day(v.start,i))
  if(ok(v)){nights=i;break}
 }
 let count=0
 const u=structuredClone(r)
 if(r.special>r.normal)for(let d=0;d<=c.n;d++){
  for(let i=2;i>=0;i--){
   const m=menuAt(u,d)[i]
   if(m.kind!==1||m.rate!=null||!c.daily[d].entries[i].list.length)continue
   adjustMeal(u,d,i,{kind:2})
   if(ok(u))count++
   else adjustMeal(u,d,i,{kind:1})
  }
 }
 return {hotel,food,nights,count}
}
export function setEventDefaults(r){
 const local=r.type==='관내훈련',single=r.start===r.end
 r.menu={};r.manual={};r.sessions={};r.breakfast=false
 r.leave=local||single?'08:30':'14:00';r.back=local||single?'17:00':'16:00'
 r.trainStart=day(r.start,local||single?0:1);r.trainEnd=r.end
 r.weekly=local;r.snacks=local?1:2
 for(const v of Object.values(r.people))v.stay=!local
}
export const identity=x=>[x.name,x.school,x.grade,x.sex,x.role].map(s=>String(s||'').trim().replaceAll(' ','')).join('|')
export function mergeRoster(p,r,rows,replace){
 const old=p.roster.slice(),used=new Set()
 if(replace)p.roster=[]
 for(const x of rows){
  const match=replace&&old.find(y=>identity(x)===identity(y)&&!used.has(y.id))
  if(match){
   used.add(match.id);p.roster.push({...x,id:match.id})
  }else addPerson(p,x,r)
 }
 if(replace)for(const phase of p.phases)for(const x of old)if(!used.has(x.id))delete phase.people[x.id]
}
export function sessionAt(r,d){
 const date=day(r.start,d),training=date>=r.trainStart&&date<=r.trainEnd
 const v={am:training&&(d>0||r.leave<='09:00')&&(date!==r.end||r.back>='09:00'),pm:training&&(d>0||r.leave<='14:00')&&(date!==r.end||r.back>='14:00'),...r.sessions?.[d]}
 return {...v,count:Number(v.am)+Number(v.pm)}
}
export const payers=['학교운동부 예산','교육지원청 직접 지원','학부모 개별 부담','학교 차량 이용','타 학교 공동 부담','교통비 미발생']
export const outsideRide=r=>[1,2,3,5].includes(payers.indexOf(r.ridePayer))
export function rideCost(r){
 return outsideRide(r)?0:r.ridePayer===payers[4]?Math.max(0,r.ride-(r.rideSupport||0)):r.ride
}
export function cashflow(r,c,now=today()){
 const sources=c.sourceRows.map(f=>{
  const spent=sum(r.expenses.filter(e=>e.source===f.id),e=>e.amount)
  const reserved=sum((r.reservations||[]).filter(e=>e.source===f.id),e=>e.amount)
  return {...f,spent,reserved,remaining:f.available-spent-reserved}
 })
 const unrestricted=sum(sources.filter(f=>!f.cats.length),f=>f.remaining)
 const restricted=sum(sources.filter(f=>f.cats.length),f=>f.remaining)
 const upcoming=sum(r.reservations||[],e=>e.amount)
 const left=clamp(days(now,r.end)+1,0,c.n+1)
 return {sources,unrestricted,restricted,upcoming,left,daily:left?Math.max(0,Math.floor(Math.min(unrestricted,c.balance-upcoming)/left)):0}
}
export function priceReview(c){
 return cats.flatMap((title,j)=>{
  const total=c.by[j],actual=c.spentBy[j]
  if(!total&&!actual)return []
  const units=[c.roomCount,c.normal,c.special,c.snack,1][j]||0
  return [{title,total,actual,delta:total-actual,unit:['실·박','식','식','회','건'][j],units,rate:units&&actual?Math.round(actual/units):0}]
 })
}
export function raceLine(event,who,n){
 const e=event,transport=e.kind==='경기장 이동',individual=e.kind==='개인전',relay=e.kind==='계영'
 const ids=new Set(e.ids)
 const targets=who.filter(x=>ids.has(x.id)&&x.from<=e.offset&&x.to>=e.offset&&(transport?x.ride:!staff(x)))
 const count=individual?targets.length:1
 const issue=e.offset>n?'경기일 확인':!targets.length||targets.length!==ids.size?'참가 상태·참가 기간·교통 이용 확인':relay&&targets.length!==4?'계영 선수 4명 선택':''
 return {event:e,cat:transport?4:9,targets,issue,value:issue?0:e.rate*count,desc:won(e.rate)+' × '+(individual?count+'명':relay?'1팀':'1건')}
}
export function raceSummary(r,c){
 return c.kids.map(x=>{
  const rows=c.events.filter(y=>!y.issue&&y.targets.some(t=>t.id===x.id)&&y.cat===9)
  const dates=[...new Set(rows.map(y=>y.event.offset))].sort((a,b)=>a-b)
  const individual=rows.filter(y=>y.event.kind==='개인전').length
  return {x,rows,dates,individual,relays:rows.length-individual}
 })
}
