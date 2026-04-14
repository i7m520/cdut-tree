import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js'

export class SceneManager {
  constructor(container) {
    this.container = container
    this.scene = new THREE.Scene()
    this.treeGroup = new THREE.Group()
    this.scene.add(this.treeGroup)

    this._initRenderer()
    this._initCamera()
    this._initControls()
    this._initLights()
    this._initBackground()
    this._initGround()
    this._initLabelRenderer()

    this._onResize = this._onResize.bind(this)
    window.addEventListener('resize', this._onResize)
    this._animate()
  }

  _initRenderer() {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    this.renderer.setSize(this.container.clientWidth, this.container.clientHeight)
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.2
    this.container.appendChild(this.renderer.domElement)
  }

  _initCamera() {
    const aspect = this.container.clientWidth / this.container.clientHeight
    this.camera = new THREE.PerspectiveCamera(50, aspect, 0.1, 500)
    this.camera.position.set(15, 12, 20)
    this.camera.lookAt(0, 5, 0)
  }

  _initControls() {
    this.controls = new OrbitControls(this.camera, this.renderer.domElement)
    this.controls.target.set(0, 5, 0)
    this.controls.enableDamping = true
    this.controls.dampingFactor = 0.08
    this.controls.minDistance = 5
    this.controls.maxDistance = 80
    this.controls.maxPolarAngle = Math.PI * 0.85
    this.controls.update()
  }

  _initLights() {
    const ambient = new THREE.AmbientLight(0xffffff, 0.5)
    this.scene.add(ambient)

    const dirLight = new THREE.DirectionalLight(0xfff5e6, 1.2)
    dirLight.position.set(10, 20, 10)
    dirLight.castShadow = true
    dirLight.shadow.mapSize.set(2048, 2048)
    dirLight.shadow.camera.near = 0.5
    dirLight.shadow.camera.far = 60
    dirLight.shadow.camera.left = -20
    dirLight.shadow.camera.right = 20
    dirLight.shadow.camera.top = 20
    dirLight.shadow.camera.bottom = -20
    this.scene.add(dirLight)

    const hemiLight = new THREE.HemisphereLight(0x87CEEB, 0x556B2F, 0.4)
    this.scene.add(hemiLight)
  }

  _initBackground() {
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 512
    const ctx = canvas.getContext('2d')
    const gradient = ctx.createLinearGradient(0, 0, 0, 512)
    gradient.addColorStop(0, '#1a1a3e')
    gradient.addColorStop(0.4, '#2d2d6b')
    gradient.addColorStop(0.7, '#1a3a5c')
    gradient.addColorStop(1, '#0d1b2a')
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, 512, 512)
    const texture = new THREE.CanvasTexture(canvas)
    this.scene.background = texture
  }

  _initGround() {
    const groundGeo = new THREE.CircleGeometry(40, 64)
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x2d5a27,
      roughness: 0.9,
      metalness: 0.0,
    })
    const ground = new THREE.Mesh(groundGeo, groundMat)
    ground.rotation.x = -Math.PI / 2
    ground.position.y = -0.05
    ground.receiveShadow = true
    this.scene.add(ground)

    const ringGeo = new THREE.RingGeometry(39, 40, 64)
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x1a3d16,
      side: THREE.DoubleSide,
    })
    const ring = new THREE.Mesh(ringGeo, ringMat)
    ring.rotation.x = -Math.PI / 2
    ring.position.y = -0.04
    this.scene.add(ring)
  }

  _initLabelRenderer() {
    this.labelRenderer = new CSS2DRenderer()
    this.labelRenderer.setSize(this.container.clientWidth, this.container.clientHeight)
    this.labelRenderer.domElement.style.position = 'absolute'
    this.labelRenderer.domElement.style.top = '0'
    this.labelRenderer.domElement.style.left = '0'
    this.labelRenderer.domElement.style.pointerEvents = 'none'
    this.container.appendChild(this.labelRenderer.domElement)
  }

  _animate() {
    this._animId = requestAnimationFrame(() => this._animate())
    this.controls.update()
    this.renderer.render(this.scene, this.camera)
    this.labelRenderer.render(this.scene, this.camera)
  }

  _onResize() {
    const w = this.container.clientWidth
    const h = this.container.clientHeight
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(w, h)
    this.labelRenderer.setSize(w, h)
  }

  clearTree() {
    while (this.treeGroup.children.length > 0) {
      const child = this.treeGroup.children[0]
      this.treeGroup.remove(child)
      if (child.geometry) child.geometry.dispose()
      if (child.material) {
        if (Array.isArray(child.material)) {
          child.material.forEach(m => m.dispose())
        } else {
          child.material.dispose()
        }
      }
    }
    // Remove CSS2D labels
    const labelContainer = this.labelRenderer.domElement
    while (labelContainer.firstChild) {
      labelContainer.removeChild(labelContainer.firstChild)
    }
  }

  focusOnPosition(position, duration = 1000) {
    const target = new THREE.Vector3(position.x, position.y, position.z)
    const cameraPos = target.clone().add(new THREE.Vector3(8, 4, 8))
    const startPos = this.camera.position.clone()
    const startTarget = this.controls.target.clone()
    const startTime = Date.now()

    const animateCamera = () => {
      const elapsed = Date.now() - startTime
      const t = Math.min(elapsed / duration, 1)
      const ease = 1 - Math.pow(1 - t, 3)

      this.camera.position.lerpVectors(startPos, cameraPos, ease)
      this.controls.target.lerpVectors(startTarget, target, ease)
      this.controls.update()

      if (t < 1) requestAnimationFrame(animateCamera)
    }
    animateCamera()
  }

  dispose() {
    window.removeEventListener('resize', this._onResize)
    cancelAnimationFrame(this._animId)
    this.clearTree()
    this.renderer.dispose()
    this.controls.dispose()
    if (this.renderer.domElement.parentNode) {
      this.renderer.domElement.parentNode.removeChild(this.renderer.domElement)
    }
    if (this.labelRenderer.domElement.parentNode) {
      this.labelRenderer.domElement.parentNode.removeChild(this.labelRenderer.domElement)
    }
  }
}
