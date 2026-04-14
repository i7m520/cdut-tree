<template>
  <div class="node-tooltip" :style="{ left: x + 15 + 'px', top: y - 10 + 'px' }">
    <span class="tooltip-type" :class="type">{{ typeLabel }}</span>
    <span class="tooltip-name">{{ name }}</span>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  name: String,
  type: String,
  x: Number,
  y: Number,
})

const typeLabel = computed(() => {
  const map = { school: '学校', department: '院系', major: '专业' }
  return map[props.type] || ''
})
</script>

<style scoped>
.node-tooltip {
  position: fixed;
  z-index: 100;
  background: rgba(15, 20, 40, 0.92);
  border: 1px solid rgba(255, 213, 79, 0.3);
  border-radius: 6px;
  padding: 6px 12px;
  pointer-events: none;
  display: flex;
  align-items: center;
  gap: 8px;
  backdrop-filter: blur(8px);
}

.tooltip-type {
  font-size: 10px;
  padding: 1px 6px;
  border-radius: 3px;
  font-weight: bold;
}

.tooltip-type.school { background: #FFD54F; color: #333; }
.tooltip-type.department { background: #4CAF50; color: #fff; }
.tooltip-type.major { background: #FF9800; color: #fff; }

.tooltip-name {
  color: #fff;
  font-size: 13px;
  white-space: nowrap;
}
</style>
