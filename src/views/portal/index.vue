<script setup lang="ts">
import { onMounted, ref } from 'vue'
import logoUrl from '@/assets/geosophon-logo.png'
import { listJobs, targetLabels, educationLabels, type PublicJob } from '@/service/jobs'
const jobs = ref<PublicJob[]>([]), keyword=ref(''), targetType=ref(''), categoryId=ref(''), categories=ref<{label:string;value:string}[]>([]), page=ref(1), count=ref(0)
const sampleInfo=ref<{companyName:string;campaign:string}>()
const loading=ref(false), error=ref(false), pageSize=12
let sequence=0
async function load(reset=false) {
  if(reset) page.value=1
  const requestSequence=++sequence
  loading.value=true;error.value=false
  try { const result=await listJobs({page:page.value,pageSize,keyword:keyword.value,targetType:targetType.value,categoryId:categoryId.value}); if(requestSequence!==sequence)return; jobs.value=result.data;categories.value=result.categories||[];count.value=Number(result.pageInfo.count);sampleInfo.value=result.sampleInfo }
  catch { if(requestSequence===sequence)error.value=true }
  finally { if(requestSequence===sequence)loading.value=false }
}
onMounted(()=>load())
</script>
<template>
  <main class="candidate-page">
    <header class="brand"><img class="brand-logo" :src="logoUrl" alt="Geosophon" width="144" height="44"/><strong>{{sampleInfo?.companyName||'人才招聘'}}</strong><router-link to="/me" class="candidate-account-link">我的申请</router-link></header>
    <section class="hero"><span class="eyebrow">{{sampleInfo?'校园招聘 · 加入我们':'发现机会 · 加入我们'}}</span><h1 v-if="sampleInfo">{{sampleInfo.campaign}}</h1><h1 v-else>让专业找到<br />更好的舞台</h1><p>了解正在招聘的职位，找到与你的能力和期待契合的机会。</p></section>
    <nav class="candidate-quick-links"><router-link to="/company">关于公司</router-link><router-link to="/claim">绑定线下简历</router-link><router-link to="/wechat?view=qr">招聘二维码</router-link></nav>
    <section aria-labelledby="jobs-heading" class="public-jobs">
      <div class="jobs-section-heading"><h2 id="jobs-heading">{{sampleInfo?'招聘岗位':'开放职位'}}</h2><span v-if="!error">{{ count }} {{sampleInfo?'个岗位方向':'个机会'}}</span></div>
      <form class="job-search" @submit.prevent="load(true)"><el-input v-model="keyword" placeholder="搜索职位或工作地点" aria-label="搜索职位或工作地点" clearable :maxlength="120" /><el-select v-if="categories.length" v-model="categoryId" aria-label="职位分类" placeholder="职位分类" clearable @change="load(true)"><el-option v-for="category in categories" :key="category.value" :label="category.label" :value="category.value"/></el-select><el-select v-model="targetType" aria-label="招聘对象" placeholder="招聘对象" clearable @change="load(true)"><el-option v-for="(label,value) in targetLabels" :key="value" :label="label" :value="value" /></el-select><el-button type="primary" native-type="submit" :loading="loading">查询</el-button></form>
      <div v-if="loading" class="status-card" role="status">正在获取职位…</div>
      <div v-else-if="error" class="status-card" role="alert"><h3>暂时无法获取职位</h3><p>请稍后重试。</p><el-button @click="load()">重新加载</el-button></div>
      <div v-else-if="!jobs.length" class="status-card empty-jobs"><h3>{{ keyword || targetType ? '暂无匹配职位' : '暂无开放职位' }}</h3><p>{{ keyword || targetType ? '试试调整筛选条件。' : '新的招聘机会发布后会显示在这里，欢迎稍后查看。' }}</p></div>
      <div v-else class="job-cards"><router-link v-for="job in jobs" :key="job.id" :to="{path:'/jobs/'+job.id,query:job.isSample?{campaign:'campus2026'}:{}}" class="public-job-card"><div class="public-job-card__top"><h3>{{ job.title }}</h3><span class="job-arrow">↗</span></div><p>{{[job.departmentName,job.location].filter(Boolean).join(' · ')||'工作地点待确认'}}</p><p v-if="job.isSample">{{job.categoryName}}</p><div class="job-tags"><span>{{ job.targetLabel||targetLabels[job.targetType] }}</span><span>{{ job.educationLabel||educationLabels[job.education] }}</span><span>{{job.headcountText||(job.headcount?job.headcount+'人':'若干')}}</span></div><div v-if="job.salaryText" class="job-salary">{{ job.salaryText }}</div><small>查看职位详情</small></router-link></div>
      <el-pagination v-if="count>pageSize && !error" v-model:current-page="page" :total="count" :page-size="pageSize" layout="prev, pager, next" @current-change="load()" />
    </section>
    <aside class="candidate-notice">职位信息以本次招聘安排为准。</aside>
    <footer>智子HR招聘系统</footer>
  </main>
</template>
<style scoped>
.brand-logo{display:block;width:144px;max-width:38vw;height:auto;object-fit:contain}
</style>
