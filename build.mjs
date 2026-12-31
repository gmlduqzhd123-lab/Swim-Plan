import {createHash} from 'node:crypto'
import {build} from 'esbuild'
import {readFileSync,writeFileSync,mkdirSync,existsSync,readdirSync} from 'node:fs'
import {zipSync} from 'fflate'
const dir='./outputs'
mkdirSync(dir,{recursive:true})
const licenses=['react','react-dom','scheduler','lucide-react','fflate','immer'].map(name=>name+'\n\n'+readFileSync('node_modules/'+name+'/LICENSE','utf8')).join('\n\n---------------------\n\n')
writeFileSync('THIRD_PARTY.txt',licenses)
const result=await build({entryPoints:['ui.jsx'],bundle:true,format:'iife',jsx:'automatic',minify:true,legalComments:'inline',write:false,define:{'process.env.NODE_ENV':'"production"'},target:['chrome110','safari16.4','firefox115']})
const css=readFileSync('style.css','utf8')
const scripts=result.outputFiles[0].text.replaceAll('</script','<\\/script')
const hash=createHash('sha256').update(scripts).digest('base64')
const site='https://gmlduqzhd123-lab.github.io/Swim-Plan/'
const qr='data:image/svg+xml;base64,'+readFileSync('docs/qr.svg').toString('base64')
const title='스윔플랜 · 수영부 훈련 계획과 경비',about='수영부 전지훈련과 대회의 계획·경비·정산을 한곳에서 관리하는 웹앱'
const head='<meta name="description" content="'+about+'"><meta name="apple-mobile-web-app-title" content="스윔플랜"><meta property="og:type" content="website"><meta property="og:locale" content="ko_KR"><meta property="og:url" content="'+site+'"><meta property="og:title" content="'+title+'"><meta property="og:description" content="'+about+'"><meta property="og:image" content="'+site+'og-image.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="'+title+'"><meta name="twitter:description" content="'+about+'"><meta name="twitter:image" content="'+site+'og-image.jpg"><link rel="manifest" href="./manifest.webmanifest"><link rel="icon" type="image/png" sizes="32x32" href="./icons/favicon-32.png"><link rel="apple-touch-icon" href="./icons/apple-touch-icon.png">'
const html='<!DOCTYPE html><html lang="ko" data-qr-url="'+site+'" data-qr-name="스윔플랜" data-qr-src="'+qr+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="referrer" content="no-referrer"><meta name="theme-color" content="#155ddc"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'sha256-'+hash+'\'; connect-src https://api.github.com; object-src \'none\'; style-src \'unsafe-inline\'; img-src \'self\' data: blob:; manifest-src \'self\'; worker-src \'self\'; font-src data:; base-uri \'none\'; form-action \'none\'"><!--head--><title>SwimPlan · 수영부 훈련 경비 계산기</title><style>'+css+'</style></head><body><div id="root"></div><script>'+scripts+'</script></body></html>'
const page=html.replace('</html>',()=>'<!--\n'+licenses.replaceAll('--','- -')+'\n--></html>')
writeFileSync(dir+'/SwimPlan.html',page.replace('<!--head-->',''))
mkdirSync('docs',{recursive:true})
writeFileSync('docs/index.html',page.replace('<!--head-->',()=>head))
const files={}
for(const file of ['ui.jsx','vault.mjs','github.mjs','sync.jsx','teacher.mjs','season.mjs','engine.mjs','pool.jsx','reports.mjs','store.mjs','style.css','build.mjs','package.json','package-lock.json','engine.test.mjs','vault.test.mjs','sync.check.mjs','check.mjs','README.md','THIRD_PARTY.txt','ys-install.js','ys-qr.js','docs/qr.svg','docs/sw.js','docs/manifest.webmanifest','docs/og-image.jpg',...readdirSync('docs/icons').map(f=>'docs/icons/'+f)])if(existsSync(file))files['SwimPlan/'+file]=readFileSync(file)
writeFileSync(dir+'/SwimPlan-source.zip',zipSync(files))
console.log('SwimPlan ready · '+Math.round(html.length/1024)+' KB')
