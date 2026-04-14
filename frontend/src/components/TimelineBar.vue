<template>
  <div class="timeline-bar">
    <button class="play-btn" @click="togglePlay">
      {{ store.isPlaying ? '⏸' : '▶' }}
    </button>

    <div class="timeline-track" ref="trackRef" @click="onTrackClick">
      <div class="track-bg"></div>
      <div class="track-fill" :style="{ width: fillPercent + '%' }"></div>

      <!-- Milestone markers -->
      <div
        v-for="(name, year) in store.milestones"
        :key="year"
        class="milestone-marker"
        :style="{ left: yearToPercent(Number(year)) + '%' }"
        :title="name"
      >
        <div class="milestone-dot"></div>
        <div class="milestone-label">{{ name }}</div>
      </div>

      <!-- Thumb -->
      <div
        class="track-thumb"
        :style="{ left: fillPercent + '%' }"
        @mousedown="startDrag"
      >
        <div class="thumb-year">{{ store.currentYear }}</div>
      </div>
    </div>

    <!-- Year labels -->
    <div class="year-labels">
      <span v-for="y in labelYears" :key="y" :style="{ left: yearToPercent(y) + '%' }">
        {{ y }}
      </span>
    </div>

    <div class="year-input-wrap">
      <input
        type="number"
        v-model.number="jumpYear"
        :min="minYear"
        :max="maxYear"
        @keyup.enter="doJump"
        class="year-input"
      />
      <button class="jump-btn" @click="doJump">跳转</button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useEvolutionStore } from '../stores/evolution.js'

const store = useEvolutionStore()
const trackRef = ref(null)
const jumpYear = ref(2025)

const minYear = computed(() => store.yearInfo?.min_year || 1955)
const maxYear = computed(() => store.yearInfo?.max_year || 2025)
const labelYears = computed(() => {
  const years = [1955, 1970, 1985, 2000, 2015, 2025]
  return years.filter(y => y >= minYear.value && y <= maxYear.value)
})

const fillPercent = computed(() => yearToPercent(store.currentYear))

function yearToPercent(year) {
  if (maxYear.value === minYear.value) return 50
  return ((year - minYear.value) / (maxYear.value - minYear.value)) * 100
}

function percentToYear(pct) {
  const raw = minYear.value + (pct / 100) * (maxYear.value - minYear.value)
  const rounded = Math.round(raw)
  // Snap to nearest available year
  const available = store.availableYears
  if (!available.length) return rounded
  let closest = available[0]
  let minDiff = Math.abs(rounded - closest)
  for (const y of available) {
    const diff = Math.abs(rounded - y)
    if (diff < minDiff) { minDiff = diff; closest = y }
  }
  return closest
}

function onTrackClick(event) {
  if (event.target.closest('.track-thumb')) return
  const rect = trackRef.value.getBoundingClientRect()
  const pct = ((event.clientX - rect.left) / rect.width) * 100
  const year = percentToYear(pct)
  store.loadYear(year)
}

function startDrag(event) {
  event.preventDefault()
  const rect = trackRef.value.getBoundingClientRect()

  const onMove = (e) => {
    const pct = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100))
    const year = percentToYear(pct)
    if (year !== store.currentYear) store.loadYear(year)
  }

  const onUp = () => {
    document.removeEventListener('mousemove', onMove)
    document.removeEventListener('mouseup', onUp)
  }

  document.addEventListener('mousemove', onMove)
  document.addEventListener('mouseup', onUp)
}

function togglePlay() {
  if (store.isPlaying) store.stopTimeline()
  else store.playTimeline()
}

function doJump() {
  const y = Math.max(minYear.value, Math.min(maxYear.value, jumpYear.value))
  const available = store.availableYears
  let closest = y
  if (available.length) {
    let minDiff = Infinity
    for (const ay of available) {
      const diff = Math.abs(y - ay)
      if (diff < minDiff) { minDiff = diff; closest = ay }
    }
  }
  store.loadYear(closest)
}
</script>

<style scoped>
.timeline-bar {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 20px;
  background: rgba(15, 20, 40, 0.95);
  border-top: 1px solid rgba(255, 213, 79, 0.15);
  position: relative;
}

.play-btn {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: 2px solid #FFD54F;
  background: transparent;
  color: #FFD54F;
  font-size: 14px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  transition: background 0.2s;
}

.play-btn:hover { background: rgba(255, 213, 79, 0.15); }

.timeline-track {
  flex: 1;
  height: 32px;
  position: relative;
  cursor: pointer;
}

.track-bg {
  position: absolute;
  top: 14px;
  left: 0;
  right: 0;
  height: 4px;
  background: rgba(255, 255, 255, 0.15);
  border-radius: 2px;
}

.track-fill {
  position: absolute;
  top: 14px;
  left: 0;
  height: 4px;
  background: linear-gradient(90deg, #FFD54F, #FF9800);
  border-radius: 2px;
  transition: width 0.2s ease;
}

.track-thumb {
  position: absolute;
  top: 6px;
  width: 20px;
  height: 20px;
  background: #FFD54F;
  border-radius: 50%;
  transform: translateX(-50%);
  cursor: grab;
  z-index: 3;
  box-shadow: 0 0 8px rgba(255, 213, 79, 0.5);
  transition: left 0.2s ease;
}

.track-thumb:active { cursor: grabbing; transform: translateX(-50%) scale(1.2); }

.thumb-year {
  position: absolute;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(15, 20, 40, 0.9);
  color: #FFD54F;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 12px;
  font-weight: bold;
  white-space: nowrap;
  border: 1px solid rgba(255, 213, 79, 0.3);
}

.milestone-marker {
  position: absolute;
  top: 8px;
  transform: translateX(-50%);
  z-index: 2;
}

.milestone-dot {
  width: 8px;
  height: 8px;
  background: #F44336;
  border-radius: 50%;
  margin: 0 auto;
  box-shadow: 0 0 6px rgba(244, 67, 54, 0.6);
}

.milestone-label {
  position: absolute;
  top: -20px;
  left: 50%;
  transform: translateX(-50%);
  font-size: 9px;
  color: #F44336;
  white-space: nowrap;
  opacity: 0;
  transition: opacity 0.2s;
}

.milestone-marker:hover .milestone-label { opacity: 1; }

.year-labels {
  position: absolute;
  bottom: 2px;
  left: 70px;
  right: 140px;
  height: 14px;
}

.year-labels span {
  position: absolute;
  transform: translateX(-50%);
  font-size: 10px;
  color: rgba(255, 255, 255, 0.4);
}

.year-input-wrap {
  display: flex;
  gap: 4px;
  flex-shrink: 0;
}

.year-input {
  width: 60px;
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 4px;
  color: #fff;
  padding: 4px 6px;
  font-size: 12px;
  text-align: center;
}

.year-input:focus { border-color: #FFD54F; outline: none; }

.jump-btn {
  background: rgba(255, 213, 79, 0.2);
  border: 1px solid rgba(255, 213, 79, 0.4);
  border-radius: 4px;
  color: #FFD54F;
  padding: 4px 10px;
  font-size: 12px;
  cursor: pointer;
}

.jump-btn:hover { background: rgba(255, 213, 79, 0.3); }
</style>
