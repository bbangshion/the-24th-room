import { useEffect, useRef, useState } from 'react'
import { service } from '../os/cloud'
import { update, useHaus, userId } from './store'
import { enqueue, delivery } from './rewards'
import type { Room } from './plan'

export type SignalClaim = { userId: string; date: string; signalId: string; claimedAt: string }
export type SignalHuntDaily = { date: string; signalIds: string[]; hintIds: string[] }
export type GuestbookEntry = {
  roomOwnerId: string
  visitorId: string
  message: string
  createdAt: string
  isReported: boolean
  id: string
  mine?: boolean
  canDelete?: boolean
}
type Session = { date: string; token: string; found: string[]; reward?: string; user: string }
export function daily(day: string): SignalHuntDaily {
  const n = Date.parse(day) / 86400000
  const signalIds = ['news', n % 2 ? 'screen' : 'stick', ['albums', 'desk', 'tickets'][n % 3]]
  return {
    date: day,
    signalIds,
    hintIds: [
      '로비 · 오늘의 공지',
      n % 2 ? '거실 · TV 옆' : '거실 · 응원봉',
      '내 방 · ' + ['앨범', '컴퓨터', '티켓'][n % 3],
    ],
  }
}
const area: Room[] = ['lobby', 'lounge', 'mine']
export function useHunt(day: string) {
  const d = useHaus(),
    [session, set] = useState<Session>(),
    [msg, notice] = useState(''),
    [busy, wait] = useState(true)
  const [retry, reload] = useState(0)
  const task = daily(day),
    ref = useRef(0)
  function accept(data: Session) {
    if (data.date !== day) throw Error('day')
    set(data)
    if (data.reward && data.found.length === 3) {
      const id = 'signal-' + data.reward
      update((d) => ({ deliveries: enqueue(d, [delivery('badge', id), delivery('skin', 'aurora-' + data.user)]) }))
    }
  }
  useEffect(() => {
    const rev = ++ref.current
    set(undefined)
    wait(true)
    notice('')
    async function init() {
      if (!service) return
      const auth = await service.auth.getSession()
      if (!auth.data.session) return
      const { data, error } = await service.rpc('haus_hunt')
      if (rev !== ref.current) return
      if (error) throw error
      accept(data)
    }
    void init()
      .catch(() => {
        if (rev === ref.current) notice('서버 검증을 연결할 수 없어요. 기기 연습 모드입니다.')
      })
      .finally(() => {
        if (rev === ref.current) wait(false)
      })
    const listener = service?.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT') reload((x) => x + 1)
    })
    return () => {
      ref.current++
      listener?.data.subscription.unsubscribe()
    }
  }, [day, retry])
  const found = session?.found ?? d.claims.filter((x) => x.date === day).map((x) => x.signalId)
  const progress = task.signalIds.filter((x) => found.includes(x)).length
  async function claim(room: Room) {
    const i = area.indexOf(room),
      id = task.signalIds[i]
    if (!id || found.includes(id) || busy) return
    wait(true)
    notice('')
    try {
      if (session && service) {
        const { data, error } = await service.rpc('haus_hunt', { p_spot: id, p_token: session.token })
        if (error) throw error
        accept(data)
      } else {
        // TODO for standalone sites: provision the signed-in RPC before granting server rewards.
        // This branch only records a practice collectible, never an authenticated entitlement.
        update((d) => {
          const claims = [
            ...d.claims.filter((x) => x.date === day && x.signalId !== id),
            { userId, date: day, signalId: id, claimedAt: new Date().toISOString() },
          ]
          return {
            claims,
            deliveries:
              claims.length === 3
                ? enqueue(d, [delivery('badge', 'practice-' + day), delivery('skin', 'practice-aurora')])
                : d.deliveries,
          }
        })
      }
      notice(progress === 2 ? '✦ 세 개 모두 발견! 내 방에 택배가 도착했어요.' : '✦ 시그널 발견!')
    } catch {
      notice('저장하지 못했어요. 진행도 새로고침 후 다시 시도하세요.')
    } finally {
      wait(false)
    }
  }
  return { task, progress, found, msg, busy, claim, verified: !!session, reload: () => reload((x) => x + 1) }
}
export function Hunt({ hunt, go }: { hunt: ReturnType<typeof useHunt>; go: (room: Room) => void }) {
  return (
    <>
      <h2>Signal Hunt · {hunt.progress}/3</h2>
      <small>
        {hunt.verified ? '로그인 · 서버 검증' : '기기 연습 · 로컬 장식만 지급'}　/　{hunt.task.date} KST
      </small>
      {hunt.task.hintIds.map((h, i) => (
        <p key={h}>
          <button onClick={() => go(area[i])}>
            {hunt.found.includes(hunt.task.signalIds[i]) ? '✓' : '◇'} {h}
          </button>
        </p>
      ))}
      <p role="status">{hunt.msg}</p>
      <button onClick={hunt.reload}>진행도 새로고침</button>
    </>
  )
}
export function Token({ room, hunt, done }: { room: Room; hunt: ReturnType<typeof useHunt>; done: () => void }) {
  const i = area.indexOf(room)
  if (i < 0 || hunt.found.includes(hunt.task.signalIds[i])) return null
  return (
    <button
      className="hsToken"
      style={{
        left:
          [
            58,
            hunt.task.signalIds[i] === 'screen' ? 49 : 81,
            ({ desk: 14, tickets: 86, albums: 76 } as Record<string, number>)[hunt.task.signalIds[i]],
          ][i] + '%',
        top: 46 + ((Math.floor(Date.parse(hunt.task.date) / 86400000) + i * 5) % 18) + '%',
      }}
      aria-label="시그널 발견"
      disabled={hunt.busy}
      onClick={() => {
        void hunt.claim(room).then(done)
      }}
    >
      ✧
    </button>
  )
}
type Action = 'write' | 'report' | 'delete' | 'list'
export function Book({ owner }: { owner: string | null }) {
  const { notes } = useHaus(),
    [uid, login] = useState(''),
    [remote, set] = useState<GuestbookEntry[]>([])
  const [msg, tell] = useState(''),
    [draft, edit] = useState(''),
    [loading, wait] = useState(true)
  const validOwner = owner && /^[a-f0-9-]{36}$/i.test(owner) ? owner : ''
  const target = validOwner || uid
  async function request(action: Action, id?: string) {
    const value = draft.trim()
    if (action === 'write' && (!value || value.length > 120)) return
    wait(true)
    tell('')
    try {
      if (uid && service) {
        const { data, error } = await service.rpc('haus_book', {
          p_action: action,
          p_owner: target,
          p_text: value,
          p_id: id ?? null,
        })
        if (error) throw error
        set(data)
      } else {
        if (validOwner) throw Error('login')
        if (action === 'write' && Date.now() - Number(localStorage.getItem('haus.lastNote')) < 30000)
          throw Error('rate limit')
        if (action === 'write') localStorage.setItem('haus.lastNote', String(Date.now()))
        update((d) => ({
          notes:
            action === 'write'
              ? [
                  {
                    id: crypto.randomUUID(),
                    roomOwnerId: userId,
                    visitorId: userId,
                    message: value,
                    createdAt: new Date().toISOString(),
                    isReported: false,
                    canDelete: true,
                    mine: true,
                  },
                  ...d.notes,
                ].slice(0, 40)
              : action === 'delete'
                ? d.notes.filter((n) => n.id !== id)
                : d.notes.map((n) => (n.id === id ? { ...n, isReported: true } : n)),
        }))
      }
      if (action === 'write') edit('')
    } catch (e) {
      tell(
        String((e as Error).message).includes('rate limit')
          ? '30초 간격, 시간당 20개까지 작성할 수 있어요.'
          : '로그인과 HAUS 방명록 서버 설정을 확인하세요.',
      )
    } finally {
      wait(false)
    }
  }
  useEffect(() => {
    if (service)
      void service.auth
        .getSession()
        .then((res) => {
          login(res.data.session?.user.id || '')
          wait(false)
        })
        .catch(() => wait(false))
    else wait(false)
  }, [])
  useEffect(() => {
    if (uid) void request('list')
  }, [uid, target])
  const url = location.origin + location.pathname + '#/home/haus/lobby?panel=book&owner=' + uid
  return (
    <>
      <h2>{validOwner && target !== uid ? '방문한 방' : '내 방'} · 방명록</h2>
      <small>
        {uid
          ? '로그인 사용자에게 공개됩니다. 개인 정보는 남기지 마세요.'
          : validOwner
            ? '다른 방에는 로그인 후 작성할 수 있어요.'
            : '이 기기에만 저장됩니다. 로그인과 서버 연결 후 다른 방을 방문할 수 있어요.'}
      </small>
      {uid && (
        <div className="hsRow">
          <button
            onClick={() =>
              navigator.clipboard
                ?.writeText(url)
                .then(() => tell('방명록 주소를 복사했어요.'))
                .catch(() => tell(url))
            }
          >
            내 방명록 주소 복사
          </button>
          <button onClick={() => request('list')}>새로고침</button>
        </div>
      )}
      {(!validOwner || uid) && (
        <form
          className="hsRow"
          onSubmit={(e) => {
            e.preventDefault()
            void request('write')
          }}
        >
          <input
            value={draft}
            placeholder="한 줄 남기기"
            maxLength={120}
            required
            onChange={(e) => edit(e.target.value)}
          />
          <button disabled={loading}>등록</button>
        </form>
      )}
      <p role="status">{msg}</p>
      {(uid ? remote : validOwner ? [] : notes)
        .filter((x) => !x.isReported)
        .map((n) => (
          <article className="hsNote" key={n.id}>
            <small>
              {n.mine ? '나' : '방문자'} · {n.createdAt.slice(0, 10)}
            </small>
            <p>{n.message}</p>
            {!n.mine && <button onClick={() => request('report', n.id)}>신고</button>}{' '}
            {n.canDelete && <button onClick={() => request('delete', n.id)}>삭제</button>}
          </article>
        ))}
    </>
  )
}
