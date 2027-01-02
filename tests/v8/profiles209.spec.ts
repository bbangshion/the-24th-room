import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { members } from '../../src/data/catalog'
import facts01 from '../../src/features/members/facts01.json'
import facts09 from '../../src/features/members/facts09.json'
import facts17 from '../../src/features/members/facts17.json'
import letters from '../../src/features/members/letters205.json'
import official from '../../src/features/members/official209.json'
import { albumPortrait } from '../../src/features/members/portraitSet205'

const ids = Array.from({ length: 24 }, (_, i) => 'S' + String(i + 1).padStart(2, '0'))
const scripts = [/[가-힣]/u, /[a-z]/iu, /[ぁ-ヿ一-龯]/u]
function copy(value: string, field: string) {
  expect(value, field).toBeTypeOf('string')
  expect(value, field).toEqual(value.trim())
  expect(value.length, field).toBeGreaterThan(0)
  expect(value, field).not.toMatch(/[○●◯•·⋅∙‧・ㆍ➔➤➜➡›»\u2190-\u21ff\u27f0-\u27ff\u2900-\u297f]|[.。]$/u)
}
function translations(values: string[], field: string) {
  expect(values, field).toHaveLength(3)
  scripts.forEach((script, index) => {
    copy(values[index], field)
    expect(values[index], field).toMatch(script)
  })
}

describe('20.9 member profiles', () => {
  it('checks the official roster, matching birthdays and conventional blood types and MBTI codes', () => {
    expect(members.map(m => m.id)).toEqual(ids)
    expect(Object.keys(official).sort()).toEqual(ids)
    for (const { id, birth } of members) {
      const profile = official[id as keyof typeof official]
      expect(profile.birth, id).toBe(birth)
      expect(profile.birth, id).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      expect(new Date(profile.birth).toISOString().slice(0, 10), id).toBe(birth)
      expect(profile.blood, id).toMatch(/^(A|B|AB|O)$/)
      expect(profile.mbti, id).toMatch(/^[EI][SN][TF][JP]$/)
    }
  })

  it('covers each S number once, with sourced nicknames and hobbies in all three languages', () => {
    // Check the shards before merging so an accidentally repeated member cannot be overwritten.
    const groups = [facts01, facts09, facts17]
    expect(groups.flatMap(group => Object.keys(group).sort())).toEqual(ids)
    for (const group of groups) {
      expect(Object.keys(group)).toHaveLength(8)
      for (const [id, facts] of Object.entries(group)) {
        copy(facts.nick, id + ' nickname')
        translations(facts.hobby, id + ' hobby')
        for (const ref of [facts.nickSource, facts.hobbySource]) {
          expect(ref, id).toMatch(/^https:\/\/[^\s]+$/)
          const link = new URL(ref)
          expect(link.hostname, id).toContain('.')
          expect(link.pathname, id).not.toBe('/')
          expect(link.username + link.password, id).toBe('')
          if (link.hostname === 'www.youtube.com') {
            expect(link.searchParams.get('v'), id).toMatch(/^[a-zA-Z0-9_-]{11}$/)
          }
        }
      }
    }
  })

  it('provides a nonempty Korean, English and Japanese letter for each member', () => {
    expect(Object.keys(letters).sort()).toEqual(ids)
    for (const [id, lines] of Object.entries(letters)) translations(lines, id + ' letter')
  })

  it('resolves all 72 different member frames with WebP previews and full-size images', () => {
    const paths = new Set<string>()
    for (const member of members) {
      for (const frame of [1, 2, 3]) {
        for (const high of [false, true]) {
          const path = albumPortrait(member, frame, high)
          expect(path).toContain('andless-' + member.id.toLowerCase() + '-' + frame + '-')
          const image = readFileSync('public/' + path)
          expect(image.toString('ascii', 0, 4), path).toBe('RIFF')
          expect(image.toString('ascii', 8, 12), path).toBe('WEBP')
          expect(image.readUInt32LE(4) + 8, path).toBe(image.length)
          paths.add(path)
        }
      }
    }
    expect(paths.size).toBe(72 * 2)
  })
})
