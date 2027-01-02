import { describe, expect, it } from 'vitest'
import type { Video } from '../../src/data/model'
import { storyFilms208 } from '../../src/features/home/storyFilms208'

const stamp = '2027-01-02T12:00'
const clip = (id: string, fields: Partial<Video> = {}): Video => ({
  id, title: 'LOVE&POP', date: '2026-12-07', members: ['S12', 'S20'],
  official: true, channel: 'tripleS official', kind: 'official', ...fields,
})

describe('LOVE&POP cover films', () => {
  it('uses original releases in cover order even if the Japanese version or a remix has the same title', () => {
    const records = [clip('6q8UMVXhXsE'), clip('QYJROwbyeHQ'), clip('remix'), clip('uqJ6GDJSyfY')]
    expect(storyFilms208(records, stamp).mv).toEqual([records[3], records[0]])
    expect(storyFilms208([clip('uqJ6GDJSyfY', {official: false}), clip('6q8UMVXhXsE', {channel: 'other'})], stamp).mv).toEqual([])
  })

  it('moves a credited unit shoot first for a portrait and omits uncredited or unrelated clips', () => {
    const jacket = clip('KUbtFCuYOBw')
    const bangkok = clip('4nqvTKZdKlY', {members: ['S20']})
    const seoul = clip('2QCmz2S_TcU', {members: ['S12']})
    const uncredited = clip('S7dzyUNfrBs', {members: []})
    const signal = clip('zKJj9C61Q-8', {kind: 'signal', members: ['S15', 'S18', 'S22']})
    const records = [bangkok, jacket, seoul, signal, uncredited]
    expect(storyFilms208(records, stamp).behind).toEqual([jacket, uncredited, bangkok, seoul])
    expect(storyFilms208(records, stamp, 'S20').behind).toEqual([bangkok, jacket])
    expect(storyFilms208(records, stamp, 'S12').behind).toEqual([seoul, jacket])
    expect(storyFilms208(records, stamp, 'S20').signal).toEqual([])
    expect(storyFilms208(records, stamp, 'S15').signal).toEqual([signal])
  })

  it('respects withdrawals, alternate IDs and the publication minute in Korea', () => {
    const future = clip('0talaqW7xZA', {published: '2027-01-02T03:01:00Z', alternateIds: ['EWztG9YCMp8']})
    const earlier = clip('EWztG9YCMp8')
    const records = [
      clip('KUbtFCuYOBw', {unavailable: true}), clip('KUbtFCuYOBw'), earlier, future,
      clip('S7dzyUNfrBs', {date: '2027-01-03'}), clip('4nqvTKZdKlY', {date: '2026-02-30'}),
      clip('2QCmz2S_TcU', {published: '2027-01-04'}),
    ]
    expect(storyFilms208(records, stamp).behind).toEqual([earlier])
    expect(storyFilms208(records, '2027-01-02T12:01').behind).toEqual([future])
  })

  it('retains only one available network stage per show date, with a fallback', () => {
    const broadcast = {show: '쇼챔피언', cut: 'stage', song: 'Baby Flower'} as const
    const main = clip('m9IF8GQUVpM', {
      kind: 'stage', official: false, channel: 'ALL THE K-POP', broadcast, date: '2026-06-10',
    })
    const other = {...main, id: 'qZNp6rkmPYA'}
    expect(storyFilms208([other, main], stamp).stage).toEqual([main])
    expect(storyFilms208([other, {...main, unavailable: true}], stamp).stage).toEqual([other])
    expect(storyFilms208([{...main, broadcast: {...broadcast, cut: 'focus'}}, {...other, channel: 'fan'}], stamp).stage).toEqual([])
  })
})
