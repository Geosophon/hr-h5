<script setup lang="ts">
import { useMenuStore, useSsoService } from '@skzz/libs-base'
import { computed } from 'vue'
import { RouterView, useRoute, useRouter } from 'vue-router'

const menuStore = useMenuStore()
const route = useRoute()
const router = useRouter()
const appTitle = import.meta.env.VITE_APP_TITLE
const appTitleEn = import.meta.env.VITE_APP_TITLE_EN
const menus = computed(() => flattenMenus((menuStore.getMenuTree ?? []) as MenuItem[]))

interface MenuItem {
  name?: string
  path?: string
  meta?: { title?: string; hidden?: boolean }
  children?: MenuItem[]
}

function flattenMenus(items: MenuItem[]): MenuItem[] {
  return items.flatMap((item) => {
    const current = item.path && !item.meta?.hidden ? [item] : []
    return current.concat(flattenMenus(item.children ?? []))
  })
}

async function logout() {
  await useSsoService().logout()
  await router.replace('/login')
}
</script>

<template>
  <div class="app-shell">
    <header class="app-header">
      <div>
        <strong>{{ appTitle }}</strong>
        <small>{{ appTitleEn }}</small>
      </div>
      <el-button text @click="logout">退出</el-button>
    </header>
    <div class="app-body">
      <aside class="app-sidebar">
        <el-menu router :default-active="route.path">
          <el-menu-item index="/dashboard">工作台</el-menu-item>
          <el-menu-item v-for="menu in menus" :key="menu.path" :index="menu.path">
            {{ menu.meta?.title || menu.name }}
          </el-menu-item>
        </el-menu>
      </aside>
      <main class="app-content">
        <RouterView />
      </main>
    </div>
  </div>
</template>
