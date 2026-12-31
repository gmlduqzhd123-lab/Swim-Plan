import {chromium} from 'playwright-core'
import {createServer} from 'node:http'
import {extname} from 'node:path'
import assert from 'node:assert/strict'
import {readFileSync,mkdirSync} from 'node:fs'
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true})
const tab=await browser.newPage({viewport:{width:1366,height:900},acceptDownloads:true})
const deployed=process.argv.includes('--live')
// 설치·QR·오프라인 파일까지 함께 확인하도록 docs 폴더를 실제 배포와 같은 경로로 띄운다.
const kinds={'.html':'text/html; charset=utf-8','.js':'text/javascript','.webmanifest':'application/manifest+json','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml'}
const docs=new URL('docs/',import.meta.url)
const server=createServer((q,a)=>{
 const name=q.url.replace('/Swim-Plan/','')||'index.html'
 try{const body=readFileSync(new URL(name,docs));a.writeHead(200,{'content-type':kinds[extname(name)]||'application/octet-stream'});a.end(body)}catch{a.writeHead(404);a.end()}
})
if(!deployed)await new Promise(done=>server.listen(0,'127.0.0.1',done))
const url=deployed?'https://gmlduqzhd123-lab.github.io/Swim-Plan/':'http://127.0.0.1:'+server.address().port+'/Swim-Plan/'
mkdirSync('test-results',{recursive:true})
process.chdir('test-results')
const errors=[],requests=[]
tab.on('pageerror',e=>{errors.push(e.message);console.error(e.message,e.stack)})
tab.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
tab.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())})
tab.setDefaultTimeout(3500)
const button=(name,el=tab)=>el.getByRole('button',{name,exact:true}).first(),click=(name,el)=>button(name,el).click(),text=(s)=>tab.getByText(s,{exact:false}).filter({visible:true}).first().waitFor(),label=q=>tab.getByLabel(q,{exact:true}).first(),page=i=>tab.locator('nav button').nth(i).click(),d=tab.locator('dialog'),field=(q,ctx=d)=>ctx.locator('label.field').filter({hasText:q}).first().locator('input,select').first()
const shot=async n=>tab.screenshot({path:n+'.png'})
const down=async (btn,filename)=>{const [f]=await Promise.all([tab.waitForEvent('download'),click(btn)]);await f.saveAs(filename)}
const width=async label=>{const n=await tab.evaluate(()=>document.documentElement.scrollWidth-innerWidth);if(n>1)errors.push('Overflow '+label+' '+n)}
try{
const response=await tab.goto(url,{timeout:30000})
if(deployed){
 assert.equal(response.status(),200)
 assert((await response.body()).equals(readFileSync('../docs/index.html')),'배포 파일이 로컬 빌드와 다릅니다.')
 console.log('Verified GitHub Pages',response.status(),url)
}
await text('5,765,000');await width('home')
await tab.locator('header [data-qr]').click();await tab.locator('.yq-card').waitFor()
assert(await tab.locator('.yq-qr').evaluate(e=>e.decode().then(()=>e.naturalWidth>0)));await tab.keyboard.press('Escape')
await tab.locator('header [data-ys-install]').click();await tab.locator('.ysi-card').waitFor();await tab.keyboard.press('Escape')
assert.equal(await tab.locator('.ysi-card,.yq-card').count(),0)
await tab.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
console.log('Install, QR, offline helper OK')
assert.equal(await tab.locator('input[type=file]:visible').count(),0)
await shot('home')
await click('일반식 1회를 특식으로');await text('5,985,000');await click('특식 1회를 일반식으로');await text('5,765,000')
await click('여학생 줄이기');await text('2,100,000원');await click('실행 취소');await text('5,765,000')
await click('인원 변경 비교');await field('여학생').fill('4');await text('2,100,000원');await click('취소')
await label('교통비 · 총액').fill('123456');await text('5,888,456');await tab.waitForTimeout(180);await tab.reload();await text('5,888,456')
await label('교통비 · 총액').fill('0');await text('5,765,000')
console.log('Home OK')
await page(1);await shot('participants');await click('참가자 수정');await click('닫기')
await click('개인별 경비');await text('524,091');await tab.locator('select').last().selectOption('4');await tab.locator('select').last().selectOption('0')
await page(2);await shot('room');await click('상세');await click('수동 배정 저장');await click('전체 자동 배정')
await click('날짜별 식사');await shot('meals');await label('2025-01-20 저녁').selectOption('2');await text('5,985,000');await label('2025-01-20 저녁').selectOption('1');await text('5,765,000')
await page(3);await shot('costs');await click('경비 추가');await field('단가').fill('2100');await click('저장',d);await text('5,788,100');await tab.locator('button[title="경비 삭제"]').last().click();await text('5,765,000')
console.log('Roster, accommodation, cost OK')
await page(4);await shot('funds');await click('재원 추가');await field('재원명').fill('테스트예산');await field('금액').fill('500000');await click('저장',d);await text('추가 필요액 265,000원')
await tab.locator('button[title="재원 삭제"]').last().click();await click('삭제',d)
await click('운영안 비교');await text('절약형');await shot('compare');await click('예산 역산');await text('48,750원')
await click('견적 비교');await click('견적 추가');await field('견적 이름').fill('A호텔');await field('객실 1박').fill('65000');await click('견적 저장',d);await text('5,585,000원');await click('견적 적용');await click('견적 적용',d);await text('예상 5,585,000원');await click('실행 취소');await text('예상 5,765,000원')
await click('운영안 비교');await tab.getByRole('button',{name:'이 안 적용'}).nth(1).click();await click('가정으로 적용',d);await text('예상 4,998,000원');await click('실행 취소');await text('예상 5,765,000원')
await page(5);await click('지출 추가');await field('사용 재원').selectOption({index:1});await field('지출 금액').fill('32500');await field('거래처').fill('테스트 식당')
await d.locator('input[type=file]').setInputFiles({name:'영수증.png',mimeType:'image/png',buffer:readFileSync('home.png')})
await click('저장',d);await text('4,967,500원');await shot('spent')
console.log('Budget and spending OK')
await page(6);await shot('doc');await down('전체 엑셀','full.xlsx')
await label('문서 종류').selectOption('parent');await label('안내 대상').selectOption({index:1});await text('학생 02')
await tab.pdf({path:'student.pdf',preferCSSPageSize:true,printBackground:true})
await label('문서 종류').selectOption('budget')
await tab.pdf({path:'preview.pdf',preferCSSPageSize:true,printBackground:true})
await click('천 원');await tab.getByText('익명 예산표만 보기',{exact:true}).click();await down('전체 엑셀','anon.xlsx')
await click('백업 및 복원');await down('전체 백업 저장','backup.json');await click('닫기')
assert.equal(JSON.parse(readFileSync('backup.json','utf8')).plans[0].phases[0].expenses[0].amount,32500)
console.log('Documents OK')
await page(0);await click('새 계획');await field('계획 이름').fill('자체훈련');await click('계획 만들기');await text('자체훈련')
await page(1);await click('명단 붙여넣기')
await d.locator('textarea').fill('이름\t학교\t학년\t성별\n파도\t가초\t4\t남\n하늘\t나초\t5\t여')
await click('2명 추가',d);await text('학생 2명')
await click('파도');await field('이름').fill('파랑');await click('저장',d);await text('파랑')
await page(0);await click('차수 추가');await click('저장',d);await text('2차 · 전지훈련')
await tab.locator('input[hidden]').setInputFiles('backup.json');await click('복원',d);await text('동계 전지훈련 (복원)')
await tab.waitForTimeout(200);await tab.reload();await text('동계 전지훈련 (복원)')
console.log('Plans, import, backup OK')
for(const w of [390,360,768,1120]){
 await tab.setViewportSize({width:w,height:844})
 for(let i=0;i<7;i++){
  await tab.locator(w<1101?'.mobileNav button':'nav button').nth(i).click()
  await width(w+' page '+i)
  if(w===390)await shot('mob'+i)
  if(i===2){await click('날짜별 식사');await width('food '+w)}
  if(i===4){await click('운영안 비교');await width('options '+w);await click('예산 역산');await width('reverse '+w);await click('견적 비교');await width('quote '+w)}
 }
}
await tab.setViewportSize({width:1370,height:950})
await page(2);await click('상세');await click('객실 추가');await click('수동 배정 저장')
await text('5,835,000');await tab.locator('.status .ok').waitFor();await tab.reload();await text('5,835,000')
await page(2);await click('전체 자동 배정');await label('stock').fill('5')
await page(6);await text('문서 출력 보류');await page(2);await label('stock').fill('0')
await page(7);await tab.locator('.dateStrip button').nth(1).click();await label('오전 내용').fill('출발 연습')
await click('일정표 보기');await text('출발 연습')
await page(7);await click('계획서·품의서');await click('품의서 보기');await text('오백칠십육만오천원정')
await page(8);await click('계영 추가');await field('종목명').fill('혼계영');await field('팀 참가비').fill('30000')
for(let i=1;i<=4;i++)await d.locator('label.tick').nth(i-1).click()
await click('저장',d);await text('5,795,000원');await click('참가 내역 출력');await down('엑셀','race.xlsx')
await page(9);await field('연간 총예산',tab.locator('main')).fill('12000000');await text('12,000,000원')
for(const w of [360,390,768,1120]){
 await tab.setViewportSize({width:w,height:844})
 for(const i of [7,8,9]){
  if(w<=1100)await click('메뉴 열기')
  await page(i);await width(w+' page '+i)
 }
}
assert(requests.every(r=>r.startsWith(url)))
assert.deepEqual(errors,[])
console.log('All ten pages and layout checks passed')
}catch(e){console.error(await tab.locator('body').innerText().then(s=>s.slice(-1000)));await shot('failure');throw e}
finally{await browser.close();server.close()}
