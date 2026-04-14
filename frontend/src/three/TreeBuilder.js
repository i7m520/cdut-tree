import * as THREE from 'three'
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js'
import { createTrunk, createBranch, createLeaf } from './NodeMeshes.js'
import { getPeriodStyle, getCollegeColor } from '../utils/colors.js'

const GOLDEN_ANGLE = 137.508 * (Math.PI / 180)

export class TreeBuilder {
  constructor(sceneManager) {
    this.sceneManager = sceneManager
    this.nodeMap = new Map()      // nodeId -> mesh
    this.positionMap = new Map()  // nodeId -> Vector3
  }

  build(treeData) {
    this.sceneManager.clearTree()
    this.nodeMap.clear()
    this.positionMap.clear()

    if (!treeData || !treeData.nodes || treeData.nodes.length === 0) return

    const schoolNode = treeData.nodes.find(n => n.type === 'school')
    const departments = treeData.nodes.filter(n => n.type === 'department')
    const majors = treeData.nodes.filter(n => n.type === 'major')

    // Build link maps
    const schoolToDepts = []
    const deptToMajors = {}
    for (const link of treeData.links) {
      if (link.source === schoolNode.id) {
        schoolToDepts.push(link.target)
      } else {
        if (!deptToMajors[link.source]) deptToMajors[link.source] = []
        deptToMajors[link.source].push(link.target)
      }
    }

    const nodeById = {}
    treeData.nodes.forEach(n => { nodeById[n.id] = n })

    const deptCount = departments.length
    const totalMajors = majors.length
    const style = getPeriodStyle(treeData.school_name)

    // --- Trunk ---
    const trunkHeight = Math.max(6, 4 + deptCount * 0.4)
    const trunkRadiusBottom = Math.max(0.4, 0.25 + Math.sqrt(totalMajors) * 0.04)
    const trunkRadiusTop = trunkRadiusBottom * 0.5
    const trunk = createTrunk(trunkHeight, trunkRadiusBottom, trunkRadiusTop, style.trunk)
    trunk.userData = { nodeId: schoolNode.id, nodeType: 'school', nodeName: schoolNode.name }
    this.sceneManager.treeGroup.add(trunk)
    this.nodeMap.set(schoolNode.id, trunk)

    const schoolPos = new THREE.Vector3(0, trunkHeight + 1.5, 0)
    this.positionMap.set(schoolNode.id, schoolPos)

    // School name label
    this._addLabel(schoolNode.name, new THREE.Vector3(0, trunkHeight + 2.5, 0), 'school-label')

    // Year badge
    this._addLabel(
      `${treeData.year}`,
      new THREE.Vector3(0, trunkHeight + 1.8, 0),
      'year-label'
    )

    // --- Branches (departments) ---
    const sortedDepts = [...departments].sort((a, b) => {
      const aMajors = (deptToMajors[a.id] || []).length
      const bMajors = (deptToMajors[b.id] || []).length
      return bMajors - aMajors
    })

    sortedDepts.forEach((dept, i) => {
      const majorIds = deptToMajors[dept.id] || []
      const majorCount = majorIds.length

      // Vertical position along trunk (distributed evenly, avoiding very top and bottom)
      const verticalT = (i + 1) / (deptCount + 1)
      const branchY = trunkHeight * 0.2 + trunkHeight * 0.7 * verticalT

      // Angle around trunk using golden angle for natural distribution
      const angle = i * GOLDEN_ANGLE

      // Branch parameters scale with major count
      const branchLength = Math.max(2.5, 1.8 + majorCount * 0.25)
      const branchThickness = Math.max(0.06, 0.04 + majorCount * 0.008)

      // Radius at this height (linear interpolation of taper)
      const t = branchY / trunkHeight
      const radiusAtHeight = trunkRadiusBottom + (trunkRadiusTop - trunkRadiusBottom) * t

      // Start point on trunk surface
      const startX = radiusAtHeight * Math.cos(angle)
      const startZ = radiusAtHeight * Math.sin(angle)
      const start = new THREE.Vector3(startX, branchY, startZ)

      // Control point (outward + slightly upward)
      const midDist = branchLength * 0.5
      const midX = (radiusAtHeight + midDist) * Math.cos(angle)
      const midZ = (radiusAtHeight + midDist) * Math.sin(angle)
      const midY = branchY + branchLength * 0.15
      const mid = new THREE.Vector3(midX, midY, midZ)

      // End point
      const endDist = branchLength
      const endX = (radiusAtHeight + endDist) * Math.cos(angle)
      const endZ = (radiusAtHeight + endDist) * Math.sin(angle)
      const endY = branchY + branchLength * 0.25
      const end = new THREE.Vector3(endX, endY, endZ)

      const curve = new THREE.QuadraticBezierCurve3(start, mid, end)
      const branchMesh = createBranch(curve, branchThickness, style.trunk)
      branchMesh.userData = {
        nodeId: dept.id,
        nodeType: 'department',
        nodeName: dept.name,
      }
      this.sceneManager.treeGroup.add(branchMesh)
      this.nodeMap.set(dept.id, branchMesh)
      this.positionMap.set(dept.id, end.clone())

      // Department label at branch tip
      const labelPos = end.clone()
      labelPos.y += 0.5
      this._addLabel(this._shortenName(dept.name), labelPos, 'dept-label')

      // --- Leaves (majors) along this branch ---
      if (majorCount > 0) {
        // Create a leaf cluster at the branch tip
        const clusterCenter = end.clone()
        clusterCenter.y += 0.3
        const clusterRadius = Math.max(0.8, 0.5 + majorCount * 0.08)

        majorIds.forEach((majorId, j) => {
          const majorNode = nodeById[majorId]
          if (!majorNode) return

          // Distribute leaves in a sphere around the branch tip
          const phi = Math.acos(1 - 2 * (j + 0.5) / majorCount)
          const theta = GOLDEN_ANGLE * j

          const r = clusterRadius * (0.5 + Math.random() * 0.5)
          const leafPos = new THREE.Vector3(
            clusterCenter.x + r * Math.sin(phi) * Math.cos(theta),
            clusterCenter.y + r * Math.sin(phi) * Math.sin(theta) * 0.6 + r * 0.2,
            clusterCenter.z + r * Math.cos(phi)
          )

          const isActive = !majorNode.notes || !majorNode.notes.includes('停')
          const leafSize = 0.12 + Math.random() * 0.08
          const leafMesh = createLeaf(leafPos, isActive, leafSize)
          leafMesh.userData = {
            nodeId: majorId,
            nodeType: 'major',
            nodeName: majorNode.name,
          }
          this.sceneManager.treeGroup.add(leafMesh)
          this.nodeMap.set(majorId, leafMesh)
          this.positionMap.set(majorId, leafPos.clone())
        })

        // Semi-transparent canopy sphere around the leaf cluster
        if (majorCount > 3) {
          const canopyGeo = new THREE.SphereGeometry(clusterRadius * 1.1, 12, 10)
          const collegeIdx = departments.indexOf(dept)
          const canopyColor = getCollegeColor(collegeIdx)
          const canopyMat = new THREE.MeshStandardMaterial({
            color: canopyColor,
            transparent: true,
            opacity: 0.12,
            roughness: 0.9,
            depthWrite: false,
          })
          const canopyMesh = new THREE.Mesh(canopyGeo, canopyMat)
          canopyMesh.position.copy(clusterCenter)
          this.sceneManager.treeGroup.add(canopyMesh)
        }
      }
    })
  }

  _shortenName(name) {
    if (!name) return ''
    // Remove common suffixes for compact display
    return name
      .replace(/（[^）]*）/g, '')
      .replace(/\([^)]*\)/g, '')
      .trim()
  }

  _addLabel(text, position, className) {
    const div = document.createElement('div')
    div.className = `tree-label ${className}`
    div.textContent = text
    div.style.cssText = `
      color: white;
      font-family: "Microsoft YaHei", sans-serif;
      text-shadow: 0 0 6px rgba(0,0,0,0.8), 0 0 12px rgba(0,0,0,0.5);
      pointer-events: none;
      white-space: nowrap;
      user-select: none;
    `

    if (className === 'school-label') {
      div.style.fontSize = '18px'
      div.style.fontWeight = 'bold'
      div.style.color = '#FFD54F'
      div.style.textShadow = '0 0 10px rgba(255,213,79,0.5), 0 0 20px rgba(0,0,0,0.8)'
    } else if (className === 'year-label') {
      div.style.fontSize = '14px'
      div.style.color = '#90CAF9'
      div.style.fontWeight = 'bold'
    } else {
      div.style.fontSize = '11px'
      div.style.color = '#E0E0E0'
    }

    const label = new CSS2DObject(div)
    label.position.copy(position)
    this.sceneManager.treeGroup.add(label)
  }

  getNodeMesh(nodeId) {
    return this.nodeMap.get(nodeId)
  }

  getNodePosition(nodeId) {
    return this.positionMap.get(nodeId)
  }

  getAllInteractable() {
    const meshes = []
    this.nodeMap.forEach((mesh) => {
      meshes.push(mesh)
    })
    return meshes
  }
}
