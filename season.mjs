import {calculate,cats,sum,cashflow,won,fmt,day} from './engine.mjs'

export function seasonOf(date,month=3){
 return +date.slice(0,4)-Number(+date.slice(5,7)<month)
}
export function season(db,year,month=3){
 const key=year+'-'+month,cap=db.annual?.[key]??0
 const rows=db.plans.flatMap(p=>p.phases.filter(r=>seasonOf(r.start,month)===year).map(r=>{
  const c=calculate(p,r),flow=cashflow(r,c)
  const included=r.inSeason??(!p.demo&&!p.scenario&&!p.name.endsWith(' (복원)')&&!p.name.endsWith(' (복사)'))
  return {p,r,c,flow,included}
 })).sort((a,b)=>a.r.start.localeCompare(b.r.start))
 const used=rows.filter(x=>x.included),total=sum(used,x=>x.c.total),assigned=sum(used,x=>x.c.budget)
 const spent=sum(used,x=>x.c.spent),reserved=sum(used,x=>x.flow.upcoming)
 const budget=cap||assigned
 const annualBalance=budget-spent,available=annualBalance-reserved
 const forecast=sum(used,x=>Math.max(x.c.total,x.c.spent+x.flow.upcoming))
 const gap=sum(used,x=>x.c.gap)
 const pending=used.some(x=>x.c.invalid)
 const breakdown=cats.flatMap((name,i)=>{
  const expected=sum(used,x=>x.c.by[i]),paid=sum(used,x=>x.c.spentBy[i])
  return expected||paid?[[name,expected,paid,expected-paid]]:[]
 })
 const start=year+'-'+String(month).padStart(2,'0')+'-01'
 const caption=start+' ~ '+day((year+1)+start.slice(4),-1)+' · 시작일 기준 · '+used.length+'개 차수'
 const docs=[{name:'연간 수영부 예산',caption,head:['행사','차수','시작일','확정 예산','예상 지출','실제 지출','예약액','미충당액'],rows:[
  ...used.map(({p,r,c,flow})=>[p.name,r.label,r.start,c.budget,c.total,c.spent,flow.upcoming,c.gap]),
  ['합계','','',assigned,total,spent,reserved,gap]],notes:'연간 기준액 '+won(budget)+' · 지출 후 잔액 '+won(annualBalance)+' · 예약 차감 후 '+won(available)},
 {name:'연간 항목별 정산',caption,head:['항목','계획액','실제 지출','차액'],rows:[...breakdown,['합계',total,spent,total-spent]],notes:'확정 재원과 실제 지출은 차수별 귀속 기준입니다.'}]
 return {key,year,month,start,cap,rows,used,total,assigned,spent,reserved,budget,annualBalance,available,gap,pending,forecast,breakdown,caption,docs}
}
