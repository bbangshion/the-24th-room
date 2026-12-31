import {Source183} from '../../components/Sources183'
import { wording } from '../../i18n/wording.js'
import { useState, useMemo } from 'react'
import { members, dimensions, thumbOf, memberIndex, namesOf } from '../../data/catalog'
import { useGravityFeed } from '../../data/CompetitionFeeds'
import { useFeed } from '../../data/DataSyncService'
import { useWav } from '../../app/wavState'
import { useToday } from '../../app/dates'
import { printUrl, recordCover, records, artist, memberAlbums } from './collection'
import { SeasonRack } from './SeasonFoil'
import { commit, useHaus } from './store'
import type { MemberId } from '../../data/model'
import type { Tune } from './Room'
import type { Wing } from './museum'
type Open = (id: string) => void
type Props = { open: Open; wing: Wing; play: (t: Tune) => void }

function Source({ url,label }: { url?:string;label:string }) {
  return <Source183 group="HAUS" url={url} label={wording(label)}/>
}

function MemberSelect({ value, set }: { value: string; set: (s: MemberId | '') => void }) {
  return (
    <select value={value} aria-label="멤버로 좁히기" onChange={(e) => set(e.target.value as MemberId | '')}>
      <option value="">모든 멤버</option>
      {members.map((m) => (
        <option key={m.id} value={m.id}>
          {m.id} {m.ko}
        </option>
      ))}
    </select>
  )
}
function TextFilter({ value, set }: { value: string; set: (v: string) => void }) {
  return (
    <input
      aria-label="관내 검색"
      type="search"
      value={value}
      onChange={(e) => set(e.target.value)}
      placeholder="제목이나 연도 검색"
    />
  )
}
const match = (q: string, ...parts: (string | undefined)[]) =>
  parts.join(' ').toLowerCase().includes(q.toLowerCase().trim())
function Gravity() {
  const feed = useGravityFeed()
  const [q, query] = useState(''),
    [n, more] = useState(15)
  const list = feed.value?.items.filter((r) => match(q, r.title, r.result, r.topic, r.start))
  if (!list)
    return feed.status === 'unavailable' ? (
      <button onClick={feed.retry}>투표 기록 다시 읽기</button>
    ) : (
      <p>투표 기록을 불러오고 있어요</p>
    )
  return (
    <>
      <div className="hmTools">
        <TextFilter value={q} set={query} />
        <span>{list.length}건</span>
      </div>
      {list.slice(0, n).map((r) => (
        <details key={r.id}>
          <summary>
            <small>
              {r.start.slice(0, 10)}　 /　{r.category.toUpperCase()}
            </small>
            {wording(r.title)}
          </summary>
          <p>{r.topic}</p>
          {r.result && <h3>{r.result}</h3>}
          {r.polls.map((p) => (
            <div key={p.id}>
              {r.polls.length > 1 && <p>{wording(p.title)}</p>}
              <small>
                {p.totalComo == null ? '총 투표량 미공개' : p.totalComo.toLocaleString() + ' COMO'}
              </small>
              {p.choices.map((c, i) => (
                <div className="hmVote" key={i}>
                  <span>
                    {c.selected ? '✓ ' : ''}
                    {wording(c.title)}
                  </span>
                  <b>{c.como == null ? '—' : c.como.toLocaleString()}</b>
                  {!!p.totalComo && c.como != null && (
                    <progress max={p.totalComo} value={c.como} aria-label={wording(c.title)} />
                  )}
                </div>
              ))}
            </div>
          ))}
          <Source url={r.source} label={r.title} />
        </details>
      ))}
      {n < list.length && <button onClick={() => more(n + 15)}>투표 더 보기</button>}
    </>
  )
}
function Cinema({ wing, play }: Props) {
  const { items } = useFeed('videos').value
  const [who, choose] = useState<MemberId | ''>(''),
    [q, query] = useState(''),
    [limit, more] = useState(12)
  const list = useMemo(
    () =>
      items.filter(
        (v) =>
          v.kind === wing.id &&
          (wing.id !== 'signal' || v.official) &&
          !v.unavailable &&
          /^[a-zA-Z0-9_-]{11}$/.test(v.id) &&
          (!who || v.members.includes(who) || v.tagged?.includes(who)) &&
          match(q, v.title, v.date, v.channel),
      ),
    [who, items, wing, q],
  )
  return (
    <>
      <div className="hmTools">
        <MemberSelect value={who} set={choose} />
        <TextFilter value={q} set={query} />
      </div>
      <small>{wing.id === 'signal' ? 'HAUS Cinema' : 'STAGE'} {list.length.toLocaleString()}편</small>
      {!list.length && <p>찾는 영상이 없다면 멤버나 검색어를 바꿔보세요</p>}
      {list.slice(0, limit).map((v) => (
        <button className="hmRow hmFilm" key={v.id} onClick={() => play({ ch: 3, video: v.id })}>
          <img alt="" loading="lazy" src={thumbOf(v.id)} onError={(e) => (e.currentTarget.hidden = true)} />
          <span>
            <small>{v.date}　 /　 {wing.id === 'signal' ? '시네마에서 보기' : '무대 자료 보기'}</small>
            {wording(v.title)}
          </span>
        </button>
      ))}
      {list.length > limit && <button onClick={() => more((n) => n + 12)}>영상 더 보기</button>}
    </>
  )
}
function History({ wing }: Props) {
  const { events } = useFeed('latest').value
  const today = useToday()
  const [q, query] = useState('')
  const tour = wing.id === 'world-tour'
  const list = events
    .filter(
      (e) =>
        (tour ? e.type === 'tour' : ['award', 'milestone'].includes(e.type) && e.date <= today) &&
        !['cancelled', 'postponed'].includes(e.status) &&
        match(q, e.date, e.title, e.detail),
    )
    .sort((a, b) => b.date.localeCompare(a.date))
  return (
    <>
      <div className="hmTools">
        <TextFilter value={q} set={query} />
        <span>{list.length}건</span>
      </div>
      {!list.length && <p>일치하는 기록이 없어요</p>}
      {list.map((e) => (
        <details key={e.id}>
          <summary>
            <small>
              {e.date}　 /　{e.date > today ? '예정' : tour ? '공연' : e.type === 'award' ? '시상식' : '기록'}
            </small>
            {wording(e.title)}
          </summary>
          {e.detail && <p>{e.detail}</p>}
          <p>{namesOf(e.members)}</p>
          <Source url={e.source} label={e.title} />
        </details>
      ))}
    </>
  )
}
function Releases({ wing, open }: Props) {
  const [who, choose] = useState<MemberId | ''>(''),
    [q, query] = useState('')
  const albums = who ? memberAlbums(who) : records
  const groups = dimensions.filter(
    (d) => (!who || d.members.includes(who)) && match(q, d.title, d.date, d.highlight),
  )
  const list = albums.filter((r) => match(q, r.title, artist(r), r.date, ...r.tracks.map((t) => t.title)))
  const unit = wing.id === 'dimension'
  return (
    <>
      <div className="hmTools">
        <MemberSelect value={who} set={choose} />
        <TextFilter value={q} set={query} />
      </div>
      <small>
        {unit ? 'DIMENSION　 /　 ' + groups.length + '개 조합' : 'RELEASES　 /　 ' + list.length + '개 음반'}
      </small>
      {unit
        ? groups.map((d) => (
            <details key={d.id}>
              <summary>
                <small>
                  {d.date}　 /　 {d.members.length}명
                </small>
                {wording(d.title)}
              </summary>
              {d.highlight && <p>{d.highlight}</p>}
              <div className="hmLinks">
                {d.members.map((mid) => (
                  <button key={mid} onClick={() => open('face-' + mid)}>
                    {memberIndex.get(mid)?.ko || mid}
                  </button>
                ))}
              </div>
              {records
                .filter((r) => r.dimension === d.id)
                .map((r) => (
                  <button className="hmRow" key={r.id} onClick={() => open('album-' + r.id)}>
                    <img src={recordCover(r.id)} alt="" />
                    {wording(r.title)}
                  </button>
                ))}
              <Source url={d.source} label={d.title} />
            </details>
          ))
        : list.map((r) => (
            <button className="hmRow" key={r.id} onClick={() => open('album-' + r.id)}>
              <img loading="lazy" alt="" src={recordCover(r.id)} />
              <span>
                <small>
                  {r.date}　 /　{r.tracks.length}곡
                </small>
                {wording(r.title)}
                <em>{artist(r)}</em>
              </span>
            </button>
          ))}
    </>
  )
}

function People({ wing, open, play }: Props) {
  const origin = wing.id === 'origin'
  const { museumPrints } = useHaus(),
    { favorites } = useWav()
  const [draft, change] = useState(
    (museumPrints ?? favorites).filter((id) => memberIndex.has(id)).slice(0, 4),
  )
  const [result, notify] = useState('')
  if (origin)
    return (
      <>
        {members.map((m) => (
          <details key={m.id}>
            <summary className="hmProfile">
              <img src={printUrl(m.id)} alt="" loading="lazy" />
              <span>
                <small>
                  {m.id}　 /　{m.reveal}
                </small>
                {m.ko}　{m.en}
              </span>
            </summary>
            <p>{m.room.essay[0]}</p>
            <div className="hmLinks">
              <button onClick={() => open(m.id)}>{m.ko}의 방</button>
              {m.revealVideo && (
                <button onClick={() => play({ ch: 3, video: m.revealVideo })}>첫 공개 영상</button>
              )}
              <Source url={m.revealSource} label={m.ko} />
            </div>
          </details>
        ))}
      </>
    )
  return (
    <>
      <p>
        왼쪽 벽에 걸 사진을 순서대로 골라주세요 첫 사진은 가운데에도 걸려요 MY WAV의 최애 설정은 그대로예요
      </p>
      <div className="hmLinks">
        <button
          className="hot"
          disabled={!draft.length}
          onClick={() =>
            notify(
              commit(() => ({ museumPrints: draft }))
                ? '사진을 걸었어요 창을 닫고 둘러보세요'
                : '기기에 저장하지 못했어요',
            )
          }
        >
          벽에 걸기 {draft.length}/4
        </button>
        <button
          onClick={() => {
            change([])
            notify('')
          }}
        >
          다시 고르기
        </button>
        <button
          onClick={() => {
            if (commit(() => ({ museumPrints: undefined }))) {
              change(favorites.slice(0, 4))
              notify('MY WAV 기준으로 돌아왔어요')
            } else notify('저장하지 못했어요')
          }}
        >
          최애로 복원
        </button>
      </div>
      <p role="status">{result}</p>
      <div className="hmPeople">
        {members.map((m) => (
          <button
            key={m.id}
            aria-pressed={draft.includes(m.id)}
            disabled={draft.length >= 4 && !draft.includes(m.id)}
            onClick={() => {
              notify('')
              change((d) => (d.includes(m.id) ? d.filter((i) => i !== m.id) : [...d, m.id]))
            }}
          >
            <img alt="" loading="lazy" src={printUrl(m.id)} />
            <small>{draft.includes(m.id) ? '✓ ' + (draft.indexOf(m.id) + 1) : m.id}</small>
            {m.ko}
          </button>
        ))}
      </div>
    </>
  )
}
export function MuseumNotes(props: Props) {
  switch (props.wing.id) {
    case 'gravity':
      return <Gravity />
    case 'objekt':
      return <SeasonRack open={props.open} />
    case 'dimension':
    case 'discography':
      return <Releases {...props} />
    case 'world-tour':
    case 'achievement':
      return <History {...props} />
    case 'stage':
    case 'signal':
      return <Cinema {...props} />
    case 'origin':
    case 'wav':
      return <People {...props} />
  }
}
