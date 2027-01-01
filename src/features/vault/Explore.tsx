import {Source183} from '../../components/Sources183'
import { wording } from '../../i18n/wording.js'
import { useEffect, useMemo, useState } from 'react'
import { members, memberIndex, releases, dimensions } from '../../data/catalog'
import { calendarMonth, dayDistance, shiftMonth, useToday } from '../../app/dates'
import type { MemberId, Activity as CalendarItem } from '../../data/model'
import { downloadCalendar } from '../archive/calendarExport'
import { portrait } from '../os/common'
import { useSegments } from '../records/segments'
import { cueStore } from '../os/cues'
import { Cover, timecode, Viewer, type Pick } from './Player'
import { Member, List, Options } from './Feed'
import { image, type Post, type Entry, type Cue } from './library'
import type { Activity } from './activity'

function People({ ids, choose }: { ids: MemberId[]; choose: (m: MemberId) => void }) {
  return (
    <div className="vPeople">
      {members.map((m) => (
        <button key={m.id} aria-pressed={ids.includes(m.id)} onClick={() => choose(m.id)}>
          <img src={portrait(m.id)} alt={m.id} loading="lazy" />
          <span>{m.ko}</span>
        </button>
      ))}
    </div>
  )
}
export function Chemi({ posts, a }: { posts: Post[]; a: Activity }) {
  const [ids, set] = useState<MemberId[]>(
    a.wav.favorites.length >= 2 ? a.wav.favorites.slice(0, 2) : ['S20', 'S21'],
  )
  const [all, group] = useState(false),
    [exact, only] = useState(false),
    [cell, choose] = useState('')
  function toggle(m: MemberId) {
    choose('')
    set(ids.includes(m) ? ids.filter((x) => x !== m) : ids.concat(m))
  }
  const years = useMemo(() => {
    const map = new Map<string, Map<string, number>>()
    const rows: Pick[] = []
    if (ids.length > 1)
      for (const p of posts) {
        if (
          (!all && !exact && ids.length < 24 && p.members.length === 24) ||
          (exact && p.members.length !== ids.length) ||
          !ids.every((x) => p.members.includes(x))
        )
          continue
        const year = p.day?.slice(0, 4) || '미상'
        const eras = [...new Set(p.assets.flatMap((x) => x.tags.era || []))]
        if (!eras.length) eras.push('미분류')
        for (const era of eras) {
          const counts = map.get(era) || new Map<string, number>()
          counts.set(year, (counts.get(year) || 0) + 1)
          map.set(era, counts)
        }
        if (!cell || eras.some((era) => cell === year + '|' + era)) rows.push({ p })
      }
    return { map, rows, keys: [...new Set(Array.from(map.values()).flatMap((v) => [...v.keys()]))].sort() }
  }, [posts, ids, exact, all, cell])
  const max = Math.max(1, ...Array.from(years.map.values()).flatMap((v) => [...v.values()]))
  return (
    <>
      <People ids={ids} choose={toggle} />
      <div className="vRow">
        <button
          onClick={() => {
            group(!all)
            only(false)
            choose('')
          }}
          aria-pressed={all}
        >
          24인 태그 포함
        </button>
        <button
          onClick={() => {
            only(!exact)
            group(false)
            choose('')
          }}
          aria-pressed={exact}
        >
          선택한 멤버만
        </button>
        <button
          onClick={() => {
            set([])
            choose('')
          }}
        >
          초기화
        </button>
      </div>
      <h3>
        {ids.length < 2 ? '두 명 이상 골라 주세요' : ids.map((m) => memberIndex.get(m)?.ko).join(' × ')}
      </h3>
      <p>
        같은 기록에 모두 태그된 게시물 수예요 여러 활동기에 연결된 기록은 해당 칸마다 세고 목록에는 한 번만
        표시해요
      </p>
      <div className="vHeat">
        {Array.from(years.map).map(([era, y]) => (
          <div key={era}>
            <strong>{era}</strong>
            {years.keys.map((yr) => {
              const n = y.get(yr) || 0,
                value = yr + '|' + era
              return (
                <button
                  key={yr}
                  disabled={!n}
                  aria-pressed={cell === value}
                  onClick={() => choose(value === cell ? '' : value)}
                  style={{ backgroundColor: 'rgba(180,143,79,' + (n / max) * 0.37 + ')' }}
                >
                  {yr}
                  <b>{n || '–'}</b>
                </button>
              )
            })}
          </div>
        ))}
      </div>
      <List rows={years.rows} a={a} />
    </>
  )
}
export function Journey({ a, events, posts }: { a: Activity; events: Entry[]; posts: Post[] }) {
  const [id, set] = useState<MemberId>(a.wav.favorites[0] || 'S01'),
    [yr, select] = useState(''),
    [max, more] = useState(24)
  const today = useToday(),
    person = memberIndex.get(id)!
  const [current, open] = useState<Post>()
  const timeline = useMemo(() => {
    const rows: { day: string; title: string; type: string; link?: string; p?: Post }[] = [
      { day: person.reveal, title: person.ko + ' 공개', type: '첫 소개', link: person.revealSource },
    ]
    for (const d of dimensions)
      if (d.members.includes(id))
        rows.push({
          day: d.date,
          title: d.title,
          type: '디멘션',
          link: '#/archive/dimensions?dimension=' + d.id,
        })
    for (const r of releases)
      if (r.members.includes(id) && !r.upcoming)
        rows.push({
          day: r.date,
          title: r.title,
          type: '발매',
          link: '#/archive/discography?release=' + r.id,
        })
    for (const e of events)
      if (e.members.includes(id) && e.status !== 'cancelled' && e.type !== 'release')
        rows.push({ day: e.date, title: e.title, type: '활동', link: e.source })
    const best = new Map<string, Post>()
    for (const p of posts)
      if (
        (p.platform === 'youtube' || p.assets.some((x) => x.kind === 'VIDEO')) &&
        p.official &&
        p.day &&
        p.members.includes(id) &&
        p.day >= person.reveal &&
        p.day <= today
      ) {
        const k = p.day.slice(0, 7)
        if (!best.has(k) || best.get(k)!.members.length > p.members.length) best.set(k, p)
      }
    for (const p of best.values()) rows.push({ day: p.day!, type: '이달의 영상', title: p.title, p })
    return rows
      .filter((e) => e.day >= person.reveal && e.day <= today)
      .sort((a, b) => a.day.localeCompare(b.day))
  }, [person, events, posts, id, today])
  const rows = timeline.filter((r) => r.day.startsWith(yr))
  return (
    <>
      <People
        ids={[id]}
        choose={(m) => {
          set(m)
          select('')
          more(24)
        }}
      />
      <div className="vFilters">
        <h3>
          {person.ko} 공개 후 {dayDistance(person.reveal, today).toLocaleString()}일
        </h3>
        <Options
          label="연도"
          items={[...new Set(timeline.map((r) => r.day.slice(0, 4)))]}
          value={yr}
          set={(k) => {
            select(k)
            more(24)
          }}
        />
      </div>
      <p>공개일부터 오늘까지, 활동과 발매 사이를 채워준 공식 영상을 한 달에 한 편씩 골랐어요</p>
      <div className="vJourney">
        {rows.slice(0, max).map((r, i) => (
          <div key={r.day + i}>
            <small>
              {r.day} {r.type}
            </small>
            {r.p ? (
              <button onClick={() => open(r.p)}>
                <Cover src={image(r.p.assets[0])} />
                {wording(r.title)}
              </button>
            ) : r.link && /^(https:\/\/|#\/)/.test(r.link) ? (
              <a href={r.link} rel="noreferrer" target={r.link.startsWith('https:') ? '_blank' : undefined}>
                {wording(r.title)}
              </a>
            ) : (
              r.title
            )}
          </div>
        ))}
      </div>
      {max < rows.length && (
        <button onClick={() => more(max + 36)}>
          다음 기록 {max} / {rows.length}
        </button>
      )}
      {current && <Viewer list={[{ p: current }]} pick={0} close={() => open(undefined)} a={a} />}
    </>
  )
}
const kinds: Record<string, string> = {
  opening: '응모 시작',
  deadline: '응모 마감',
  result: '당첨 발표',
  fansign: '팬사인회',
  tour: '공연',
  broadcast: '방송',
}
export function Calendar({ events }: { events: Entry[] }) {
  const today = useToday()
  const [filter, apply] = useState(''),
    [day, go] = useState(today),
    [alarm, set] = useState(1440)
  const [year, month] = day.split('-').map(Number)
  function move(n: number) {
    const q = shiftMonth(year, month, n)
    go(q.year + '-' + String(q.month).padStart(2, '0') + '-01')
  }
  const choices = Object.keys(kinds)
  const items = events
    .filter((e) => (filter ? e.type === filter : choices.includes(e.type)))
    .sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')))
  const active = items.filter((e) => e.date === day)
  const next = items
    .filter(
      (e) =>
        e.date >= today &&
        e.status !== 'cancelled' &&
        e.status !== 'postponed' &&
        (e.localDate || !e.time || Date.parse(e.date + 'T' + e.time + '+09:00') > Date.now()),
    )
    .slice(0, 8)
  function row(e: Entry) {
    const d = dayDistance(today, e.date)
    const valid = !['cancelled', 'postponed'].includes(e.status)
    return (
      <div className="vEvent" key={e.id}>
        <button onClick={() => go(e.date)}>
          {valid ? (d > 0 ? 'D−' + d : d === 0 ? '오늘' : 'D+' + -d) : e.status}
        </button>
        <div>
          <small>
            {e.date} {e.time?.slice(0, 5)}
            {e.localDate ? ' 현지' : ''} {kinds[e.type]}
          </small>
          <br />
          {wording(e.title)}
        </div>
        {valid && (
          <button
            aria-label={'일정 저장 ' + e.title}
            onClick={() =>
              downloadCalendar(
                [{ ...e, type: 'event', time: e.time?.slice(0, 5) } as CalendarItem],
                'calendar-plus',
                alarm,
              )
            }
          >
            .ics
          </button>
        )}
        {e.source.startsWith('https://') && (
          <Source183 group="CALENDAR" url={e.source} label={e.title}/>
        )}
      </div>
    )
  }
  return (
    <>
      <div className="vFilters">
        <label>
          일정
          <select value={filter} onChange={(e) => apply(e.target.value)}>
            <option value="">전체</option>
            {choices.map((k) => (
              <option key={k} value={k}>
                {kinds[k]}
              </option>
            ))}
          </select>
        </label>
        <label>
          캘린더 알림
          <select value={alarm} onChange={(e) => set(+e.target.value)}>
            <option value="1440">하루 전</option>
            <option value="60">한 시간 전</option>
            <option value="15">15분 전</option>
          </select>
        </label>
        <button onClick={() => go(today)}>오늘</button>
      </div>
      <p>
        현지 표기가 없으면 한국 시각이에요 .ics를 기기 캘린더에 추가하면 선택한 알림이 포함돼요 발표일은
        원문에서 확인된 일정만 보여요
      </p>
      <div className="vSplit">
        <section>
          <div className="vRow">
            <button onClick={() => move(-1)}>이전 달</button>
            <h3>
              {year}. {month}
            </h3>
            <button onClick={() => move(1)}>다음 달</button>
          </div>
          <div className="vMonth">
            {[...'일월화수목금토'].map((x) => (
              <small key={x}>{x}</small>
            ))}
            {calendarMonth(year, month).map((date, i) => {
              const n = items.filter((e) => e.date === date).length
              return date ? (
                <button key={date} aria-pressed={day === date} onClick={() => go(date)}>
                  {+date.slice(-2)}
                  <small>{n ? n + '건' : ' '}</small>
                </button>
              ) : (
                <span key={i} />
              )
            })}
          </div>
          <h3>{day}</h3>
          {active.length ? active.map(row) : <p>이날 등록된 일정이 없어요</p>}
        </section>
        <section>
          <h3>다가오는 일정</h3>
          {next.length ? next.map(row) : <p>추가된 일정이 없어요</p>}
        </section>
      </div>
    </>
  )
}
export function parseTrack(s: string) {
  const result: { ms: number; endMs: number; text: string }[] = []
  const ms = (t: string) =>
    Math.round(
      t
        .replace(',', '.')
        .split(':')
        .reduce((v, x) => v * 60 + Number(x), 0) * 1000,
    )
  for (const block of s.replace(/\r/g, '').split(/\n[ \t]*\n/)) {
    const m = block.match(
      /^((?:\d+:)?[0-5]\d:[0-5]\d[.,]\d{3})\s+-->\s+((?:\d+:)?[0-5]\d:[0-5]\d[.,]\d{3})[^\n]*\n([\s\S]+)/m,
    )
    if (!m) continue
    const text = m[3]
      .replace(/<[^>]*>/g, '')
      .trim()
      .slice(0, 500)
    if (text && ms(m[1]) < ms(m[2]) && ms(m[1]) < 86400000) result.push({ ms: ms(m[1]), endMs: ms(m[2]), text })
  }
  if (!result.length || result.length > 10000) throw Error('파일의 시각이나 구간 수를 확인해 주세요')
  return result
}
export function Chapters({ a, posts, cues }: { a: Activity; posts: Post[]; cues: Cue[] }) {
  const segments = useSegments()
  const [q, find] = useState(''),
    [id, set] = useState(''),
    [member, choose] = useState(''),
    [msg, say] = useState(''),
    [pick, open] = useState<Pick>(),
    [max, more] = useState(40)
  const byId = useMemo(() => new Map(posts.map((p) => [p.id, p])), [posts])
  const index = useMemo(
    () =>
      [
        ...cues,
        ...[...(segments.pub || []), ...(segments.local || [])].map((c) => ({
          post: 'youtube:' + c.video,
          ms: (c as { ms?: number }).ms ?? c.sec * 1000,
          text: c.text,
          lang: c.lang || 'und',
        })),
      ].filter((c) => byId.has(c.post)),
    [segments.local, segments.pub, cues, byId],
  )
  const hits = index.filter(
    (c) =>
      (!member || byId.get(c.post)?.members.some((x) => x === member)) &&
      (c.text + ' ' + byId.get(c.post)?.title)
        .normalize('NFKC')
        .toLowerCase()
        .includes(q.normalize('NFKC').toLowerCase().trim()),
  )
  async function load(f: File) {
    try {
      if (f.size > 3000000 || !byId.has('youtube:' + id))
        throw Error('목록에 있는 YouTube ID와 3MB 이하의 파일을 선택해 주세요')
      const rows = parseTrack(await f.text()).map((x, i) => ({
        ...x,
        video: id,
        sec: Math.floor(x.ms / 1000),
        id: id + '.15.' + i,
        kind: 'sub' as const,
      }))
      await cueStore('15.sub.' + id, rows)
      say(rows.length + '개 구간을 이 기기에 저장했어요')
    } catch (e) {
      say(String(e))
    }
  }
  return (
    <>
      <div className="vFilters">
        <label>
          대사나 영상 제목
          <input
            type="search"
            value={q}
            onChange={(e) => {
              find(e.target.value)
              more(40)
            }}
          />
        </label>
        <Member id={member} set={choose} />
      </div>
      <details>
        <summary>SRT / VTT 불러오기</summary>
        <p>이 기기에만 저장하고 같은 ID로 불러온 자막은 새 파일로 바꿔요</p>
        <div className="vFilters">
          <label>
            YouTube ID
            <input value={id} onChange={(e) => set(e.target.value.trim())} maxLength={11} />
          </label>
          <input
            aria-label="자막 파일"
            type="file"
            accept=".vtt,.srt"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) void load(f)
              e.target.value = ''
            }}
          />
          <a href="#/home/os/scenes">장면 메모 추가</a>
        </div>
        <p role="status">{msg}</p>
      </details>
      <h3>검색된 구간 {hits.length.toLocaleString()}개</h3>
      <p>
        직접 보관한 영상은 밀리초 위치로 이동해요 YouTube는 초 단위로 가까운 키프레임부터 재생할 수 있어요
      </p>
      {hits.slice(0, max).map((x, i) => (
        <button
          key={i}
          className="vCue"
          onClick={() =>
            open({
              p: byId.get(x.post)!,
              index: Math.max(
                0,
                byId.get(x.post)!.assets.findIndex((v) => v.kind === 'VIDEO'),
              ),
              start: x.ms / 1000,
            })
          }
        >
          <b>
            {timecode(x.ms / 1000)}.{String(x.ms % 1000).padStart(3, '0')}
          </b>
          <span>
            {x.text}
            <small>{wording(byId.get(x.post)?.title ?? '')}</small>
          </span>
        </button>
      ))}
      {max < hits.length && <button onClick={() => more(max + 60)}>더 보기</button>}
      {pick && <Viewer a={a} pick={0} list={[pick]} close={() => open(undefined)} />}
    </>
  )
}
