import * as T from 'three'
import { lightstick, centreY, crownY } from './lightstickModel'

// One shared, demand-driven context for both the turntable and the TV overlay.
// A stationary view never does work on animation frames.
function createStudio() {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' })
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.05, 2)
  const model = lightstick()
  scene.add(model.root)
  camera.position.z = 1
  function draw(
    el: HTMLCanvasElement,
    color: string,
    power: number,
    yaw: number,
    close: boolean,
    held: boolean,
  ) {
    if (renderer.getContext().isContextLost()) throw Error('Context lost')
    const ratio = Math.min(2, Math.max(1, devicePixelRatio))
    const w = Math.ceil(el.clientWidth * ratio),
      h = Math.ceil(el.clientHeight * ratio)
    if (!w || !h) return
    if (el.width !== w || el.height !== h) {
      el.width = w
      el.height = h
    }
    if (renderer.domElement.width !== w || renderer.domElement.height !== h) renderer.setSize(w, h, false)
    const top = close ? Math.max(0.09, (0.082 * h) / w) : Math.max(held ? 0.154 : 0.165, (0.073 * h) / w)
    camera.left = -(camera.right = (top * w) / h)
    camera.top = -(camera.bottom = -top)
    camera.position.y = close ? crownY - 0.016 : centreY
    camera.updateProjectionMatrix()
    model.root.rotation.set(0.04 * Math.sin(yaw), yaw, 0, 'YXZ')
    model.set(color, power)
    renderer.render(scene, camera)
    const dest = el.getContext('2d')!
    dest.clearRect(0, 0, w, h)
    dest.drawImage(renderer.domElement, 0, 0)
    el.dataset.calls = String(renderer.info.render.calls)
    el.dataset.faces = String(renderer.info.render.triangles)
    el.dataset.angle = String(Math.round((yaw * 180) / Math.PI))
  }
  return {
    draw,
    destroy() {
      model.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
let studio: ReturnType<typeof createStudio> | undefined,
  clients = 0
export function connect() {
  const target = (studio ??= createStudio())
  clients++
  let active = true
  return {
    draw: target.draw,
    release() {
      if (!active) return
      active = false
      if (--clients === 0) {
        studio = undefined
        target.destroy()
      }
    },
  }
}
