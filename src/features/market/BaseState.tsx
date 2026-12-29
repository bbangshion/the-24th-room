import { BufferPanel } from './Buffer'
import type { QueueSnapshot } from './rolling'
import { useEffect, useState } from 'react'
import { asset } from '../../data/DataSyncService'
import { liveRoot, object, supabaseOrigin, validManifest } from '../../data/archiveLive'
import { pulseJson } from '../../data/pulseSources'
import { kstTimestamp } from '../../app/dates'
import { useLocale } from '../../i18n/locale'

const contract = '0xfff1b07ea8439d571c35dd36e942c66e3f63f56c'
async function health(signal: AbortSignal) {
  const opts = { signal, credentials: 'omit', redirect: 'error', cache: 'no-store' } as const
  const m = await pulseJson(await fetch(asset(liveRoot + 'current.json'), opts), 96000)
  if (!validManifest(m) || !supabaseOrigin(m.pulseBase)) return
  const d = await pulseJson(await fetch(m.pulseBase + '/functions/v1/objekt-sync', opts), 8000)
  if (!object(d) || d.chain !== 'base' || typeof d.observedThrough !== 'string') return
  const at = Date.parse(d.observedThrough)
  if (!Number.isFinite(at) || at > Date.now() + 60000) return
  return { at, reason: d.issue, next: typeof d.nextRetry === 'string' ? Date.parse(d.nextRetry) : 0 }
}
type Monitor = { health?: Awaited<ReturnType<typeof health>> }
export function BaseState({
  through,
  failed,
  refresh,
  busy,
  revision, queue, index=0,
}: {
  through?: number
  failed: boolean
  refresh: () => void
  busy: boolean
  revision: number
  queue?: QueueSnapshot
  index?: number
}) {
  const locale = useLocale()
  const msg = (ko: string, en: string, ja: string) => (locale === 'ko' ? ko : locale === 'ja' ? ja : en)
  const [now, tick] = useState(Date.now)
  const [state, set] = useState<Monitor>({})
  const lag = through ? Math.max(0, Math.floor((now - through) / 60000)) : 0
  const slow = failed || lag >= 3
  useEffect(() => {
    const update = () => {
      if (!document.hidden) tick(Date.now())
    }
    update()
    const timer = window.setInterval(update, 15000)
    document.addEventListener('visibilitychange', update)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', update)
    }
  }, [through, revision])
  useEffect(() => {
    if (!slow || !through || queue?.events) {
      set({})
      return
    }
    let current: AbortController | undefined
    const poll = async () => {
      if (document.hidden || navigator.onLine === false) {
        current?.abort()
        current = undefined
        return
      }
      if (current) return
      const req = (current = new AbortController())
      const timer = window.setTimeout(() => req.abort(), 12500)
      const h = await health(req.signal).catch(() => undefined)
      clearTimeout(timer)
      if (current === req) {
        current = undefined
        set({ health: h })
      }
    }
    const timer = window.setInterval(poll, 30000)
    void poll()
    for (const k of ['online', 'offline', 'pageshow']) window.addEventListener(k, poll)
    document.addEventListener('visibilitychange', poll)
    return () => {
      current?.abort()
      current = undefined
      clearInterval(timer)
      for (const k of ['online', 'offline', 'pageshow']) window.removeEventListener(k, poll)
      document.removeEventListener('visibilitychange', poll)
    }
  }, [slow, revision, through, !!queue?.events])
  if(queue&&queue.events>0) return <BufferPanel queue={queue} index={index} now={now} refresh={refresh} busy={busy} failed={failed}/>
  const h = state.health
  return (
    <div className="baseState" data-sync={failed ? "error" : slow ? "delayed" : through ? "checking" : "loading"}>
      <div>
        <span>
          {slow
            ? failed && lag < 3
              ? msg('현재 연결 실패', 'Refresh unavailable', '接続エラー')
              : msg('Base 집계 지연', 'Base delayed', 'Base 集計遅延')
            : through
              ? msg('15초마다 자동 확인', 'Checks every 15 seconds', '15秒ごとに確認')
              : msg('Base 확인 중', 'Checking Base', 'Base 確認中')}
          {slow && !!through && ' · ' + lag + msg('분 전', ' min ago', '分前')}
        </span>
        <button type="button" disabled={busy} onClick={refresh}>
          {busy ? msg('확인 중', 'Checking', '確認中') : msg('다시 확인', 'Refresh', '再確認')}
        </button>
      </div>
      {slow && h && (
        <p>
          {h.at >= (through ?? 0) + 120000
            ? msg('새 수집분 집계 대기', 'Newer observations available', '集計反映待ち')
            : h.reason === 'metadata'
              ? msg('카드 정보 재확인 중', 'Card metadata delayed', 'カード情報の取得遅延')
              : h.reason === 'limit'
                ? msg('요청 한도 도달', 'Request limit reached', 'リクエスト制限')
                : msg('마지막 수집', 'Last observation', '最終取得')}{' '}
          · {kstTimestamp(new Date(h.at).toISOString())}
          {h.next > now && h.next < now + 3600000 && (
            <>
              <br />
              {msg('다음 재시도 가능 시각', 'Retry eligible', '再試行可能')} ·{' '}
              {kstTimestamp(new Date(h.next).toISOString())}
            </>
          )}
        </p>
      )}
      {slow && (
        <p>
          <a
            href={'https://basescan.org/token/' + contract + '#tokentxns'}
            target="_blank"
            rel="noopener noreferrer"
          >
            {msg(
              'Base 공용 계약에서 전송 보기',
              'View transfers on the shared Base contract',
              'Base 共通コントラクトで転送を確認',
            )}
          </a>
        </p>
      )}
    </div>
  )
}
