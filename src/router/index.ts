import { createRouter, createWebHashHistory } from 'vue-router'
import { isWechatBrowser, loadCandidateAuthMode } from '@/service/candidate'
const router=createRouter({ history: createWebHashHistory(import.meta.env.BASE_URL), routes: [
  { path: '/live-interview/:appointmentId', component: () => import('@/views/candidate/live-interview.vue') },
  { path: '/claim', component: () => import('@/views/candidate/claim.vue') },
  { path: '/company', component: () => import('@/views/company/index.vue') },
  { path: '/interview/:id', component: () => import('@/views/candidate/interview.vue') },
  { path: '/login', component: () => import('@/views/candidate/login.vue') },
  { path: '/wechat', component: () => import('@/views/candidate/wechat.vue') },
  { path: '/resume', component: () => import('@/views/candidate/resume.vue') },
  { path: '/privacy', component: () => import('@/views/candidate/privacy.vue') },
  { path: '/me', component: () => import('@/views/candidate/me.vue') },
  { path: '/applications/:id', component: () => import('@/views/candidate/application.vue') },
  { path: '/jobs/:id', component: () => import('@/views/jobs/detail.vue') },
  { path: '/', component: () => import('@/views/portal/index.vue') },
  { path: '/:pathMatch(.*)*', redirect: '/' },
] })

router.beforeEach(async to=>{
  let sms=false
  try{sms=await loadCandidateAuthMode()==='phone_sms'}catch{/* 身份服务维护时仍允许公开职位浏览，个人业务会再次校验。 */}
  if(sms)return true
  if(to.path==='/login')return {path:'/wechat',query:to.query,replace:true}
  if(import.meta.env.MODE==='production'&&to.path==='/'&&!isWechatBrowser){
    let allowPreview=false
    try{allowPreview=window.sessionStorage.getItem('code')==='002005008'}catch{/* 存储不可用时继续提示微信打开。 */}
    if(!allowPreview)return {path:'/wechat',query:{returnTo:to.fullPath},replace:true}
  }
  const publicPage=to.path==='/'||to.path==='/company'||to.path==='/wechat'||to.path.startsWith('/jobs/')
  if(isWechatBrowser||publicPage||to.path==='/resume'&&to.query.campaign==='campus2026')return true
  return {path:'/wechat',query:{returnTo:to.fullPath},replace:true}
})
export default router
