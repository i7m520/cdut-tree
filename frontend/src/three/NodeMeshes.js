import * as THREE from 'three'

const BARK_COLOR = 0x6D4C41
const BARK_DARK = 0x4E342E
const LEAF_GREEN = 0x4CAF50
const LEAF_DARK = 0x2E7D32
const LEAF_AMBER = 0xFFA000

export function createTrunk(height, radiusBottom, radiusTop, color = BARK_COLOR) {
  const group = new THREE.Group()

  // Main trunk - tapered cylinder
  const segments = 12
  const geo = new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments)
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.85,
    metalness: 0.05,
  })
  const mesh = new THREE.Mesh(geo, mat)
  mesh.position.y = height / 2
  mesh.castShadow = true
  mesh.receiveShadow = true
  group.add(mesh)

  // Bark texture lines
  for (let i = 0; i < 6; i++) {
    const lineHeight = height * 0.6
    const lineGeo = new THREE.CylinderGeometry(
      radiusTop * 1.02, radiusBottom * 1.02,
      lineHeight, segments, 1, true,
      (i / 6) * Math.PI * 2, 0.15
    )
    const lineMat = new THREE.MeshStandardMaterial({
      color: BARK_DARK,
      roughness: 0.9,
      side: THREE.DoubleSide,
    })
    const lineMesh = new THREE.Mesh(lineGeo, lineMat)
    lineMesh.position.y = height * 0.3 + (i % 3) * height * 0.1
    group.add(lineMesh)
  }

  // Root flare
  const rootGeo = new THREE.CylinderGeometry(
    radiusBottom, radiusBottom * 1.5, height * 0.15, segments
  )
  const rootMat = new THREE.MeshStandardMaterial({
    color: BARK_DARK,
    roughness: 0.9,
  })
  const rootMesh = new THREE.Mesh(rootGeo, rootMat)
  rootMesh.position.y = height * 0.075
  rootMesh.castShadow = true
  group.add(rootMesh)

  return group
}

export function createBranch(curve, thickness, color = BARK_COLOR) {
  const tubeGeo = new THREE.TubeGeometry(curve, 20, thickness, 8, false)
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.8,
    metalness: 0.05,
  })
  const mesh = new THREE.Mesh(tubeGeo, mat)
  mesh.castShadow = true
  return mesh
}

export function createLeaf(position, isActive = true, size = 0.18) {
  const geo = new THREE.SphereGeometry(size, 8, 8)
  const color = isActive ? LEAF_GREEN : LEAF_AMBER
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.6,
    metalness: 0.1,
    emissive: color,
    emissiveIntensity: 0.1,
  })
  const mesh = new THREE.Mesh(geo, mat)
  mesh.position.copy(position)
  mesh.castShadow = true
  return mesh
}

export function createLeafCluster(center, count, spread = 0.6) {
  const group = new THREE.Group()
  for (let i = 0; i < count; i++) {
    const theta = (i / count) * Math.PI * 2
    const phi = Math.acos(2 * Math.random() - 1)
    const r = spread * (0.5 + Math.random() * 0.5)
    const pos = new THREE.Vector3(
      center.x + r * Math.sin(phi) * Math.cos(theta),
      center.y + r * Math.sin(phi) * Math.sin(theta) * 0.6 + r * 0.3,
      center.z + r * Math.cos(phi)
    )
    const size = 0.12 + Math.random() * 0.1
    const leaf = createLeaf(pos, true, size)
    group.add(leaf)
  }
  return group
}

export function createCanopy(position, radius, density = 20) {
  const group = new THREE.Group()
  const geo = new THREE.SphereGeometry(radius, 16, 12)
  const mat = new THREE.MeshStandardMaterial({
    color: LEAF_DARK,
    roughness: 0.8,
    transparent: true,
    opacity: 0.35,
  })
  const shell = new THREE.Mesh(geo, mat)
  shell.position.copy(position)
  group.add(shell)

  for (let i = 0; i < density; i++) {
    const theta = Math.random() * Math.PI * 2
    const phi = Math.acos(2 * Math.random() - 1)
    const r = radius * (0.6 + Math.random() * 0.4)
    const pos = new THREE.Vector3(
      position.x + r * Math.sin(phi) * Math.cos(theta),
      position.y + r * Math.sin(phi) * Math.sin(theta) * 0.7 + radius * 0.2,
      position.z + r * Math.cos(phi)
    )
    const size = 0.15 + Math.random() * 0.12
    const leaf = createLeaf(pos, true, size)
    group.add(leaf)
  }

  return group
}

export function createHighlight(mesh) {
  const geo = mesh.geometry.clone()
  const mat = new THREE.MeshBasicMaterial({
    color: 0xFFD700,
    transparent: true,
    opacity: 0.4,
    side: THREE.BackSide,
  })
  const highlight = new THREE.Mesh(geo, mat)
  highlight.scale.multiplyScalar(1.3)
  highlight.position.copy(mesh.position)
  return highlight
}
