// Isolated-device regression test. No credentials, GitHub accounts or persistent profiles required.
import {chromium,devices} from 'playwright-core'
import {readFileSync,existsSync,mkdirSync} from 'node:fs'
import {randomBytes,createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {repo} from './github.mjs'
const root=fileURLToPath(new URL('.',import.meta.url))
const chrome=process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'
const edge=process.env.EDGE_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const base='https://api.github.com/repos/'+repo
const site='https://gmlduqzhd123-lab.github.io/Swim-Plan/'
const id=1517519856
const origin=new URL(site).origin
function memory(){
 const storage=new Map(),blobs=new Map()
 return async function api(path,method,body){
  if(path==='')return [200,{private:true,id,full_name:repo,visibility:'private',default_branch:'main'}]
  if(path.startsWith('/git/blobs/'))return [200,JSON.parse(blobs.get(path.slice(11)))]
  const key=path.split('?')[0],prior=storage.get(key)
  if(method==='PUT'){
   if(body.sha!==prior?.sha)return [409,{}]
   const bin=Buffer.from(body.content,'base64')
   const sha=createHash('sha256').update(bin).digest('hex').slice(0,40)
   const big=bin.length>1024**2
   storage.set(key,{type:'file',sha,size:bin.length,encoding:big?'none':'base64',content:big?'':body.content})
   blobs.set(sha,bin)
   return [prior?200:201,{content:{sha}}]
  }
  return prior?[200,prior]:[404,{}]
 }
}
export async function exercise(api=memory(),live=false){
 const path=resolve(root,'test-results');mkdirSync(path,{recursive:true})
 const bytes=readFileSync(resolve(root,'docs/index.html'))
 const phrase=randomBytes(26).toString('hex'),sample='가상훈련-'+randomBytes(6).toString('hex')
 const token='github_pat_'+randomBytes(30).toString('hex')
 const pc=await chromium.launch({headless:true,executablePath:chrome})
 const mobile=await chromium.launch({headless:true,executablePath:existsSync(edge)?edge:chrome}).catch(()=>chromium.launch({headless:true,executablePath:chrome}))
 const errors=[],writes=[],requests=[]
 let publicRepo=false,disabled=false
 try{
 async function device(browser,phone){
  const ctx=await browser.newContext({...(phone?devices['Pixel 7']:{}),deviceScaleFactor:1,viewport:phone?{width:390,height:844}:{width:1400,height:940},hasTouch:phone,isMobile:phone,acceptDownloads:true,locale:'ko-KR',timezoneId:'Asia/Seoul',serviceWorkers:'block'})
  await ctx.route('**/*',async route=>{
   const request=route.request(),url=request.url()
   if(url===site)return live?route.continue():route.fulfill({status:200,contentType:'text/html; charset=UTF-8',body:bytes})
   if(url.startsWith(site)&&!request.headers().authorization){
    const extra=url.slice(site.length)
    assert(/^(?:manifest\.webmanifest|icons\/[a-z0-9-]+\.png)$/.test(extra))
    return live?route.continue():route.fulfill({path:resolve(root,'docs',extra)})
   }
   if(!url.startsWith(base)||request.headers().authorization!=='Bearer '+token){errors.push('unexpected network destination or credentials');return route.abort()}
   const sub=url.slice(base.length),method=request.method(),payload=request.postDataJSON()
   if(disabled)return route.abort()
   try{
    assert(/^(?:|\/contents\/vault\/(?:plan\.v1|objects\/[a-f0-9]{32}\.enc)(?:\?ref=main)?|\/git\/blobs\/[a-f0-9]{40})$/.test(sub))
    if(method==='PUT'){
     const envelope=Buffer.from(payload.content,'base64').toString()
     assert(!envelope.includes(sample)&&!envelope.includes(phrase)&&!envelope.includes(token)&&!envelope.includes('data:image'))
     assert.deepEqual(Object.keys(JSON.parse(envelope)).sort(),['cipher','iv','salt','sealed'])
     writes.push(sub)
    }
    requests.push([method,sub])
    const [code,content]=publicRepo&&!sub?[200,{private:false,id,full_name:repo,visibility:'public'}]:await api(sub,method,payload)
    return route.fulfill({status:code,headers:{'access-control-allow-origin':origin,'content-type':'application/json'},body:JSON.stringify(content)})
   }catch(e){errors.push(e.message.slice(0,100));return route.abort()}
  })
  const t=await ctx.newPage()
  t.setDefaultTimeout(22000)
  t.on('pageerror',e=>errors.push(e.message))
  const start=await t.goto(site)
  assert.equal(start.status(),200);assert((await start.body()).equals(bytes))
  const btn=(name,el=t)=>el.getByRole('button',{name,exact:true}).first(),click=(name,el)=>btn(name,el).click()
  const bar=t.locator('.cloudBar'),d=t.locator('dialog'),input=(name,el=d)=>el.locator('label.field').filter({hasText:name}).first().locator('input,select').first()
  const wait=async label=>bar.getByText(label,{exact:true}).waitFor({timeout:75000})
  const screen=name=>t.screenshot({path:resolve(path,(phone?'phone':'pc')+'-'+name+'.png')})
  const page=i=>t.locator(phone?'.mobileNav button':'nav button').nth(i).click()
  async function examine(password,remember=true){
   await input('GitHub 토큰').fill(token)
   if(await input('동기화 암호').count()){
    await input('동기화 암호').fill(password);await input('암호 확인').fill(password)
   }
   if(remember)await d.getByRole('checkbox').first().check()
   await d.getByRole('checkbox').last().check()
   await click('연결 검토',d)
  }
  const raw=async()=>t.evaluate(async()=>{
   const store=await new Promise((ok,no)=>{const q=indexedDB.open('swimplan-Swim-Plan-v1');q.onsuccess=()=>ok(q.result);q.onerror=no})
   const all=await new Promise((ok,no)=>{const q=store.transaction('plans').objectStore('plans').getAll();q.onsuccess=()=>ok(q.result);q.onerror=no})
   store.close()
   return JSON.stringify([all,localStorage,sessionStorage])
  })
  const secure=async()=>{
   const serialized=await raw()
   assert(serialized.includes('"sealed":1'))
   for(const secret of [sample,phrase,token,'계영선수','data:image','가상영수증','동계 전지훈련'])assert(!serialized.includes(secret),'plaintext in storage')
  }
  const confirm=async name=>{await click(name,d);await d.waitFor({state:'hidden',timeout:70000});await wait('동기화 완료')}
  return {ctx,t,d,btn,click,input,bar,wait,screen,page,examine,raw,secure,confirm}
 }
 const a=await device(pc,false),b=await device(mobile,true)
 console.log('Browser profiles',pc.version(),mobile.version(),await b.t.evaluate(()=>[window.innerWidth,navigator.maxTouchPoints,navigator.userAgent.includes('Android')]))
 for(const {t,d,click,input,btn,screen} of [a,b]){
  await click('GitHub 동기화')
  const first=input('동기화 암호'),again=input('암호 확인'),credential=input('GitHub 토큰')
  const review=btn('연결 검토',d),feedback=d.locator('#pass-status')
  await credential.fill(token);await d.getByRole('checkbox').last().check()
  await first.fill(phrase.slice(0,15));await again.fill(phrase.slice(0,15))
  assert.match(await feedback.innerText(),/두 암호는 같습니다.*1자 더/)
  assert(await review.isDisabled())
  await first.fill(phrase.slice(0,16));await again.fill(phrase.slice(0,16))
  assert(await review.isEnabled())
  await again.fill(phrase.slice(0,16)+' ')
  assert(await review.isDisabled());assert.match(await feedback.innerText(),/앞뒤 공백/)
  await again.fill(phrase.slice(0,15)+'?')
  assert.match(await feedback.innerText(),/암호가 다릅니다/)
  await first.fill('한글'.repeat(8));await again.fill('한글'.repeat(8).normalize('NFD'))
  assert.match(await feedback.innerText(),/두 암호가 일치합니다/)
  assert(await review.isEnabled())
  await click('동기화 암호 보기',d);assert.equal(await first.getAttribute('type'),'text')
  await again.focus();assert.equal(await first.getAttribute('type'),'password')
  await again.press('Enter');assert(await d.isVisible())
  if(t===b.t)await t.touchscreen.tap(2,2)
  else await t.mouse.click(2,2)
  assert(await d.isVisible());assert(await review.isEnabled())
  await t.keyboard.press('Escape');await click('계속 입력',d)
  assert(await review.isEnabled()&&await credential.inputValue()===token)
  await again.focus()
  assert(await d.evaluate(v=>v.scrollWidth<=v.clientWidth+1))
  await screen('password-check')
  await click('닫기',d);await click('입력 지우고 닫기',d)
  await d.waitFor({state:'hidden'});await click('GitHub 동기화')
  assert.equal(await credential.inputValue(),'');assert.equal(await first.inputValue(),'')
  await click('닫기',d)
 }
 assert.equal(requests.length,0)
 console.log('Verified setup feedback, Korean normalization, enter, outside click, escape and deliberate close on both devices')
 await a.click('새 계획');await a.input('계획 이름').fill(sample);await a.input('남학생').fill('2');await a.input('여학생').fill('3');await a.input('확정 예산').fill('6000000');await a.click('계획 만들기')
 await a.page(1);await a.click('학생 01');await a.input('이름').fill('계영선수');await a.click('저장',a.d)
 await a.page(0);await a.t.locator('.status .ok').waitFor()
 await a.click('GitHub 동기화')
 await a.screen('setup')
 publicRepo=true
 await a.examine(phrase);await a.d.getByText('지정된 비공개',{exact:false}).waitFor();assert.equal(writes.length,0);publicRepo=false
 assert(await a.input('GitHub 토큰').inputValue()===token&&await a.btn('연결 검토').isEnabled())
 await a.examine(phrase)
 await a.confirm('첫 동기화 시작')
 await a.secure()
 console.log('Verified encrypted initialization, private repository gate and encrypted history')
 await b.btn('GitHub 동기화').tap()
 assert(await b.d.evaluate(d=>d.scrollWidth<=d.clientWidth+1))
 await b.examine(phrase+'wrong');await b.d.getByText('암호가 맞지',{exact:false}).waitFor()
 assert.equal(writes.length,1)
 await b.examine(phrase);await b.confirm('암호화하고 가져오기')
 await b.t.locator('.heroName').getByText(sample).waitFor()
 await b.page(1);await b.btn('계영선수').waitFor()
 await b.page(5)
 await b.click('간식비',b.t.locator('.quickPay'))
 await b.input('지출 금액').fill('48000');await b.input('거래처').fill('가상영수증')
 const image=Buffer.concat([Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=','base64'),randomBytes(726000)])
 await b.d.locator('input[type=file]').setInputFiles({name:'가상영수증.png',mimeType:'image/png',buffer:image})
 await b.click('저장',b.d);await b.d.waitFor({state:'hidden'})
 await b.wait('동기화 완료')
 await a.t.evaluate(()=>window.dispatchEvent(new Event('focus')))
 await a.page(5);await a.t.locator('.metric').first().getByText('48,000원').waitFor({timeout:70000})
 const [receipt]=await Promise.all([a.t.waitForEvent('download'),a.click('영수증 저장')])
 assert(readFileSync(await receipt.path()).equals(image))
 await b.secure();await a.secure();await b.screen('received')
 console.log('Verified PC to mobile roster, mobile to PC payment, encrypted large receipt byte equality')
 await a.page(0)
 disabled=true;await a.ctx.setOffline(true);await a.t.evaluate(()=>window.dispatchEvent(new Event('offline')))
 await a.t.getByLabel('교통비 · 총액').fill('235000');await a.t.locator('.status .ok').waitFor()
 await a.wait('오프라인')
 disabled=false;await a.ctx.setOffline(false);await a.t.evaluate(()=>window.dispatchEvent(new Event('online')))
 await a.wait('동기화 완료')
 await b.page(0);await b.t.evaluate(()=>window.dispatchEvent(new Event('focus')))
 await b.t.waitForFunction(()=>document.querySelector('[aria-label="교통비 · 총액"]')?.value==='235,000',null,{timeout:65000})
 assert.equal(writes.filter(x=>x.includes('/objects/')).length,1)
 console.log('Verified offline queue, resume, polling, and immutable attachment reuse')
 await b.ctx.setOffline(true);await b.click('지금 잠그기')
 await b.t.locator('.lockedScreen input').fill(phrase+'bad');await b.click('잠금 해제');await b.t.locator('.lockedScreen [role="alert"]').waitFor()
 await b.t.locator('.lockedScreen input').fill(phrase);await b.click('잠금 해제')
 await b.t.locator('.heroName').waitFor()
 await b.ctx.setOffline(false);await b.t.evaluate(()=>window.dispatchEvent(new Event('online')));await b.wait('동기화 완료')
 await b.ctx.setOffline(true);await b.t.evaluate(()=>window.dispatchEvent(new Event('offline')))
 await b.t.getByLabel('교통비 · 총액').fill('300000');await b.t.locator('.status .ok').waitFor({state:'attached'})
 await a.t.getByLabel('교통비 · 총액').fill('295000');await a.t.locator('.status .ok').waitFor();await a.wait('동기화 완료')
 const savedCount=writes.length
 await b.ctx.setOffline(false);await b.t.evaluate(()=>window.dispatchEvent(new Event('online')))
 await b.wait('변경 충돌');assert.equal(writes.length,savedCount)
 await b.click('GitHub 동기화');await b.click('충돌 해결')
 const [file]=await Promise.all([b.t.waitForEvent('download'),b.click('이 기기 암호화 백업')])
 const backup=readFileSync(await file.path(),'utf8')
 assert(JSON.parse(backup).sealed===1&&!backup.includes(sample)&&!backup.includes(phrase)&&!backup.includes(token))
 await b.confirm('최신본 가져오기')
 assert.equal(await b.t.getByLabel('교통비 · 총액').inputValue(),'295,000')
 await b.click('GitHub 동기화');await b.click('이 기기 연결 해제');await b.click('연결 해제 확인')
 await b.wait('기기 암호화');await b.secure();await b.t.reload()
 await b.t.locator('.lockedScreen input').fill(phrase);await b.click('잠금 해제');await b.wait('기기 암호화')
 await b.t.locator('input[hidden]').setInputFiles(await file.path());await b.click('복원',b.d)
 await b.t.locator('.heroName').getByText('(복원)',{exact:false}).waitFor()
 assert.equal(await b.t.getByLabel('교통비 · 총액').inputValue(),'300,000')
 await b.secure()
 await b.t.clock.install({time:new Date()})
 await b.t.clock.fastForward(620000)
 await b.t.locator('.lockedScreen input').waitFor()
 console.log('Auto lock after inactivity verified')
 console.log('Verified wrong passwords, lock, conflict, encrypted backup recovery and device disconnect')
 assert.deepEqual(errors,[])
 console.log('PASS',requests.length,'GitHub calls,',writes.length,'writes')
 }catch(e){console.log('Test issue',e.message.split('\n').slice(0,4).join(' '),e.stack.split('\n').filter(x=>x.includes('sync.check.mjs:')).slice(0,3),errors);for(const [i,browser] of [pc,mobile].entries()){const tab=browser.contexts()[0]?.pages()[0];if(tab)console.log((await tab.locator('body').innerText()).slice(-320))}throw Error('Device checks failed')}
 finally{await pc.close();await mobile.close()}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))await exercise()
