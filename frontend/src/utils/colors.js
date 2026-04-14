export const PERIOD_COLORS = {
  '北京地质学院': { trunk: 0x5D4037, leaf: 0x66BB6A, accent: '#795548' },
  '成都地质勘探学院': { trunk: 0x4E342E, leaf: 0x4CAF50, accent: '#6D4C41' },
  '成都地质学院': { trunk: 0x6D4C41, leaf: 0x43A047, accent: '#8D6E63' },
  '成都理工学院': { trunk: 0x795548, leaf: 0x388E3C, accent: '#A1887F' },
  '成都理工大学': { trunk: 0x8D6E63, leaf: 0x2E7D32, accent: '#BCAAA4' },
}

export const COLLEGE_COLORS = [
  0x2196F3, 0x4CAF50, 0xFF9800, 0x9C27B0, 0xF44336,
  0x00BCD4, 0xFFEB3B, 0x795548, 0xE91E63, 0x3F51B5,
  0x009688, 0xFF5722, 0x607687, 0x8BC34A, 0xCDDC39,
  0x03A9F4, 0xFFC107, 0x673AB7, 0x00E676, 0xFF6D00,
  0x1DE9B6,
]

export function getCollegeColor(index) {
  return COLLEGE_COLORS[index % COLLEGE_COLORS.length]
}

export function getPeriodStyle(schoolName) {
  for (const [key, val] of Object.entries(PERIOD_COLORS)) {
    if (schoolName && schoolName.includes(key)) return val
  }
  return PERIOD_COLORS['成都理工大学']
}
