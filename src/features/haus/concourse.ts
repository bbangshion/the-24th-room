import * as T from 'three'

// A short approach to the B2 seating bay, drawn in metres in a second camera.
// A real gap between the two leaves reveals the live bowl behind this pass.
// No colour buffer, screenshot, panorama or full-screen postprocess.
export const walkMs = 10000
export function concourse(day: number) {
  const scene = new T.Scene(),
    eye = new T.PerspectiveCamera(67, 1, 0.035, 26)
  const rnd = new Uint8Array(256 * 256)
  let seed = 171
  for (let i = 0; i < rnd.length; i++) {
    seed = (seed * 16807) % 2147483647
    rnd[i] = seed % 256
  }
  const noise = new T.DataTexture(rnd, 256, 256, T.RedFormat)
  noise.wrapS = noise.wrapT = T.RepeatWrapping
  noise.magFilter = T.LinearFilter
  noise.minFilter = T.LinearMipmapLinearFilter
  noise.generateMipmaps = true
  noise.needsUpdate = true
  const paint = new T.ShaderMaterial({
    uniforms: { grain: { value: noise }, opening: { value: 0 } },
    vertexShader: `
      attribute float finish;
      varying float surface;
      varying vec3 place, n, tone;
      void main(){
        vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);
        n=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);
        surface=finish; place=p.xyz; tone=instanceColor;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader: `
      uniform sampler2D grain;
      uniform float opening;
      varying vec3 place,n,tone;
      varying float surface;
      float sq(float f){return f*f;}
      float dust(vec2 uv){return texture2D(grain,uv).r-.5;}
      void main(){
        float kind=floor(surface+.5);
        vec3 p=place;
        vec2 uv=abs(n.x)>.5?p.zy:(abs(n.y)>.5?p.xz:p.xy);
        float detail=dust(uv*1.42)+.45*dust(uv*.36)+.68*dust(uv*.05);
        float lamp=exp(-sq((mod(p.z+.15,3.20)-1.60)*.96));
        float end=clamp(p.z*.39,0.,1.);
        float wall=1.-smoothstep(1.36,1.74,abs(p.x));
        float ao=(.66+.34*wall)*(.60+.4*smoothstep(0.,.37,p.y))*(1.-.23*smoothstep(2.64,3.,p.y));
        float top=clamp(p.y*.36,0.,1.);
        float light=(.61+.48*lamp+.25*top)*(.81+.19*n.y)*(.86+.14*end);
        vec3 white=mix(vec3(.79,.88,1.06),vec3(1.04,1.02,.94),smoothstep(.25,6.,p.z));
        vec3 spill=vec3(.065,.185,.82)*exp(-max(0.,p.z)*.48)*(.11+.95*opening);
        vec3 c=tone*white*light*ao+spill*.49;
        if(kind==1.){
          vec2 grid=abs(fract((uv+.38)/.76)-.5);
          float grout=1.-smoothstep(.001,.003+fwidth(uv.x)*.7,min(grid.x,grid.y));
          float d=distance(vec2(p.x,.65*p.z),vec2(0.,-.5));
          float reflection=exp(-sq((p.x+.024*detail)*1.7))*exp(-sq((mod(p.z+.15,3.2)-1.60)*2.9));
          c=tone*(.41+.27*lamp)*(.62+.38*wall)*white+vec3(.14,.14,.14)*reflection;
          c+=vec3(.09,.24,.96)*exp(-d*.68)*(.15+opening)*(.91+.17*detail);
          c+=detail*.085-grout*.061;
        } else if(kind==2.){
          vec2 pitch=vec2(1.60,1.2);
          vec2 g=abs(fract(uv/pitch)-.5)*pitch;
          float seam=1.-smoothstep(.001,.004+fwidth(uv.x),min(.8-g.x,.6-g.y));
          float fix=1.-smoothstep(.012,.018,length(g-vec2(.54,.39)));
          c+=detail*.075+dust(uv*.014)*.064-seam*.093-fix*.145;
        } else if(kind==3.){
          c+=detail*.024+.24*lamp*exp(-sq(p.x*.84));
          c-=.045*step(.493,abs(fract(uv.x*.81)-.5));
        } else if(kind==4.){
          c=tone;
        } else if(kind==5.){
          vec3 gaze=normalize(cameraPosition-p);
          vec3 r=reflect(-gaze,normalize(n));
          c=tone*(.28+.34*max(0.,r.y)+.19*abs(n.z))+spill*.73;
          c+=vec3(.45,.47,.49)*pow(max(0.,r.y),14.)+dust(uv*vec2(.04,3.))*.037;
        } else if(kind==6.){
          c=tone*(.63+.42*top)+vec3(.13,.16,.24)*exp(-sq(p.x*1.8))*top+spill*.34+detail*.012;
        }
        gl_FragColor=vec4(c,1.);
      }`,
  })
  type Items = { m: T.Matrix4[]; rgb: T.Color[]; finish: number[] }
  const frees: T.InstancedMesh[] = []
  function build(
    parent: T.Object3D,
    assemble: (
      part: (
        x: number,
        y: number,
        z: number,
        w: number,
        h: number,
        d: number,
        c: number,
        finish?: number,
        rod?: 'z' | 'y' | 'x',
      ) => void,
    ) => void,
  ) {
    const groups = new Map<boolean, Items>()
    assemble((x, y, z, w, h, d, c, finish = 0, rod) => {
      const g: Items = groups.get(!!rod) ?? { m: [], rgb: [], finish: [] }
      groups.set(!!rod, g)
      const mat = new T.Matrix4()
      if (rod === 'z') mat.makeRotationX(Math.PI / 2)
      if (rod === 'x') mat.makeRotationZ(Math.PI / 2)
      g.m.push(mat.scale(new T.Vector3(w, h, d)).setPosition(x, y, z))
      g.rgb.push(new T.Color(c).convertLinearToSRGB())
      g.finish.push(finish)
    })
    for (const [rod, g] of groups) {
      const geo = rod ? new T.CylinderGeometry(0.5, 0.5, 1, 10) : new T.BoxGeometry()
      geo.setAttribute('finish', new T.InstancedBufferAttribute(new Float32Array(g.finish), 1))
      const mesh = new T.InstancedMesh(geo, paint, g.m.length)
      g.m.forEach((matrix, i) => {
        mesh.setMatrixAt(i, matrix)
        mesh.setColorAt(i, g.rgb[i])
      })
      frees.push(mesh)
      parent.add(mesh)
    }
  }
  const sides = [-1, 1]
  build(scene, (b) => {
    b(0, -0.061, 5.1, 3.65, 0.12, 10.5, 0x878887, 1)
    b(0, 3.09, 5, 3.7, 0.16, 10.5, 0x828281, 3)
    b(0, 2.78, -0.09, 3.72, 0.81, 0.25, 0xb0aea6, 2)
    b(0, 2.61, 0.061, 2.48, 0.483, 0.104, 0x292d35)
    b(0, 2.36, 0.12, 2.5, 0.028, 0.26, 0x8f99a6, 5)
    b(0, 2.31, 0.022, 2.32, 0.14, 0.14, 0x292d32, 5)
    b(0, 2.244, -0.06, 2.1, 0.021, 0.08, 0x8fafff, 4)
    b(0, 2.209, 0.103, 0.425, 0.127, 0.088, 0x203937, 5)
    b(0, 2.204, 0.149, 0.387, 0.092, 0.01, 0x59cdad, 4)
    for (const x of [-0.121, 0, 0.121]) b(x, 2.205, 0.157, 0.04, 0.058, 0.011, 0xe3fff2, 4)
    for (const z of [1.45, 4.65, 7.85]) {
      b(0, 2.933, z, 1.32, 0.153, 0.268, 0x494a4c, 5)
      b(0, 2.838, z, 1.24, 0.042, 0.212, 0xfbf6df, 4)
      for (const x of [-0.55, 0.55]) b(x, 2.836, z, 0.016, 0.05, 0.226, 0xa19b91, 5)
    }
    for (const s of sides) {
      b(1.82 * s, 1.5, 5, 0.16, 3.12, 10.2, 0xb9b7af, 2)
      b(s * 1.421, 1.18, -0.092, 0.69, 2.4, 0.25, 0xb9b6b1, 2)
      b(s * 1.12, 1.15, 0.04, 0.132, 2.32, 0.16, 0x55575e, 5)
      b(s * 1.726, 0.1, 5, 0.038, 0.2, 10.1, 0x242935)
      b(s * 1.737, 1.43, 5, 0.014, 0.365, 10.1, 0x233d61)
      b(s * 1.735, 1.214, 5, 0.015, 0.029, 10.1, 0xb79762)
      b(s * 1.726, 0.91, 5, 0.035, 0.17, 10.08, 0x454a52)
      b(s * 1.617, 0.966, 5.08, 0.058, 9.77, 0.058, 0xe0e4ee, 5, 'z')
      b(s * 1.68, 0.053, 5, 0.08, 0.05, 10, 0x44403c)
      for (let i = 0; i < 7; i++) {
        const z = 0.26 + i * 1.56
        b(s * 1.672, 0.88, z, 0.134, 0.034, 0.044, 0xc0c3c5, 5)
        b(s * 1.616, 0.91, z, 0.03, 0.106, 0.03, 0xa3a7b1, 5, 'y')
        b(s * 1.692, 0.355, z, 0.05, 0.104, 0.26, 0x454849, 5)
        b(s * 1.664, 0.352, z, 0.009, 0.042, 0.192, 0xffedc7, 4)
        b(s * 1.416, 2.898, z, 0.45, 0.028, 0.046, 0x494c56, 5)
        b(s * 1.22, 2.954, z, 0.024, 0.13, 0.024, 0xb7b7ba, 5)
      }
      for (let i = 0; i < 4; i++)
        b(s * (1.32 + 0.085 * i), 2.946, 5, 0.056, 10, 0.056, i === 1 ? 0x834835 : 0x676c7a, 5, 'z')
      b(s * 1.727, 1.89, 3.83, 0.04, 1.11, 0.816, 0x151622)
      b(s * 1.73, 1.91, 6.73, 0.06, 0.82, 1.25, 0x202938)
      b(s * 1.712, 1.89, 3.83, 0.055, 1.052, 0.765, 0xaaa9a4, 5)
      b(1.42 * s, 1.24, 0.05, 0.23, 0.39, 0.063, 0xbfc1bf, 5)
      b(1.42 * s, 1.26, 0.1, 0.115, 0.15, 0.066, 0x272e31)
      b(1.42 * s, 1.281, 0.14, 0.058, 0.014, 0.014, 0x76ddb0, 4)
      for (let i = 0; i < 5; i++) b(s * (1.69 - i * 0.018), 0.003, 1.55, 0.008, 0.006, 2.97, 0x494746)
    }
    for (const z of [0.02, 0.055, 0.09]) b(0, 0.004, z, 2.2, 0.007, 0.019, 0xa3a4a7, 5)
    b(0, 0.004, 0.27, 2.24, 0.007, 0.076, 0xc8ac5f)
    for (let i = -9; i <= 9; i++)
      for (let j = 0; j < 3; j++)
        b(i * 0.092, 0.009, 0.364 + j * 0.074, 0.009, 0.011, 0.031, 0xe7b744, 0, 'y')
  })
  const doors = sides.map((s) => {
    const leaf = new T.Group()
    leaf.position.set(s * 1.065, 0, 0)
    scene.add(leaf)
    build(leaf, (b) => {
      b(-s * 0.53, 1.125, 0, 1.045, 2.235, 0.081, 0x29333f, 6)
      b(-s * 0.53, 0.164, 0.047, 1.021, 0.28, 0.012, 0x969da8, 5)
      b(-s * 0.53, 1.06, 0.065, 0.912, 0.148, 0.098, 0x151b24)
      b(-s * 0.53, 1.081, 0.13, 0.815, 0.063, 0.065, 0xc6c9cf, 5)
      b(-s * 0.57, 2.165, 0.074, 0.4, 0.071, 0.079, 0x77808d, 5)
      for (const y of [0.27, 1.18, 2.04]) b(0, y, 0.055, 0.042, 0.146, 0.057, 0xa7acb0, 5)
      for (const y of [0.068, 0.269])
        for (const x of [0.1, 0.96]) b(-s * x, y, 0.056, 0.013, 0.013, 0.007, 0x4f5660)
      for (const y of [1.36, 1.979]) b(-s * 0.54, y, 0.048, 0.246, 0.012, 0.018, 0x0b111b)
      b(-s * 0.54, 1.67, 0.047, 0.247, 0.617, 0.019, 0x10151c)
      b(-s * 0.54, 1.67, 0.059, 0.201, 0.575, 0.012, 0x203361, 4)
      b(-s * 0.86, 1.34, 0.05, 0.103, 0.112, 0.012, 0xebdec7, 4)
      b(-s * 0.86, 1.343, 0.058, 0.014, 0.071, 0.005, 0x0a101c)
      b(-s * 0.86, 1.36, 0.06, 0.048, 0.011, 0.005, 0x0a101c)
      b(-s * 0.54, 1.88, 0.067, 0.197, 0.011, 0.006, 0x86a8e0, 4)
    })
    return leaf
  })
  // One atlas for enamel wayfinding panels and the paper tour print.
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1024
  const c = canvas.getContext('2d')!
  const ink = (t: string, x: number, y: number, size: number, fill = '#edeee7') => {
    c.fillStyle = fill
    c.font = 'bold ' + size + 'px Arial, sans-serif'
    c.fillText(t, x, y)
  }
  c.fillStyle = '#121e33'
  c.fillRect(0, 0, 1024, 1024)
  c.fillStyle = '#e2cc94'
  c.fillRect(0, 0, 15, 184)
  ink('B2', 55, 146, 146)
  ink('관람석', 306, 91, 56)
  ink('SEATING', 306, 142, 31, '#bfc9d3')
  c.fillStyle = '#778396'
  c.fillRect(575, 31, 2, 126)
  ink('2F', 621, 120, 74)
  ink('GATE 1', 745, 114, 51, '#e2cc94')
  c.fillStyle = '#e2ddd0'
  c.fillRect(0, 204, 1024, 267)
  ink('1', 36, 419, 217, '#212638')
  ink('GATE', 198, 317, 55, '#212638')
  ink('2층 관람석', 198, 391, 38, '#333845')
  c.fillStyle = '#272e3e'
  c.fillRect(474, 232, 2, 192)
  ink('B2', 539, 389, 151, '#1c2434')
  ink('↑', 817, 393, 177, '#1c2434')
  const g = c.createLinearGradient(0, 490, 368, 1024)
  g.addColorStop(0, '#152d74')
  g.addColorStop(0.6, '#0c1640')
  g.addColorStop(1, '#050919')
  c.fillStyle = g
  c.fillRect(0, 490, 397, 534)
  for (let i = 0; i < 24; i++) {
    c.beginPath()
    c.ellipse(205, 708, 159 - i * 3, 52 + i * 0.8, -0.48 + i * 0.03, 0, Math.PI * 2)
    c.strokeStyle = 'rgba(182,206,250,.42)'
    c.stroke()
  }
  ink('2026    tripleS   WORLD TOUR', 22, 536, 19)
  ink('ANDLESS', 31, 748, 69)
  ink('SEOUL', 25, 928, 38)
  ink('10.' + (9 + day) + '   /   DAY ' + day, 25, 983, 29, '#c4d5ff')
  const pos: number[] = [],
    uv: number[] = []
  function print(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    angle: number,
    u: number,
    v: number,
    W: number,
    H: number,
  ) {
    for (const [a, b] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 0],
      [1, 1],
      [0, 1],
    ]) {
      pos.push(x + Math.cos(angle) * w * (a - 0.5), y + h * (b - 0.5), z - Math.sin(angle) * w * (a - 0.5))
      uv.push((u + a * W) / 1024, 1 - (v + (1 - b) * H) / 1024)
    }
  }
  print(0, 2.606, 0.115, 2.43, 0.443, 0, 1, 1, 1021, 181)
  for (const s of sides) {
    print(s * 1.68, 1.89, 3.83, 0.742, 1.027, (-s * Math.PI) / 2, 1, 491, 394, 531)
    print(s * 1.688, 1.91, 6.73, 1.23, 0.318, (-s * Math.PI) / 2, 1, 205, 1021, 264)
  }
  const atlas = new T.CanvasTexture(canvas)
  atlas.colorSpace = T.SRGBColorSpace
  const board = new T.BufferGeometry()
  board.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  board.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  const vinyl = new T.MeshBasicMaterial({ map: atlas })
  scene.add(new T.Mesh(board, vinyl))
  const smooth = (x: number, a: number, b: number) => T.MathUtils.smoothstep(x, a, b)
  return {
    draw(r: T.WebGLRenderer, seconds: number, aspect: number) {
      const a = smooth(seconds, 4.45, 6.86),
        pass = smooth(seconds, 0, 9.72)
      paint.uniforms.opening.value = a
      doors.forEach((leaf, i) => {
        leaf.rotation.y = -sides[i] * 1.695 * a
      })
      eye.aspect = aspect
      eye.fov = aspect < 0.78 ? 72 : 61
      eye.position.set(-0.31 * (1 - pass), 1.61, 8.45 - 10 * pass)
      eye.rotation.set(
        0.025 + 0.105 * smooth(seconds, 2, 4.85) - 0.13 * smooth(seconds, 4.94, 7.64),
        -0.045 * (1 - pass) + 0.24 * (1 - smooth(seconds, 0.16, 2.9)),
        0,
      )
      eye.updateProjectionMatrix()
      r.autoClear = false
      r.clearDepth()
      r.render(scene, eye)
      r.autoClear = true
    },
    dispose() {
      frees.forEach((m) => {
        m.geometry.dispose()
        m.dispose()
      })
      paint.dispose()
      board.dispose()
      vinyl.dispose()
      atlas.dispose()
      noise.dispose()
    },
  }
}
