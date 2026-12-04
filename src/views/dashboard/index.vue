<script setup lang="ts">
const metrics = [
  { label: '今日请求', value: '--' },
  { label: '待处理', value: '--' },
  { label: '已完成', value: '--' },
  { label: '异常', value: '--' },
]
</script>

<template>
  <section class="dashboard">
    <div class="page-heading"><h1>工作台</h1><span>智子HR招聘系统</span></div>
    <div class="metric-grid">
      <article v-for="item in metrics" :key="item.label">
        <span>{{ item.label }}</span><strong>{{ item.value }}</strong>
      </article>
    </div>
    <div class="work-panel"><h2>业务概览</h2><p>当前暂无待处理数据。</p></div>
  </section>
</template>
