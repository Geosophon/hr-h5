import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import ts from 'typescript'

const source=(await readFile(new URL('../src/service/candidate.ts',import.meta.url),'utf8'))
  .replace(/^import .*$/gm,'').replace(/\bexport /g,'')
  .replaceAll('import.meta.env.VITE_APP_BUSI_HOST','"https://example.com/api"')
  .replaceAll("import('@/router')",'Promise.resolve({default:injectedRouter})')
const script=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.ESNext}}).outputText
function harness({provider='phone_sms',session=null,wechat=false}={}){
  const calls=[],redirects=[],oauth=[]
  let clientConfig
  const router={currentRoute:{value:{fullPath:'/me'}},replace:async value=>{redirects.push(value)}}
  const axios={create(config){clientConfig=config;return {async post(path,body){
    calls.push({path,body})
    const key=Object.keys(body)[0]
    let data
    if(path.endsWith('/methods'))data={identityProvider:provider}
    else if(path.endsWith('/session')){
      if(!session)throw {response:{status:401,data:{msg:'身份已过期，请重新验证'}}}
      data=session
    }else if(path.endsWith('/wechatUrl'))data={url:'https://open.weixin.qq.com/connect/oauth2/authorize?appid=synthetic'}
    else throw new Error('Unexpected identity API: '+path)
    return {data:{code:0,data:{[key]:{data}}}}
  }}}}
  const api=new Function('axios','ref','navigator','window','injectedRouter',script+'\nreturn {ensureCandidateIdentity,candidateSession}')(
    axios,value=>({value}),{userAgent:wechat?'MicroMessenger':'Browser'},
    {location:{origin:'https://example.com',assign:value=>oauth.push(value)}},router)
  return {...api,calls,redirects,oauth,clientConfig}
}
for(const path of ['/me','/applications/123','/resume?jobId=123','/live-interview/123']){
  test('restored SMS cookie skips verification for '+path,async()=>{
    const h=harness({session:{candidateId:'123',csrf:'csrf-synthetic',identityProvider:'phone_sms'}})
    assert.equal(await h.ensureCandidateIdentity(path),true)
    assert.equal(h.clientConfig.withCredentials,true)
    assert.deepEqual(h.calls.map(call=>call.path),['/hr/h5/candidateAuth/methods','/hr/h5/candidateAuth/session'])
    assert.deepEqual(h.redirects,[])
    assert.deepEqual(h.oauth,[])
  })
  test('expired SMS session redirects with return destination '+path,async()=>{
    const h=harness()
    assert.equal(await h.ensureCandidateIdentity(path),false)
    assert.deepEqual(h.redirects,[{path:'/login',query:{returnTo:path}}])
    assert.deepEqual(h.oauth,[])
  })
}
test('OpenID queries records without phone verification',async()=>{
  const h=harness({provider:'wechat_mp',wechat:true,session:{candidateId:'456',csrf:'csrf-synthetic',identityProvider:'wechat_mp'}})
  assert.equal(await h.ensureCandidateIdentity('/applications/123'),true)
  assert.deepEqual(h.redirects,[])
  assert.deepEqual(h.oauth,[])
  assert.ok(h.calls.every(call=>!/(captcha|send|login)$/.test(call.path)))
})
test('OpenID without a session silently authorizes without a phone form',async()=>{
  const h=harness({provider:'wechat_mp',wechat:true})
  assert.equal(await h.ensureCandidateIdentity('/me'),false)
  assert.deepEqual(h.redirects,[])
  assert.equal(h.oauth.length,1)
  assert.ok(h.calls.every(call=>!/(captcha|send|login)$/.test(call.path)))
})
test('switching to SMS rejects cached WeChat identity',async()=>{
  const h=harness({provider:'phone_sms',wechat:true})
  h.candidateSession.value={candidateId:'456',csrf:'csrf-synthetic',identityProvider:'wechat_mp'}
  assert.equal(await h.ensureCandidateIdentity('/me'),false)
  assert.deepEqual(h.redirects,[{path:'/login',query:{returnTo:'/me'}}])
})
