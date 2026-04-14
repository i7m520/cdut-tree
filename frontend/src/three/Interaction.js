import * as THREE from 'three'

export class Interaction {
  constructor(sceneManager, treeBuilder) {
    this.sceneManager = sceneManager
    this.treeBuilder = treeBuilder
    this.raycaster = new THREE.Raycaster()
    this.mouse = new THREE.Vector2()
    this.hoveredMesh = null
    this.selectedMesh = null
    this.highlightMesh = null

    this.onNodeClick = null
    this.onNodeHover = null
    this.onNodeUnhover = null

    this._originalMaterials = new Map()
    this._onMouseMove = this._onMouseMove.bind(this)
    this._onClick = this._onClick.bind(this)
    this._onDblClick = this._onDblClick.bind(this)

    const canvas = sceneManager.renderer.domElement
    canvas.addEventListener('mousemove', this._onMouseMove)
    canvas.addEventListener('click', this._onClick)
    canvas.addEventListener('dblclick', this._onDblClick)
  }

  _getIntersection(event) {
    const canvas = this.sceneManager.renderer.domElement
    const rect = canvas.getBoundingClientRect()
    this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
    this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1

    this.raycaster.setFromCamera(this.mouse, this.sceneManager.camera)
    const meshes = this.treeBuilder.getAllInteractable()

    // Flatten groups
    const testObjects = []
    meshes.forEach(m => {
      if (m.isGroup) {
        m.traverse(child => {
          if (child.isMesh) {
            child.userData = { ...m.userData, ...child.userData }
            if (!child.userData.nodeId) child.userData = m.userData
            testObjects.push(child)
          }
        })
      } else if (m.isMesh) {
        testObjects.push(m)
      }
    })

    const intersections = this.raycaster.intersectObjects(testObjects, false)
    if (intersections.length > 0) {
      let obj = intersections[0].object
      // Walk up to find userData
      while (obj && !obj.userData.nodeId && obj.parent) {
        obj = obj.parent
      }
      if (obj && obj.userData.nodeId) {
        return { mesh: obj, userData: obj.userData, point: intersections[0].point }
      }
    }
    return null
  }

  _onMouseMove(event) {
    const hit = this._getIntersection(event)

    if (hit) {
      const mesh = hit.mesh
      if (this.hoveredMesh !== mesh) {
        this._unhover()
        this.hoveredMesh = mesh
        this._hover(mesh)
        if (this.onNodeHover) {
          this.onNodeHover({
            id: hit.userData.nodeId,
            type: hit.userData.nodeType,
            name: hit.userData.nodeName,
            x: event.clientX,
            y: event.clientY,
          })
        }
      }
      this.sceneManager.renderer.domElement.style.cursor = 'pointer'
    } else {
      if (this.hoveredMesh) {
        this._unhover()
        if (this.onNodeUnhover) this.onNodeUnhover()
      }
      this.sceneManager.renderer.domElement.style.cursor = 'default'
    }
  }

  _onClick(event) {
    const hit = this._getIntersection(event)
    if (hit) {
      this._clearSelection()
      this.selectedMesh = hit.mesh
      this._select(hit.mesh)
      if (this.onNodeClick) {
        this.onNodeClick({
          id: hit.userData.nodeId,
          type: hit.userData.nodeType,
          name: hit.userData.nodeName,
        })
      }
    } else {
      this._clearSelection()
      if (this.onNodeClick) this.onNodeClick(null)
    }
  }

  _onDblClick(event) {
    const hit = this._getIntersection(event)
    if (hit) {
      const pos = this.treeBuilder.getNodePosition(hit.userData.nodeId)
      if (pos) this.sceneManager.focusOnPosition(pos)
    }
  }

  _hover(mesh) {
    if (mesh.isMesh && mesh.material) {
      if (!this._originalMaterials.has(mesh)) {
        this._originalMaterials.set(mesh, mesh.material.emissiveIntensity || 0)
      }
      if (mesh.material.emissive) {
        mesh.material.emissiveIntensity = 0.4
      }
    }
  }

  _unhover() {
    if (this.hoveredMesh && this.hoveredMesh.isMesh && this.hoveredMesh.material) {
      const original = this._originalMaterials.get(this.hoveredMesh) || 0
      if (this.hoveredMesh.material.emissive) {
        this.hoveredMesh.material.emissiveIntensity = original
      }
    }
    this.hoveredMesh = null
  }

  _select(mesh) {
    if (mesh.isMesh && mesh.material && mesh.material.emissive) {
      mesh.material.emissive.setHex(0xFFD700)
      mesh.material.emissiveIntensity = 0.5
    }
  }

  _clearSelection() {
    if (this.selectedMesh && this.selectedMesh.isMesh && this.selectedMesh.material) {
      if (this.selectedMesh.material.emissive) {
        const nodeType = this.selectedMesh.userData.nodeType
        if (nodeType === 'major') {
          this.selectedMesh.material.emissive.copy(this.selectedMesh.material.color)
          this.selectedMesh.material.emissiveIntensity = 0.1
        } else {
          this.selectedMesh.material.emissive.setHex(0x000000)
          this.selectedMesh.material.emissiveIntensity = 0
        }
      }
    }
    this.selectedMesh = null
    if (this.highlightMesh) {
      this.sceneManager.treeGroup.remove(this.highlightMesh)
      this.highlightMesh = null
    }
  }

  dispose() {
    const canvas = this.sceneManager.renderer.domElement
    canvas.removeEventListener('mousemove', this._onMouseMove)
    canvas.removeEventListener('click', this._onClick)
    canvas.removeEventListener('dblclick', this._onDblClick)
  }
}
