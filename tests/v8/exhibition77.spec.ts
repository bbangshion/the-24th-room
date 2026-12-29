import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { members } from '../../src/data/catalog'
import { fromFeed } from '../../src/data/feedValidation'
import {
  portraitsFor,
  selectedPortrait,
  roomArchive,
  commonDay,
  reviewedOn,
} from '../../src/features/exhibition/portraitBook'
import installed from '../../src/features/exhibition/installed.json'
import type { Latest } from '../../src/data/model'

const latest = JSON.parse(readFileSync('public/data/latest.json', 'utf8')) as Latest
describe('Digital Exhibition · December portraits', () => {
  it('validates every member, source and compressed image, with the same edition available for all 24', () => {
    const ids = new Set<string>(),
      thumbs = new Set<string>()
    const read = (src: string) => {
      const b = readFileSync('public/' + src)
      expect(b.subarray(8, 12).toString()).toBe('WEBP')
      return createHash('sha256').update(b).digest('hex')
    }
    for (const member of members) {
      const prints = portraitsFor(member, latest)
      expect(prints.filter((p) => p.edition === 'concept')).toHaveLength(3)
      expect(selectedPortrait(prints, 'same').date).toBe(commonDay)
      const hero = selectedPortrait(prints, 'new')
      expect(hero.date).toBe(member.id === 'S14' ? '2026-12-16' : reviewedOn)
      expect(hero.id).toContain(member.id === 'S14' ? 'sohyun-322a' : member.en.toLowerCase() + '-318z')
      for (const p of prints.filter((x) => x.edition !== 'official')) {
        expect(p.members).toEqual([member.id])
        expect(p.date! <= reviewedOn).toBe(true)
        expect(p.image && p.high && p.original).toBeTruthy()
        if (p.edition === 'concept') {
          expect(p.source).toBe(member.officialPost)
          expect(p.date).toBe(member.officialDate)
          expect(new URL(p.original!).hostname).toBe('pbs.twimg.com')
        } else {
          expect(p.id).toContain('-' + member.en.toLowerCase() + '-')
          expect(new URL(p.original!).hostname).toBe('resources.cosmo.fans')
        }
        const slug = p.id.slice('exhibit-'.length)
        ids.add(slug)
        thumbs.add(read(p.preview!))
        if (Object.hasOwn(installed, slug))
          expect(read(p.high!) + read(p.image!)).toBe((installed as Record<string, string>)[slug])
      }
      expect(fromFeed('archive', { schema: 1, photos: prints, objekts: [] }).photos).toHaveLength(
        prints.length,
      )
    }
    expect(ids.size).toBe(132)
    expect(thumbs.size).toBe(132)
    expect(Object.keys(installed).every((k) => ids.has(k))).toBe(true)
  })
  it('drops empty image links, group portraits and incorrectly tagged official profiles', () => {
    const member = members[2]
    const p = portraitsFor(member, latest)[0]
    const altered = {
      ...p,
      id: 'fake',
      source: 'https://www.triples-official.jp/profile/',
      members: [member.id, members[0].id],
    }
    const rows = portraitsFor(member, { officialPortraits: { [member.id]: altered } })
    expect(selectedPortrait(rows, 'official')).toEqual(p)
    const archived = roomArchive(member, {
      photos: [
        { ...p, image: undefined },
        p,
        { ...p, id: 'again' },
        { ...p, image: 'media/unavailable.webp', unavailable: true },
      ],
    })
    expect(archived.map((x) => x.id)).toEqual([p.id, 'room-portrait-S03'])
  })
})
