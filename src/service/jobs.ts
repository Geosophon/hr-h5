import axios from 'axios'
export interface PublicJob {
  id: string; title: string; jobCode: string; departmentName: string; location: string; headcount: number | null
  targetType: string; education: string; major: string; salaryText: string; experienceText: string
  responsibilities?: string; requirements?: string; publicNote?: string; versionNo: number; publishedAt: string
  categoryId?: string; categoryName?: string; interviewDurationMinutes?: number; firstInterviewMode?: 'digital' | 'human'
  isSample?: boolean; headcountText?: string; educationLabel?: string; targetLabel?: string
}
export const samplePreview = () => import.meta.env.DEV && ['campaign','sample'].some(key=>new URLSearchParams(window.location.search).get(key)==='campus2026')
async function samples(){return (await import('@/fixtures/campus2026-jobs.json')).default}
export class JobError extends Error { constructor(public code: number, message: string) { super(message) } }
export const targetLabels: Record<string,string> = { any:'不限', campus:'应届生', social:'社会招聘' }
export const educationLabels: Record<string,string> = { any:'学历不限', secondary:'高中/中专及以上', college:'大专及以上', bachelor:'本科及以上', master:'硕士及以上', doctor:'博士' }
async function request(button: string, key: string, input: Record<string,unknown>) {
  const res = await axios.post(`${import.meta.env.VITE_APP_BUSI_HOST}/hr/h5/jobPortal/${button}`, { [`job.${key}`]: input }, { timeout:15000, withCredentials:false })
  if (![0,200].includes(res.data.code)) throw new JobError(res.data.code, res.data.msg || '暂时无法获取职位')
  return res.data.data[`job.${key}`]
}
export async function listJobs(input: Record<string,unknown>): Promise<{data: PublicJob[]; categories?: {label:string;value:string}[]; sampleInfo?:{companyName:string;campaign:string}; pageInfo:{page:number;pageSize:number;count:number}}> {
  if(samplePreview()){
    const source=await samples(),all=source.jobs as PublicJob[],keyword=String(input.keyword||'').trim().toLocaleLowerCase()
    const rows=all.filter(job=>(!input.targetType||job.targetType===input.targetType)&&(!input.categoryId||job.categoryId===input.categoryId)&&(!keyword||[job.title,job.location,job.requirements,job.responsibilities].join(' ').toLocaleLowerCase().includes(keyword)))
    const page=Number(input.page||1),pageSize=Number(input.pageSize||12)
    return {data:rows.slice((page-1)*pageSize,page*pageSize),categories:[...new Map(all.map(job=>[job.categoryId,{value:job.categoryId!,label:job.categoryName!}])).values()],sampleInfo:{companyName:source.companyName,campaign:source.campaign},pageInfo:{page,pageSize,count:rows.length}}
  }
  return request('search','publicList',input)
}
export async function getJob(id: string): Promise<PublicJob> {
  if(import.meta.env.DEV&&(id.startsWith('campus2026-')||id.startsWith('sample-campus2026-'))){
    const job=(await samples()).jobs.find(job=>job.id===id.replace('sample-campus2026-','campus2026-'))
    if(!job)throw new JobError(404,'职位不存在')
    return job as PublicJob
  }
  return (await request('detail','publicDetail',{id})).data
}
