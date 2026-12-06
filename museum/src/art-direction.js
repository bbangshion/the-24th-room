// Print positions are [left, top, width, height], in percent of the installation.
// Handle coordinates are normalized so that the artwork and touch surfaces align.
const entries = {
  s01: ['portal', [61, 10, 22, 74], [52, 15, 37, 68], .89, 'horizontal', [.215,.73,.441,.73], 'light', 0],
  s02: ['offset', [51, 19, 24, 63], [40, 26, 43, 55], .91, 'horizontal', [.34,.16,.68,.16], 'lateral', -2],
  s03: ['film', [42, 16, 24, 66], [40, 14, 42, 70], 1.24, 'steps', [.16,.86,.81,.86], 'cut', 0],
  s04: ['paper', [13, 19, 24, 65], [10, 23, 43, 58], .94, 'diagonal', [.65,.60,.85,.72], 'rise', -2],
  s05: ['proof', [70, 12, 18, 78], [57, 16, 35, 73], 1.03, 'vertical', [.13,.44,.13,.78], 'rise', 0],
  s06: ['float', [39, 10, 19, 79], [29, 15, 44, 71], .89, 'horizontal', [.14,.79,.86,.79], 'cut', 0],
  s07: ['petal', [62, 20, 21, 64], [56, 21, 37, 63], .87, 'diagonal', [.30,.48,.49,.25], 'light', 2],
  s08: ['ribbon', [19, 14, 22, 68], [10, 13, 43, 72], 1.14, 'horizontal', [.53,.61,.86,.61], 'lateral', 0],
  s09: ['paper', [60, 18, 20, 68], [56, 20, 37, 65], .95, 'horizontal', [.22,.65,.53,.65], 'light', 2],
  s10: ['registration', [40, 21, 23, 59], [27, 25, 45, 52], .95, 'diagonal', [.16,.19,.51,.16], 'cut', -3],
  s11: ['mirror', [17, 19, 22, 67], [10, 22, 42, 60], .91, 'horizontal', [.45,.71,.71,.71], 'lateral', 1],
  s12: ['glass', [61, 12, 22, 75], [53, 15, 40, 69], .81, 'vertical', [.36,.20,.36,.77], 'fade', 0],
  s13: ['instrument', [10, 18, 22, 65], [8, 16, 37, 67], .95, 'orbit', [.654,.481,.22,.274], 'cut', 0],
  s14: ['velvet', [55, 13, 24, 73], [44, 16, 44, 66], .82, 'horizontal', [.17,.79,.77,.79], 'fade', 0],
  s15: ['offset', [16, 12, 24, 71], [12, 17, 38, 65], .91, 'steps', [.42,.22,.82,.22], 'lateral', 2],
  s16: ['sling', [62, 8, 22, 73], [53, 14, 37, 65], .93, 'vertical', [.36,.74,.36,.25], 'rise', 3],
  s17: ['window', [65, 21, 21, 56], [55, 25, 37, 57], .84, 'diagonal', [.29,.32,.50,.48], 'fade', 0],
  s18: ['prism', [12, 10, 23, 76], [11, 13, 37, 72], 1.13, 'vertical', [.68,.26,.68,.60], 'light', -1],
  s19: ['canopy', [62, 14, 22, 73], [53, 16, 37, 68], .92, 'arc', [.36,.56,.18,.30,2.7,5.9], 'rise', 1],
  s20: ['linen', [19, 15, 23, 72], [10, 18, 42, 64], .81, 'diagonal', [.54,.68,.84,.41], 'fade', 0],
  s21: ['contact', [52, 13, 25, 73], [46, 15, 44, 69], .82, 'exposure', [.21,.72,.50,.72], 'light', 2],
  s22: ['horizon', [63, 13, 19, 72], [57, 13, 34, 72], 1.22, 'vertical', [.30,.273,.30,.775], 'rise', 0],
  s23: ['dusk', [18, 12, 24, 74], [11, 16, 41, 69], .89, 'vertical', [.73,.707,.73,.20], 'fade', 0],
  s24: ['silver', [51, 14, 24, 72], [43, 16, 43, 68], .90, 'horizontal', [.16,.73,.39,.73], 'lateral', 0],
}

export const artDirection = Object.fromEntries(Object.entries(entries).map(([id, data]) => {
  const [frame, wide, narrow, ratio, gesture, track, transition, tilt] = data
  return [id, {frame, wide, narrow, ratio, gesture, track, transition, tilt}]
}))

export const clamp = number => Math.max(0, Math.min(1, number))
const turn = Math.PI * 2

function orbit(track, mobile) {
  return mobile ? [.676, track[1], track[2], .206] : track
}

export function controlPosition(direction, value, mobile = false) {
  const {gesture, track} = direction
  if (gesture === 'orbit' || gesture === 'arc') {
    const [cx, cy, rx, ry, start = 0, end = turn] = gesture === 'orbit' ? orbit(track, mobile) : track
    const angle = start + value * (end - start)
    return {x:cx + Math.cos(angle) * rx, y:cy + Math.sin(angle) * ry}
  }
  const [x0,y0,x1,y1] = track
  return {x:x0 + value * (x1 - x0), y:y0 + value * (y1 - y0)}
}

export function controlValue(direction, x, y, mobile = false) {
  const {gesture, track} = direction
  if (gesture === 'orbit' || gesture === 'arc') {
    const [cx, cy, rx, ry, start = 0, end = turn] = gesture === 'orbit' ? orbit(track, mobile) : track
    const angle = Math.atan2((y - cy) / ry, (x - cx) / rx)
    if (gesture === 'orbit') return (angle + turn) % turn / turn
    const midpoint = (start + end) / 2
    const nearest = angle + Math.round((midpoint - angle) / turn) * turn
    return clamp((nearest - start) / (end - start))
  }
  const [x0,y0,x1,y1] = track
  const dx = x1 - x0, dy = y1 - y0
  const amount = clamp(((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy))
  return gesture === 'steps' ? Math.round(amount * 11) / 11 : amount
}
