import { wording } from '../../i18n/wording.js'
import { useMemo, useState } from 'react'
import { members } from '../../data/catalog'
import { toggleFavorite, adjustQuantity, quantity } from '../../app/wavState'
import { kstDay, useToday } from '../../app/dates'
import { portrait } from '../os/common'
import { cloud, type Activity, type Remote } from './activity'
import { base, clean, type Audit, type Post, type Card } from './library'
import { Cover } from './Player'
import { Member, Options } from './Feed'
const format = (n: number) => n.toLocaleString('ko-KR')
function Profile({ a }: { a: Activity }) {
  const [text, set] = useState(''),
    [busy, wait] = useState(false)
  if (!base) return null
  async function fetchMe(send: boolean) {
    wait(true)
    try {
      const { uid, data } = await cloud('')
      if (send) {
        if (
          !confirm(
            '이 기기의 WAV+ 활동 기록과 현재 소장 수량을 로그인한 계정에 추가할까요? 여러 명이 쓰는 기기라면 취소해 주세요',
          )
        )
          return
        for (let i = 0; i < a.logs.length; i += 150)
          await cloud('/events', 'POST', a.logs.slice(i, i + 150), uid)
        const amounts: Record<string, number> = {}
        for (const entry of a.wav.changes || []) amounts[entry.id] = quantity(a.wav, entry.id)
        for (const key of Object.keys(a.wav.owned)) amounts[key] = quantity(a.wav, key)
        await cloud('/holdings', 'POST', amounts, uid)
      }
      a.show(send ? (await cloud('', 'GET', undefined, uid)).data : data)
      set(send ? '계정에 반영했어요' : '계정 기록을 불러왔어요')
    } catch (e) {
      set(String(e))
    } finally {
      wait(false)
    }
  }
  return (
    <details>
      <summary>계정 기록 연결</summary>
      <p>
        MY WAV 로그인 후 사용할 수 있어요 불러오기는 기기 원본을 유지해요 보내면 이 기기의 시청 보관 최애
        변경 이력, 화면에 머문 시간, 보유 수량과 최근 수량 변경을 서버에 반영해요 같은 활동은 한 번만
        집계해요
      </p>
      <div className="vRow">
        <button disabled={busy} onClick={() => void fetchMe(false)}>
          불러오기
        </button>
        <button disabled={busy} onClick={() => void fetchMe(true)}>
          이 기기 기록 보내기
        </button>
        {a.remote && (
          <button
            onClick={() => {
              a.show(undefined)
              set('')
            }}
          >
            기기 기록만 보기
          </button>
        )}
      </div>
      <p role="status">{busy ? '처리 중…' : text}</p>
    </details>
  )
}
type Stat = Remote['replay'][number]
function Metrics({ pairs }: { pairs: [string, string | number][] }) {
  return (
    <dl className="vMetrics">
      {pairs.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{typeof v === 'string' ? v : format(v)}</dd>
        </div>
      ))}
    </dl>
  )
}
export function Replay({ a }: { a: Activity }) {
  const now = useToday(),
    [month, change] = useState(now.slice(0, 7)),
    [year, annual] = useState(false)
  const periods = useMemo(() => {
    if (a.remote) return a.remote.replay
    const map = new Map<string, Stat>()
    for (const l of a.logs) {
      const month = kstDay(new Date(l.occurred_at)).slice(0, 7)
      const v = map.get(month) || { month, watches: 0, bookmarks: 0, favorites: 0, dwell: 0 }
      if (l.action === 'dwell') v.dwell += l.duration_ms
      if (l.action === 'watch') v.watches++
      if (l.action === 'save') v.bookmarks++
      if (l.action === 'favorite') v.favorites++
      map.set(month, v)
    }
    return [...map.values()]
  }, [a.logs, a.remote])
  const prefix = year ? month.slice(0, 4) : month
  const rows = periods.filter((x) => x.month.startsWith(prefix))
  const series = Array.from({ length: 12 }, (_, i) => {
    const key = month.slice(0, 4) + '-' + String(i + 1).padStart(2, '0')
    return { key, n: periods.find((x) => x.month === key)?.watches || 0 }
  })
  const peak = Math.max(1, ...series.map((x) => x.n))
  const total = (field: Exclude<keyof Stat, 'month'>) => rows.reduce((n, v) => n + v[field], 0)
  const t = Math.round(total('dwell') / 1000)
  return (
    <>
      <Profile a={a} />
      <div className="vFilters">
        <label>
          결산 월
          <input
            type="month"
            value={month}
            max={now.slice(0, 7)}
            onChange={(e) => {
              if (/^\d{4}-\d\d$/.test(e.target.value)) change(e.target.value)
            }}
          />
        </label>
        <button aria-pressed={!year} onClick={() => annual(false)}>
          월간
        </button>
        <button aria-pressed={year} onClick={() => annual(true)}>
          연간
        </button>
      </div>
      <h3>
        {prefix} {a.remote ? '계정에 반영된 기록' : '이 기기의 기록'}
      </h3>
      <Metrics
        pairs={[
          ['시청 체크', total('watches')],
          ['보관', total('bookmarks')],
          ['최애 추가', total('favorites')],
          [
            '머문 시간',
            Math.floor(t / 3600) + '시간 ' + Math.floor((t % 3600) / 60) + '분 ' + (t % 60) + '초',
          ],
        ]}
      />
      <p>
        한국 시각을 기준으로 추가한 횟수를 세요 머문 시간은 WAV+ 뷰어나 플레이어가 열린 탭이 화면에 보였던
        시간이에요 이전 버전에서 측정하지 않은 시간은 포함하지 않았어요
      </p>
      <h3>{month.slice(0, 4)} 월별 시청 체크</h3>
      <div className="vChart">
        {series.map(({ key, n }, i) => (
          <button
            key={key}
            aria-pressed={key === month && !year}
            onClick={() => {
              annual(false)
              change(key)
            }}
          >
            <strong>{format(n)}</strong>
            <i style={{ height: (n / peak) * 72 + 'px' }} />
            {i + 1}월
          </button>
        ))}
      </div>
      <h3>지금 이 기기에 남은 기록</h3>
      <Metrics
        pairs={[
          ['본 영상', Object.keys(a.wav.watched).length],
          ['보관한 영상', Object.keys(a.wav.saved).length],
          ['사진', a.photoCount],
          ['Objekt 종류', Object.keys(a.wav.owned).length],
        ]}
      />
      <h3>내가 좋아하는 멤버</h3>
      <div className="vPeople">
        {members.map((m) => (
          <button
            key={m.id}
            onClick={() => toggleFavorite(m.id)}
            aria-pressed={a.wav.favorites.includes(m.id)}
          >
            <img alt={m.id} src={portrait(m.id)} />
            {m.ko}
          </button>
        ))}
      </div>
    </>
  )
}
export function Complete({ a, cards }: { a: Activity; cards: Card[] }) {
  const [member, set] = useState(''),
    [season, choose] = useState(''),
    [q, search] = useState(''),
    [max, more] = useState(36),
    [all, list] = useState(false)
  const seasons = useMemo(() => [...new Set(cards.map((x) => x.season))].sort(), [cards])
  const relevant = cards.filter(
    (x) => (!season || season === x.season) && (!member || x.members.some((m) => m === member)),
  )
  function owned(id: string) {
    return a.remote ? a.remote.holdings[id] || 0 : quantity(a.wav, id)
  }
  const got = relevant.filter((x) => owned(x.id) > 0)
  const rows = relevant.filter(
    (x) =>
      (all || !owned(x.id)) &&
      (x.title + ' ' + x.serial + ' ' + x.id).toLowerCase().includes(q.toLowerCase().trim()),
  )
  const ratio = relevant.length ? (100 * got.length) / relevant.length : 0
  return (
    <>
      <Profile a={a} />
      <div className="vFilters">
        <Options
          label="시즌"
          value={season}
          set={(s) => {
            more(36)
            choose(s)
          }}
          items={seasons}
        />
        <Member
          id={member}
          set={(s) => {
            more(36)
            set(s)
          }}
        />
        <label>
          번호 이름
          <input
            type="search"
            value={q}
            onChange={(e) => {
              more(36)
              search(e.target.value)
            }}
          />
        </label>
        <button
          aria-pressed={!all}
          onClick={() => {
            list(!all)
            more(36)
          }}
        >
          미소장만
        </button>
      </div>
      <Metrics
        pairs={[
          ['전체', relevant.length],
          ['소장', got.length],
          ['미소장', relevant.length - got.length],
          ['소장률', relevant.length ? ratio.toFixed(1) + '%' : '—'],
        ]}
      />
      <progress aria-label="소장률" max="100" value={ratio} />
      <p>
        {a.remote
          ? '불러온 계정 수량이에요 기록을 편집하려면 기기 기록만 보기를 선택해 주세요'
          : '같은 카드가 여러 장이어도 한 종류로 계산해요 수량은 기존 MY WAV 바인더와 함께 바뀌어요'}{' '}
        번호 검색은 아래 목록에만 적용해요
      </p>
      <h3>
        {all ? '전체' : '아직 없는 카드'} {format(rows.length)}
      </h3>
      <div className="vCards">
        {rows.slice(0, max).map((c) => (
          <div key={c.id}>
            <Cover src={clean(c.image)} alt={wording(c.title)} />
            <small>{c.season}</small>
            <b>{c.title.includes(c.serial) ? c.title : c.title + ' ' + c.serial}</b>
            <div className="vRow">
              {!a.remote && (
                <button
                  aria-label={c.id + ' 빼기'}
                  disabled={!owned(c.id)}
                  onClick={() => adjustQuantity(c.id, -1)}
                >
                  −
                </button>
              )}
              {owned(c.id)}
              {!a.remote && (
                <button
                  aria-label={c.id + ' 추가'}
                  disabled={owned(c.id) >= 999}
                  onClick={() => adjustQuantity(c.id, 1)}
                >
                  +
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
      {max < rows.length && <button onClick={() => more(max + 36)}>36장 더 보기</button>}
    </>
  )
}
export function Health({ report, posts, reload }: { report?: Audit; posts: Post[]; reload: () => void }) {
  const counts = useMemo(
    () =>
      report?.counts ||
      ['instagram', 'photo', 'youtube'].map((platform) => {
        const p = posts.filter((x) => x.platform === platform)
        return {
          platform,
          posts: p.length,
          items: p.reduce((n, x) => n + x.assets.length, 0),
          incomplete: p.filter((x) => x.expected === null || x.expected !== x.assets.length).length,
          backed: 0,
          undated: p.filter((x) => !x.day).length,
          untagged: p.filter((x) => !x.members.length).length,
        }
      }),
    [report, posts],
  )
  return (
    <>
      <p>
        {report
          ? 'DB 기준이에요 보관 수는 백업이 완료된 개별 파일 수예요 스캔이 끝나도 파일 검사와 검토가 남을 수 있어요'
          : '현재 배포된 목록만 대조했어요 원격 파일과 스토리지 상태는 워커 연결 후 표시해요'}
      </p>
      <button onClick={reload}>다시 조회</button>
      {counts.map((x) => (
        <section key={x.platform}>
          <h3>{x.platform}</h3>
          <Metrics
            pairs={[
              ['게시물', x.posts],
              ['개별 항목', x.items],
              ['구성 확인 필요', x.incomplete],
              ['보관 완료', report ? x.backed : '미연결'],
              ['출연진 미확인', x.untagged],
              ['날짜 미확인', x.undated],
            ]}
          />
        </section>
      ))}
      {report && (
        <>
          <h3>수집 진행</h3>
          {report.sources.length ? (
            report.sources.map((s, i) => (
              <p key={i}>
                {s.platform} {s.pages}페이지 {s.scanned}건 {s.done ? '마지막 페이지 도달' : '진행 중'} {' '}
                {new Date(s.updated_at).toLocaleString()}
              </p>
            ))
          ) : (
            <p>아직 API 수집을 시작하지 않았어요</p>
          )}
          <h3>작업 큐</h3>
          {report.jobs.map((x) => (
            <p key={x.task + x.state}>
              {x.task} {x.state} {format(x.n)}
            </p>
          ))}
          <h3>확인할 항목</h3>
          {report.issues.map((x) => (
            <p key={x.code}>
              {x.code} {format(x.n)}
            </p>
          ))}
        </>
      )}
      <p>
        구성 확인 필요는 하위 항목 수가 확인되지 않았거나 일치하지 않는 게시물 수예요 같은 이미지가 반복돼도
        자동으로 삭제하지 않아요
      </p>
    </>
  )
}
