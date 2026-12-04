<script setup lang="ts">
import {computed,ref,watch} from 'vue'
import {useRoute,useRouter} from 'vue-router'
import QRCode from 'qrcode'
import logoUrl from '@/assets/geosophon-logo.png'
import {ensureCandidateIdentity,isWechatBrowser,safeCandidateReturnTo,loadCandidateAuthMode} from '@/service/candidate'
const route=useRoute(),router=useRouter(),busy=ref(false),error=ref(''),copied=ref(false),qr=ref('')
const returnTo=computed(()=>safeCandidateReturnTo(route.query.returnTo||'/me'))
const showQr=computed(()=>route.query.view==='qr'||!isWechatBrowser)
const entry=computed(()=>new URL(import.meta.env.VITE_APP_WECHAT_ENTRY_URL||import.meta.env.BASE_URL,window.location.origin).href)
function createQr(value:string){
  const canvas=document.createElement('canvas')
  canvas.width=768;canvas.height=768
  const context=canvas.getContext('2d')
  if(!context)throw new Error('二维码画布不可用')
  const {modules}=QRCode.create(value,{errorCorrectionLevel:'H'})
  const count=modules.size,step=Math.floor(canvas.width/(count+8)),offset=(canvas.width-count*step)/2,color='#123b70'
  context.fillStyle='#fff';context.fillRect(0,0,canvas.width,canvas.height)
  context.fillStyle=color
  for(let row=0;row<count;row++)for(let col=0;col<count;col++){
    if(!modules.get(row,col))continue
    if(row<7&&(col<7||col>=count-7)||row>=count-7&&col<7)continue
    const x=offset+col*step,y=offset+row*step
    if(modules.isReserved(row,col))context.fillRect(x,y,step,step)
    else{context.beginPath();context.arc(x+step/2,y+step/2,step*0.47,0,Math.PI*2);context.fill()}
  }
  function roundedSquare(x:number,y:number,size:number,radius:number,fill:string){
    context!.fillStyle=fill;context!.beginPath();context!.moveTo(x+radius,y)
    context!.arcTo(x+size,y,x+size,y+size,radius)
    context!.arcTo(x+size,y+size,x,y+size,radius)
    context!.arcTo(x,y+size,x,y,radius)
    context!.arcTo(x,y,x+size,y,radius)
    context!.closePath();context!.fill()
  }
  for(const [row,col] of [[0,0],[0,count-7],[count-7,0]]){
    const x=offset+col*step,y=offset+row*step
    roundedSquare(x,y,step*7,step*1.2,color)
    roundedSquare(x+step,y+step,step*5,step*0.7,'#fff')
    roundedSquare(x+step*2,y+step*2,step*3,step*0.6,color)
  }
  return canvas.toDataURL('image/png')
}
let qrGeneration=0
watch([entry,showQr],async ([value,displayQr])=>{
  const generation=++qrGeneration;qr.value='';copied.value=false
  if(!displayQr)return
  try{const result=await createQr(value);if(generation===qrGeneration)qr.value=result}
  catch{if(generation===qrGeneration)error.value='二维码暂时无法生成，请复制链接在浏览器中打开'}
},{immediate:true})
async function prepare(){
  if(route.query.view!=='qr'){
    try{if(await loadCandidateAuthMode()==='phone_sms'){await router.replace({path:'/login',query:{returnTo:returnTo.value}});return}}
    catch(e:unknown){error.value=e instanceof Error?e.message:'身份入口暂不可用';return}
  }
  if(showQr.value)return
  busy.value=true;error.value=''
  try{if(await ensureCandidateIdentity(returnTo.value))await router.replace(returnTo.value)}
  catch(e:unknown){error.value=e instanceof Error?e.message:'微信身份暂未确认，请重试'}finally{busy.value=false}
}
async function copy(){try{await navigator.clipboard.writeText(entry.value);copied.value=true}catch{error.value='复制失败，请重试或扫描上方二维码'}}
watch([showQr,returnTo],prepare,{immediate:true})
</script>
<template>
  <main class="candidate-page wechat-entry">
    <header class="brand"><img class="brand-logo" :src="logoUrl" alt="Geosophon" width="144" height="44"/><strong>人才招聘</strong></header>
    <router-link class="candidate-back" to="/">← 浏览职位</router-link>
    <section class="candidate-form-card" v-loading="busy">
      <h1>{{route.query.view==='qr'?'招聘二维码':showQr?'请在微信中打开':'正在确认微信身份'}}</h1>
      <template v-if="showQr">
        <p class="candidate-muted">扫描下方二维码，浏览招聘职位并选择岗位投递。</p>
        <p class="candidate-muted">投递简历时，请使用<strong>简历上的手机号</strong>接收短信验证码，方便后续在“我的申请”中随时查看简历状态和招聘进度。</p>
      </template>
      <p v-else class="candidate-muted">系统将识别当前微信身份并返回原页面。</p>
      <el-alert v-if="error" :title="error" type="error" :closable="false"/>
      <el-button v-if="!showQr" type="primary" :loading="busy" @click="prepare">重新确认微信身份</el-button>
      <template v-else><div class="qr-box"><img v-if="qr" :src="qr" width="256" height="256" alt="扫码查看职位列表"/><p v-else>正在生成二维码…</p></div><p><strong>支持微信或其他浏览器打开</strong></p><p class="candidate-muted">手机上可保存二维码后识别，或点击“复制链接”，在浏览器中打开。</p><div class="entry-actions"><el-button type="primary" @click="copy">{{copied?'已复制，请在浏览器中打开':'复制链接'}}</el-button></div></template>
    </section><footer>智子HR招聘系统</footer>
  </main>
</template>
<style scoped>.wechat-entry{max-width:540px}.brand-logo{display:block;width:144px;height:auto;object-fit:contain}.wechat-entry h1{font-size:26px}.wechat-entry .el-alert{margin:12px 0}.qr-box{display:flex;justify-content:center;align-items:center;min-height:256px;margin:16px 0}.qr-box img{display:block;max-width:100%;height:auto}.entry-actions{display:flex;justify-content:flex-end;margin-top:16px}</style>
