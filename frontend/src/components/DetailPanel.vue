<template>
  <transition name="slide">
    <div class="detail-panel" v-if="store.detailData">
      <button class="close-btn" @click="store.clearSelection">&times;</button>

      <!-- School Detail -->
      <div v-if="detail.type === 'school'" class="detail-body">
        <div class="detail-header school">
          <h2>{{ detail.name }}</h2>
          <span class="detail-badge">学校</span>
        </div>
        <div class="stats-row">
          <div class="stat">
            <div class="stat-value">{{ detail.current_departments }}</div>
            <div class="stat-label">院系</div>
          </div>
          <div class="stat">
            <div class="stat-value">{{ detail.current_majors }}</div>
            <div class="stat-label">专业</div>
          </div>
        </div>
        <div class="section">
          <h3>校名沿革</h3>
          <div class="timeline-vertical">
            <div v-for="p in detail.periods" :key="p.sort_order" class="timeline-item">
              <div class="timeline-dot" :class="{ active: isCurrentPeriod(p) }"></div>
              <div class="timeline-content">
                <div class="tl-year">{{ p.start_year }} - {{ p.end_year }}</div>
                <div class="tl-name" :class="{ active: isCurrentPeriod(p) }">{{ p.name }}</div>
              </div>
            </div>
          </div>
        </div>
        <div v-if="detail.year_stats && detail.year_stats.length > 0" class="section">
          <h3>历年规模</h3>
          <div class="stats-mini-chart">
            <div
              v-for="s in detail.year_stats.filter((_, i) => i % 5 === 0)"
              :key="s.year"
              class="chart-bar"
              :title="`${s.year}: ${s.departments}院系, ${s.majors}专业`"
            >
              <div class="bar" :style="{ height: (s.majors / maxMajors * 60) + 'px' }"></div>
              <div class="bar-label">{{ s.year }}</div>
            </div>
          </div>
        </div>
      </div>

      <!-- Department Detail -->
      <div v-if="detail.type === 'department'" class="detail-body">
        <div class="detail-header department">
          <h2>{{ detail.name }}</h2>
          <span class="detail-badge">院系</span>
        </div>
        <div v-if="detail.attribution" class="detail-sub">
          归属: {{ detail.attribution }}
        </div>
        <div class="info-row">
          <span>{{ detail.start_year }} - {{ detail.end_year }}</span>
          <span>{{ detail.majors_in_year?.length || 0 }} 个专业</span>
        </div>

        <div v-if="detail.name_evolution?.length > 1" class="section">
          <h3>名称沿革</h3>
          <div class="timeline-vertical">
            <div v-for="(ev, i) in detail.name_evolution" :key="i" class="timeline-item">
              <div class="timeline-dot" :class="{ active: ev.name === detail.name }"></div>
              <div class="timeline-content">
                <div class="tl-year">{{ ev.from_year }}</div>
                <div class="tl-name">{{ ev.name }}</div>
              </div>
            </div>
          </div>
        </div>

        <div v-if="detail.majors_in_year?.length" class="section">
          <h3>{{ store.currentYear }}年专业列表</h3>
          <div class="major-grid">
            <div
              v-for="m in detail.majors_in_year"
              :key="m.name"
              class="major-chip"
              @click="clickMajor(m.name)"
            >
              {{ m.name }}
              <span v-if="m.code" class="chip-code">{{ m.code }}</span>
            </div>
          </div>
        </div>

        <div v-if="detail.major_history?.length" class="section">
          <h3>专业历史</h3>
          <div class="history-list">
            <div v-for="(m, i) in detail.major_history" :key="i" class="history-item">
              <span class="history-name">{{ m.name }}</span>
              <span class="history-years">{{ m.start_year }}-{{ m.end_year }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Major Detail -->
      <div v-if="detail.type === 'major'" class="detail-body">
        <div class="detail-header major">
          <h2>{{ detail.name }}</h2>
          <span class="detail-badge">专业</span>
        </div>
        <div class="info-grid">
          <div class="info-cell">
            <div class="info-label">代码</div>
            <div class="info-value">{{ detail.code || '-' }}</div>
          </div>
          <div class="info-cell">
            <div class="info-label">学制</div>
            <div class="info-value">{{ detail.duration || '-' }}</div>
          </div>
          <div class="info-cell">
            <div class="info-label">起止</div>
            <div class="info-value">{{ detail.start_year }}-{{ detail.end_year }}</div>
          </div>
          <div class="info-cell">
            <div class="info-label">当前院系</div>
            <div class="info-value">{{ detail.department || '-' }}</div>
          </div>
        </div>

        <div v-if="detail.dept_history?.length" class="section">
          <h3>院系归属变化</h3>
          <div class="timeline-vertical">
            <div v-for="(d, i) in detail.dept_history" :key="i" class="timeline-item">
              <div class="timeline-dot" :class="{ active: d.department === detail.department }"></div>
              <div class="timeline-content">
                <div class="tl-year">{{ d.from_year }}</div>
                <div class="tl-name">{{ d.department }}</div>
                <div v-if="d.school_name" class="tl-school">{{ d.school_name }}</div>
              </div>
            </div>
          </div>
        </div>

        <div v-if="detail.events?.length" class="section">
          <h3>重要事件</h3>
          <div class="event-list">
            <div v-for="(e, i) in detail.events" :key="i" class="event-row">
              <span class="event-year">{{ e.year }}</span>
              <span class="event-tag" :class="eventClass(e)">{{ e.event || eventLabel(e) }}</span>
              <span class="event-detail">{{ e.detail }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </transition>
</template>

<script setup>
import { computed } from 'vue'
import { useEvolutionStore } from '../stores/evolution.js'

const store = useEvolutionStore()
const detail = computed(() => store.detailData || {})

const maxMajors = computed(() => {
  if (!detail.value.year_stats) return 1
  return Math.max(...detail.value.year_stats.map(s => s.majors), 1)
})

function isCurrentPeriod(p) {
  return store.currentYear >= p.start_year && store.currentYear <= p.end_year
}

function clickMajor(name) {
  store.selectNode({ name, type: 'major' })
}

function eventClass(e) {
  const t = e.event || e.type || ''
  if (t.includes('开设') || t === 'created') return 'created'
  if (t.includes('转入') || t === 'migration') return 'migration'
  if (t.includes('代码') || t === 'code_change') return 'code-change'
  return 'note'
}

function eventLabel(e) {
  const map = { created: '开设', migration: '转入', code_change: '代码变更', note: '备注' }
  return map[e.type] || e.type || ''
}
</script>

<style scoped>
.detail-panel {
  width: 360px;
  background: rgba(15, 20, 40, 0.95);
  border-left: 1px solid rgba(255, 213, 79, 0.15);
  overflow-y: auto;
  position: relative;
  padding: 16px;
}

.close-btn {
  position: absolute;
  top: 8px;
  right: 8px;
  width: 28px;
  height: 28px;
  background: transparent;
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 4px;
  color: rgba(255, 255, 255, 0.5);
  font-size: 18px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
}

.close-btn:hover { border-color: #FFD54F; color: #FFD54F; }

.detail-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 12px;
  padding-right: 30px;
}

.detail-header h2 { color: #fff; font-size: 18px; line-height: 1.3; }

.detail-badge {
  font-size: 10px;
  padding: 2px 8px;
  border-radius: 4px;
  flex-shrink: 0;
}

.detail-header.school .detail-badge { background: #FFD54F; color: #333; }
.detail-header.department .detail-badge { background: #4CAF50; color: #fff; }
.detail-header.major .detail-badge { background: #FF9800; color: #fff; }

.detail-sub {
  color: rgba(255, 255, 255, 0.5);
  font-size: 12px;
  margin-bottom: 8px;
}

.info-row {
  display: flex;
  gap: 16px;
  color: rgba(255, 255, 255, 0.5);
  font-size: 12px;
  margin-bottom: 12px;
}

.stats-row {
  display: flex;
  gap: 20px;
  margin-bottom: 16px;
}

.stat {
  background: rgba(255, 255, 255, 0.05);
  border-radius: 8px;
  padding: 12px 20px;
  text-align: center;
}

.stat-value { color: #FFD54F; font-size: 24px; font-weight: bold; }
.stat-label { color: rgba(255, 255, 255, 0.5); font-size: 11px; margin-top: 2px; }

.section { margin-top: 16px; }
.section h3 {
  color: rgba(255, 255, 255, 0.6);
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 1px;
  margin-bottom: 10px;
  padding-bottom: 4px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.timeline-vertical {
  position: relative;
  padding-left: 16px;
}

.timeline-vertical::before {
  content: '';
  position: absolute;
  left: 4px;
  top: 4px;
  bottom: 4px;
  width: 2px;
  background: rgba(255, 255, 255, 0.1);
}

.timeline-item {
  position: relative;
  padding: 4px 0 8px 12px;
}

.timeline-dot {
  position: absolute;
  left: -12px;
  top: 8px;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.3);
}

.timeline-dot.active { background: #FFD54F; box-shadow: 0 0 6px rgba(255, 213, 79, 0.5); }

.tl-year { color: rgba(255, 255, 255, 0.4); font-size: 11px; }
.tl-name { color: #E0E0E0; font-size: 13px; }
.tl-name.active { color: #FFD54F; font-weight: bold; }
.tl-school { color: rgba(255, 255, 255, 0.3); font-size: 10px; }

.info-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  margin-bottom: 12px;
}

.info-cell {
  background: rgba(255, 255, 255, 0.04);
  border-radius: 6px;
  padding: 8px 10px;
}

.info-label { color: rgba(255, 255, 255, 0.4); font-size: 10px; }
.info-value { color: #E0E0E0; font-size: 13px; margin-top: 2px; }

.major-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.major-chip {
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 4px;
  padding: 4px 8px;
  color: #E0E0E0;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s;
}

.major-chip:hover {
  background: rgba(255, 213, 79, 0.1);
  border-color: rgba(255, 213, 79, 0.3);
}

.chip-code { color: rgba(255, 255, 255, 0.3); font-size: 10px; margin-left: 4px; }

.history-list { max-height: 200px; overflow-y: auto; }

.history-item {
  display: flex;
  justify-content: space-between;
  padding: 4px 0;
  font-size: 12px;
}

.history-name { color: #E0E0E0; }
.history-years { color: rgba(255, 255, 255, 0.3); }

.event-list { max-height: 250px; overflow-y: auto; }

.event-row {
  display: flex;
  gap: 6px;
  padding: 4px 0;
  align-items: center;
  font-size: 12px;
}

.event-year { color: #FFD54F; font-weight: bold; min-width: 36px; }

.event-tag {
  font-size: 10px;
  padding: 1px 5px;
  border-radius: 3px;
  flex-shrink: 0;
}

.event-tag.created { background: #4CAF50; color: #fff; }
.event-tag.migration { background: #2196F3; color: #fff; }
.event-tag.code-change { background: #FF9800; color: #fff; }
.event-tag.note { background: #9E9E9E; color: #fff; }

.event-detail { color: rgba(255, 255, 255, 0.6); }

.stats-mini-chart {
  display: flex;
  align-items: flex-end;
  gap: 2px;
  height: 80px;
  padding-top: 10px;
}

.chart-bar {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
}

.bar {
  width: 100%;
  max-width: 12px;
  background: linear-gradient(to top, #FFD54F, #FF9800);
  border-radius: 2px 2px 0 0;
  min-height: 2px;
}

.bar-label {
  font-size: 8px;
  color: rgba(255, 255, 255, 0.3);
  margin-top: 2px;
  writing-mode: vertical-rl;
  text-orientation: mixed;
}

.slide-enter-active, .slide-leave-active {
  transition: transform 0.3s ease, opacity 0.3s ease;
}

.slide-enter-from, .slide-leave-to {
  transform: translateX(100%);
  opacity: 0;
}
</style>
