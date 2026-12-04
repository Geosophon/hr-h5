import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import ts from 'typescript'

const source=(await readFile(new URL('../src/router/index.ts',import.meta.url),'utf8'))
 .replace(/^import .*$/gm,'').replace('export default router','')
 .replaceAll('import.meta.env.MODE','mode').replaceAll('import.meta.env.BASE_URL','"/hr/hr-h5/"')
const script=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.ESNext}}).outputText
function route({mode='production',wechat=false,code=null,storageFails=false,path='/',query={},fullPath=path,provider='wechat_mp',authUnavailable=false}={}){
 let guard
 new Function('createRouter','createWebHashHistory','isWechatBrowser','loadCandidateAuthMode','window','mode',script)(
  ()=>({beforeEach:fn=>{guard=fn}}),()=>({}),wechat,async()=>{if(authUnavailable)throw new Error('maintenance');return provider},
  {sessionStorage:{getItem(){if(storageFails)throw new Error('storage unavailable');return code}}},mode)
 return guard({path,query,fullPath})
}
const redirect=fullPath=>({path:'/wechat',query:{returnTo:fullPath},replace:true})
for(const [name,input,expected] of [
 ['production home requires WeChat',{},redirect('/')],
 ['WeChat home remains accessible',{wechat:true},true],
 ['development home remains accessible',{mode:'development'},true],
 ['test home remains accessible',{mode:'test'},true],
 ['exact preview code permits home',{code:'002005008'},true],
 ['incorrect preview code does not permit home',{code:'wrong'},redirect('/')],
 ['missing preview code does not permit home',{code:null},redirect('/')],
 ['unavailable session storage keeps home restricted',{storageFails:true},redirect('/')],
 ['preview code cannot bypass private claim entry',{code:'002005008',path:'/claim'},redirect('/claim')],
 ['QR entry avoids redirect loops',{path:'/wechat',query:{view:'qr'}},true],
 ['public job details remain accessible',{path:'/jobs/123'},true],
 ['public company page remains accessible',{path:'/company'},true],
 ['home redirect preserves query parameters',{fullPath:'/?source=fixture'},redirect('/?source=fixture')],
])test(name,async()=>assert.deepEqual(await route(input),expected))
for(const path of ['/','/claim','/resume','/me','/applications/123','/login'])test('SMS mode permits browser entry '+path,async()=>assert.equal(await route({path,provider:'phone_sms'}),true))
test('OpenID mode login links enter the WeChat flow',async()=>assert.deepEqual(await route({path:'/login',query:{returnTo:'/resume'}}),{path:'/wechat',query:{returnTo:'/resume'},replace:true}))
test('maintenance preserves anonymous job browsing',async()=>assert.equal(await route({path:'/jobs/123',authUnavailable:true}),true))
