<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { publicCompany, type PublicCompany } from '@/service/company'
const company=ref<PublicCompany|null>(),busy=ref(false),error=ref('')
async function load(){busy.value=true;error.value='';try{company.value=await publicCompany()}catch(e:unknown){error.value=e instanceof Error?e.message:'公司介绍暂时无法获取'}finally{busy.value=false}}
onMounted(load)
</script>
<template><main class="candidate-page" v-loading="busy"><header class="brand"><span class="brand-mark">HR</span><strong>关于公司</strong></header><router-link to="/" class="candidate-back">← 查看招聘职位</router-link><el-alert v-if="error" :title="error" type="error" :closable="false"/><article v-if="company?.name" class="candidate-form-card"><h1>{{company.name}}</h1><p class="summary">{{company.summary}}</p><div class="company-copy">{{company.content}}</div><p v-if="company.contact" class="company-contact">招聘联系：{{company.contact}}</p></article><el-empty v-else-if="!busy&&!error" description="公司介绍正在准备中"/><footer>智子HR招聘系统</footer></main></template>
<style scoped>h1{font-size:28px;line-height:1.5}.summary{font-size:16px;color:#64748b;line-height:1.8}.company-copy{white-space:pre-wrap;overflow-wrap:anywhere;line-height:2;font-size:15px}.company-contact{white-space:pre-wrap;border-top:1px solid #e2e8f0;padding-top:20px;color:#64748b;font-size:14px}</style>
