import type { Latest, Member, Photo } from '../../data/model'
import { mediaPath, publicUrl } from '../../data/feedValidation'
import { validDay } from '../../app/dates'
import book from './prints.json'
import installed from './installed.json'

export const reviewedOn = '2026-12-29'
export const commonDay = '2026-12-15'
export type Edition = 'new' | 'same' | 'official'
export type Print = Photo & { edition: Edition | 'concept' | 'bonus'; preview?: string }
const base = 'portraits/dec26/'

// Keep original dates, artwork, and source URLs distinct from the date the exhibition was checked.
export function portraitsFor(member: Member, latest: Pick<Latest, 'officialPortraits'>): Print[] {
  const key = member.id as keyof typeof book
  const result: Print[] = book[key].map(([slug, date, source, original, label, kind]) => {
    const local = Object.hasOwn(installed, slug),
      preview = base + slug + '.webp'
    const concept = kind === 'concept'
    return {
      id: 'exhibit-' + slug,
      kind: 'photo',
      origin: 'room-exhibit',
      members: [member.id],
      date,
      edition: kind as Print['edition'],
      credit: concept ? 'tripleS official · ' + label : 'COSMO · ' + label,
      title: member.ko + ' · ' + (concept ? label : label.split(' ').at(-1)),
      era: concept ? 'ANDLESS' : label.split(' ')[0],
      source,
      original,
      preview,
      image: local ? base + slug + '-m.webp' : preview,
      high: local ? base + slug + '-hd.webp' : original,
      collection: concept ? 'concept' : 'official',
    }
  })
  const p = latest.officialPortraits[member.id]
  if (
    p &&
    p.members.length === 1 &&
    p.members[0] === key &&
    !p.unavailable &&
    mediaPath(p.image) &&
    publicUrl(p.source) &&
    new URL(p.source).hostname === 'www.triples-official.jp'
  ) {
    result.push({
      ...p,
      id: 'exhibit-jp-' + key,
      origin: 'room-exhibit',
      edition: 'official',
      date: validDay(p.date) ? p.date : undefined,
    })
  }
  return result
}

export const selectedPortrait = (prints: Print[], edition: Edition) =>
  prints.find((p) => p.edition === edition) ?? prints[0]

// An appearance or poster is not a portrait. Never insert a reference-only card.
export function roomArchive(member: Member, latest: Pick<Latest, 'photos'>): Photo[] {
  const seen = new Set<string>()
  const photos = latest.photos
    .filter((p) => {
      if (
        !p.members.includes(member.id) ||
        p.unavailable ||
        !mediaPath(p.image) ||
        !publicUrl(p.source) ||
        seen.has(p.image)
      )
        return false
      seen.add(p.image)
      return true
    })
    .sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''))
    .slice(0, 3)
  const portrait: Photo = {
    id: 'room-portrait-' + member.id,
    title: member.ko + ' ASSEMBLE24',
    kind: 'photo',
    date: '2024-05-08',
    era: 'ASSEMBLE24',
    members: [member.id],
    ...member.portrait,
    origin: 'room-exhibit',
  }
  return [...photos, portrait]
}
