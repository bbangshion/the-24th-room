export const currentCollection = 'andless'
export const originalCollection = 'andless'

export const tourRoutes = {
  light: ['s01','s06','s12','s14','s20','s24'],
  texture: ['s04','s07','s09','s10','s19','s21'],
  motion: ['s02','s03','s08','s13','s15','s16','s17'],
  andless: ['s01','s11','s18','s21','s22','s23','s24'],
}

export function tourAt(route, id) {
  if (!Object.hasOwn(tourRoutes,id)) return null
  const stops = tourRoutes[id]
  const index = stops.indexOf(route)
  return index < 0 ? null : {id, stops, index}
}

// Each cue uses a feature of the artwork’s existing control.
const details = [
  [.80,1,'opening',1], [.19,.31,'edge',0], [.53,.56,'film',1], [.74,.87,'corner',1], [0,.19,'margin',-1], [.47,.53,'seam',0],
  [.84,1,'corner',1], [.29,.39,'seam',-1], [.76,.89,'rim',1], [.42,.47,'margin',0], [.80,1,'rim',1], [0,.20,'shadow',-1],
  [.70,.82,'rim',0], [.77,.89,'opening',1], [.72,.74,'film',0], [.81,1,'shadow',1], [.31,.43,'margin',-1], [.61,.72,'corner',1],
  [.18,.32,'rim',0], [.77,.88,'opening',1], [.70,.84,'film',1], [.84,1,'edge',1], [0,.18,'shadow',-1], [.05,.20,'seam',-1],
]

export function detailCue(index,value,previous) {
  const [low,high,appearance,direction] = details[index]
  if (value < low || value > high || direction * (value-previous) < 0) return ''
  return appearance
}
