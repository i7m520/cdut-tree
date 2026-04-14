import { defineStore } from 'pinia'
import { fetchTree, fetchYears, fetchDetail } from '../api/index.js'

export const useEvolutionStore = defineStore('evolution', {
  state: () => ({
    currentYear: 2025,
    treeData: null,
    yearInfo: null,
    selectedNode: null,
    detailData: null,
    isPlaying: false,
    loading: false,
    _playTimer: null,
  }),

  getters: {
    availableYears: (state) => state.yearInfo?.available_years || [],
    milestones: (state) => state.yearInfo?.milestones || {},
    schoolPeriods: (state) => state.yearInfo?.school_periods || [],
    currentSchoolName: (state) => state.treeData?.school_name || '成都理工大学',
  },

  actions: {
    async init() {
      this.yearInfo = await fetchYears()
      await this.loadYear(this.currentYear)
    },

    async loadYear(year) {
      this.loading = true
      this.currentYear = year
      this.treeData = await fetchTree(year)
      this.loading = false
    },

    async selectNode(node) {
      this.selectedNode = node
      if (node) {
        this.detailData = await fetchDetail(node.name, this.currentYear, node.type)
      } else {
        this.detailData = null
      }
    },

    clearSelection() {
      this.selectedNode = null
      this.detailData = null
    },

    playTimeline() {
      if (this.isPlaying) return
      this.isPlaying = true
      const years = this.availableYears
      let idx = years.indexOf(this.currentYear)
      if (idx === -1) idx = 0

      this._playTimer = setInterval(() => {
        idx++
        if (idx >= years.length) {
          this.stopTimeline()
          return
        }
        this.loadYear(years[idx])
      }, 1200)
    },

    stopTimeline() {
      this.isPlaying = false
      if (this._playTimer) {
        clearInterval(this._playTimer)
        this._playTimer = null
      }
    },
  },
})
