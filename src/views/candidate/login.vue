<script setup lang="ts">
import {ref,onBeforeUnmount,onMounted} from 'vue'
import {useRoute,useRouter} from 'vue-router'
import SliderCaptcha from '@/components/candidate/SliderCaptcha.vue'
import type {SliderChallenge,SliderTrack} from '@/components/candidate/SliderCaptcha.vue'
import {candidateRequest,candidateSession,ensureCandidateIdentity,safeCandidateReturnTo} from '@/service/candidate'
const route=useRoute(),router=useRouter()
const phone=ref(''),code=ref(''),challengeId=ref(''),sentPhone=ref(''),busy=ref(false),error=ref(''),countdown=ref(0)
const sliderOpen=ref(false),slider=ref<SliderChallenge>(),sliderPhone=ref(''),sliderError=ref('')
const timer=window.setInterval(()=>{if(countdown.value>0)countdown.value--},1000)
onBeforeUnmount(()=>window.clearInterval(timer))
onMounted(async()=>{try{if(await ensureCandidateIdentity(safeCandidateReturnTo(route.query.returnTo||'/me')))await router.replace(safeCandidateReturnTo(route.query.returnTo||'/me'))}catch(e:unknown){error.value=e instanceof Error?e.message:'身份入口暂不可用'}})
function phoneValid(){if(!/^1[3-9]\d{9}$/.test(phone.value))throw new Error('请输入正确的手机号')}
async function run(action:()=>Promise<void>){if(busy.value)return;busy.value=true;error.value='';try{await action()}catch(e:unknown){error.value=e instanceof Error?e.message:'操作失败，请重试'}finally{busy.value=false}}
async function prepareSlider(){
  if(busy.value||countdown.value>0)return
  await run(async()=>{phoneValid();sliderOpen.value=true;sliderError.value='';slider.value=undefined;sliderPhone.value=phone.value
    try{const result=await candidateRequest('candidateAuth','captcha',{phone:sliderPhone.value});if(result?.type!=='SLIDER'||!result.backgroundImage||!result.templateImage)throw new Error('滑块服务尚未更新，请稍后重试');slider.value=result}catch(e:unknown){sliderError.value=e instanceof Error?e.message:'滑块加载失败，请重试'}
  })
}
async function send(track:SliderTrack){
  if(busy.value||!slider.value)return
  busy.value=true;error.value='';sliderError.value=''
  try{
    phoneValid();if(phone.value!==sliderPhone.value)throw new Error('手机号已变化，请重新验证')
    const result=await candidateRequest('candidateAuth','send',{phone:sliderPhone.value,captchaId:slider.value.captchaId,captchaTrack:track})
    challengeId.value=result.challengeId;sentPhone.value=sliderPhone.value;countdown.value=result.retryAfter;code.value='';sliderOpen.value=false
  }catch(e:unknown){sliderError.value=e instanceof Error?e.message:'验证失败，请刷新重试'}finally{slider.value=undefined;busy.value=false}
}
async function login(){phoneValid();if(!challengeId.value||sentPhone.value!==phone.value)throw new Error('请先为当前手机号获取短信验证码');if(!/^\d{6}$/.test(code.value))throw new Error('请输入六位短信验证码');candidateSession.value=await candidateRequest('candidateAuth','login',{phone:phone.value,challengeId:challengeId.value,code:code.value});await router.replace(safeCandidateReturnTo(route.query.returnTo||'/me'))}
</script>
<template><main class="candidate-page phone-login"><header class="brand"><span class="brand-mark">HR</span><strong>人才招聘</strong></header><router-link class="candidate-back" to="/">← 浏览职位</router-link><section class="candidate-form-card"><h1>手机号验证</h1><p class="candidate-muted">验证本人手机号后继续投递或查看申请。同一浏览器内30天免重复验证。</p><el-alert v-if="error" :title="error" type="error" :closable="false"/><el-form label-position="top" @submit.prevent="run(login)"><el-form-item label="手机号"><el-input v-model="phone" type="tel" maxlength="11" autocomplete="tel" placeholder="请输入本人手机号" :disabled="busy||sliderOpen"/></el-form-item><el-form-item label="短信验证码"><div class="sms-input"><el-input v-model="code" inputmode="numeric" maxlength="6" autocomplete="one-time-code" placeholder="六位短信验证码" :disabled="busy"/><el-button :disabled="busy||countdown>0" @click="prepareSlider">{{countdown>0?countdown+'秒后重发':'发送验证码'}}</el-button></div></el-form-item><p v-if="countdown>0" class="candidate-muted" role="status">验证码已发送，请查看手机短信。</p><el-button class="full-button" type="primary" native-type="submit" :loading="busy">验证并继续</el-button></el-form></section><el-dialog v-model="sliderOpen" title="完成安全验证" width="min(390px,94vw)" :show-close="!busy" :close-on-click-modal="!busy" :close-on-press-escape="!busy" @closed="slider=undefined"><div v-loading="busy" class="slider-body"><el-alert v-if="sliderError" :title="sliderError" type="error" :closable="false"/><SliderCaptcha v-if="slider" :challenge="slider" :disabled="busy" @complete="send"/><p v-else-if="!sliderError" class="candidate-muted">正在加载滑块…</p></div><template #footer><el-button :disabled="busy" @click="sliderOpen=false">取消</el-button><el-button :disabled="busy" @click="prepareSlider">刷新拼图</el-button></template></el-dialog><footer>智子HR招聘系统</footer></main></template>
<style scoped>.phone-login{max-width:540px}.el-alert{margin-bottom:16px}.sms-input{display:flex;gap:8px;width:100%;align-items:center}.sms-input .el-input{min-width:0}.slider-body{min-height:100px}</style>
