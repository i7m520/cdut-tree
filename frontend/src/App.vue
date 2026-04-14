<template>
  <div class="app-layout">
    <SearchSidebar />
    <div class="main-area">
      <TreeScene />
      <TimelineBar />
    </div>
    <DetailPanel />
  </div>
</template>

<script setup>
import { onMounted } from 'vue'
import { useEvolutionStore } from './stores/evolution.js'
import SearchSidebar from './components/SearchSidebar.vue'
import TreeScene from './components/TreeScene.vue'
import TimelineBar from './components/TimelineBar.vue'
import DetailPanel from './components/DetailPanel.vue'

const store = useEvolutionStore()

onMounted(() => {
  store.init()
})
</script>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: "Microsoft YaHei", "PingFang SC", sans-serif;
  background: #0a0e27;
  overflow: hidden;
}

::-webkit-scrollbar {
  width: 5px;
}

::-webkit-scrollbar-track {
  background: transparent;
}

::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.15);
  border-radius: 3px;
}

::-webkit-scrollbar-thumb:hover {
  background: rgba(255, 255, 255, 0.25);
}
</style>

<style scoped>
.app-layout {
  display: flex;
  width: 100vw;
  height: 100vh;
  overflow: hidden;
}

.main-area {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
}
</style>
