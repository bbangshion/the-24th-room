const ink = '#191815'
const timber = '#2c271f'
const stone = '#494135'
const sand = '#aa9677'
const chalk = '#e8d9bd'
const paper = '#d0bda0'
const gold = '#bd9d69'

export const pieces = [
  {
    id: '24-lights',
    title: ['스물네 개의 빛', '24 Lights', '24の灯り'],
    intro: ["작은 창마다 ROOM에서 가져온 색을 걸었어요\n빛을 넓혀 어떤 색이 아래 벽까지 내려오는지 봐요", "A room colour sits in each opening\nWiden the light to see it reach the wall below", "小さな窓にそれぞれの部屋の色\n光を広げると、窓の下の壁にも色が届く"],
    control: ['빛이 닿는 폭', 'Spread of light', '光の広がり'],
  },
  {
    id: 'endless-frames',
    title: ['이어지는 프레임', 'Endless Frames', '続いていく枠'],
    intro: ["안쪽까지 이어지는 문틀에 시선을 두고 보는 자리를 옮겨 봐요", "Follow the frames down the passage\nMove the point from which you see them", "通路の奥まで並ぶ枠\n見る位置をずらしてみる"],
    control: ['바라보는 자리', 'Viewpoint', '見る位置'],
  },
  {
    id: 'chromatic-wave',
    title: ['색의 물결', 'Chromatic Wave', '色の波'],
    intro: ["스물네 방의 색을 한 줄에 모았어요\n물결을 움직여 어느 색이 가까워지는지 봐요", "The room colours follow one line\nMove the wave to see which surfaces draw together", "24の部屋の色を一列に並べた\n波をずらすと、隣り合う面の距離が変わる"],
    control: ['물결의 위치', 'Wave position', '波の位置'],
  },
  {
    id: 'floating-portraits',
    title: ['매달린 자리', 'Floating Portraits', '宙に吊るす場所'],
    intro: ["초상 대신 매단 얇은 면 사이가 얼마나 벌어지는지 한 걸음 물러나 봐요", "Thin planes hang where portraits would be\nStep back to see the spaces between them", "肖像が掛かる場所に薄い面を吊るした\n一歩引いて、面どうしの間隔を見る"],
    control: ['면 사이의 거리', 'Distance between planes', '面の間隔'],
  },
  {
    id: 'architecture',
    title: ['미술관의 단면', 'The Architecture', '美術館の断面'],
    intro: ["스물네 자리가 이어지는 통로에서 층을 올려 봐요\n어느 쪽 벽이 먼저 밝아지는지 볼 수 있어요", "Twenty-four locations line the central aisle\nLift the section to see which faces catch the light", "中央の通路に沿って24の場所が並ぶ\n断面を持ち上げて、光が当たる面を見る"],
    control: ['단면의 높이', 'Section height', '断面の高さ'],
  },
  {
    id: 'one-universe',
    title: ['하나의 안뜰', 'One Universe', 'ひとつの中庭'],
    intro: ["스물네 색이 둘러싼 안뜰을 넓혀 봐요\n가운데가 넓어지는 만큼 바깥 면의 길이도 바뀌어요", "Twenty-four room colours border an open court\nWiden it to see the surrounding planes change", "24の部屋の色が空いた中庭を囲む\n中庭を広げると、周囲の面の長さが変わる"],
    control: ['안뜰의 폭', 'Court opening', '中庭の幅'],
  },
  {
    id: 'time-fragments',
    title: ['시간의 조각', 'Time Fragments', '時間の断片'],
    intro: ["Objekt 코드를 세 줄로 늘어놓았어요\n선을 옮기면 맨 앞에서 읽히는 카드가 바뀌어요", "Read the Objekt codes in three strips\nMove the reading line to bring other fragments forward", "Objektコードを三本の帯で読む\n閲覧線をずらすと、別の断片が手前に出る"],
    control: ['열람선 위치', 'Reading line', '閲覧線の位置'],
  },
  {
    id: 'between-colors',
    title: ['두 색면 사이', 'Between Colors', '色の面と面の間'],
    intro: ["밝은 면과 어두운 면을 가까이 두고 틈을 조금씩 벌려 봐요", "The room colours are split between two faces by lightness\nOpen the gap and compare the banks", "部屋の色を明るさで分け、二つの面に並べた\n間を広げて両側の色を比べる"],
    control: ['두 면의 간격', 'Gap between faces', '二つの面の間隔'],
  },
  {
    id: 'quiet-motion',
    title: ['조용한 움직임', 'The Quiet Motion', '静かな動き'],
    intro: ["셔터를 열다 멈춰 봐요\n움직임이 멎고도 사선 틈으로 색이 남아요", "The slats turn only as you open them\nColour remains visible through the gaps once you stop", "鎧戸を開くときだけ斜線が動く\n操作を止めても、隙間の色は残る"],
    control: ['셔터 열림', 'Shutter opening', '鎧戸の開き'],
  },
  {
    id: '24-worlds',
    title: ['스물네 전시실', '24 Worlds', '24の展示室'],
    intro: ["폭이 다른 스물네 방을 한 벽에 붙였어요\n최애 방을 먼저 밝혀 봐도 좋아요", "Rooms of different widths share one wall\nPick a room to read its number", "幅の異なる展示室をひとつの壁に並べた\n一室ずつ選び、番号を読む"],
    control: ['밝힐 전시실', 'Room to illuminate', '照らす展示室'],
  },
]

const clamp = (value, low, high) => Math.min(high, Math.max(low, value))
const mix = (a, b, ratio) => a + (b - a) * ratio

function colours(value) {
  if (typeof value !== 'string' || !/^#[0-9a-f]{6}$/i.test(value)) return sand
  return value
}

function rgb(colour) {
  return [1, 3, 5].map(start => Number.parseInt(colour.slice(start, start + 2), 16))
}

function tint(colour, base, ratio) {
  const from = rgb(colour)
  const to = rgb(base)
  return 'rgb(' + from.map((value, index) => Math.round(mix(value, to[index], ratio))).join(',') + ')'
}

function lightness(colour) {
  const [red, green, blue] = rgb(colour).map(value => {
    const channel = value / 255
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  })
  return .2126 * red + .7152 * green + .0722 * blue
}

function polygon(g, points, fill, stroke, weight = 1) {
  g.beginPath()
  g.moveTo(points[0][0], points[0][1])
  for (const [x, y] of points.slice(1)) g.lineTo(x, y)
  g.closePath()
  if (fill) {
    g.fillStyle = fill
    g.fill()
  }
  if (stroke) {
    g.lineWidth = weight
    g.strokeStyle = stroke
    g.stroke()
  }
}

function line(g, points, stroke, weight = 1) {
  g.beginPath()
  g.moveTo(points[0][0], points[0][1])
  for (const [x, y] of points.slice(1)) g.lineTo(x, y)
  g.lineWidth = weight
  g.strokeStyle = stroke
  g.stroke()
}

function rect(g, x, y, w, h, fill) {
  g.fillStyle = fill
  g.fillRect(x, y, w, h)
}

function glyph(g, text, x, y, size, colour, limit, alignment = 'left') {
  if (!text || !Number.isFinite(limit) || limit < 6) return
  g.font = size + 'px ui-monospace, monospace'
  g.textBaseline = 'middle'
  g.textAlign = alignment
  g.fillStyle = colour
  g.fillText(text, x, y, limit)
}

function oval(g, x, y, w, h, fill) {
  g.beginPath()
  g.ellipse(x, y, w, h, 0, 0, Math.PI * 2)
  g.fillStyle = fill
  g.fill()
}

function openings(g, f, items, t) {
  const columns = f.w / f.h > 1.15 ? 8 : 6
  const rows = Math.max(1, Math.ceil(items.length / columns))
  const unitW = f.w / columns
  const unitH = f.h / rows
  const midpoint = f.y + f.h * .59
  rect(g, f.x, f.y, f.w, f.h, '#252119')
  polygon(g, [[f.x, midpoint], [f.x + f.w, midpoint - f.h * .1], [f.x + f.w, f.y + f.h], [f.x, f.y + f.h]], '#393127')
  line(g, [[f.x, midpoint], [f.x + f.w, midpoint - f.h * .1]], '#594b38')
  items.forEach(({accent}, i) => {
    const col = i % columns
    const row = Math.floor(i / columns)
    const x = f.x + unitW * (col + .54) - unitW * row * .10
    const y = f.y + unitH * (row + .33) + unitH * col * .018
    const slit = Math.max(2, unitW * .085)
    const rise = unitH * .29
    const depth = unitH * (.25 + t * .14)
    const reach = unitW * (.11 + t * .42)
    polygon(g, [[x, y + rise - 2], [x + slit * 1.7, y + rise - 2], [x + slit + reach * .45, y + rise + depth], [x - reach, y + rise + depth]], tint(accent, '#3d3428', .58 - .26 * t))
    rect(g, x - slit * .53, y - 1, slit * 2.2, rise + 2, ink)
    polygon(g, [[x, y], [x + slit, y], [x + slit, y + rise], [x - slit * .3, y + rise]], tint(accent, chalk, .33))
  })
}

function passage(g, f, items, t) {
  const cx = f.x + f.w * (.38 + .24 * t)
  const cy = f.y + f.h * (.49 - .08 * t)
  const corners = [[f.x, f.y], [f.x + f.w, f.y], [f.x + f.w, f.y + f.h], [f.x, f.y + f.h]]
  rect(g, f.x, f.y, f.w, f.h, '#251f19')
  polygon(g, [corners[0], [cx, cy], corners[3]], '#4a3e30')
  polygon(g, [corners[1], corners[2], [cx, cy]], '#372d24')
  polygon(g, [corners[3], [cx, cy], corners[2]], '#231f1a')

  items.forEach(({accent}, i) => {
    const scale = .903 ** i
    const shell = corners.map(([x, y]) => [mix(cx, x, scale), mix(cy, y, scale)])
    const bottom = shell.map(([x, y], corner) => [x, y + (corner > 1 ? -f.h * scale * .016 : f.h * scale * .008)])
    polygon(g, bottom, null, tint(accent, stone, i % 4 === 0 ? .40 : .76), Math.max(1, scale * 3))
    line(g, [[bottom[0][0], bottom[0][1] + scale * 2], [bottom[1][0], bottom[1][1] + scale * 2]], tint(accent, paper, .64), Math.max(.65, scale))
  })
  const aperture = Math.max(5, Math.min(f.w, f.h) * .07)
  rect(g, cx - aperture * .29, cy - aperture * .7, aperture * .58, aperture * 1.39, '#100e0c')
  rect(g, cx - aperture * .25, cy - aperture * .59, aperture * .16, aperture * 1.18, gold)
}

function ribbons(g, f, items, t) {
  rect(g, f.x, f.y, f.w, f.h, paper)
  const count = Math.max(1, items.length)
  const phase = t * Math.PI * 2
  const at = fraction => f.y + f.h * (.55 + .17 * Math.sin(fraction * Math.PI * 2 - phase) + .063 * Math.sin(fraction * Math.PI * 4 + phase))
  const thick = fraction => f.h * (.26 + .09 * Math.cos(fraction * Math.PI * 2 + phase * .5))
  for (const lane of [.2, .45, .7, .88]) {
    line(g, [[f.x + 3, f.y + f.h * lane], [f.x + f.w - 3, f.y + f.h * lane]], '#bcaa8e', .8)
  }

  items.forEach(({accent, label}, i) => {
    const a = i / count
    const b = (i + 1.01) / count
    const start = f.x + f.w * a
    const end = f.x + f.w * b
    const upperA = at(a) - thick(a) * .52
    const upperB = at(b) - thick(b) * .52
    const lowerA = at(a) + thick(a) * .37
    const lowerB = at(b) + thick(b) * .37
    polygon(g, [[start, upperA], [end, upperB], [end, lowerB], [start, lowerA]], accent)
    polygon(g, [[start, lowerA - thick(a) * .16], [end, lowerB - thick(b) * .16], [end, lowerB], [start, lowerA]], tint(accent, ink, .26))
    if ((i % 6 === 0 || i === count - 1) && f.w > 255) glyph(g, label, start + 3, f.y + f.h * .92, 9, timber, Math.min(f.w * .13, f.x + f.w - start - 3))
  })
}

function suspended(g, f, items, t) {
  const columns = f.w / f.h > 1.3 ? 8 : 6
  const rows = Math.max(1, Math.ceil(items.length / columns))
  const cellW = f.w / columns
  const cellH = f.h / rows
  rect(g, f.x, f.y, f.w, f.h, '#211f1a')
  line(g, [[f.x, f.y + f.h * .075], [f.x + f.w, f.y + f.h * .13]], '#74614a', 1)

  items.forEach(({accent, label}, i) => {
    const col = i % columns
    const row = Math.floor(i / columns)
    const reach = (.11 + .22 * t) * cellW
    const x = f.x + cellW * (col + .5) + Math.sin(i * 1.88) * reach
    const y = f.y + cellH * (row + .58) + Math.cos(i * 1.27) * cellH * (.06 + t * .05)
    const pw = cellW * (.21 + ((i * 5) % 7) * .033)
    const ph = cellH * (.38 + ((i * 3) % 7) * .038)
    oval(g, x + pw * .60, y + ph * .72, pw * .65, Math.max(1, cellH * .037), '#151410')
    line(g, [[x - reach * .31, f.y + cellH * row], [x, y - ph * .6]], '#796a52', .7)
    g.save()
    g.translate(x, y)
    g.rotate(Math.sin(i * 2.3 + t * 2.8) * (.05 + t * .085))
    rect(g, -pw * .37, -ph * .5, pw, ph * 1.04, tint(accent, stone, .69))
    rect(g, -pw * .50, -ph * .56, pw * .93, ph * .97, tint(accent, '#251f19', .29))
    line(g, [[-pw * .5, ph * .4], [-pw * .5, -ph * .56], [pw * .43, -ph * .56]], tint(accent, chalk, .53), .9)
    g.restore()
    if (cellW >= 72 && i % 3 === 0) glyph(g, label, x, y + ph * .76, 8, paper, cellW * .7, 'center')
  })
}

function floorSection(g, f, items, t) {
  const cols = 6
  const rows = Math.max(1, Math.ceil(items.length / cols))
  const unitX = f.w / (cols + rows + 1.1)
  const unitY = f.h / (cols + rows + 2.3)
  const project = (u, v, lift = 0) => [
    f.x + f.w * .5 + (u - v - (cols - rows) * .5) * unitX,
    f.y + f.h * .17 + (u + v) * unitY - lift,
  ]
  rect(g, f.x, f.y, f.w, f.h, '#29221a')
  polygon(g, [project(-.2, -.2), project(cols + .2, -.2), project(cols + .2, rows + .68), project(-.2, rows + .68)], '#372d23', '#554735')
  const level = t * f.h
  const path = (u, v, w, h, lift) => [project(u, v, lift), project(u + w, v, lift), project(u + w, v + h, lift), project(u, v + h, lift)]
  const hall = rows / 2 - .16
  polygon(g, path(-.12, hall, cols + .25, .62, 0), '#5b4b36')
  const slots = items.map((item, i) => ({...item, col: i % cols, row: Math.floor(i / cols), i}))
  slots.sort((a, b) => (a.col + a.row) - (b.col + b.row))
  for (const {col, row, accent, i} of slots) {
    const x = col + (col >= 3 ? .17 : .03)
    const y = row + (row >= rows / 2 ? .53 : .08)
    const depth = row % 2 === 0 ? .62 : .76
    const lift = f.h * .026 + level * (.033 + .005 * (i % 7))
    const surface = path(x, y, .76, depth, lift)
    const base = path(x, y, .76, depth, 0)
    const face = tint(accent, stone, .57)
    polygon(g, [surface[3], surface[2], base[2], base[3]], tint(accent, '#221b15', .70))
    polygon(g, [surface[1], surface[2], base[2], base[1]], face)
    polygon(g, surface, tint(accent, '#978362', .36), tint(accent, paper, .54), .7)
  }
}

function court(g, f, items, t) {
  const aperture = {
    x: f.x + f.w * (.38 - .12 * t),
    y: f.y + f.h * (.28 - .084 * t),
    right: f.x + f.w * (.62 + .12 * t),
    bottom: f.y + f.h * (.73 + .072 * t),
  }
  const n = Math.max(items.length, 1)
  const counts = f.w / f.h > 1.35 ? [8, 4, 8, 4] : [5, 7, 5, 7]
  const inner = [[aperture.x, aperture.y], [aperture.right, aperture.y], [aperture.right, aperture.bottom], [aperture.x, aperture.bottom]]
  const outer = [[f.x, f.y], [f.x + f.w, f.y], [f.x + f.w, f.y + f.h], [f.x, f.y + f.h]]
  rect(g, f.x, f.y, f.w, f.h, '#30281e')
  const point = (corners, side, ratio) => {
    const a = corners[side]
    const b = corners[(side + 1) % 4]
    return [mix(a[0], b[0], ratio), mix(a[1], b[1], ratio)]
  }
  let i = 0
  for (let side = 0; side < counts.length; side++) {
    for (let bay = 0; bay < counts[side]; bay++, i++) {
      const accent = items[i % n]?.accent || stone
      const a = bay / counts[side]
      const b = (bay + 1) / counts[side]
      const near = point(inner, side, a)
      const far = point(inner, side, b)
      const left = point(outer, side, a)
      const right = point(outer, side, b)
      polygon(g, [left, right, far, near], tint(accent, side === 0 || side === 3 ? chalk : timber, side === 2 ? .29 : .43))
      polygon(g, [near, far, point(inner, side, mix(a, b, .82)), [mix(near[0], left[0], .15), mix(near[1], left[1], .15)]], tint(accent, ink, .52))
      line(g, [left, near], tint(accent, ink, .61), .75)
    }
  }
  const px = (aperture.right + aperture.x) / 2
  const py = (aperture.y + aperture.bottom) / 2
  const pw = aperture.right - aperture.x
  const ph = aperture.bottom - aperture.y
  polygon(g, inner, '#1c1915', '#b7a384', 1.4)
  const lip = ph * .14
  polygon(g, [[aperture.x, aperture.y], [aperture.right, aperture.y], [aperture.right - pw * .065, aperture.y + lip], [aperture.x + pw * .065, aperture.y + lip]], '#2c241b')
  polygon(g, [[aperture.x, aperture.bottom], [aperture.right, aperture.bottom], [aperture.right - pw * .07, aperture.bottom - lip], [aperture.x + pw * .07, aperture.bottom - lip]], '#29231b')
  line(g, [[px - pw * .23, py + ph * .30], [px + pw * .23, py + ph * .30]], '#c1a575', 1)
}

function contactFragments(g, f, items, t) {
  rect(g, f.x, f.y, f.w, f.h, '#aa987d')
  const columns = Math.ceil(Math.max(1, items.length) / 3)
  const legend = clamp(f.h * .102, 16, 40)
  const rowH = (f.h - legend) / 3
  const step = f.w / (columns + .19)
  const scanX = f.x + f.w * (.08 + .84 * t)
  const focusColumn = clamp(Math.floor((scanX - f.x) / step), 0, columns - 1)
  items.forEach(({accent, label}, i) => {
    const row = Math.floor(i / columns)
    const col = i % columns
    const x = f.x + step * col + row * step * .085
    const selected = Math.abs(x + step * .48 - scanX) < step * .60
    const top = f.y + rowH * (.15 + row) + ((i * 7) % 5) * rowH * .017
    const h = rowH * (.61 + ((i * 3) % 7) * .022)
    const w = step * (.86 + ((i * 11) % 4) * .026)
    const layer = tint(accent, selected ? chalk : timber, selected ? .39 : .48)
    polygon(g, [[x + step * .08, top + 2], [x + w, top - rowH * .06], [x + w * .94, top + h], [x, top + h - rowH * .05]], layer, '#958369', .75)
    line(g, [[x + step * .13, top + h * .73], [x + w * .83, top + h * .71]], selected ? ink : '#a4937b', .8)
    if (col % 2 === 0 || selected) glyph(g, label, x + step * .13, top + h * .85, clamp(step * .2, 8, 12), selected ? ink : chalk, w * .73)
  })
  rect(g, scanX - 1, f.y, 2, f.h - legend, '#fff0ce')
  rect(g, scanX - 5, f.y + 1, 10, Math.min(7, f.h * .025), '#f6e7c6')
  const captions = items.filter((_, i) => i % columns === focusColumn).map(({code, label}) => code || label)
  line(g, [[f.x, f.y + f.h - legend], [f.x + f.w, f.y + f.h - legend]], '#837054')
  glyph(g, captions.join('   /   '), f.x + 7, f.y + f.h - legend * .46, clamp(legend * .43, 9, 13), ink, f.w - 14)
}

function facingWalls(g, f, items, t) {
  const sorted = items.slice().sort((a, b) => lightness(a.accent) - lightness(b.accent))
  const halfway = Math.ceil(sorted.length / 2)
  const split = [sorted.slice(0, halfway), sorted.slice(halfway).reverse()]
  const gap = f.w * (.10 + .28 * t)
  const middle = f.x + f.w * .5
  const top = f.y + f.h * .12
  const bottom = f.y + f.h * .89
  rect(g, f.x, f.y, f.w, f.h, '#1c1914')
  polygon(g, [[f.x, f.y + f.h * .94], [middle, f.y + f.h * .71], [f.x + f.w, f.y + f.h * .94], [f.x + f.w, f.y + f.h], [f.x, f.y + f.h]], '#362a1e')
  split.forEach((set, side) => {
    const out = side === 0 ? f.x : f.x + f.w
    const inwards = middle + (side === 0 ? -gap : gap) * .5
    set.forEach(({accent}, i) => {
      const count = set.length
      const a = i / count
      const b = (i + 1.01) / count
      const start = mix(out, inwards, a)
      const end = mix(out, inwards, b)
      const yA = mix(top, top + f.h * .16, a)
      const yB = mix(top, top + f.h * .16, b)
      const floorA = mix(bottom, bottom - f.h * .12, a)
      const floorB = mix(bottom, bottom - f.h * .12, b)
      polygon(g, [[start, yA], [end, yB], [end, floorB], [start, floorA]], tint(accent, side ? chalk : timber, .13))
      line(g, [[end, yB], [end, floorB]], tint(accent, ink, .65), .9)
    })
    line(g, [[out, top], [inwards, top + f.h * .16], [inwards, bottom - f.h * .12], [out, bottom]], '#c4b594', .9)
  })
  line(g, [[middle - gap * .45, f.y + f.h * .91], [middle + gap * .45, f.y + f.h * .91]], '#9d835e', 1)
}

function shutters(g, f, items, t) {
  rect(g, f.x, f.y, f.w, f.h, '#1c1a15')
  const count = Math.max(1, items.length)
  const x0 = f.x + f.w * .09
  const step = f.w * .82 / count
  const top = f.y + f.h * .17
  const height = f.h * .69
  rect(g, x0 - 5, top - 4, f.w * .82 + 10, height + 8, '#342b20')
  items.forEach(({accent}, i) => {
    const x = x0 + i * step
    const spread = step * (.73 - t * .47)
    const offset = step * (.09 + .56 * t)
    const slant = height * Math.sin(i * .5 + t * .7) * .08
    rect(g, x, top, step, height + slant, tint(accent, ink, .21))
    polygon(g, [[x, top], [x + spread, top], [x + spread + offset, top + height + slant], [x + offset, top + height + slant]], tint('#413628', accent, .08))
    line(g, [[x + spread, top], [x + spread + offset, top + height + slant]], tint(accent, '#877053', .55), .75)
  })
  line(g, [[x0 - 5, top - 4], [x0 + f.w * .82 + 5, top - 4]], '#998061')
  line(g, [[f.x, f.y + f.h * .92], [f.x + f.w, f.y + f.h * .92]], '#3d3327')
}

function tessellation(g, f, items, t) {
  const lanes = f.w / f.h > 1.36 ? [5, 7, 4, 8] : [4, 5, 3, 5, 7]
  const weights = lanes.length === 4 ? [1, .87, 1.20, .93] : [.97, .85, 1.15, 1.06, .97]
  const sum = weights.reduce((total, value) => total + value, 0)
  const focus = Math.round(t * Math.max(0, items.length - 1))
  const seam = clamp(Math.min(f.w, f.h) * .009, .8, 6)
  rect(g, f.x, f.y, f.w, f.h, '#3e3529')
  let y = f.y
  let index = 0
  lanes.forEach((count, row) => {
    const h = f.h * weights[row] / sum
    const mod = Array.from({length: count}, (_, col) => .60 + ((col * 11 + row * 7) % 13) * .075)
    const total = mod.reduce((result, value) => result + value, 0)
    let x = f.x
    mod.forEach(value => {
      const item = items[index]
      const w = f.w * value / total
      if (item) {
        const lit = index === focus
        rect(g, x + seam / 2, y + seam / 2, w - seam, h - seam, tint(item.accent, lit ? chalk : '#342c22', lit ? .12 : .51))
        rect(g, x + seam, y + seam, w - seam * 2, seam, tint(item.accent, lit ? chalk : '#554635', .52))
        glyph(g, item.label, x + seam * 1.7, y + h * .5, clamp(w * .23, 9, 13), lit ? ink : chalk, w - seam * 3.4)
        if (lit && h >= 48 && w >= 55) glyph(g, item.code, x + seam * 1.7, y + h * .73, 8, ink, w - seam * 3.4)
      }
      x += w
      index++
    })
    y += h
  })
}

const designs = {
  '24-lights': openings,
  'endless-frames': passage,
  'chromatic-wave': ribbons,
  'floating-portraits': suspended,
  architecture: floorSection,
  'one-universe': court,
  'time-fragments': contactFragments,
  'between-colors': facingWalls,
  'quiet-motion': shutters,
  '24-worlds': tessellation,
}

function roomChips(items) {
  return (Array.isArray(items) ? items : []).slice(0, 24).map(item => ({
    label: typeof item?.label === 'string' ? item.label.trim().slice(0, 10) : '',
    code: typeof item?.code === 'string' ? item.code.trim().slice(0, 32) : '',
    accent: colours(item?.accent),
  }))
}

export function drawInstallation(context, width, height, id, items, amount = .5) {
  const render = Object.prototype.hasOwnProperty.call(designs, id) ? designs[id] : null
  if (!render || !Number.isFinite(width) || !Number.isFinite(height) || width < 80 || height < 80) return false
  const t = Number.isFinite(amount) ? clamp(amount, 0, 1) : .5
  const border = clamp(Math.min(width, height) * .047, 9, 34)
  const f = {x: border, y: border, w: width - border * 2, h: height - border * 2}
  context.save()
  try {
    context.globalAlpha = 1
    context.globalCompositeOperation = 'source-over'
    rect(context, 0, 0, width, height, ink)
    context.beginPath()
    context.rect(f.x, f.y, f.w, f.h)
    context.clip()
    render(context, f, roomChips(items), t)
  } finally {
    context.restore()
  }
  return true
}
