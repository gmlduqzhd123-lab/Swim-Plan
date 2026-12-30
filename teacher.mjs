import {cats,won,sum,short,days,day,sessionAt,meals,mealTypes,rideCost} from './engine.mjs'

export function hangulMoney(n){
 if(!Number.isSafeInteger(n)||n<0)throw new RangeError('원 단위의 금액을 입력하세요.')
 if(!n)return '영원정'
 const digits='영일이삼사오육칠팔구',small=['','십','백','천'],large=['','만','억','조','경']
 let text=''
 for(let k=0;n;k++,n=Math.floor(n/10000)){
  let block=''
  for(let j=3;j>=0;j--){
   const a=Math.floor(n/10**j)%10
   if(a)block+=digits[a]+small[j]
  }
  if(block)text=block+large[k]+text
 }
 return text+'원정'
}
export function agenda(r,c){
 return c.daily.map((row,d)=>{
  const s=sessionAt(r,d),events=[]
  const push=(at,title,info='')=>events.push([at,title,info])
  const first=d===0,last=d===c.n
  if(first)push(r.leave,'출발',r.site||'장소 확인')
  if(last)push(r.back,'복귀')
  const times=['07:30','12:00','18:00','17:00']
  row.entries.forEach((m,i)=>{
   if(!m.kind||!m.list.length)return
   const time=s['meal'+i]||times[i]
   const at=first&&time<r.leave?r.leave:last&&time>r.back?r.back:time
   push(at,(meals[i]||'간식')+' · '+(i===3?m.kind+'회':mealTypes[m.kind]),m.list.length+'명 · '+(m.shop||r.restaurant||'장소 확인'))
  })
  const roster=c.who.filter(x=>x.from<=d&&x.to>=d)
  for(const part of ['am','pm']){
   if(!s[part])continue
   const label=part==='am'?'오전':'오후'
   push(s[part+'Time']||(part==='am'?'09:00':'14:00'),s[part+'Name']||label+(r.type.includes('대회')?' 경기':' 수영훈련'),s.site||r.site||'장소 확인')
  }
  if(!last&&c.night[d]?.arr.length)push(s.eveningTime||'20:00',s.evening||'영상 분석 및 생활지도',r.hotel||'숙소 확인')
  if(s.note)push(s.noteTime||'16:00',s.note)
  for(const e of r.entries||[])if(e.offset===d&&e.title&&e.ids.some(k=>roster.some(x=>x.id===k)))push(e.time||'10:00',e.title,e.kind+' · '+(e.venue||r.site||'경기장 확인'))
  events.sort((a,b)=>a[0].localeCompare(b[0]))
  return {date:row.date,d,events,count:s.count,roster}
 })
}
export const docDefaults=(p,r)=>({
 school:p.roster[0]?.school||'',title:p.name+' '+r.label+' 운영 계획',purpose:r.type.includes('대회')?'대회 참가를 통해 훈련 성과를 점검하고 개인별 경기 운영 능력을 기른다.':'개인별 영법과 출발·회전 동작을 점검하고 기초 체력과 경기력을 높인다.',
 policy:'학생별 참가 기간과 훈련 수준을 고려해 일정을 운영하고 매일 훈련 내용을 기록한다.',
 safety:'출발 전 보호자 연락망과 비상 연락 체계를 확인한다. 인솔자는 이동·입수·퇴수 시 인원을 확인하고 매일 학생의 상태와 시설 이용 조건을 점검한다.',
 expected:'훈련 기록과 경기 영상을 바탕으로 학생별 다음 훈련 목표를 정한다.',
 reference:'',request:p.name+' '+r.label+' 경비 지출 품의',attachments:'경비 산출 내역서 1부',lead:'',memo:''
})
export function teacherDocs(p,r,c,budget){
 const form={...docDefaults(p,r),...r.draft}
 const calendar=agenda(r,c)
 const schedule=calendar.flatMap(({date,events})=>events.length?events.map(([time,title,note])=>[date,time,title,note]):[[date,'—','휴식','']])
 const staff=c.adults.map(x=>x.name+'('+x.role+')').join(', ')||'인솔자 미등록'
 const dates=r.start+' '+r.leave+' ~ '+r.end+' '+r.back
 const unit='금'+won(c.total)+'(금'+hangulMoney(c.total)+')'
 const names=c.kids.map(x=>[x.name,x.school,x.grade?x.grade+'학년':'',x.sex].filter(Boolean).join(' · '))
 const list=[['학교',form.school||'학교명 입력'],['목적',form.purpose],['운영 방침',form.policy],['기간',dates],['실제 운영 기간',r.trainStart+' ~ '+r.trainEnd],['장소',r.site||'미정'],['참가 규모','학생 '+c.kids.length+'명 · 인솔 '+c.adults.length+'명'],['인솔자',staff],['담당',form.lead||'확인 필요'],
 ...names.map((v,i)=>['학생 '+(i+1),v]),
 ...calendar.map(v=>[short(v.date),v.events.map(x=>x.slice(0,2).join(' ')).join(' / ')||'휴식']),
 ['숙박',c.roomCount?(r.hotel||'숙소 미정')+' · '+c.roomCount+'실·박 · '+won(sum(c.night,b=>b.total)):'통학 또는 당일 일정'],
 ['식사',(r.restaurant||'식당 미정')+' · 일반식 '+c.normal+'인분 · 특식 '+c.special+'인분 · 간식 '+c.snack+'인분'],
 ['교통',(r.ridePayer||'학교운동부 예산')+' · 기본 차량비 중 학교 부담 '+won(rideCost(r))],
 ...budget.slice(0,-1).map(([name,desc,value])=>[name,desc+' = '+won(value)]),['총 소요액',unit],
 ...c.sourceRows.map(x=>['재원',x.name+' · '+won(x.used)]),['추가 확보 필요액',won(c.gap)],['안전 관리',form.safety],['기대 효과',form.expected]]
 if(form.memo)list.push(['특이 사항',form.memo])
 const approval=[['제목',form.request],...(form.reference?[['관련',form.reference]]:[]),['본문',p.name+' '+r.label+' 운영에 필요한 경비를 다음과 같이 지출하고자 합니다.'],['가. 기간',dates],['나. 장소',r.site||'확인 필요'],['다. 대상','학생 '+c.kids.length+'명 및 인솔자 '+c.adults.length+'명'],['라. 소요액',unit],
 ...budget.slice(0,-1).map(([n,b,v])=>[n,b+' = '+won(v)]),['마. 재원',c.sourceRows.filter(x=>x.used).map(x=>x.name+' '+won(x.used)).join(', ')||'확정 재원 없음'],
 ...(c.gap?[['예산 확인','추가 확보 필요 '+won(c.gap)]]:[]),['붙임',(form.attachments.trim()||'첨부 여부 확인')+'.  끝.']]
 return [
 ['schedule','일자별 훈련 일정표',['일자','시각','세부 일정','인원·장소'],schedule,'이동 시각과 시설 이용 일정을 확인하세요.'],
 ['plan','훈련·대회 운영 계획서',['구분','내용'],[['제목',form.title],...list],'검토용 초안 · 학교 일정과 안전 관리 계획을 확인하세요.'],
 ['request','지출 품의서 초안',['구분','내용'],approval,'검토용 초안 · 실제 견적과 재원, 붙임 자료를 확인한 뒤 사용하세요.']
 ]
}
