export const entranceMark = true
export const entrancePhoto = {
  width: 1536,
  height: 1023,
  sizes: '(max-width: 860px) 92.5vw, (max-width: 1634px) 61vw, 998px',
  variants: [
    [640, 'media/entrance-group-640.jpg'],
    [1024, 'media/entrance-group-1024.jpg'],
    [1536, 'media/entrance-group-1536.jpg'],
  ],
}
export const appearanceKey = 'the-24th-room:museum-light:1'
export const orderKey = 'the-24th-room:museum-order:1'

const root = new Set(['atrium','constellation','dual','personal','collector','studio','cinema','time-gallery','live-museum','finale','objekt','portraits'])
const part = '[A-Za-z0-9_-]{1,2300}'
const work = 's[0-9]{2}(?:-s[0-9]{2})?'
const nested = new RegExp('^(?:constellation/[0-9a-z]{1,5}|dual/'+work+'|personal/(?:saved/[a-f0-9]{24}|view/'+part+'(?:/[1-9][0-9]?)?)|studio/(?:'+work+'|andless|constellation|finale|view/'+part+'))$')

const memberOwner = 's(?:0[1-9]|1[0-9]|2[0-4])'
const objektOwner = '(?:'+memberOwner+'|group)'
const portraitsNested = new RegExp('^portraits/(?:assemble24(?:/'+memberOwner+')?|'+memberOwner+')$')
const objektSlug = '[a-z0-9]+(?:-[a-z0-9]+)*'
const objektNested = new RegExp('^objekt/(?:' + [
  '(?:vault|wall|spectrum|atlas|era|evolution|contact|connection)(?:/'+objektOwner+')?',
  '(?:frame|mirror|light|silent)(?:/'+objektOwner+'/'+objektSlug+')?',
  'infinite(?:/(?:member|season|class|colour|time)(?:/[a-z0-9-]{1,34})?)?',
  '(?:installation|curation|fashion|library)(?:/[a-z0-9-]{1,40})?',
  'hall|signature|rotation|daily|director|composition|memory',
  'gallery(?:/(?:saved/[a-f0-9]{16}|view/'+part+'))?',
].join('|') + ')$')

export function museumRoute(value) {
  if (typeof value!=='string') return null
  if (root.has(value)) return value
  if (value.length <= 2350 && (nested.test(value) || portraitsNested.test(value) || objektNested.test(value))) return value
  return null
}

export function deviceLight(date = new Date()) {
  const h = date.getHours()
  if (h < 6 || h >= 20) return 'midnight'
  if (h < 10) return 'morning'
  if (h < 17) return 'daylight'
  return 'sunset'
}

export function readAppearance(storage) {
  try {
    const item = JSON.parse(storage?.getItem(appearanceKey) || 'null')
    return {mode:item?.mode === 'auto' ? 'auto' : 'basic',less:item?.less === true,still:item?.still === true}
  } catch { return {mode:'basic',less:false,still:false} }
}

export function readOrder(storage) {
  try {
    const values = JSON.parse(storage?.getItem(orderKey) || '[]')
    return Array.isArray(values) ? [...new Set(values.filter(x=>typeof x==='string' && /^s(?:0[1-9]|1[0-9]|2[0-4])$/.test(x)))].slice(0,24) : []
  } catch { return [] }
}
