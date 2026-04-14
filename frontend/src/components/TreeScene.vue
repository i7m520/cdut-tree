<template>
  <div class="tree-scene" ref="containerRef">
    <NodeTooltip
      v-if="tooltip.visible"
      :name="tooltip.name"
      :type="tooltip.type"
      :x="tooltip.x"
      :y="tooltip.y"
    />
    <div v-if="store.loading" class="loading-overlay">
      <div class="loading-spinner"></div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, watch } from 'vue'
import { useEvolutionStore } from '../stores/evolution.js'
import { SceneManager } from '../three/SceneManager.js'
import { TreeBuilder } from '../three/TreeBuilder.js'
import { Interaction } from '../three/Interaction.js'
import { Animator } from '../three/Animator.js'
import NodeTooltip from './NodeTooltip.vue'

const store = useEvolutionStore()
const containerRef = ref(null)
let sceneManager = null
let treeBuilder = null
let interaction = null
let animator = null

const tooltip = ref({ visible: false, name: '', type: '', x: 0, y: 0 })

onMounted(() => {
  sceneManager = new SceneManager(containerRef.value)
  treeBuilder = new TreeBuilder(sceneManager)
  animator = new Animator(sceneManager)
  interaction = new Interaction(sceneManager, treeBuilder)

  interaction.onNodeClick = (node) => {
    if (node) {
      store.selectNode(node)
    } else {
      store.clearSelection()
    }
  }

  interaction.onNodeHover = (info) => {
    tooltip.value = { visible: true, name: info.name, type: info.type, x: info.x, y: info.y }
  }

  interaction.onNodeUnhover = () => {
    tooltip.value.visible = false
  }

  // Build initial tree if data exists
  if (store.treeData) {
    treeBuilder.build(store.treeData)
    animator.animateTreeGrowth(sceneManager.treeGroup)
    animator.startIdleSway(sceneManager.treeGroup)
  }
})

watch(() => store.treeData, (newData) => {
  if (newData && treeBuilder) {
    animator.stopIdleSway()
    treeBuilder.build(newData)
    animator.animateYearTransition(sceneManager.treeGroup)
    setTimeout(() => animator.startIdleSway(sceneManager.treeGroup), 900)
  }
})

onUnmounted(() => {
  if (animator) animator.stopIdleSway()
  if (interaction) interaction.dispose()
  if (sceneManager) sceneManager.dispose()
})
</script>

<style scoped>
.tree-scene {
  width: 100%;
  height: 100%;
  position: relative;
  overflow: hidden;
}

.loading-overlay {
  position: absolute;
  top: 0; left: 0; right: 0; bottom: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.3);
  z-index: 10;
}

.loading-spinner {
  width: 40px;
  height: 40px;
  border: 3px solid rgba(255, 255, 255, 0.2);
  border-top-color: #FFD54F;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}
</style>
