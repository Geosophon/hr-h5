import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createRequire} from 'node:module'
import {createRenderer,h,nextTick} from 'vue'
import {parse,compileScript} from 'vue/compiler-sfc'
import ts from 'typescript'
const require=createRequire(import.meta.url)
const {descriptor}=parse(fs.readFileSync(new URL('../src/views/candidate/application.vue',import.meta.url),'utf8'))
const code=ts.transpileModule(compileScript(descriptor,{id:'candidate-meeting-test',inlineTemplate:true}).content,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText
const node=(type,text='')=>({type,text,props:{},children:[],parent:null})
const renderer=createRenderer({createElement:node,createText:t=>node('text',t),createComment:t=>node('comment',t),setText:(n,t)=>n.text=t,setElementText:(n,t)=>{n.text=t;n.children=[]},patchProp:(n,k,o,v)=>n.props[k]=v,parentNode:n=>n.parent,nextSibling:()=>null,insert(n,p){n.parent=p;p.children.push(n)},remove(n){if(n.parent)n.parent.children.splice(n.parent.children.indexOf(n),1)}})
const text=n=>n.type==='comment'?'':[n.text,...n.children.map(text)].join(''),all=n=>[n,...n.children.flatMap(all)]
async function mount(appointment){
 const calls=[],mod={exports:{}}
 const resolve=id=>id==='./OfferPanel.vue'?{default:()=>null}:id==='vue-router'?{useRoute:()=>({params:{id:'1'},fullPath:'/applications/1'}),useRouter:()=>({})}:id==='element-plus'?{}:id==='@/service/candidate'?{ensureCandidateIdentity:async()=>true,dateText:()=> '合成时间',candidateRequest:async(menu,method)=>{calls.push(method);return method==='detail'?{id:'1',job:{title:'合成岗位'},state:'interview_scheduled',stateLabel:'已安排',events:[],appointments:[appointment],interviewRecords:[]}:[]}}:require(id)
 new Function('require','exports','module','setInterval','clearInterval',code)(resolve,mod.exports,mod,()=>1,()=>{})
 const app=renderer.createApp({setup:()=>()=>h(mod.exports.default)})
 app.directive('loading',{});for(const name of ['router-link','el-button','el-alert'])app.component(name,{setup:(_,ctx)=>()=>h(name,ctx.attrs,ctx.slots.default?.())})
 const root=node('root');app.mount(root);for(let i=0;i<10;i++){await Promise.resolve();await nextTick()}
 return {app,root,calls}
}
test('candidate sees the confirmed physical address as text and has no online join or waiting-for-link prompt',async()=>{
 const view=await mount({id:'2',state:'confirmed',mode:'human',meetingMode:'offline',meetingAddress:'合成路18号\n第二会议室 <b>原样文字</b>'})
 try{assert.match(text(view.root),/线下面试/);assert.match(text(view.root),/合成路18号\n第二会议室 <b>原样文字<\/b>/);assert.ok(!text(view.root).includes('会议链接尚在准备中'));assert.ok(!text(view.root).includes('进入腾讯会议'));assert.equal(all(view.root).filter(n=>n.type==='b').length,0)}finally{view.app.unmount()}
})
test('online appointment keeps the existing meeting link',async()=>{
 const view=await mount({id:'2',state:'confirmed',mode:'human',meetingMode:'manual',meetingUrl:'https://meeting.tencent.com/dm/synthetic'})
 try{assert.ok(text(view.root).includes('进入腾讯会议'));assert.ok(all(view.root).some(n=>n.type==='a'&&n.props.href==='https://meeting.tencent.com/dm/synthetic'));assert.ok(!text(view.root).includes('线下面试'))}finally{view.app.unmount()}
})
