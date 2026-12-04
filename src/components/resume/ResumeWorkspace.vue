<script setup lang="ts">
import {computed,defineAsyncComponent} from 'vue'
import axios from 'axios'
import SplitView from './ResumeSplitView.vue'
import Preview from './ResumeFilePreview.vue'
import {resumePreviewFiles,type ResumeFile,type ResumeFileContent} from '../../domain/resumePreview'
import {candidateRequest} from '@/service/candidate'
const props=defineProps<{record?:Record<string,unknown>}>()
const PdfPreview=defineAsyncComponent(()=>import('./PdfPreview.vue'))
const files=computed(()=>resumePreviewFiles(props.record))
async function loadFile(file:ResumeFile,signal:AbortSignal):Promise<ResumeFileContent>{
 const permit=await candidateRequest('candidatePortal','download',{assetId:file.assetId})
 if(signal.aborted)throw new DOMException('已取消','AbortError')
 const response=await axios.get(String(import.meta.env.VITE_APP_BUSI_HOST).replace(/\/$/,'')+permit.path,{headers:{'X-HR-Asset-Ticket':permit.ticket},responseType:'blob',signal,withCredentials:true})
 return {blob:response.data,fileName:permit.fileName,files:permit.files}
}
</script>
<template><SplitView :key="JSON.stringify(files)" :has-file="!!files.length"><template #preview><Preview :files="files" :load-file="loadFile" :pdf-renderer="PdfPreview"/></template><slot/><template v-if="$slots.footer" #footer><slot name="footer"/></template></SplitView></template>
