import { it, expect, vi } from 'vitest'
import { lightstick, baseY, crownY } from '../../src/features/haus/lightstickModel'
import * as T from 'three'
it('7.6 model is a pair of merged meshes with the supplied proportions and shared light state', () => {
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({ fillText: () => {} }) }) })
  try {
    const m = lightstick()
    expect(m.root.children).toHaveLength(2)
    const box = new T.Box3().setFromObject(m.root)
    const size = box.getSize(new T.Vector3())
    expect(size.y).toBeCloseTo(0.3, 2)
    expect(size.x / size.y).toBeCloseTo(0.46, 1)
    expect(box.min.y).toBeCloseTo(baseY, 4)
    expect(crownY).toBeLessThan(box.max.y)
    m.set('#ee6633', 0.75)
    const parts = m.root.children as T.Mesh<T.BufferGeometry, T.ShaderMaterial>[]
    expect(parts[1].material.uniforms.level.value).toBe(0.75)
    expect(parts[1].material.depthWrite).toBe(false)
    expect(parts.reduce((n, p) => n + p.geometry.attributes.position.count / 3, 0)).toBeLessThan(5200)
    const dispose = vi.fn()
    for (const item of parts) item.geometry.addEventListener('dispose', dispose)
    parts[0].material.uniforms.stamp.value.addEventListener('dispose', dispose)
    m.dispose()
    expect(dispose).toHaveBeenCalledTimes(3)
  } finally {
    vi.unstubAllGlobals()
  }
})
