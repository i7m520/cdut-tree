<template>
  <div class="search-sidebar" :class="{ collapsed }">
    <button class="toggle-btn" @click="collapsed = !collapsed">
      {{ collapsed ? '▶' : '◀' }}
    </button>

    <div v-if="!collapsed" class="sidebar-content">
      <h2 class="sidebar-title">CDUT 沿革检索</h2>

      <!-- Tabs -->
      <div class="tabs">
        <button
          v-for="tab in tabs"
          :key="tab.key"
          :class="{ active: activeTab === tab.key }"
          @click="activeTab = tab.key"
        >{{ tab.label }}</button>
      </div>

      <!-- Year Tab -->
      <div v-if="activeTab === 'year'" class="tab-content">
        <div class="period-list">
          <div
            v-for="p in store.schoolPeriods"
            :key="p.sort_order"
            class="period-card"
            @click="store.loadYear(p.start_year)"
          >
            <div class="period-name">{{ p.name }}</div>
            <div class="period-years">{{ p.start_year }} - {{ p.end_year }}</div>
          </div>
        </div>
      </div>

      <!-- College Tab -->
      <div v-if="activeTab === 'college'" class="tab-content">
        <div class="search-box">
          <input
            v-model="collegeQuery"
            placeholder="搜索学院..."
            @input="filterColleges"
          />
        </div>
        <div class="result-list">
          <div
            v-for="c in filteredColleges"
            :key="c"
            class="result-item"
            @click="selectCollege(c)"
          >{{ c }}</div>
        </div>
        <div v-if="collegeDetail" class="detail-card">
          <h3>{{ collegeDetail.attribution }}</h3>
          <div v-if="collegeDetail.name_evolution" class="evolution-list">
            <div class="section-title">院系沿革</div>
            <div v-for="(ev, i) in collegeDetail.name_evolution" :key="i" class="evo-item">
              <span class="evo-year">{{ ev.from_year }}</span>
              <span class="evo-name">{{ ev.name }}</span>
            </div>
          </div>
          <div v-if="collegeDetail.majors" class="major-list">
            <div class="section-title">下设专业 ({{ collegeDetail.majors.length }})</div>
            <div
              v-for="m in collegeDetail.majors"
              :key="m.name"
              class="major-item"
              @click="selectMajorFromCollege(m.name)"
            >
              <span class="major-name">{{ m.name }}</span>
              <span class="major-years">{{ m.start_year }}-{{ m.end_year }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Major Tab -->
      <div v-if="activeTab === 'major'" class="tab-content">
        <div class="search-box">
          <input
            v-model="majorQuery"
            placeholder="搜索专业..."
            @input="filterMajors"
          />
        </div>
        <div class="result-list">
          <div
            v-for="m in filteredMajors"
            :key="m"
            class="result-item"
            @click="selectMajor(m)"
          >{{ m }}</div>
        </div>
        <div v-if="majorDetail" class="detail-card">
          <h3>{{ majorDetail.name }}</h3>
          <div class="info-row">
            <span>代码: {{ majorDetail.code || '-' }}</span>
            <span>学制: {{ majorDetail.duration || '-' }}</span>
          </div>
          <div class="info-row">
            <span>{{ majorDetail.start_year }} - {{ majorDetail.end_year }}</span>
          </div>
          <div v-if="majorDetail.department_history" class="evolution-list">
            <div class="section-title">院系归属变化</div>
            <div v-for="(d, i) in majorDetail.department_history" :key="i" class="evo-item">
              <span class="evo-year">{{ d.from_year }}</span>
              <span class="evo-name">{{ d.department }}</span>
            </div>
          </div>
          <div v-if="majorDetail.events" class="event-list">
            <div class="section-title">重要事件</div>
            <div v-for="(e, i) in majorDetail.events" :key="i" class="event-item">
              <span class="event-year">{{ e.year }}</span>
              <span class="event-type" :class="e.type">{{ e.type === 'created' ? '开设' : e.type === 'migration' ? '转入' : e.type === 'code_change' ? '代码变更' : '备注' }}</span>
              <span class="event-detail">{{ e.detail }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Global Search Tab -->
      <div v-if="activeTab === 'search'" class="tab-content">
        <div class="search-box">
          <input
            v-model="globalQuery"
            placeholder="关键字搜索..."
            @keyup.enter="doGlobalSearch"
          />
          <button class="search-btn" @click="doGlobalSearch">搜索</button>
        </div>
        <div class="result-list">
          <div
            v-for="(r, i) in globalResults"
            :key="i"
            class="result-item"
            @click="onGlobalResultClick(r)"
          >
            <span class="result-type" :class="r.type">{{ r.type === 'college' ? '学院' : r.type === 'department' ? '院系' : '专业' }}</span>
            <span>{{ r.name }}</span>
            <span class="result-years">{{ r.years[0] }}-{{ r.years[r.years.length - 1] }}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useEvolutionStore } from '../stores/evolution.js'
import { fetchColleges, fetchMajors, searchKeyword, searchCollege, searchMajor } from '../api/index.js'

const store = useEvolutionStore()
const collapsed = ref(false)
const activeTab = ref('year')
const tabs = [
  { key: 'year', label: '时期' },
  { key: 'college', label: '学院' },
  { key: 'major', label: '专业' },
  { key: 'search', label: '搜索' },
]

const allColleges = ref([])
const allMajors = ref([])
const collegeQuery = ref('')
const majorQuery = ref('')
const globalQuery = ref('')
const filteredColleges = ref([])
const filteredMajors = ref([])
const globalResults = ref([])
const collegeDetail = ref(null)
const majorDetail = ref(null)

onMounted(async () => {
  allColleges.value = await fetchColleges()
  allMajors.value = await fetchMajors()
  filteredColleges.value = allColleges.value.slice(0, 15)
  filteredMajors.value = allMajors.value.slice(0, 15)
})

function filterColleges() {
  const q = collegeQuery.value.trim().toLowerCase()
  filteredColleges.value = q
    ? allColleges.value.filter(c => c.toLowerCase().includes(q)).slice(0, 15)
    : allColleges.value.slice(0, 15)
}

function filterMajors() {
  const q = majorQuery.value.trim().toLowerCase()
  filteredMajors.value = q
    ? allMajors.value.filter(m => m.toLowerCase().includes(q)).slice(0, 15)
    : allMajors.value.slice(0, 15)
}

async function selectCollege(name) {
  collegeDetail.value = await searchCollege(name)
  majorDetail.value = null
}

async function selectMajor(name) {
  majorDetail.value = await searchMajor(name)
  collegeDetail.value = null
}

function selectMajorFromCollege(name) {
  activeTab.value = 'major'
  majorQuery.value = name
  selectMajor(name)
}

async function doGlobalSearch() {
  if (!globalQuery.value.trim()) return
  globalResults.value = await searchKeyword(globalQuery.value.trim())
}

function onGlobalResultClick(result) {
  if (result.years && result.years.length > 0) {
    const latestYear = result.years[result.years.length - 1]
    store.loadYear(latestYear)
  }
  if (result.type === 'college') {
    activeTab.value = 'college'
    selectCollege(result.name)
  } else if (result.type === 'major') {
    activeTab.value = 'major'
    selectMajor(result.name)
  }
}
</script>

<style scoped>
.search-sidebar {
  width: 320px;
  background: rgba(15, 20, 40, 0.95);
  border-right: 1px solid rgba(255, 213, 79, 0.15);
  display: flex;
  flex-direction: column;
  position: relative;
  transition: width 0.3s;
  overflow: hidden;
}

.search-sidebar.collapsed { width: 30px; }

.toggle-btn {
  position: absolute;
  top: 10px;
  right: 4px;
  width: 22px;
  height: 28px;
  background: transparent;
  border: none;
  color: rgba(255, 255, 255, 0.5);
  cursor: pointer;
  font-size: 10px;
  z-index: 5;
}

.sidebar-content {
  padding: 12px;
  overflow-y: auto;
  height: 100%;
}

.sidebar-title {
  color: #FFD54F;
  font-size: 16px;
  margin-bottom: 12px;
  padding-bottom: 8px;
  border-bottom: 1px solid rgba(255, 213, 79, 0.2);
}

.tabs {
  display: flex;
  gap: 4px;
  margin-bottom: 12px;
}

.tabs button {
  flex: 1;
  padding: 6px 4px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 4px;
  color: rgba(255, 255, 255, 0.6);
  cursor: pointer;
  font-size: 12px;
  transition: all 0.2s;
}

.tabs button.active {
  background: rgba(255, 213, 79, 0.15);
  border-color: rgba(255, 213, 79, 0.4);
  color: #FFD54F;
}

.tab-content { padding-top: 4px; }

.search-box {
  display: flex;
  gap: 6px;
  margin-bottom: 10px;
}

.search-box input {
  flex: 1;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.15);
  border-radius: 4px;
  color: #fff;
  padding: 6px 10px;
  font-size: 13px;
}

.search-box input:focus { border-color: #FFD54F; outline: none; }

.search-btn {
  background: rgba(255, 213, 79, 0.2);
  border: 1px solid rgba(255, 213, 79, 0.4);
  border-radius: 4px;
  color: #FFD54F;
  padding: 6px 12px;
  font-size: 12px;
  cursor: pointer;
}

.period-list { display: flex; flex-direction: column; gap: 6px; }

.period-card {
  padding: 10px 12px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
}

.period-card:hover {
  background: rgba(255, 213, 79, 0.1);
  border-color: rgba(255, 213, 79, 0.3);
}

.period-name { color: #E0E0E0; font-size: 14px; font-weight: 500; }
.period-years { color: rgba(255, 255, 255, 0.4); font-size: 11px; margin-top: 2px; }

.result-list {
  max-height: 200px;
  overflow-y: auto;
  margin-bottom: 10px;
}

.result-item {
  padding: 6px 10px;
  color: #E0E0E0;
  font-size: 13px;
  cursor: pointer;
  border-radius: 3px;
  display: flex;
  align-items: center;
  gap: 6px;
}

.result-item:hover { background: rgba(255, 255, 255, 0.08); }

.result-type {
  font-size: 10px;
  padding: 1px 5px;
  border-radius: 3px;
  flex-shrink: 0;
}

.result-type.college { background: #2196F3; color: #fff; }
.result-type.department { background: #4CAF50; color: #fff; }
.result-type.major { background: #FF9800; color: #fff; }

.result-years { margin-left: auto; font-size: 10px; color: rgba(255, 255, 255, 0.3); }

.detail-card {
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 6px;
  padding: 12px;
}

.detail-card h3 { color: #FFD54F; font-size: 14px; margin-bottom: 8px; }

.info-row {
  display: flex;
  gap: 16px;
  color: rgba(255, 255, 255, 0.6);
  font-size: 12px;
  margin-bottom: 6px;
}

.section-title {
  color: rgba(255, 255, 255, 0.5);
  font-size: 11px;
  margin: 10px 0 6px;
  text-transform: uppercase;
  letter-spacing: 1px;
}

.evolution-list, .event-list { margin-top: 4px; }

.evo-item, .event-item {
  display: flex;
  gap: 8px;
  padding: 3px 0;
  font-size: 12px;
  align-items: center;
}

.evo-year, .event-year {
  color: #FFD54F;
  font-weight: bold;
  min-width: 36px;
}

.evo-name { color: #E0E0E0; }

.event-type {
  font-size: 10px;
  padding: 1px 5px;
  border-radius: 3px;
  flex-shrink: 0;
}

.event-type.created { background: #4CAF50; color: #fff; }
.event-type.migration { background: #2196F3; color: #fff; }
.event-type.code_change { background: #FF9800; color: #fff; }
.event-type.note { background: #9E9E9E; color: #fff; }

.event-detail { color: rgba(255, 255, 255, 0.7); }

.major-list { max-height: 200px; overflow-y: auto; }

.major-item {
  display: flex;
  justify-content: space-between;
  padding: 4px 6px;
  font-size: 12px;
  cursor: pointer;
  border-radius: 3px;
}

.major-item:hover { background: rgba(255, 255, 255, 0.08); }
.major-name { color: #E0E0E0; }
.major-years { color: rgba(255, 255, 255, 0.3); font-size: 10px; }
</style>
