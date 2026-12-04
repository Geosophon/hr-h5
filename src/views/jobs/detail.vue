<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { candidateRequest, ensureCandidateIdentity } from '@/service/candidate'
import { ElMessage } from 'element-plus'
import { getJob, JobError, targetLabels, educationLabels, type PublicJob } from '@/service/jobs'
const router=useRouter(),route=useRoute(),job=ref<PublicJob>(),loading=ref(true),unavailable=ref(false),failed=ref(false)
let sequence=0
async function load() {
  const requestSequence=++sequence;loading.value=true;unavailable.value=false;failed.value=false;job.value=undefined
  try { const value=await getJob(String(route.params.id));if(requestSequence===sequence)job.value=value }
  catch(e) { if(requestSequence===sequence){unavailable.value=e instanceof JobError && [400,404].includes(e.code);failed.value=!unavailable.value} }
  finally { if(requestSequence===sequence)loading.value=false }
}
const isReferral=ref(false),referrerName=ref('')
const applying=ref(false),applyOpen=ref(false),resumeVersions=ref<any[]>([]),selectedResume=ref(''),applyError=ref('')
let idempotencyKey=''
async function prepareApply(){
  if(job.value?.isSample){router.push({path:'/resume',query:{campaign:'campus2026',jobId:job.value.id}});return}
  applyError.value='';isReferral.value=false;referrerName.value='';applying.value=true
  try{if(!await ensureCandidateIdentity(route.fullPath))return;resumeVersions.value=await candidateRequest('candidatePortal','resumes');selectedResume.value=resumeVersions.value[0]?.id||'';idempotencyKey=crypto.randomUUID();applyOpen.value=true}catch(e:any){applyError.value=e.message}finally{applying.value=false}
}
function uploadNewResume(){
  if(isReferral.value&&!referrerName.value.trim()){applyError.value='请填写推荐人姓名';return}
  applyOpen.value=false
  router.push({path:'/resume',query:{jobId:job.value!.id},state:{applicationReferral:{jobId:job.value!.id,isReferral:isReferral.value,referrerName:isReferral.value?referrerName.value.trim():''}}})
}
async function apply(){if(applying.value)return;applyError.value='';if(isReferral.value&&!referrerName.value.trim()){applyError.value='请填写推荐人姓名';return}applying.value=true;try{const result=await candidateRequest('candidatePortal','apply',{jobId:job.value?.id,resumeVersionId:selectedResume.value,idempotencyKey,confirmed:true,isReferral:isReferral.value,referrerName:isReferral.value?referrerName.value.trim():''});ElMessage.success('投递已提交');applyOpen.value=false;router.push('/applications/'+result.id)}catch(e:any){applyError.value=e.message}finally{applying.value=false}}
onMounted(async()=>{await load();if(job.value&&route.query.apply==='1')await prepareApply()});watch(()=>route.params.id,load)
</script>
<template>
  <main class="candidate-page candidate-detail">
    <header class="brand"><span class="brand-mark">HR</span><strong>人才招聘</strong></header><router-link :to="job?.isSample?'/?campaign=campus2026':'/'" class="candidate-back">← 返回职位列表</router-link>
    <div v-if="loading" class="status-card" role="status">正在加载职位…</div>
    <section v-else-if="unavailable" class="status-card"><h2>职位已停招或暂未开放</h2><p>欢迎返回列表查看其他开放职位。</p><router-link to="/" class="candidate-back">查看开放职位 →</router-link></section>
    <section v-else-if="failed" class="status-card" role="alert"><h2>职位暂时无法加载</h2><el-button @click="load">重新加载</el-button></section>
    <template v-else-if="job">
      <article class="job-detail-card"><span class="eyebrow">{{ job.jobCode }}</span><h1>{{ job.title }}</h1><p class="job-detail-summary">{{[job.departmentName,job.location].filter(Boolean).join(' · ')||'工作地点待确认'}}</p><div class="job-tags"><span>{{job.targetLabel||targetLabels[job.targetType]}}</span><span>{{job.educationLabel||educationLabels[job.education]}}</span><span>{{job.headcountText||(job.headcount?'招聘'+job.headcount+'人':'若干')}}</span></div><p v-if="job.salaryText" class="job-salary">{{ job.salaryText }}</p>
        <dl class="job-detail-facts"><dt>职位分类</dt><dd>{{job.categoryName||'待分类'}}</dd><dt>一般面试时长</dt><dd>{{job.interviewDurationMinutes||30}}分钟</dd><dt>初面方式</dt><dd>数字人或者人工</dd><template v-if="job.major"><dt>专业要求</dt><dd>{{ job.major }}</dd></template><template v-if="job.experienceText"><dt>经验要求</dt><dd>{{ job.experienceText }}</dd></template></dl>
        <section><h2>岗位职责</h2><p class="job-rich-text">{{ job.responsibilities }}</p></section><section><h2>任职要求</h2><p class="job-rich-text">{{ job.requirements }}</p></section><section v-if="job.publicNote"><h2>补充说明</h2><p class="job-rich-text">{{ job.publicNote }}</p></section>
        <small v-if="!job.isSample" class="job-published-at">发布日期 {{ job.publishedAt?.slice(0,10) }}</small>
      </article><aside class="candidate-notice">具体安排以招聘人员通知为准。</aside><el-alert v-if="applyError" :title="applyError" type="error" :closable="false"/><div class="candidate-apply-bar"><p>{{job.isSample?'上传简历，核对姓名和电话':job.title}}</p><el-button class="full-button" type="primary" :loading="applying" @click="prepareApply">投递此职位</el-button></div>
    </template><el-dialog v-model="applyOpen" title="确认投递" width="min(480px,92vw)"><p>{{resumeVersions.length?'选择已确认的简历版本，投递时会保存当前职位和简历快照。':'请先填写本次投递信息，再上传新简历完成投递。'}}</p><el-select v-if="resumeVersions.length" v-model="selectedResume" placeholder="选择简历版本"><el-option v-for="resume in resumeVersions" :key="resume.id" :value="resume.id" :label="'v'+resume.versionNo+' · '+resume.fileName"/></el-select><el-button link type="primary" @click="uploadNewResume">上传新简历</el-button><el-form label-position="top" class="apply-referral-form">
      <el-form-item label="是否内推"><el-switch v-model="isReferral" aria-label="是否内推" active-text="是" inactive-text="否" :disabled="applying" @change="referrerName='';applyError=''"/></el-form-item>
      <el-form-item v-if="isReferral" label="推荐人" required><el-input v-model="referrerName" aria-label="推荐人" placeholder="请输入推荐人姓名" maxlength="80" show-word-limit :disabled="applying"/></el-form-item>
    </el-form><el-alert v-if="applyError" :title="applyError" type="error" :closable="false"/><template #footer><el-button @click="applyOpen=false">取消</el-button><el-button type="primary" :loading="applying" :disabled="!selectedResume" @click="apply">确认投递</el-button></template></el-dialog><footer>智子HR招聘系统</footer>
  </main>
</template>

<style scoped>
.apply-referral-form{margin-top:20px}.candidate-detail{padding-bottom:130px}.job-detail-facts{grid-template-columns:110px minmax(0,1fr)}.job-detail-facts dt{white-space:nowrap}.candidate-apply-bar{position:fixed;z-index:20;bottom:0;left:0;right:0;max-width:720px;margin:0 auto;background:#fff;border-top:1px solid #e2e8f0;box-shadow:0 -4px 18px #1f293708;padding:14px 20px max(14px,env(safe-area-inset-bottom));display:flex;align-items:center;gap:16px}.candidate-apply-bar p{flex:1;margin:0;font-size:13px;color:#64748b;line-height:1.6}.candidate-apply-bar .full-button{width:180px;margin:0;flex:none}@media(max-width:560px){.candidate-apply-bar{padding-left:14px;padding-right:14px;gap:12px}.candidate-apply-bar .full-button{width:148px}}
</style>
