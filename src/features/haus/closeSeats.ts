import * as T from 'three'

// One shared mould for nearby seats. Far chairs use the existing 14-triangle
// silhouette. The same centre controls both passes to avoid gaps at the LOD edge.
export function closeSeats(scene: T.Scene, far: T.MeshLambertMaterial) {
  const vertices: number[] = [],
    rgb: number[] = []
  const col = new T.Color()
  function panel(tone: number, a: number[], b: number[], c: number[], d: number[], shade = 1) {
    col.setHex(tone)
    for (const v of [a, b, c, a, c, d]) {
      vertices.push(...v)
      const k = v === a || v === b ? shade : 1
      rgb.push(col.r * k, col.g * k, col.b * k)
    }
  }
  function block(x: number, y: number, z: number, w: number, h: number, d: number, tone: number) {
    const p = (u: number, v: number, k: number) => [x + u * w * 0.5, y + v * h * 0.5, z + k * d * 0.5]
    for (const s of [-1, 1]) {
      panel(tone, p(-1, -1, s), p(1, -1, s), p(1, 1, s), p(-1, 1, s), 0.7)
      panel(tone, p(s, -1, -1), p(s, -1, 1), p(s, 1, 1), p(s, 1, -1), 0.7)
      panel(tone, p(1, s, -1), p(-1, s, -1), p(-1, s, 1), p(1, s, 1))
    }
  }
  const shell = 0xe0e1e2
  // Seat pan rolled under the knee, and a back curved around the shoulders.
  const body = [
    [0.342, -0.186, 0.193, 0.04, 0.48],
    [0.382, -0.209, 0.201, 0.024, 0.8],
    [0.418, -0.192, 0.217, 0.022, 1],
    [0.402, 0.032, 0.219, 0.018, 0.67],
    [0.421, 0.117, 0.214, 0.011, 0.58],
    [0.522, 0.134, 0.211, -0.013, 0.71],
    [0.727, 0.171, 0.219, -0.023, 0.91],
    [0.78, 0.191, 0.205, -0.02, 1],
    [0.8, 0.211, 0.178, -0.017, 1],
    [0.762, 0.25, 0.207, -0.017, 0.98],
    [0.502, 0.203, 0.209, -0.019, 0.72],
    [0.353, 0.164, 0.194, 0.005, 0.57],
    [0.342, -0.186, 0.193, 0.04, 0.48],
  ]
  const at = (j: number, u: number) => {
    const [y, z, w, b] = body[j]
    return [u * w, y + (j < 5 ? b * u * u : 0), z + (j >= 5 ? b * u * u : 0)]
  }
  for (let j = 0; j < body.length - 1; j++) {
    const light = col
      .setHex(shell)
      .multiplyScalar(body[j + 1][4])
      .getHex()
    for (let i = -2; i < 2; i++) {
      panel(
        light,
        at(j, i * 0.5),
        at(j, (i + 1) * 0.5),
        at(j + 1, (i + 1) * 0.5),
        at(j + 1, i * 0.5),
        body[j][4] / body[j + 1][4],
      )
    }
  }
  for (const s of [-1, 1]) {
    for (const [i, j, k, m] of [
      [0, 1, 2, 3],
      [0, 3, 4, 11],
      [11, 4, 5, 10],
      [10, 5, 6, 9],
      [9, 6, 7, 8],
    ])
      panel(0x999da4, at(i, s), at(j, s), at(k, s), at(m, s))
    block(0.174 * s, 0.187, 0.071, 0.028, 0.366, 0.074, 0x585a63)
    block(0.174 * s, 0.026, 0.06, 0.06, 0.052, 0.23, 0x42444d)
    block(0.219 * s, 0.424, 0.14, 0.023, 0.111, 0.098, 0x5f626a)
    block(0.21 * s, 0.45, 0.125, 0.026, 0.018, 0.026, 0xb2b2bc)
  }
  block(0, 0.334, 0.04, 0.38, 0.047, 0.065, 0x646870)
  block(0, 0.738, 0.148, 0.154, 0.049, 0.012, 0xbcc0c1)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  geo.computeVertexNormals()
  const mat = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true })
  mat.forceSinglePass = true
  const near = new T.InstancedMesh(geo, mat, 240)
  near.frustumCulled = false
  near.count = 0
  scene.add(near)
  const anchor = { value: new T.Vector3(0, 999, 0) },
    distSq = { value: 0 }
  const compile = far.onBeforeCompile
  far.onBeforeCompile = (program, renderer) => {
    compile(program, renderer)
    program.uniforms.nearSeat = anchor
    program.uniforms.cutSq = distSq
    program.vertexShader =
      'uniform vec3 nearSeat;uniform float cutSq;\n' +
      program.vertexShader.replace(
        '#include <project_vertex>',
        `
      #include <project_vertex>
      vec3 sep=instanceMatrix[3].xyz-nearSeat;
      if(dot(sep,sep)<cutSq)gl_Position=vec4(2.,2.,2.,1.);
    `,
      )
  }
  const chairs: { m: T.Matrix4; c: T.Color }[] = []
  return {
    add(m: T.Matrix4, c: T.Color) {
      chairs.push({ m, c })
    },
    update(p: T.Vector3, low: boolean) {
      const d = low ? 8 : 18
      if (anchor.value.distanceToSquared(p) < 0.032 && distSq.value === d) return
      anchor.value.copy(p)
      distSq.value = d
      let count = 0
      for (const seat of chairs) {
        const e = seat.m.elements
        if ((e[12] - p.x) ** 2 + (e[13] - p.y) ** 2 + (e[14] - p.z) ** 2 >= d) continue
        near.setMatrixAt(count, seat.m)
        near.setColorAt(count, seat.c)
        count++
      }
      near.count = count
      near.instanceMatrix.needsUpdate = true
      if (near.instanceColor) near.instanceColor.needsUpdate = true
    },
  }
}
