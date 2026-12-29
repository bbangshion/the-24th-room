import { expect, test } from 'vitest'
import { readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import {
  combine,
  hour,
  minute,
  pace,
  projection,
  beginnings,
  spikes,
  validBulletin,
  type Radar,
} from '../../src/features/pulse15/metrics'
import { officialChannel } from '../../src/data/pulseSources'
import { collect, type Request } from '../../scripts/live15/collect'

const now = Date.parse('2026-12-01T00:00:00.000Z')
const row = (views: number, ago = 0) => ({
  title: 'tripleS Test Official MV',
  id: 'abcdefgh123',
  views,
  at: new Date(now - ago).toISOString(),
})

test('15.1 · compare equivalent hours and keep real measurements separate', () => {
  const data = combine(
    [
      row(100),
      row(9000, 25 * hour),
      row(10800, 24 * hour),
      row(13000, hour),
      row(16600),
      null,
      { ...row(20), title: 'Test Official MV Teaser' },
    ],
    now,
  )
  expect(data.map((x) => x.views)).toEqual([9000, 10800, 13000, 16600])
  const stats = pace(data, data.at(-1)!.at)
  expect(stats.rate).toBe(3600)
  expect(stats.comparison).toBe(100)
  expect(projection(stats, now + 10300)).toBe(16610)
  expect(stats.last.views).toBe(16600)
  expect(projection(stats, now + 3 * minute)).toBeNull()
  expect(projection(pace(data), now + 18 * minute)).toBeNull()
})
test('15.1 · slow videos advance at the measured pace, not one forced view per tick', () => {
  const slow = pace([row(120, hour), row(480)])
  expect(projection(slow, now + 9999)).toBe(480)
  expect(projection(slow, now + 10000)).toBe(481)
  expect(slow.eta).toBeNull()
  for (const rows of [
    [row(20)],
    [row(30, 30_000), row(31)],
    [row(10, hour), row(31, 10 * minute), row(30)],
    [row(12, hour), row(50, 10 * minute), row(50)],
  ]) {
    expect(projection(pace(rows), now + 5000)).toBeNull()
  }
})
test('15.1 · awards only confirmed crossings', () => {
  const stats = pace([row(996398, hour), row(999998)])
  expect(projection(stats, now + 5000)).toBe(999999)
  expect(stats.eta).toBe(now + 2000)
  expect(stats.achieved).toBe(false)
  expect(pace([row(999998, hour), row(1000000)]).achieved).toBe(true)
})
test('15.1 · public official broadcasts only, no invented viewers', async () => {
  const upcoming = 'abcdefgh124',
    on = 'abcdefgh125',
    done = 'abcdefgh126',
    blocked = 'abcdefgh127',
    other = 'abcdefgh128'
  const ids = [row(0).id, upcoming, on, done, blocked, other]
  const ask: Request = async (method, params) => {
    if (method === 'playlistItems') return ids.map((videoId) => ({ contentDetails: { videoId } }))
    if (method === 'search') return [{ id: { videoId: on } }]
    expect(params.id.split(',')).toEqual(ids)
    return ids.map((id) => ({
      id,
      snippet: {
        channelId: id === other ? 'else' : officialChannel,
        title: row(0).title,
        liveBroadcastContent: id === on ? 'live' : id === upcoming ? 'upcoming' : 'none',
      },
      status: { privacyStatus: id === blocked ? 'private' : 'public' },
      statistics: { viewCount: '4523' },
      liveStreamingDetails:
        id === on
          ? { actualStartTime: row(0, minute).at }
          : id === upcoming
            ? { scheduledStartTime: row(0, -hour).at }
            : id === done
              ? { actualEndTime: row(0, hour).at, concurrentViewers: '33' }
              : undefined,
    }))
  }
  const data = await collect(undefined, ids, ask, now)
  expect(data.series.map((s) => s.id)).toEqual([ids[0], done])
  expect(data.shows.map((x) => x.state)).toEqual(['live', 'upcoming', 'ended'])
  expect(data.shows.every((x) => x.viewers === undefined)).toBe(true)
  expect(validBulletin({ schema: 1, music: data }, now)).toBe(true)
  expect(validBulletin({ schema: 1, music: { ...data, series: [...data.series, ...data.series] } }, now)).toBe(
    false,
  )
})
test('15.2 · closed minute SQL and temporal boundaries, no extrapolated alerts', async () => {
  const db = new PGlite()
  try {
    await db.exec(
      'CREATE SCHEMA archive24_private;CREATE TABLE archive24_private.os8_clock(id boolean,since_ms bigint,at_ms bigint); CREATE TABLE archive24_private.os8_flow(edition text,ms bigint,minted integer,sent integer,spun integer);',
    )
    await db.query('INSERT INTO archive24_private.os8_clock VALUES(true,$1,$2)', [
      now - 169 * hour,
      now + 24000,
    ])
    for (const [key, ago, m, s] of [
      ['a', 0, 76, 500],
      ['a', minute, 5, 4],
      ['a', 24 * hour, 0, 46],
      ['a', 25 * hour, 0, 999],
      ['a', 169 * hour, 10, 90],
      ['b', hour, 3, 10],
      ['b', hour + minute, 1, 116],
      ['c', minute, 0, 2],
    ]) {
      await db.query('INSERT INTO archive24_private.os8_flow VALUES($1,$2,$3,$4,1)', [
        key,
        now - Number(ago),
        m,
        s,
      ])
    }
    const sql = readFileSync('scripts/live15/radar.sql', 'utf8')
    const res = await db.query(sql)
    const radar = Object.values(res.rows[0] as object)[0] as Radar
    expect(validBulletin({ schema: 1, radar }, now)).toBe(true)
    expect(radar.through).toBe(now)
    expect(spikes(radar)).toEqual([{ key: 'a', sent: 4, prior: 46, minted: 5, spun: 1, priorMints: 0 }])
    expect(beginnings(radar).map((r) => r.key)).toEqual(['a'])
    expect(spikes({ ...radar, since: now - 23 * hour })).toEqual([])
    expect(beginnings({ ...radar, since: now - 24 * hour })).toEqual([])
    expect(validBulletin({ schema: 1, radar: { ...radar, rows: [{ ...radar.rows[0], sent: -1 }] } }, now)).toBe(
      false,
    )
  } finally {
    await db.close()
  }
})
