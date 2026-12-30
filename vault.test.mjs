import test from 'node:test'
import assert from 'node:assert/strict'
import {derive,keyMaterial,seal,unseal,packageData,unpackData,newSalt,validReceipt,checkPassphrase} from './vault.mjs'
import {initial} from './engine.mjs'
const material=await keyMaterial(crypto.randomUUID()),device=await derive(material)
test('동일한 짧은 암호와 두 암호의 불일치를 구분하고 앞뒤 공백으로 길이를 채우지 않는다',()=>{
 const short='a'.repeat(15),enough=short+'b'
 const sameShort=checkPassphrase(short,short)
 assert(sameShort.equal&&!sameShort.valid&&sameShort.remaining===1)
 assert(checkPassphrase(enough,enough).valid)
 assert(!checkPassphrase(enough,short+'c').equal)
 assert(!checkPassphrase(short+' ',short+' ').valid)
 const spaces=checkPassphrase(enough,enough+' ')
 assert(spaces.edgeSpace&&!spaces.valid)
})
test('한글을 조합하거나 분리해 입력해도 암호 확인과 실제 잠금 해제가 일치한다',async()=>{
 const first='한글'.repeat(8),second=first.normalize('NFD')
 assert(checkPassphrase(first,second).valid)
 const a=await derive(await keyMaterial(first)),b=await derive(await keyMaterial(second),a.salt)
 assert.equal(await unseal(b,'device',await seal(a,'device','ok')),'ok')
})
test('암호문은 매번 바뀌고 다른 암호·파일 종류·변조를 거부한다',async()=>{
 const source={name:'가상학생',photo:'가상자료'}
 const first=await seal(device,'backup',source),second=await seal(device,'backup',source)
 assert.notEqual(first.iv,second.iv);assert.notEqual(first.cipher,second.cipher)
 assert.deepEqual(await unseal(device,'backup',first),source)
 await assert.rejects(unseal(device,'manifest',first))
 const other=await derive(await keyMaterial(crypto.randomUUID()),device.salt)
 await assert.rejects(unseal(other,'backup',first))
 const copy={...first,cipher:(first.cipher[0]==='A'?'B':'A')+first.cipher.slice(1)}
 await assert.rejects(unseal(device,'backup',copy))
 assert.equal(device.key.extractable,false)
})
test('프로필과 대용량 증빙 분리, 토큰 제외, 기존 증빙 재사용',async()=>{
 const source=initial(false,'가상훈련',4,1),keys=await derive(material,newSalt(),'cloud')
 const data={plans:[source],id:source.id,token:'NEVER-EXPORT',annual:{'2026-3':9000000}}
 const url='data:image/png;base64,'+'AAAA'.repeat(53000)
 assert(validReceipt(url))
 source.phases[0].expenses.push({file:{name:'비공개사진.png',url}})
 const objects=new Map()
 const pack=await packageData(data,keys,{},(id,v)=>objects.set(id,v))
 const body=await unseal(keys,'manifest',pack.sealed)
 assert(!JSON.stringify(body).includes('NEVER-EXPORT'))
 assert(!JSON.stringify(body).includes('data:image/'))
 assert(!JSON.stringify(pack.sealed).includes('비공개'))
 const result=await unpackData(pack.sealed,keys,{plans:[]},id=>objects.get(id))
 assert.deepEqual(result.data.plans,data.plans);assert.deepEqual(result.data.annual,data.annual)
 await packageData(data,keys,result.refs,()=>assert.fail('사진 중복 전송'))
 await assert.rejects(unpackData(pack.sealed,keys,{plans:[]},()=>null))
 assert.equal(objects.size,1)
})
test('서로 다른 암호화 용도에 같은 암호를 적용해도 키를 분리한다',async()=>{
 const keys=await derive(material,device.salt,'cloud')
 await assert.rejects(unseal(keys,'device',await seal(device,'device',{ok:true})))
 assert(!validReceipt('data:text/html;base64,AAA='))
})
