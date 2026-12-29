import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// Front elevations measured in the supplied 1536px photograph.
// The reference sets proportions. Overall length and depth are estimates.
const scale = 0.000225
export const baseY = (1030 - 1436) * scale
export const centreY = (1030 - 768) * scale
export const crownY = (1030 - 329) * scale
type Point = [number, number]
type Part = 0 | 1 | 2 | 3 | 4 | 5 | 6
const vertexShader = `
attribute float finishId;
varying vec3 N, P;
varying float kind;
varying float viewFront;
void main(){
  kind=finishId;
  viewFront=normalMatrix[2].z;
  P=position;
  N=normalize(normalMatrix*normal);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`
// Analytic strip reflections. All dimensions in model space. No scene capture,
// refraction buffer, point lights or bloom pass.
const common = `
varying vec3 N, P;
varying float kind;
varying float viewFront;
uniform vec3 lamp;
uniform float level, exposure;
float strip(float x,float c,float w) {
  float d=(x-c)/w;
  return 1./(1.+d*d);
}
`
const metalShader =
  common +
  `
uniform sampler2D stamp;
void main(){
  vec3 n=normalize(N);
  float x=n.x+.2*n.y;
  float soft=strip(x,-.62,.19)+.62*strip(x,.84,.15);
  float narrow=strip(x,-.78,.044)+strip(x,.88,.032);
  float rim=pow(1.-abs(n.z),3.);
  vec3 rgb=vec3(.113,.113,.121)+.188*soft+.032*narrow+.091*rim+.03*n.y;
  if (kind>.5) rgb=vec3(.66,.66,.665)+.26*soft+.22*narrow-.107*rim+.12*n.y;
  if (kind>1.5) rgb=vec3(.036,.034,.036)+.07*soft+.15*rim;
  if (kind>2.5) rgb=vec3(.86,.855,.835)+.14*soft;
  if(P.z>0. && P.y< -259.){
    vec2 uv=vec2(P.x/108.+.5,(P.y+344.)/42.+.5);
    if(all(greaterThan(uv,vec2(0.)))&&all(lessThan(uv,vec2(1.))))
      rgb=mix(rgb,vec3(.944),texture2D(stamp,uv).a);
  }
  gl_FragColor=vec4(pow(max(rgb,vec3(.001)),vec3(2.2))*exposure,1.);
  #include <colorspace_fragment>
}`
const acrylicShader =
  common +
  `
void main(){
  vec3 n=normalize(N);
  float f=1.-abs(n.z);
  float x=n.x-.34*n.y+.00083*P.x-.00032*P.y;
  float a=strip(x,-.4,.063)+.88*strip(x,.51,.058);
  float edge=smoothstep(.018,.15,f);
  float s=sin(P.x*.015+P.y*.009+n.x*1.9);
  float intensity=.86+.066*s+.125*a;
  float outer=step(4.5,kind);
  vec3 rgb=mix(vec3(intensity,intensity,intensity+.006),vec3(.32+.36*a+.20*abs(n.y)+.25*s*s),edge);
  rgb+=.13*outer+.11*strip(x,.8,.036);
  float alpha=min(.985,.37+.41*edge+.17*outer+.12*a);
  if(kind>5.5){
    rgb=vec3(.36+.31*f+.12*a+.14*s);
    alpha=.68;
  }
  // Fade detail on the far side of the shell as the viewer turns it.
  if(P.z*viewFront<0. && abs(P.z)>33.)alpha*=.22;
  vec2 cell=P.xy*.060;
  vec2 q=fract(cell)-.5;
  float grain=fract(sin(dot(floor(cell),vec2(24.117,78.233)))*1437.4);
  // Sparse flecks in the unlit resin, finer than the mitred border.
  float speck=step(.78,grain)*(1.-smoothstep(.046,.125,length(q)))*(1.-edge);
  rgb=mix(rgb,vec3(.26),speck*.74);
  vec3 c=pow(max(rgb,vec3(.0)),vec3(2.2))*exposure;
  float power=clamp(level,0.,1.);
  c=mix(c,lamp*(.5+.35*s*s+.15*edge)+vec3(.08+.10*a),power*.72);
  c+=lamp*level*(.07+.09*outer+.08*edge+.29*speck);
  if(kind>5.5)c*=.65;
  c+=vec3(.52*power*(a+.3)*edge);
  gl_FragColor=vec4(c,min(.99,alpha+power*.26));
  #include <colorspace_fragment>
}`
function batch() {
  const parts: T.BufferGeometry[] = []
  const add = (input: T.BufferGeometry, k: Part) => {
    const g = input.index ? input.toNonIndexed() : input
    if (g !== input) input.dispose()
    g.deleteAttribute('uv')
    g.setAttribute(
      'finishId',
      new T.BufferAttribute(new Float32Array(g.attributes.position.count).fill(k), 1),
    )
    parts.push(g)
  }
  function mesh(material: T.ShaderMaterial) {
    const shape = mergeGeometries(parts)
    for (const g of parts) g.dispose()
    const part = new T.Mesh(shape, material)
    part.scale.setScalar(scale)
    return part
  }
  return { add, mesh }
}
function wordmark() {
  const c = document.createElement('canvas')
  c.width = 216
  c.height = 84
  const b = c.getContext('2d')!
  b.fillStyle = 'white'
  b.font = '600 57px Arial, sans-serif'
  b.textAlign = 'center'
  b.textBaseline = 'middle'
  b.fillText('tripleS', 108, 44, 184)
  return new T.CanvasTexture(c)
}
export function lightstick() {
  const body = batch(),
    clear = batch()
  function lathe(points: Point[], id: Part) {
    body.add(
      new T.LatheGeometry(
        points.map(([r, y]) => new T.Vector2(r, 1030 - y)),
        40,
      ),
      id,
    )
  }
  lathe(
    [
      [0, 1436],
      [65, 1435],
      [72, 1430],
      [74, 1424],
      [94, 1016],
      [95, 1007],
      [108, 727],
      [114, 643],
      [119, 604],
      [117, 597],
      [0, 597],
    ],
    0,
  )
  lathe(
    [
      [94, 1017],
      [94.9, 1016],
      [95.1, 1013],
      [94.7, 1011],
    ],
    2,
  )
  lathe(
    [
      [115, 606],
      [121, 605],
      [123, 600],
      [120, 595],
    ],
    2,
  )
  lathe(
    [
      [0, 601],
      [128, 601],
      [132, 597],
      [132, 551],
      [129, 547],
      [0, 547],
    ],
    1,
  )
  lathe(
    [
      [130, 599],
      [132.5, 598],
      [132.5, 595],
      [132, 595],
    ],
    3,
  )
  function key(r: number, z: number, h: number, k: Part) {
    body.add(new T.CylinderGeometry(r, r, h, 32).rotateX(Math.PI / 2).translate(0, 1030 - 758, z), k)
  }
  key(37, 107, 14, 2)
  key(33, 115, 5, 1)
  key(31, 119, 5, 0)
  function mark(a: Point, b: Point, z: number, width: number, k: Part = 3) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1]
    body.add(
      new T.BoxGeometry(Math.hypot(dx, dy), width, 1.75)
        .rotateZ(Math.atan2(-dy, dx))
        .translate((a[0] + b[0]) / 2, 1030 - (a[1] + b[1]) / 2, z),
      k,
    )
  }
  // Recessed central key, cube and equalizer lines on either side.
  const icon: Point[] = [
    [0, 735],
    [20, 747],
    [20, 769],
    [0, 781],
    [-20, 769],
    [-20, 747],
    [0, 735],
  ]
  for (let i = 1; i < icon.length; i++) mark(icon[i - 1], icon[i], 122, 2.6)
  for (const y of [747, 755, 763]) {
    mark([-20, y], [0, y + 12], 122, 2.5)
    mark([0, y + 12], [20, y], 122, 2.5)
  }
  mark([0, 759], [0, 781], 122, 2.4)
  mark([-11, 741], [9, 753], 122, 2.3)
  for (const [mid, spacing, widths] of [
    [659, 6.35, [5, 7, 10, 18, 32, 41, 15, 10, 33, 39, 17, 9, 6]],
    [857, 5.6, [5, 8, 37, 16, 10, 12, 24, 40, 23, 14, 6]],
  ] as const) {
    widths.forEach((w, i) => {
      const y = mid + (i - (widths.length - 1) / 2) * spacing
      const z = mid < 700 ? 115 - (y - mid) * 0.084 : 104.8 - (y - mid) * 0.051
      mark([-w / 2, y], [w / 2, y], z, 3.7)
    })
  }
  // A broad mitred shell and two lapped ribbons. The narrow bevels produce
  // separate specular lines when viewed from the side.
  function cut(path: Point[], z: number, thick: number, bevel: number, id: Part) {
    const shape = new T.Shape(path.map(([x, y]) => new T.Vector2(x, 1030 - y)))
    const g = new T.ExtrudeGeometry(shape, {
      depth: thick,
      steps: 1,
      bevelEnabled: true,
      bevelSegments: 1,
      bevelSize: bevel,
      bevelThickness: bevel,
      curveSegments: 1,
    })
    clear.add(g.translate(0, 0, z - thick * 0.5), id)
  }
  function stroke(points: Point[], width: number, z: number, id: Part = 5) {
    for (let i = 1; i < points.length; i++) {
      const [x, y] = points[i - 1],
        [xx, yy] = points[i]
      const len = Math.hypot(xx - x, yy - y),
        dx = ((y - yy) * width) / (2 * len),
        dy = ((xx - x) * width) / (2 * len)
      cut(
        [
          [x + dx, y + dy],
          [xx + dx, yy + dy],
          [xx - dx, yy - dy],
          [x - dx, y - dy],
        ],
        z,
        4,
        1.4,
        id,
      )
    }
  }
  const contour: Point[] = [
    [-120, 542],
    [-301, 331],
    [-84, 111],
    [0, 195],
    [84, 111],
    [301, 331],
    [120, 542],
  ]
  cut(contour, 0, 50, 8, 4)
  // Disjoint solids keep the crossing at the centre readable in profile.
  const left: Point[] = [
    [-264, 331],
    [-85, 151],
    [-51, 185],
    [-195, 331],
    [-147, 379],
    [0, 232],
    [100, 332],
    [-77, 509],
    [-111, 475],
    [33, 332],
    [0, 299],
    [-147, 446],
  ]
  const right: Point[] = [
    [4, 209],
    [84, 130],
    [279, 330],
    [94, 540],
    [31, 540],
    [212, 330],
    [84, 201],
    [39, 244],
  ]
  const tail: Point[] = [
    [-53, 542],
    [127, 362],
    [161, 398],
    [18, 542],
  ]
  for (const [i, path] of [left, right, tail].entries()) {
    cut(path, 40 + i * 4, 12, 5, 4)
    const back = path.map(([x, y]) => [-x, y] as Point)
    cut(back, -40 - i * 4, 12, 5, 4)
  }
  for (const sign of [-1, 1]) {
    const orient = (path: Point[]) => path.map(([x, y]) => [x * sign, y] as Point)
    stroke(orient(contour), 7, sign * 36)
    stroke(
      orient([
        [-287, 331],
        [-84, 128],
        [-24, 188],
      ]),
      7,
      sign * 61,
      6,
    )
    stroke(
      orient([
        [-147, 370],
        [0, 223],
        [121, 343],
        [-76, 540],
      ]),
      8,
      sign * 62,
      6,
    )
    stroke(
      orient([
        [-110, 476],
        [0, 364],
        [25, 391],
      ]),
      7,
      sign * 62,
      6,
    )
    stroke(
      orient([
        [44, 208],
        [184, 348],
      ]),
      9,
      sign * 61,
      6,
    )
    stroke(
      orient([
        [134, 399],
        [141, 448],
        [197, 384],
      ]),
      6,
      sign * 62,
      6,
    )
    stroke(
      orient([
        [-142, 447],
        [-142, 375],
        [0, 231],
        [0, 305],
        [35, 340],
        [-108, 483],
      ]),
      4,
      sign * 57,
    )
    stroke(
      orient([
        [-290, 332],
        [-196, 332],
        [-143, 383],
      ]),
      4,
      sign * 57,
    )
    stroke(
      orient([
        [0, 196],
        [0, 230],
        [107, 337],
        [38, 337],
      ]),
      5,
      sign * 57,
    )
    stroke(
      orient([
        [135, 366],
        [175, 406],
        [244, 331],
        [291, 331],
      ]),
      5,
      sign * 57,
    )
  }
  const stamp = wordmark()
  const uniforms = {
    stamp: { value: stamp },
    lamp: { value: new T.Color() },
    level: { value: 0 },
    exposure: { value: 1 },
  }
  const mat = (glassy: boolean) =>
    new T.ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader: glassy ? acrylicShader : metalShader,
      transparent: glassy,
      depthWrite: !glassy,
      side: glassy ? T.DoubleSide : T.FrontSide,
      forceSinglePass: true,
      toneMapped: false,
    })
  const base = body.mesh(mat(false)),
    prism = clear.mesh(mat(true)),
    root = new T.Group()
  base.material.addEventListener('dispose', () => stamp.dispose())
  root.add(base, prism)
  return {
    root,
    set(color: T.ColorRepresentation, brightness: number, ambient = 1) {
      uniforms.lamp.value.set(color)
      uniforms.level.value = brightness
      uniforms.exposure.value = ambient
    },
    dispose() {
      for (const item of [base, prism]) {
        item.geometry.dispose()
        item.material.dispose()
      }
      root.removeFromParent()
    },
  }
}
