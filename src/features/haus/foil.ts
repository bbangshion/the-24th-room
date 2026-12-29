import { asset } from '../../data/DataSyncService'
import type { Objekt, MemberId } from '../../data/model'
import type { Paint } from './surfaces'
// A01 product sheet (600px), https://i.ebayimg.com/images/g/0qIAAOSwwz5i~hwF/s-l1200.png
// B01 is the existing user-provided reference. Other sleeves are labelled HAUS.
import atom from './atom01.webp'
export const seasons = [
  'Atom01',
  'Binary01',
  'Cream01',
  'Divine01',
  'Ever01',
  'Atom02',
  'Binary02',
  'Cream02',
  'Divine02',
]
export const photographed = (s: string) => s === 'Atom01' || s === 'Binary01'
export const foilSource = (s: string) => (s === 'Atom01' ? atom : asset('media/haus/binary01.webp'))
const first: Record<string, string> = {
  Atom: '#FFDD00',
  Binary: '#75FB4C',
  Cream: '#FF7477',
  Divine: '#B400FF',
  Ever: '#33ecfd',
}
export const seasonColour = (s: string) => first[s.slice(0, -2)] || '#ecd5af'
export function seasonCard(rows: Objekt[], season: string, id: MemberId) {
  const matches = (r: Objekt) =>
    r.season === season && r.members.length === 1 && r.members[0] === id && !!r.image && !r.unavailable
  return (
    rows.find((r) => matches(r) && r.klass === 'First' && r.serial.endsWith('A')) ||
    rows.find((r) => matches(r) && r.klass === 'First') ||
    rows.find(matches)
  )
}
export function paintFoil(s: string) {
  return (c: Paint, w: number, h: number, im: HTMLImageElement) => {
    c.save()
    c.scale(w / 396, h / 580)
    if (s === 'Atom01') c.drawImage(im, 180, 157, 239, 345, 0, 0, 396, 580)
    else if (s === 'Binary01') c.drawImage(im, 0, 0, 396, 580)
    else {
      // Foil seams from the same silver stock. Cover the entire old sticker and barcode.
      c.drawImage(im, 0, 0, 396, 580)
      const tone = seasonColour(s),
        second = s.endsWith('02'),
        short = s[0] + s.slice(-2)
      const paper = c.createLinearGradient(25, 168, 372, 223)
      for (const [i, v] of (second
        ? ['#1d1c20', '#4d4c52', '#303034', '#1d1b20', '#3d3c46']
        : ['#d1caca', '#fffdf9', '#e2dedc', '#c4bdb8', '#f0ebe6']
      ).entries())
        paper.addColorStop(i / 4, v)
      c.fillStyle = paper
      c.fillRect(25, 132, 348, 391)
      c.fillStyle = tone + '25'
      c.fillRect(25, 132, 348, 391)
      c.fillStyle = second ? '#f9f4e9' : '#1e1a1b'
      c.font = 'bold 17px sans-serif'
      c.textAlign = 'left'
      c.fillText('tripleS', 46, 172)
      c.textAlign = 'right'
      c.font = '15px monospace'
      c.fillText('HAUS  /  ' + s.slice(-2), 350, 172)
      c.translate(199, 296)
      c.rotate(second ? 0.074 : -0.099)
      c.fillStyle = '#171616'
      c.fillRect(-144, -67, 288, 134)
      c.fillStyle = tone
      c.beginPath()
      if (s.startsWith('Cream')) c.roundRect(-132, -54, 102, 108, [52, 52, 5, 5])
      else if (s.startsWith('Ever')) c.roundRect(-132, -54, 102, 108, [52, 0, 52, 0])
      else if (s.startsWith('Divine')) {
        c.moveTo(-81, -58)
        c.lineTo(-23, 0)
        c.lineTo(-81, 58)
        c.lineTo(-139, 0)
      } else if (s.startsWith('Binary')) {
        c.arc(-83, 0, 48, 0, Math.PI * 2)
        c.moveTo(-49, 0)
        c.arc(-83, 0, 34, 0, Math.PI * 2, true)
      } else c.roundRect(-132, -54, 102, 108, 4)
      c.fill()
      c.textAlign = 'left'
      c.font = '900 63px sans-serif'
      c.fillStyle = '#fff'
      c.fillText(short, -6, 16, 135)
      c.font = 'bold 12px monospace'
      c.fillStyle = tone
      c.fillText('O B J E K T', -4, 44)
      c.rotate(second ? -0.074 : 0.099)
      c.translate(-199, -296)
      c.fillStyle = second ? cream : '#1b1b1d'
      c.font = 'bold 22px sans-serif'
      c.fillText(s.toUpperCase(), 46, 449)
      c.fillRect(46, 466, 302, 1.4)
      c.font = '14px monospace'
      c.fillText('THE 24TH   /   EXHIBITION EDITION', 46, 498)
    }
    c.restore()
  }
}
const cream = '#efebe4'
