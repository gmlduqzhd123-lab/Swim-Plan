import test from 'node:test'
import assert from 'node:assert/strict'
import * as E from './engine.mjs'
import {reports,exportExcel,convert,plain} from './reports.mjs'
import {restore} from './store.mjs'
import {unzipSync,strFromU8} from 'fflate'
const {initial,active,calculate,sum,cost,day,split,person,addPerson,roomsFor,changeDates,changeGuests,adjustMeal,fund,item,allocate,compareGuests,propose,reverse}=E
function run(){const p=initial();return [p,active(p)]}
function verify(c){
 assert.equal(sum(c.by),c.total)
 assert.equal(sum(c.people,x=>x.total),c.total)
 assert.equal(sum(c.people,x=>x.aid),c.payable)
 assert.equal(sum(c.people,x=>x.due),c.gap)
 assert.equal(c.unused+c.payable,c.budget)
 for(const x of c.people)assert(x.due>=0&&x.total>=0)
 for(let i=0;i<c.by.length;i++)assert.equal(sum(c.people,x=>x.costs[i]),c.by[i])
}
test('동계 훈련 기준 6박 7일과 2회 추계',()=>{
 const [p,r]=run(),c=calculate(p)
 assert.equal(c.total,5765000);assert.equal(c.roomCount,36);assert.equal(c.normal,198);assert.equal(c.snack,132)
 assert.equal(c.avg,524091);assert.equal(c.gap,765000)
 assert.equal(c.students.filter(x=>x.total===524091).length,10)
 assert.equal(sum(p.phases.filter(v=>v.type==='전지훈련'),v=>cost(p,v).total),11530000)
 assert.equal(calculate(p,p.phases[1]).budget,0)
 verify(c)
})
test('공실 수동 보관과 부족 객실 추계',()=>{
 const [p,r]=run(),c=calculate(p)
 r.manual[0]=[...c.night[0].rows,{ids:[],type:r.rooms[0].id}]
 const x=calculate(p);assert.equal(x.total,5835000);assert.equal(x.people.find(y=>y.id==='unassigned').total,70000)
 r.manual={};r.rooms[0].stock=5
 const y=calculate(p);assert(y.invalid);assert.equal(y.total,5765000);assert.equal(sum(y.night,z=>z.pendingCost),420000)
})
test('교체 시 학생별 경비 보존과 미확인 대상 보류',()=>{
 const p=initial(false),r=active(p)
 r.items.push({...item(9,'인원',30000),only:[p.roster[0].id]})
 const list=p.roster.map(x=>({...x,id:E.id()}))
 E.mergeRoster(p,r,list,true);assert.equal(calculate(p).by[9],30000)
 E.mergeRoster(p,r,list.slice(1),true);assert.equal(calculate(p).by[9],0);assert(calculate(p).invalid)
})
test('통학형 초기화',()=>{
 const p=initial(false),r=active(p);changeDates(r,r.start,day(r.start,13));r.type='관내훈련'
 E.setEventDefaults(r);const c=calculate(p)
 assert.equal(c.by[0],0);assert.equal(c.by[1],0);assert.equal(c.by[3],110000)
})
test('관내 훈련과 합산',()=>{
 const [p,r]=run();const t=p.phases[2]
 const c=calculate(p,t)
 assert.equal(c.kids.length,15);assert.equal(c.by[5],180000);assert.equal(c.by[3],375000)
 assert.equal(c.total,555000);verify(c)
 assert.equal(sum(p.phases,v=>cost(p,v).total),12085000)
})
test('같은 인원 감소라도 방 수가 달라진다',()=>{
 const [p]=run()
 assert.equal(compareGuests(p,5,5).by[0],2520000)
 assert.equal(compareGuests(p,6,4).by[0],2100000)
 assert.equal(calculate(p).kids.length,11)
})
test('숙박, 합류·조기 복귀, 개별 식사 제외, 인솔자 분리',()=>{
 const [p,r]=run(),u=p.roster[0]
 Object.assign(r.people[u.id],{from:1,to:3,ride:false})
 addPerson(p,person(12,'여','코치'));r.ride=120000
 adjustMeal(r,2,2,{skip:[u.id]})
 const c=calculate(p);verify(c)
 assert.equal(c.people.find(x=>x.id===u.id).costs[1],80000)
 assert.equal(c.people.find(x=>x.id===u.id).costs[4],0)
 assert.equal(c.night[0].rows.length,7)
 for(const n of c.night)for(const rm of n.rows)assert.equal(new Set(n.arr.filter(x=>rm.ids.includes(x.id)).map(E.group)).size,1)
})
test('식사 대체, 추가, 숙소 조식, 끼니별 가격',()=>{
 const [p,r]=run()
 adjustMeal(r,2,2,{kind:2});assert.equal(calculate(p).total,5985000)
 adjustMeal(r,2,2,{kind:3});assert.equal(calculate(p).total,6095000)
 r.breakfast=true;assert.equal(calculate(p).total,5435000)
 adjustMeal(r,2,2,{kind:2,rate:25000});assert.equal(calculate(p).total,5270000)
})
test('금·토 추가 요금, 제한 객실, 수동 배정 금액',()=>{
 const [p,r]=run();r.rooms[0].weekend=10000
 assert.equal(cost(p,r).by[0],2580000)
 r.rooms[0].stock=5;assert(calculate(p).invalid)
 r.rooms.push({...E.roomType(),stock:1,rate:80000})
 let c=calculate(p);assert(!c.invalid);assert.equal(c.by[0],2630000)
 r.manual[0]=c.night[0].rows.map(x=>({...x,price:50000}))
 assert.equal(calculate(p).by[0],2500000)
})
test('기본 침구 초과와 가격 조합',()=>{
 const [p,r]=run();r.rooms[0].capacity=3;r.rooms[0].extra=10000
 assert.equal(calculate(p).by[0],1860000)
 r.rooms[0].extra=100000;assert.equal(calculate(p).by[0],2520000)
})
test('예정·불참, 분배 방식 5종, 공통 및 인솔자 경비',()=>{
 const [p,r]=run()
 p.roster[0].school='중학교';r.people[p.roster[0].id].weight=2
 addPerson(p,person(10,'여','인솔자'))
 r.people[p.roster[1].id].status='불참';r.people[p.roster[2].id].status='예정'
 r.ride=349205;r.schoolWeights={'예시초':3,'중학교':2}
 r.items.push({...item(11,'인원',3215),target:'인솔자'},item(12,'비율',3))
 for(let i=0;i<5;i++){r.mode=i;const c=calculate(p);assert.equal(c.kids.length,10);verify(c)}
})
test('영 명과 당일치기',()=>{
 const [p,r]=run();changeGuests(p,r,0,0);changeDates(r,r.start,r.start);r.ride=95000
 const c=calculate(p);assert.equal(c.avg,0);assert.equal(c.roomCount,0);assert.equal(c.total,95000);verify(c)
})
test('중복 사용 방지, 미확정 제외, 공통 예산 가중치 및 사용 제한',()=>{
 const [p,r]=run()
 p.funds[0].phase='';p.funds[0].amount=5000001
 assert.equal(sum(p.phases,t=>calculate(p,t).budget),5000001)
 r.share=2;p.phases[1].share=1;assert.equal(calculate(p).budget,3333334)
 p.funds[0].cats=[1]
 const c=calculate(p);verify(c);assert.equal(c.payable,1980000);assert.equal(c.gap,3785000)
 const x=allocate([{available:12,cats:[0,1]},{available:8,cats:[0,2]}],[8,12,0])
 assert.deepEqual(x.given,[8,12,0])
})
test('자동 조정과 금액 역산, 잠긴 경비 보존',()=>{
 const [p,r]=run(),v=reverse(p,r,calculate(p))
 assert.deepEqual(v,{hotel:48750,food:6136,nights:5,count:0})
 r.lock=['special','snack','room']
 const variants=propose(p,r,calculate(p),{minSnack:0,minSpecial:0,extra:2,cut:10000})
 assert(variants.plans.every(z=>z.x.total===5765000))
 assert.equal(variants.recs.length,0)
})
test('원 단위 배분과 무작위 명단의 합계 검산',()=>{
 for(let i=1;i<80;i++){
  const amount=i*73459
  assert.equal(sum(split(amount,Array.from({length:i},(_,j)=>j%5+1))),amount)
  const p=initial(false,'테스트',i%9,i%7),r=active(p)
  r.mode=i%5;r.ride=i*4567;r.rooms[0].capacity=i%4+1;r.rooms[0].rate=60317+i;r.snacks=i%5
  p.funds[0].amount=i*83517
  if(p.roster[0])r.people[p.roster[0].id].from=i%6
  adjustMeal(r,1,0,{kind:i%5})
  verify(calculate(p))
 }
})
test('익명 엑셀과 천 원 단위',async()=>{
 const [p,r]=run();p.name='개인행사';p.roster[0].name='테스트이름';r.rooms[0].name='비밀호텔'
 const docs=reports(p,r,calculate(p),true)
 const mapped=convert(docs[0],true)
 assert.equal(mapped.at(-1).at(-1),5765)
 assert.equal(sum(mapped.slice(0,-1),a=>a[2]),5765)
 const zip=unzipSync(new Uint8Array(await exportExcel(docs,true).arrayBuffer()))
 assert(!Object.values(zip).some(x=>/테스트이름|개인행사|비밀호텔|예시초/.test(strFromU8(x))))
})
test('백업 복원 및 첨부파일 형식 제한',()=>{
 const [p,r]=run(),json=()=>JSON.stringify({schema:1,plans:[p]})
 const q=restore(json())[0];assert.equal(calculate(q).total,5765000);assert.notEqual(q.id,p.id)
 r.expenses=[{cat:1,file:{url:'data:text/html,1'}}];assert.throws(()=>restore(json()))
})

test('학교별 가중치는 객실 구성을 바꾸지 않고 학생 비용만 재배분',()=>{
 const [p,r]=run()
 p.roster[0].school='중학교'
 r.mode=3
 r.schoolWeights={'예시초':3,'중학교':1}
 const c=calculate(p)
 assert.equal(c.students[0].costs[0],630000)
 assert.equal(c.by[0],2520000)
 verify(c)
})
test('단가 협의 시뮬레이션의 적용액과 원본 보존',()=>{
 const [p,r]=run()
 const x=propose(p,r,calculate(p),{negotiate:true,cut:10000,foodCut:1500,minSnack:1,minSpecial:0,extra:2})
 assert.deepEqual(x.plans.map(z=>z.x.total),[4778000,4998000,4997780])
 assert(x.plans.every(z=>z.quote&&!z.x.gap))
 for(const row of x.plans)assert.equal(calculate(p,row.v).total,row.x.total)
 assert.equal(calculate(p).total,5765000)
})
test('엑셀 시트명과 워크시트 파일 연결',async()=>{
 const [p,r]=run(),docs=reports(p,r,calculate(p))
 const zip=unzipSync(new Uint8Array(await exportExcel(docs,false).arrayBuffer()))
 const rels=strFromU8(zip['xl/_rels/workbook.xml.rels'])
 const wb=strFromU8(zip['xl/workbook.xml'])
 docs.forEach((doc,i)=>{
  const n=i+1
  assert(wb.includes('name="'+doc.name+'" sheetId="'+n+'" r:id="rId'+n+'"'))
  assert(rels.includes('Id="rId'+n+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet'+n+'.xml"'))
  assert(strFromU8(zip['xl/worksheets/sheet'+n+'.xml']).includes(doc.name))
 })
})
test('조기 복귀의 훈련일·숙박일·조식·교통비',()=>{
 const p=initial(false,'훈련',2,0),r=active(p)
 r.items=[item(5,'개인 훈련일',3000),item(13,'실제 숙박일',1000),item(6,'실제 훈련일',50000)]
 const [a,b]=p.roster
 r.people[a.id].to=3;r.people[b.id].stay=false;r.breakfast=true
 r.ride=100000;r.ridePayer='학부모 개별 부담';r.family=true
 const c=calculate(p)
 assert.equal(c.by[5],27000);assert.equal(c.by[13],3000);assert.equal(c.by[6],300000)
 assert.equal(c.students[0].costs[5],9000);assert.equal(c.students[1].costs[1],180000)
 assert.equal(c.by[4],0);assert.equal(c.students[0].direct,50000);verify(c)
 const rows=reports(p,r,c)[0].rows.slice(0,-1);assert.equal(sum(rows,z=>z[2]),c.total)
})
test('용도 제한과 예약 반영 가용액',()=>{
 const p=initial(false),r=active(p),f=p.funds[0];f.amount=1000000
 p.funds.push({...fund('숙박',5000000),cats:[0]})
 r.expenses=[{source:f.id,cat:4,amount:900000}];r.reservations=[{source:f.id,cat:1,amount:30000}]
 const x=E.cashflow(r,calculate(p),r.start)
 assert.equal(x.unrestricted,70000);assert.equal(x.daily,10000);assert.equal(x.restricted,5000000)
})
test('기안 금액과 일정 연동',async()=>{
 const {hangulMoney}=await import('./teacher.mjs')
 assert.equal(hangulMoney(8803000),'팔백팔십만삼천원정')
 assert.equal(hangulMoney(100010001),'일억일만일원정')
 const [p,r]=run();r.items.push(item(6,'훈련 횟수',50000))
 const v=calculate(p).total
 r.sessions={1:{pm:false,amName:'접영 집중'}}
 const c=calculate(p),docs=reports(p,r,c)
 assert.equal(c.total,v-50000)
 assert.match(plain(docs.find(x=>x.key==='plan'),false),/접영 집중/)
 assert(plain(docs.find(x=>x.key==='request'),false).includes(hangulMoney(c.total)))
})
test('개인전·계영·이동은 한 번씩 집계하고 대회일 변경 충돌 감지',()=>{
 const p=initial(false,'수영대회',4,0),r=active(p);const ids=p.roster.map(x=>x.id)
 r.entries=['개인전','계영','경기장 이동'].map((kind,i)=>({kind,id:E.id(),title:kind,offset:2,ids,rate:[12000,30000,90000][i]}))
 const c=calculate(p)
 assert.equal(c.by[9],78000);assert.equal(c.by[4],90000)
 assert.equal(E.raceSummary(r,c)[0].individual,1);verify(c)
 assert.equal(sum(reports(p,r,c)[0].rows.slice(0,-1),row=>row[2]),c.total)
 r.people[ids[0]].to=1;assert(calculate(p).eventIssue)
})
test('연간 집계와 연도 경계, 과다 계산 방지',async()=>{
 const {season}=await import('./season.mjs')
 const p=initial(false,'훈련',4,0),r=active(p)
 changeDates(r,'2027-02-24','2027-03-02');p.funds[0].amount=5000000
 const db={plans:[p],annual:{'2026-3':10000000}}
 r.expenses=[{cat:1,source:p.funds[0].id,amount:290000}];r.reservations=[{cat:1,source:p.funds[0].id,amount:10000}]
 const a=season(db,2026,3);assert.equal(a.available,9700000);assert.equal(a.budget,10000000);assert.equal(a.assigned,5000000)
 assert.equal(season(db,2027,3).used.length,0)
 r.inSeason=false;assert.equal(season(db,2026,3).spent,0)
})
