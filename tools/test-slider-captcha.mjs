import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import ts from 'typescript'
const sfc=await readFile(new URL('../src/components/candidate/SliderCaptcha.vue',import.meta.url),'utf8')
const source=sfc.match(/<script setup lang="ts">([\s\S]*?)<\/script>/)[1].replace(/^import .*$/gm,'').replace(/\bexport /g,'')
const script=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.ESNext}}).outputText
function harness(){
 const props={disabled:false,challenge:{captchaId:'test',backgroundImageWidth:600,backgroundImageHeight:360,templateImageWidth:110,templateImageHeight:360}}
 let time=1000
 const emitted=[]
 const api=new Function('ref','computed','watch','defineProps','defineEmits','Date',script+'\nreturn {picture,loaded,offset,down,move,up,cancel}')(
  value=>({value}),fn=>({get value(){return fn()}}),()=>{},()=>props,()=> (...args)=>emitted.push(args),{now:()=>time})
 api.picture.value={getBoundingClientRect:()=>({width:300})};api.loaded.value=2
 const event=(x,y=0)=>({pointerId:1,pointerType:'touch',clientX:x,clientY:y,preventDefault(){},currentTarget:{setPointerCapture(){}}})
 return {...api,props,emitted,event,tick:n=>time+=n}
}
test('touch coordinates scale to source image and submit only once on release',()=>{
 const h=harness();h.down(h.event(30,20))
 for(let i=1;i<=12;i++){h.tick(50);h.move(h.event(30+i*5,20+Math.sin(i)))}
 assert.equal(h.emitted.length,0)
 h.tick(50);h.up(h.event(90,20))
 assert.equal(h.offset.value,120)
 const [type,track]=h.emitted[0];assert.equal(type,'complete')
 assert.equal(track.bgImageWidth,600);assert.equal(track.trackList[0].type,'down');assert.equal(track.trackList.at(-1).type,'up');assert.equal(track.trackList.at(-1).x,120)
 assert.equal(track.stopTime-track.startTime,650)
 h.up(h.event(90));assert.equal(h.emitted.length,1)
})
test('cancelled touch resets movement and never sends verification',()=>{
 const h=harness();h.down(h.event(30));h.tick(50);h.move(h.event(90));h.cancel();h.up(h.event(90))
 assert.equal(h.offset.value,0);assert.equal(h.emitted.length,0)
})
test('disabled or unloaded challenge cannot be dragged',()=>{
 const h=harness();h.props.disabled=true;h.down(h.event(0));h.up(h.event(100));assert.equal(h.emitted.length,0)
 h.props.disabled=false;h.loaded.value=1;h.down(h.event(0));h.up(h.event(100));assert.equal(h.emitted.length,0)
})
test('slider cannot leave the source image bounds',()=>{
 const h=harness();h.down(h.event(0));h.move(h.event(1000));assert.equal(h.offset.value,490)
 h.move(h.event(-100));assert.equal(h.offset.value,0)
})

test('excessive pointer events cancel the challenge without submitting',()=>{
 const h=harness();h.down(h.event(0))
 for(let i=0;i<610;i++){h.tick(1);h.move(h.event(i/10))}
 h.up(h.event(100));assert.equal(h.emitted.length,0);assert.equal(h.offset.value,0)
})
test('a second pointer cannot complete the active gesture',()=>{
 const h=harness();h.down(h.event(0));h.tick(400);h.up({...h.event(100),pointerId:2});assert.equal(h.emitted.length,0)
})
