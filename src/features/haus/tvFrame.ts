// The print on the 3D wall and the embedded screen use the same opening, in metres.
export const glass = { width: 1.795, height: (1.795 * 9) / 16, y: 1.15, inset: 0.141 }

// CSS pixels in the actual HAUS stage, after the app header and safe areas.
export function tvFrame(w: number, h: number, open: boolean, near: boolean) {
  const side = w >= 860 || (w >= 510 && w > h * 1.14)
  const gap = Math.min(18, Math.max(7, Math.floor(w * 0.026)))
  const pad = Math.max(6, Math.min(gap, Math.floor(h * 0.03)))
  const rw = Math.min(side ? Math.max(225, Math.min(318, w * 0.335)) : 366, w - 2 * gap)
  const spare = side && open ? rw + 2 * gap : 0
  const space = w - spare
  const margin = near ? 0.96 : w < 450 ? 0.805 : 0.78
  const available = !open
    ? Math.min(h * (near ? 0.87 : 0.65), Math.max(48, h - 97))
    : side
      ? h * (near ? 0.87 : 0.65)
      : Math.max(h * 0.37, h - 330 - 2 * pad)
  const width = Math.min(space * margin, (available * 16) / 9, near ? 1440 : 1160)
  const height = (width * 9) / 16
  const rh = side ? Math.min(h - 2 * pad, 445) : Math.min(386, h - 2 * pad - height - Math.min(96, h * 0.11))
  const dx = side ? w - gap - rw : (w - rw) / 2
  const dy = side ? (h - rh) / 2 : h - pad - rh
  const x = space / 2
  const y = !open ? Math.min(h * 0.46, (h - 82) / 2) : side ? h * 0.49 : Math.min((dy + pad) / 2, h * 0.395)
  return { x, y, width, height, dx, dy, rw, rh, side }
}

// Off-axis frustum: leave the walls and screen on the same perspective plane.
export function alignTV(
  cam: import('three').PerspectiveCamera,
  width: number,
  height: number,
  shot: ReturnType<typeof tvFrame>,
  distance: number,
  blend: number,
) {
  const normal = (glass.width * height) / (2 * distance * Math.tan((cam.fov * Math.PI) / 360))
  cam.zoom = 1 + blend * (shot.width / normal - 1)
  cam.setViewOffset(width, height, (width / 2 - shot.x) * blend, (height / 2 - shot.y) * blend, width, height)
}
