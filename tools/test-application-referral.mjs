import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import ts from 'typescript'

const component=await readFile(new URL('../src/views/jobs/detail.vue',import.meta.url),'utf8')
const source=component.split('<script setup lang="ts">')[1].split('</script>')[0].replace(/^import .*$/gm,'')
const script=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2020}}).outputText
function harness(resumes=[{id:'resume-1'}]){
  const calls=[],navigation=[]
  const router={push:value=>navigation.push(value)}
  const request=async(menu,method,input)=>{calls.push({method,input});return method==='resumes'?resumes:{id:'application-1'}}
  const api=new Function('ref','useRoute','useRouter','candidateRequest','ensureCandidateIdentity','onMounted','watch','ElMessage','crypto',script+'\nreturn {prepareApply,apply,uploadNewResume,isReferral,referrerName,applyOpen,applyError,selectedResume,job}')(
    value=>({value}),()=>({fullPath:'/jobs/job-1',query:{}}),()=>router,request,async()=>true,()=>{},()=>{},{success(){}},{randomUUID:()=> 'submission-1'})
  api.job.value={id:'job-1'}
  return {...api,calls,navigation}
}
test('existing resume submission sends this application referral details',async()=>{
  const h=harness();await h.prepareApply();h.isReferral.value=true;h.referrerName.value=' 张三 ';await h.apply()
  assert.deepEqual(h.calls.find(c=>c.method==='apply').input,{jobId:'job-1',resumeVersionId:'resume-1',idempotencyKey:'submission-1',confirmed:true,isReferral:true,referrerName:'张三'})
})
test('upload new resume carries application details even without existing resumes',async()=>{
  const h=harness([]);await h.prepareApply();assert.equal(h.applyOpen.value,true);assert.equal(h.navigation.length,0)
  h.isReferral.value=true;h.referrerName.value=' 李四 ';h.uploadNewResume()
  assert.deepEqual(h.navigation[0],{path:'/resume',query:{jobId:'job-1'},state:{applicationReferral:{jobId:'job-1',isReferral:true,referrerName:'李四'}}})
})
test('missing referrer blocks submission and navigation to upload',async()=>{
  const h=harness();await h.prepareApply();h.isReferral.value=true;h.referrerName.value='  ';await h.apply();h.uploadNewResume()
  assert.equal(h.applyError.value,'请填写推荐人姓名');assert.equal(h.navigation.length,0);assert.equal(h.calls.filter(c=>c.method==='apply').length,0)
})
test('disabled referral clears previous name and reopening starts a new application',async()=>{
  const h=harness();await h.prepareApply();h.referrerName.value='旧推荐人';await h.apply()
  assert.equal(h.calls.find(c=>c.method==='apply').input.referrerName,'')
  h.isReferral.value=true;await h.prepareApply();assert.equal(h.isReferral.value,false);assert.equal(h.referrerName.value,'')
})
