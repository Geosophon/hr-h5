import {createApp,defineComponent,h,ref} from 'vue'
import ElementPlus,{ElDialog,ElButton} from 'element-plus'
import 'element-plus/dist/index.css'
import '../../src/styles.css'
import '../../src/dialogs.css'
createApp(defineComponent({setup(){const opened=ref(true);return()=>h('main',{style:'padding:20px'},[
 h('h1','应聘端弹窗 · 合成验证'),h(ElButton,{onClick:()=>opened.value=true},()=> '确认投递'),
 h(ElDialog,{modelValue:opened.value,'onUpdate:modelValue':(v:boolean)=>opened.value=v,title:'确认投递',width:'min(480px,92vw)'},{default:()=>Array.from({length:30},(_,i)=>h('p',`第 ${i+1} 项合成投递说明，仅用于检查长内容在弹窗内部滚动。`)),footer:()=>[h(ElButton,{onClick:()=>opened.value=false},()=> '取消'),h(ElButton,{type:'primary'},()=> '确认投递（合成）')]})
])}})).use(ElementPlus).mount('#app')
