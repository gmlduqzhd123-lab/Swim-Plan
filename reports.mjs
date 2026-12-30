import {teacherDocs} from './teacher.mjs'
import {zipSync,strToU8} from 'fflate'
import {cats,fmt,won,sum,calculate,meals,mealTypes,short,staff,rideCost,day,raceSummary} from './engine.mjs'
export function reports(p,r,c,anon=false,personId=''){
 const docs=[]
 const caption=(anon?'수영부 경비 계획':p.name)+'  ·  '+(anon?r.type:r.label+' '+r.type)+'  ·  '+r.start+' ~ '+r.end+'  ·  학생 '+c.kids.length+'명  ·  인솔 '+c.adults.length+'명'
 function add(key,name,head,rows,notes=''){
  docs.push({key,name,head,rows,caption,notes:(c.invalid?'대상 또는 객실 미확정으로 잠정 금액입니다. ':'')+(p.demo?'예시 계획입니다. ':'')+(r.estimate?'단가 인하 가정이 포함된 추계액입니다. ':'')+notes})
 }
 const budget=[]
 for(const [i,t] of cats.entries()){
  const rows=c.lines.filter(x=>x.cat===i)
  if(!rows.length)continue
  const nights=c.night.length
  const split=new Map()
  if(i===0)for(const n of c.night)for(const b of n.rows){
    const k=(anon?'객실':b.name)+'|'+b.rate
    if(!split.has(k))split.set(k,{name:anon?'객실':b.name,rate:b.rate,n:0})
    split.get(k).n++
  }
  if(i===0)for(const {rate,name,n} of split.values())budget.push([t,name+' '+won(rate)+' × '+(nights&&split.size===1&&c.night.every(b=>b.rows.length===n/nights)?n/nights+'실 × '+nights+'박':n+'실·박'),rate*n])
  if(i>=1&&i<=3){
   const prices=new Map()
   for(const {entries} of c.daily)entries.forEach((m,j)=>{
    if(i===1&&j<3&&[1,3].includes(m.kind)||i===2&&j<3&&[2,3].includes(m.kind)||i===3&&j===3&&m.kind){
     const rate=i===2&&m.kind===3?r.special:m.price,n=m.list.length*(i===3?m.kind:1)
     prices.set(rate,(prices.get(rate)||0)+n)
    }
   })
   for(const [rate,n] of prices){
    const active=c.daily.flatMap(d=>d.entries.filter((m,j)=>i===1?j<3&&[1,3].includes(m.kind):i===2?j<3&&[2,3].includes(m.kind):j===3&&m.kind>0))
    const equal=prices.size===1&&active.length&&active.every(m=>m.list.length===active[0].list.length&&(i!==3||m.kind===active[0].kind))
    const basis=equal?active[0].list.length+'명 × '+(i===3?active.length+'일 × '+active[0].kind+'회':active.length+'식'):n+'인분'
    budget.push([t,won(rate)+' × '+basis,rate*n])
   }
  }
  if(i===1){
    const extra=sum(c.daily,d=>d.entries[0].paidBreakfast)
    if(extra)budget.push([t,'비투숙 조식 '+won(r.normal)+' × '+extra+'인분',extra*r.normal])
   }
   if(i===4&&rideCost(r))budget.push([t,r.ridePayer||'차량 등 교통비 총액',rideCost(r)])
  for(const l of c.extras.filter(x=>x.cat===i&&x.value))budget.push([anon?t:l.name,l.desc,l.value])
 }
 budget.push(['합계','',c.total])
 add('budget',r.type+' 예산 산출 내역서',['지출 항목','산출 근거','금액'],budget,'확정 예산 '+won(c.budget)+' · 미충당액 '+won(c.gap)+' · 학생 1인당 평균 '+won(c.avg))
 if(anon){
  add('anonymous','익명 경비 요약',['구분','금액'],[['확정 예산',c.budget],['예상 지출',c.total],['미충당액',c.gap],['학생 1인당 평균',c.avg],['실제 지출',c.spent]],'개인 및 거래처 정보 제외')
  return docs
 }
 const names=new Map(c.who.map(x=>[x.id,x.name]))
 add('people','학생별 경비 산출표',['성명','학교','숙박','식비','특식','간식','기타','총액','지원','미충당'],[...c.students.map(x=>[x.name,x.school,...x.costs.slice(0,4),sum(x.costs.slice(4)),x.total,x.aid,x.due]),['합계','',...[0,1,2,3].map(i=>sum(c.students,x=>x.costs[i])),sum(c.students,x=>sum(x.costs.slice(4))),sum(c.students,x=>x.total),sum(c.students,x=>x.aid),sum(c.students,x=>x.due)]],'인솔자와 미배분 공통 경비는 제외했습니다.')
 add('rooms','객실 배정표',['입실일','객실','유형','구분','투숙자','금액'],c.night.flatMap(b=>b.rows.map((v,i)=>[b.date,(i+1)+'호',v.name,v.g||'공실',v.ids.map(k=>names.get(k)).join(', '),v.rate])),r.hotel||'숙소 미입력')
 add('meals','날짜별 식사 계획표',['날짜','구분','유형','식당','인원','금액'],c.daily.flatMap(d=>d.entries.map((m,i)=>[d.date,meals[i]||'간식',i===3?m.kind+'회':mealTypes[m.kind],m.kind?m.shop||r.restaurant:'',m.kind?m.list.length:0,m.total])))
 const phases=p.phases.map(t=>[t.label,t.start+' ~ '+t.end,calculate(p,t)])
 add('phases','차수별 예산 비교표',['차수','기간','학생','확정 예산','예상 지출','미충당액','실제 지출'],[...phases.map(([label,date,x])=>[label+(x.invalid?' *':''),date,x.kids.length,x.budget,x.total,x.gap,x.spent]),['합계','','',...['budget','total','gap','spent'].map(k=>sum(phases,a=>a[2][k]))]],'* 표시는 객실 또는 대상 미확정으로 잠정 합계입니다.')
 add('fund','재원별 예산 분배표',['재원명','항목','배정 금액'],c.sourceRows.flatMap(f=>[...f.amounts.flatMap((v,i)=>v?[[f.name,cats[i],v]]:[]),[f.name,'미사용액',f.available-f.used]]),'확정 예산만 포함합니다.')
 add('actual','실제 지출 정산서',['경비 항목','계획액','실제 지출','차액'],[...cats.flatMap((t,i)=>c.by[i]||c.spentBy[i]?[[t,c.by[i],c.spentBy[i],c.by[i]-c.spentBy[i]]]:[]),['합계',c.total,c.spent,c.total-c.spent]],'확정 예산 잔액 '+won(c.balance))
 add('ledger','지출 내역서',['일자','항목','거래처','재원','메모','지출액'],[...r.expenses.map(e=>[e.date,cats[e.cat],e.shop,p.funds.find(f=>f.id===e.source)?.name||'',e.memo,e.amount]),['합계','','','','',c.spent]])
 const x=c.students.find(x=>x.id===personId)||c.students[0]
 add('parent','학부모 안내용 개인 경비',['선수','구분','금액'],x?[...x.costs.flatMap((v,i)=>v?[[x.name,cats[i],v]]:[]),[x.name,'총 소요액',x.total],[x.name,'예상 지원액',x.aid],[x.name,'미충당액',x.due],...(x.direct?[[x.name,'별도 교통비 (소요액 외)',x.direct]]:[]),[x.name,'학부모 예상 부담액',r.family?x.family:'미정']]:[],'예산 검토용입니다. 실제 납부 금액은 학교의 별도 안내를 확인해 주세요.')
 add('grant','특별훈련비 지원 요청 자료',['지출 항목','소요액','확정 재원 배정액','추가 필요액'],[...cats.flatMap((t,i)=>c.by[i]?[ [t,c.by[i],c.given[i],c.by[i]-c.given[i]] ]:[]),['합계',c.total,c.payable,c.gap]],'추가 필요액은 확정 예산을 반영한 추계입니다. 신청 중인 재원은 제외했습니다.')
 if(c.events.length){
  add('race','대회 참가 및 이동 내역',['날짜','종목·이동','구분','명단','산출 근거','금액'],c.events.map(v=>[day(r.start,v.event.offset),v.event.title,v.event.kind,v.targets.map(x=>x.name).join(', '),v.issue||v.desc,v.value]),'개인전은 선수별, 계영은 팀별, 차량은 이동 건별로 계산합니다.')
  add('racePeople','선수별 출전표',['이름','개인전','계영','출전일','종목'],raceSummary(r,c).map(x=>[x.x.name,x.individual,x.relays,x.dates.map(d=>day(r.start,d)).join(', '),x.rows.map(t=>t.event.title).join(', ')]))
 }
 for(const args of teacherDocs(p,r,c,budget))add(...args)
 add('daily','일자별 세부 산출 내역',['항목','내역','금액'],c.lines.map(l=>[cats[l.cat],l.desc,l.amount]))
 return docs
}
const moneyCols=['예약액','금액','숙박','식비','특식','간식','기타','총액','지원','미충당','계획액','차액','확정 예산','예상 지출','미충당액','실제 지출','배정 금액','지출액','소요액','확정 재원 배정액','추가 필요액']
export const monetary=h=>moneyCols.includes(h)
export const convert=(doc,k)=>doc.rows.map(row=>row.map((v,i)=>typeof v==='number'&&k&&monetary(doc.head[i])?v/1000:v))
export const show=v=>typeof v==='number'?v.toLocaleString('ko-KR',{maximumFractionDigits:3}):v
export function plain(doc,k){
 const data=convert(doc,k)
 if(['plan','request'].includes(doc.key))return [doc.name,doc.caption,...data.map(row=>row.join('  ')),doc.notes].join('\n')
 return [doc.name+' (단위 '+(k?'천 원':'원')+')',doc.caption,doc.head.join('\t'),...data.map(row=>row.map(show).join('\t')),doc.notes].filter(Boolean).join('\n')
}
const esc=s=>String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')
const xml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
const office='http://schemas.openxmlformats.org/officeDocument/2006/relationships',ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main'
const col=i=>String.fromCharCode(65+i)
const width=v=>[...String(v)].reduce((s,c)=>s+(c.charCodeAt(0)>127?2:1),0)
export function exportExcel(docs,k){
 const files={},put=(f,s)=>{files[f]=strToU8(xml+s)}
 const rels=rs=>'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+rs.map(([t,p],i)=>'<Relationship Id="rId'+(i+1)+'" Type="'+office+'/'+t+'" Target="'+p+'"/>').join('')+'</Relationships>'
 put('_rels/.rels',rels([['officeDocument','xl/workbook.xml']]))
 const parts=[['workbook.xml','sheet.main'],['styles.xml','styles'],...docs.map((_,i)=>['worksheets/sheet'+(i+1)+'.xml','worksheet'])]
 put('[Content_Types].xml','<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'+parts.map(([f,t])=>'<Override PartName="/xl/'+f+'" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.'+t+'+xml"/>').join('')+'</Types>')
 put('xl/_rels/workbook.xml.rels',rels([...parts.slice(2).map(([p,t])=>[t,p]),['styles','styles.xml']]))
 put('xl/workbook.xml','<workbook xmlns="'+ns+'" xmlns:r="'+office+'"><sheets>'+docs.map((d,i)=>'<sheet name="'+esc(d.name)+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join('')+'</sheets></workbook>')
 const fonts=[['263752',11,false],['175BD1',16,true],['FFFFFF',11,true],['133C8D',11,true]]
 const styles=[[0,0,0],[1,0,0],[2,2,0],[0,0,3],[3,3,0],[3,3,3],[0,0,164],[3,3,164]]
 put('xl/styles.xml','<styleSheet xmlns="'+ns+'"><numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0.000"/></numFmts><fonts count="4">'+fonts.map(([color,size,b])=>'<font>'+(b?'<b/>':'')+'<sz val="'+size+'"/><color rgb="FF'+color+'"/><name val="맑은 고딕"/></font>').join('')+'</fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>'+['175BD1','E7EFFF'].map(v=>'<fill><patternFill patternType="solid"><fgColor rgb="FF'+v+'"/><bgColor indexed="64"/></patternFill></fill>').join('')+'</fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="8">'+styles.map(([font,fill,num])=>'<xf numFmtId="'+num+'" fontId="'+font+'" fillId="'+fill+'" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>').join('')+'</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>')
 docs.forEach((d,i)=>{
  const data=convert(d,k),rows=[[d.name+'   (단위 '+(k?'천 원':'원')+')'],[d.caption],d.head,...data,[d.notes]]
  const widths=d.head.map((x,j)=>(['plan','request'].includes(d.key)?[20,79][j]:Math.min(52,Math.max(15,width(x)+4,...data.map(r=>width(r[j])+5),d.head.length<4?30:0))))
  const cols=widths.map((w,j)=>'<col min="'+(j+1)+'" max="'+(j+1)+'" width="'+w+'" customWidth="1"/>').join('')
  const body=rows.map((row,y)=>{
   const total=row[0]==='합계',height=y<2||y===rows.length-1?40:Math.min(360,Math.max(26,...row.map((v,j)=>Math.ceil(width(v)/(widths[j]-3))*18+6)))
   return '<row r="'+(y+1)+'" ht="'+height+'" customHeight="1">'+row.map((v,j)=>{
   const num=typeof v==='number',style=y===0?1:y===2?2:num?k&&monetary(d.head[j])?(total?7:6):total?5:3:total?4:0
   return '<c r="'+col(j)+(y+1)+'" s="'+style+'" t="'+(num?'n':'inlineStr')+'">'+(num?'<v>'+v+'</v>':'<is><t xml:space="preserve">'+esc(v)+'</t></is>')+'</c>'
   }).join('')+'</row>'
  }).join('')
  put('xl/worksheets/sheet'+(i+1)+'.xml','<worksheet xmlns="'+ns+'"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView workbookViewId="0" showGridLines="0"><pane ySplit="3" topLeftCell="A4" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>'+cols+'</cols><sheetData>'+body+'</sheetData><mergeCells count="3">'+[1,2,rows.length].map(n=>'<mergeCell ref="A'+n+':'+col(d.head.length-1)+n+'"/>').join('')+'</mergeCells><pageSetup paperSize="9" orientation="'+(d.head.length>6?'landscape':'portrait')+'" fitToHeight="0" fitToWidth="1"/></worksheet>')
 })
 return new Blob([zipSync(files)],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})
}
export const familyFile=(p,r,c,student,names=false)=>{
 const i=c.students.findIndex(x=>x.id===student)
 const studentName=names?'_'+(c.students[i]?.name||'').replace(/[^가-힣a-zA-Z0-9_-]/g,''):''
 return '학생'+String(i+1).padStart(3,'0')+studentName+'_개인경비.xlsx'
}
export async function familyArchive(p,r,c,k,names){
 const files={}
 for(const x of c.students){
  const paper=reports(p,r,c,false,x.id).find(t=>t.key==='parent')
  files[familyFile(p,r,c,x.id,names)]=new Uint8Array(await exportExcel([paper],k).arrayBuffer())
 }
 return new Blob([zipSync(files,{level:0})],{type:'application/zip'})
}
