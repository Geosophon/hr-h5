import axios from 'axios'
export interface PublicCompany { name:string; summary:string; content:string; contact:string; versionNo:number; publishedAt:string }
export async function publicCompany():Promise<PublicCompany|null> {
  const response=await axios.post(`${import.meta.env.VITE_APP_BUSI_HOST}/hr/h5/companyPortal/detail`,{'company.current':{}},{timeout:15000,withCredentials:false})
  if(![0,200].includes(response.data.code))throw new Error(response.data.msg||'公司介绍暂时无法获取')
  return response.data.data?.['company.current']?.data??null
}
