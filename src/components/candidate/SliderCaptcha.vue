<script setup lang="ts">
import {computed,ref,watch} from 'vue'
export interface SliderChallenge {captchaId:string;type:'SLIDER';backgroundImage:string;templateImage:string;backgroundImageWidth:number;backgroundImageHeight:number;templateImageWidth:number;templateImageHeight:number}
export interface SliderTrack {bgImageWidth:number;bgImageHeight:number;templateImageWidth:number;templateImageHeight:number;startTime:number;stopTime:number;trackList:{x:number;y:number;t:number;type:'down'|'move'|'up'}[]}
const props=defineProps<{challenge:SliderChallenge;disabled:boolean}>()
const emit=defineEmits<{complete:[track:SliderTrack]}>()
const picture=ref<HTMLElement>(),offset=ref(0),dragging=ref(false),loaded=ref(0)
let startX=0,startY=0,startTime=0,scale=1,pointerId:number|undefined,finished=false
let points:SliderTrack['trackList']=[]
const pieceStyle=computed(()=>({width:(props.challenge.templateImageWidth/props.challenge.backgroundImageWidth*100)+'%',transform:`translateX(${offset.value/props.challenge.templateImageWidth*100}%)`}))
const position=computed(()=>offset.value/props.challenge.backgroundImageWidth*100)
watch(()=>props.challenge.captchaId,()=>{offset.value=0;dragging.value=false;points=[];pointerId=undefined;finished=false;loaded.value=0})
function down(event:PointerEvent){
  if(props.disabled||dragging.value||finished||loaded.value<2||!picture.value||event.pointerType==='mouse'&&event.button!==0)return
  const width=picture.value.getBoundingClientRect().width
  if(width<=0)return
  event.preventDefault();(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
  pointerId=event.pointerId;scale=props.challenge.backgroundImageWidth/width;startX=event.clientX;startY=event.clientY;startTime=Date.now();offset.value=0
  points=[{x:0,y:0,t:0,type:'down'}];dragging.value=true
}
function record(event:PointerEvent,type:'move'|'up'){
  if(!dragging.value||event.pointerId!==pointerId)return
  offset.value=Math.max(0,Math.min(props.challenge.backgroundImageWidth-props.challenge.templateImageWidth,(event.clientX-startX)*scale))
  points.push({x:offset.value,y:(event.clientY-startY)*scale,t:Date.now()-startTime,type})
}
function move(event:PointerEvent){if(points.length>=598){cancel();return}record(event,'move')}
function up(event:PointerEvent){
  if(!dragging.value||event.pointerId!==pointerId)return
  record(event,'up');dragging.value=false;finished=true
  emit('complete',{bgImageWidth:props.challenge.backgroundImageWidth,bgImageHeight:props.challenge.backgroundImageHeight,templateImageWidth:props.challenge.templateImageWidth,templateImageHeight:props.challenge.templateImageHeight,startTime,stopTime:Date.now(),trackList:points})
}
function cancel(){dragging.value=false;pointerId=undefined;offset.value=0;points=[];finished=false}
</script>
<template><div class="slider-captcha"><p class="candidate-muted">按住下方滑块，拖动拼图至缺口后松开。</p><div ref="picture" class="slider-picture" :style="{aspectRatio:challenge.backgroundImageWidth+'/'+challenge.backgroundImageHeight}"><img class="background" :src="challenge.backgroundImage" alt="拖动拼图至图片缺口" draggable="false" @load="loaded++"/><img class="piece" :src="challenge.templateImage" alt="" :style="pieceStyle" draggable="false" @load="loaded++"/></div><div class="slider-rail"><span>向右拖动完成验证</span><button type="button" class="slider-handle" :disabled="disabled||loaded<2" :style="{left:position+'%'}" aria-label="按住并拖动拼图至缺口，无法完成可刷新或重试" @pointerdown="down" @pointermove="move" @pointerup="up" @pointercancel="cancel" @lostpointercapture="dragging&&cancel()">{{disabled?'…':'→'}}</button></div></div></template>
<style scoped>.slider-picture{position:relative;overflow:hidden;border-radius:8px;background:#edf2f7;user-select:none}.background{display:block;width:100%;height:100%;pointer-events:none}.piece{position:absolute;left:0;top:0;height:100%;pointer-events:none}.slider-rail{height:46px;position:relative;margin:16px 0 4px;background:#f1f5f9;border:1px solid #dce4ed;border-radius:8px;text-align:center;color:#64748b;line-height:46px;user-select:none;overflow:hidden}.slider-handle{position:absolute;top:0;height:44px;width:44px;border:1px solid #1769aa;background:#fff;color:#1769aa;border-radius:7px;font-size:25px;cursor:grab;touch-action:none;user-select:none}.slider-handle:active{cursor:grabbing;background:#eaf4ff}.slider-handle:disabled{cursor:wait;color:#94a3b8}</style>
