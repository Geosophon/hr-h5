import axios from 'axios'
import { ref } from 'vue'
import { prepareUploadImage } from '../domain/imageUpload'
export interface CandidateSession { candidateId:string; csrf:string; developmentOnly:boolean; identityProvider?:string }
export const candidateSession=ref<CandidateSession|null>(null)
const http=axios.create({baseURL:import.meta.env.VITE_APP_BUSI_HOST,withCredentials:true,timeout:20000})
export class CandidateError extends Error { constructor(public code:number,message:string){super(message)} }
export async function candidateRequest(menu:string,method:string,input:Record<string,unknown>={}) {
  const headers=candidateSession.value?.csrf?{'X-HR-CSRF':candidateSession.value.csrf}:{}
  try {
    const response=await http.post(`/hr/h5/${menu}/${method}`,{[`${menu}.${method}`]:input},{headers})
    if(![0,200].includes(response.data.code))throw new CandidateError(response.data.code,response.data.msg||'操作暂时失败')
    const entry=response.data.data?.[`${menu}.${method}`]??response.data.data
    return entry?.data??entry
  }catch(e:any){const error=e instanceof CandidateError?e:new CandidateError(e.response?.data?.code||e.response?.status||500,e.response?.data?.msg||'服务暂不可用，请稍后重试');if(error.code===401){candidateSession.value=null;if(menu!=='candidateAuth'){const router=(await import('@/router')).default;await ensureCandidateIdentity(router.currentRoute.value.fullPath)}}throw error}
}
let boot:Promise<CandidateSession|null>|undefined
export async function ensureCandidate(){
  if(candidateSession.value)return candidateSession.value
  if(!boot)boot=candidateRequest('candidateAuth','session').then(value=>candidateSession.value=value).catch(()=>null).finally(()=>boot=undefined)
  return boot
}
export async function candidateLogout(){await candidateRequest('candidateAuth','logout');candidateSession.value=null}
export async function uploadCandidateFile(file:File,purpose:'resume'|'photo',interviewId?:string,jobId?:string,referral?:{isReferral:boolean;referrerName:string}){
  file=await prepareUploadImage(file,purpose==='photo'?2*1024*1024:10*1024*1024)
  const permit=await candidateRequest('candidatePortal','prepareUpload',{fileName:file.name,size:file.size,purpose,...(interviewId?{interviewId}:{}),...(jobId?{jobId}:{}),...referral})
  const data=new FormData();data.append('file',file)
  const response=await http.post(permit.path,data,{headers:{'X-HR-Asset-Ticket':permit.ticket}})
  if(![0,200].includes(response.data.code))throw new CandidateError(response.data.code,response.data.msg||'文件上传失败')
  return response.data.data
}
export const uploadResume=(file:File,jobId?:string,referral?:{isReferral:boolean;referrerName:string})=>uploadCandidateFile(file,'resume',undefined,jobId,referral)
export async function downloadCandidateAsset(assetId:string){
  const permit=await candidateRequest('candidatePortal','download',{assetId})
  const response=await http.get(permit.path,{headers:{'X-HR-Asset-Ticket':permit.ticket},responseType:'blob'})
  if(response.data.type.includes('json')){const fail=JSON.parse(await response.data.text());throw new CandidateError(fail.code,fail.msg)}
  const url=URL.createObjectURL(response.data);const link=document.createElement('a');link.href=url;link.download=permit.fileName;link.click();setTimeout(()=>URL.revokeObjectURL(url),10000)
}
export function dateText(value?:string){if(!value)return '—';return new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',dateStyle:'medium',timeStyle:'short'}).format(new Date(value))}

export const candidateIdentityProvider=ref('wechat_mp')
export async function loadCandidateAuthMode(){
  const result=await candidateRequest('candidateAuth','methods')
  candidateIdentityProvider.value=result.identityProvider
  return result.identityProvider as string
}
export const isWechatBrowser=/MicroMessenger/i.test(navigator.userAgent)
export function safeCandidateReturnTo(value:unknown){
  const path=typeof value==='string'?value:'/'
  if(!path.startsWith('/')||path.startsWith('//')||/[\\\r\n]/.test(path))return '/'
  const target=new URL(path,window.location.origin)
  if(target.origin!==window.location.origin||['/login','/wechat'].includes(target.pathname))return '/'
  return target.pathname+target.search+target.hash
}
export async function ensureCandidateIdentity(returnTo:string){
  const provider=await loadCandidateAuthMode()
  const session=await ensureCandidate()
  if(session?.identityProvider===provider)return true
  if(provider==='phone_sms'){
    const router=(await import('@/router')).default
    await router.replace({path:'/login',query:{returnTo:safeCandidateReturnTo(returnTo)}})
    return false
  }
  if(isWechatBrowser){
    if(session?.identityProvider==='wechat_mp')return true
    const result=await candidateRequest('candidateAuth','wechatUrl',{returnTo})
    const target=new URL(result.url)
    if(target.origin!=='https://open.weixin.qq.com'||target.pathname!=='/connect/oauth2/authorize')throw new CandidateError(502,'微信身份入口暂未准备好')
    window.location.assign(target.href)
  }else{
    const router=(await import('@/router')).default
    await router.replace({path:'/wechat',query:{returnTo:safeCandidateReturnTo(returnTo)}})
  }
  return false
}

export function candidateNoticeText(text?:string){return text==='请登录招聘系统查看并确认最新安排'?'请查看最新面试安排，并按页面提示确认。':text==='请登录招聘系统查看最新安排'?'请查看最新招聘安排。':text||''}

/** Upload only the JPEG belonging to a backend-issued RTC capture task. */
export async function uploadRtcCapture(file:File,permit:{path:string;ticket:string}){
  if(permit.path!=='/candidate-assets/upload')throw new CandidateError(400,'采集上传入口无效')
  const body=new FormData();body.append('file',file)
  const response=await http.post(permit.path,body,{headers:{'X-HR-Asset-Ticket':permit.ticket}})
  if(![0,200].includes(response.data.code))throw new CandidateError(response.data.code,response.data.msg||'照片保存失败')
  return response.data.data
}
