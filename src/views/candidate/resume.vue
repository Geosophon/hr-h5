<script setup lang="ts">
import {computed,onBeforeUnmount,onMounted,ref} from 'vue'
import {useRoute,useRouter} from 'vue-router'
import {ElMessage} from 'element-plus'
import {Loading} from '@element-plus/icons-vue'
import ResumeWorkspace from '@/components/resume/ResumeWorkspace.vue'
import ResumeDataEditor from '@/components/resume/ResumeDataEditor.vue'
import {normalizeResumeData,resumeFields,type ResumeData} from '../../domain/resumeData'
import {getJob} from '@/service/jobs'
import {candidateRequest,ensureCandidateIdentity,uploadResume,dateText} from '@/service/candidate'
const route=useRoute(),router=useRouter()
const preview=computed(()=>route.query.campaign==='campus2026')
const job=ref<any>(),ready=ref(false),busy=ref(false),uploading=ref(false),error=ref(''),privacy=ref<any>(),accepted=ref(false)
const uploaded=ref<any>(),parsed=ref<any>(),savedVersion=ref(''),history=ref<any[]>([])
// These details belong to the job application started in the confirmation dialog.
const referral=()=>{const draft=window.history.state?.applicationReferral;return job.value&&String(draft?.jobId)===String(job.value.id)?{isReferral:draft.isReferral===true,referrerName:String(draft.referrerName||'')}:undefined}
const resumeData=ref<ResumeData>(normalizeResumeData({}))
const name=computed(()=>String(resumeFields(resumeData.value).name||'')),phone=computed(()=>String(resumeFields(resumeData.value).phone||''))
const parsing=computed(()=>['pending','running'].includes(parsed.value?.state))
const canConfirm=computed(()=>uploaded.value&&!uploaded.value.autoSubmitted&&parsed.value&&!parsing.value&&['needs_review','needs_manual','blocked','failed'].includes(parsed.value.state)&&name.value.trim()&&phone.value.trim()&&!preview.value&&ready.value)
let requestGeneration=0,applicationKey=''
function adopt(result:any){if(result?.state==='needs_review')resumeData.value=normalizeResumeData(result.result?.resumeData||result.result)}
async function load(){busy.value=true;error.value='';try{
  if(preview.value){if(route.query.jobId)job.value=await getJob(String(route.query.jobId));return}
  if(!await ensureCandidateIdentity(route.fullPath))return
  ready.value=true;privacy.value=await candidateRequest('candidateAuth','policy')
  history.value=await candidateRequest('candidatePortal','resumes',{includeUploads:true})
  let selected:any
  if(route.query.uploadId){selected=(await candidateRequest('candidatePortal','resumes',{includeUploads:true,assetId:String(route.query.uploadId)}))[0];if(!selected)throw new Error('这份简历不可用或不属于当前登录身份');uploaded.value=selected;savedVersion.value=selected.resumeVersionId||'';if(selected.parseId){parsed.value=await candidateRequest('candidatePortal','resumeParse',{id:selected.parseId});adopt(parsed.value)}if(savedVersion.value&&parsed.value?.state==='needs_review'){const versions=await candidateRequest('candidatePortal','resumes');const saved=versions.find((v:any)=>String(v.id)===String(savedVersion.value));if(saved)resumeData.value=normalizeResumeData(saved.resumeData)}}
  const jobId=selected?.jobId||route.query.jobId
  if(jobId){try{job.value=await getJob(String(jobId))}catch(e:any){if(selected?.submittedApplicationId)job.value={id:String(jobId),title:selected.jobTitle};else throw e}}
  if(job.value&&!route.query.uploadId&&!referral())await router.replace({path:'/jobs/'+job.value.id,query:{apply:'1'}})
}catch(e:any){error.value=e.message}finally{busy.value=false}}
async function upload(event:Event){const input=event.target as HTMLInputElement;const file=input.files?.[0];input.value='';if(!file)return;if(preview.value){uploaded.value={fileName:file.name};parsed.value={state:'preview',message:'已选择文件。简历上传暂未开放，文件尚未上传。'};return}if(!ready.value)return;if(!accepted.value){ElMessage.info('请先阅读并同意招聘资料告知');return}const generation=++requestGeneration;uploading.value=true;error.value='';uploaded.value=undefined;parsed.value=undefined;resumeData.value=normalizeResumeData({});savedVersion.value='';applicationKey='';try{await candidateRequest('candidateAuth','acceptPolicy',{privacyVersion:privacy.value?.id,accepted:true});const result=await uploadResume(file,job.value?.id,referral());if(generation!==requestGeneration)return;uploaded.value=result;parsed.value={id:result.parseId,state:result.parseState,revision:result.parseRevision};ElMessage.success(result.applicationRecordId?'投递已提交，后台将自动解析并保存简历':'简历已上传，后台将自动解析并保存');await router.replace(result.applicationRecordId?'/applications/'+result.applicationRecordId:'/me')}catch(e:any){if(generation===requestGeneration)error.value=e.message}finally{if(generation===requestGeneration)uploading.value=false}}
async function confirm(){if(!canConfirm.value||busy.value)return;const number=phone.value.trim().replace(/[ ()-]/g,'');if(!/^\+?[1-9][0-9]{5,14}$/.test(number)){ElMessage.error('请核对有效手机号');return}busy.value=true;error.value='';try{if(!savedVersion.value){const result=await candidateRequest('candidatePortal','confirmResume',{assetId:uploaded.value.id,parseId:parsed.value.id,parseRevision:parsed.value.revision,name:name.value.trim(),phone:number,resumeData:resumeData.value,confirmed:true});savedVersion.value=result.id}if(job.value){if(!applicationKey)applicationKey=crypto.randomUUID();const result=await candidateRequest('candidatePortal','apply',{jobId:job.value.id,resumeVersionId:savedVersion.value,idempotencyKey:applicationKey,confirmed:true});router.replace('/applications/'+result.id)}else{ElMessage.success('简历已保存');router.replace('/me')}}catch(e:any){error.value=e.message}finally{busy.value=false}}
onMounted(load);onBeforeUnmount(()=>{requestGeneration++})
</script>
<template>
  <main class="candidate-page" :class="{'has-resume-preview':!!route.query.uploadId}" v-loading="busy">
    <header class="brand"><span class="brand-mark">HR</span><strong>{{route.query.uploadId?'已上传简历':'投递简历'}}</strong></header>
    <router-link class="candidate-back" :to="route.query.uploadId?'/me':job?{path:'/jobs/'+job.id,query:preview?{campaign:'campus2026'}:{}}:'/'">← {{route.query.uploadId?'我的申请':'返回职位'}}</router-link>
    <h1 class="resume-job-title">{{job?.title||'上传简历'}}</h1>
    <el-alert v-if="error" :title="error" type="error" :closable="false"/>
    <section v-if="!route.query.uploadId" class="candidate-form-card">
      <h2>{{job?'上传并投递简历':'上传简历'}}</h2><p class="candidate-muted">支持PDF、Word、PNG/JPG截图，最多10MB。{{job?'上传成功即完成本次投递。':'上传成功即保存原始简历。'}}后台自动解析并保存信息，您可以离开页面，稍后从“我的申请”查看状态。</p>
      <details v-if="privacy" class="privacy-copy"><summary>{{privacy.title}}</summary><p>{{privacy.content}}</p></details>
      <el-checkbox v-if="privacy" v-model="accepted" class="resume-consent">我已阅读并同意招聘资料告知，确认提交所上传的简历</el-checkbox>
      <label class="file-picker resume-upload"><input type="file" accept=".pdf,.docx,.doc,.png,.jpg,.jpeg" :disabled="uploading||busy||(!preview&&(!ready||!accepted))" @change="upload"/>{{job?'选择文件并投递':'选择文件并上传'}}</label>
    </section>
    <section v-if="uploaded" class="candidate-form-card">
      <p class="resume-file">{{uploaded.fileName}}</p>
      <div v-if="uploading" class="resume-status" role="status"><el-icon class="is-loading"><Loading/></el-icon>上传中…</div>
      <template v-else-if="parsing"><el-alert title="简历已保存，正在后台解析。您可以离开本页，稍后再查看。" type="info" :closable="false"/><el-button plain @click="load">刷新状态</el-button></template>
      <el-alert v-else-if="parsed" :title="parsed.state==='needs_review'?(uploaded.autoSubmitted?'简历信息已自动解析保存':'解析完成，请核对简历信息'):uploaded.autoSubmitted?'简历已收到，等待招聘人员处理':parsed.message||'解析未完成，可手工补充简历信息'" :type="parsed.state==='needs_review'?'success':'info'" :closable="false"/>
      <router-link v-if="uploaded.submittedApplicationId" class="candidate-back" :to="'/applications/'+uploaded.submittedApplicationId">查看投递进度 →</router-link>
    </section>
    <section v-if="uploaded&&route.query.uploadId" class="candidate-form-card candidate-resume-workspace"><ResumeWorkspace :record="{assetId:uploaded.id,fileName:uploaded.fileName}"><template v-if="!parsing&&!uploading&&(!uploaded.autoSubmitted||parsed?.state==='needs_review')">
      <h2>{{uploaded.autoSubmitted?'已保存的简历信息':'核对简历信息'}}</h2>
      <p class="candidate-muted">{{uploaded.autoSubmitted?'以下九部分内容已从原始简历中提取并保存。':'姓名和电话必填，请核对九个部分，缺失信息可补充。'}}</p>
      <ResumeDataEditor v-model="resumeData" :disabled="!!savedVersion||uploaded.autoSubmitted"/>
      </template><el-alert v-else title="原件已保存，解析资料尚未就绪，可先查看原简历。" type="info" :closable="false"/><template v-if="!uploaded.autoSubmitted&&!parsing&&!uploading" #footer><el-button class="full-button" type="primary" :disabled="!canConfirm" :loading="busy" @click="confirm">{{job?'确认简历并投递':'确认保存简历'}}</el-button></template></ResumeWorkspace>
    </section>
    <section v-if="!route.query.uploadId&&history.length" class="candidate-form-card"><h2>已上传简历</h2><router-link v-for="item in history" :key="item.id" :to="{path:'/resume',query:{uploadId:item.id}}" class="candidate-resume-row"><div><strong>{{item.fileName}}</strong><small>{{item.jobTitle||'简历资料'}} · {{dateText(item.foundTime)}}</small></div><span>{{item.stateLabel}} →</span></router-link></section>
    <footer>智子HR招聘系统</footer>
  </main>
</template>
<style scoped>.resume-job-title{font-size:24px;line-height:1.5;margin:20px 0}.resume-consent.el-checkbox{display:flex;align-items:flex-start;margin-right:0}.resume-consent :deep(.el-checkbox__label){min-width:0;line-height:24px}.resume-consent :deep(.el-checkbox__input){flex-shrink:0;margin-top:calc((24px - var(--el-checkbox-input-height,14px))/2)}.resume-upload{display:flex;margin:20px 0;flex-wrap:wrap}.resume-file{font-size:14px;overflow-wrap:anywhere}.resume-status{display:flex;align-items:center;gap:10px;padding:18px;border-radius:10px;background:#eff6ff;color:#2563eb;font-size:14px}.resume-status .el-icon{font-size:18px}</style>

<style scoped>.candidate-page.has-resume-preview{max-width:1600px}.candidate-resume-workspace{height:78dvh;min-height:520px;display:flex;flex-direction:column}@media(max-width:1000px){.candidate-resume-workspace{height:85dvh;min-height:500px}}</style>
