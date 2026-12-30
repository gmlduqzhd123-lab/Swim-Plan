import {createHash} from 'node:crypto'
import {build} from 'esbuild'
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {zipSync} from 'fflate'
const dir='./outputs'
mkdirSync(dir,{recursive:true})
const licenses=['react','react-dom','scheduler','lucide-react','fflate','immer'].map(name=>name+'\n\n'+readFileSync('node_modules/'+name+'/LICENSE','utf8')).join('\n\n---------------------\n\n')
writeFileSync('THIRD_PARTY.txt',licenses)
const result=await build({entryPoints:['ui.jsx'],bundle:true,format:'iife',jsx:'automatic',minify:true,legalComments:'inline',write:false,define:{'process.env.NODE_ENV':'"production"'},target:['chrome110','safari16.4','firefox115']})
const css=readFileSync('style.css','utf8')
const scripts=result.outputFiles[0].text.replaceAll('</script','<\\/script')
const hash=createHash('sha256').update(scripts).digest('base64')
const html='<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="referrer" content="no-referrer"><meta name="theme-color" content="#155ddc"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'sha256-'+hash+'\'; connect-src https://api.github.com; object-src \'none\'; style-src \'unsafe-inline\'; img-src data: blob:; font-src data:; base-uri \'none\'; form-action \'none\'"><title>SwimPlan · 수영부 훈련 경비 계산기</title><style>'+css+'</style></head><body><div id="root"></div><script>'+scripts+'</script></body></html>'
writeFileSync(dir+'/SwimPlan.html',html.replace('</html>','<!--\n'+licenses.replaceAll('--','- -')+'\n--></html>'))
mkdirSync('docs',{recursive:true})
writeFileSync('docs/index.html',readFileSync(dir+'/SwimPlan.html'))
const files={}
for(const file of ['ui.jsx','vault.mjs','github.mjs','sync.jsx','teacher.mjs','season.mjs','engine.mjs','pool.jsx','reports.mjs','store.mjs','style.css','build.mjs','package.json','package-lock.json','engine.test.mjs','vault.test.mjs','sync.check.mjs','check.mjs','README.md','THIRD_PARTY.txt'])if(existsSync(file))files['SwimPlan/'+file]=readFileSync(file)
writeFileSync(dir+'/SwimPlan-source.zip',zipSync(files))
console.log('SwimPlan ready · '+Math.round(html.length/1024)+' KB')
