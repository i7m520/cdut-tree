import * as THREE from 'three'

export class Animator {
  constructor(sceneManager) {
    this.sceneManager = sceneManager
    this.animations = []
    this._running = false
  }

  animateTreeGrowth(treeGroup, duration = 1500) {
    const targets = []
    treeGroup.children.forEach(child => {
      if (child.isGroup || child.isMesh) {
        const targetScale = child.scale.clone()
        child.scale.set(0.01, 0.01, 0.01)
        targets.push({ obj: child, targetScale })
      }
    })

    const startTime = Date.now()
    const animate = () => {
      const elapsed = Date.now() - startTime
      const t = Math.min(elapsed / duration, 1)
      // Elastic ease out
      const ease = t === 1 ? 1 : 1 - Math.pow(2, -10 * t) * Math.cos((t * 10 - 0.75) * (2 * Math.PI / 3))

      targets.forEach(({ obj, targetScale }) => {
        obj.scale.lerpVectors(
          new THREE.Vector3(0.01, 0.01, 0.01),
          targetScale,
          ease
        )
      })

      if (t < 1) {
        requestAnimationFrame(animate)
      }
    }
    requestAnimationFrame(animate)
  }

  animateYearTransition(treeGroup, duration = 800) {
    // Quick scale bounce for year changes
    const children = [...treeGroup.children]
    const originalScales = children.map(c => c.scale.clone())

    children.forEach(c => c.scale.multiplyScalar(0.8))

    const startTime = Date.now()
    const animate = () => {
      const elapsed = Date.now() - startTime
      const t = Math.min(elapsed / duration, 1)
      const ease = 1 - Math.pow(1 - t, 3)

      children.forEach((child, i) => {
        if (originalScales[i]) {
          const small = originalScales[i].clone().multiplyScalar(0.8)
          child.scale.lerpVectors(small, originalScales[i], ease)
        }
      })

      if (t < 1) requestAnimationFrame(animate)
    }
    requestAnimationFrame(animate)
  }

  // Subtle idle sway animation
  startIdleSway(treeGroup) {
    if (this._swayId) cancelAnimationFrame(this._swayId)

    const branches = []
    treeGroup.children.forEach(child => {
      if (child.isMesh && child.userData.nodeType === 'department') {
        branches.push({ mesh: child, phase: Math.random() * Math.PI * 2 })
      }
    })

    const swayAnimate = () => {
      this._swayId = requestAnimationFrame(swayAnimate)
      const time = Date.now() * 0.001

      branches.forEach(({ mesh, phase }) => {
        mesh.rotation.z = Math.sin(time * 0.5 + phase) * 0.01
        mesh.rotation.x = Math.cos(time * 0.3 + phase) * 0.005
      })

      // Subtle leaf movement
      treeGroup.children.forEach(child => {
        if (child.isMesh && child.userData.nodeType === 'major') {
          const t = Date.now() * 0.002 + child.position.x * 10
          child.position.y += Math.sin(t) * 0.0003
        }
      })
    }
    swayAnimate()
  }

  stopIdleSway() {
    if (this._swayId) {
      cancelAnimationFrame(this._swayId)
      this._swayId = null
    }
  }
}
