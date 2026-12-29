import { useLocale } from '../../i18n/locale'
import { kstTimestamp } from '../../app/dates'
import type { QueueSnapshot } from './rolling'

export function BufferPanel({ queue:q, index, now, refresh, busy, failed }: {
  queue:QueueSnapshot; index:number; now:number; refresh:()=>void; busy:boolean; failed:boolean
}) {
  const locale=useLocale()
  const label=(ko:string,en:string,ja:string)=>locale==='ko'?ko:locale==='ja'?ja:en
  const format=new Intl.NumberFormat(locale)
  const n=(x:number)=>format.format(x)
  const edge=Math.floor(q.through/60000)*60000
  const r=q.ranges[index]
  const stale=failed||now-q.through>=180000||now-q.asOf>=180000
  const count=q.events-q.pending
  const stamp=(ms:number)=>kstTimestamp(new Date(ms).toISOString())
  const ahead=edge>q.at
  const show=!!r&&ahead&&(!r.pending||r.sent+r.spun+r.minted>0)
  return <div className="b6" data-testid="base6" data-late={stale}>
    <header><div>
      <strong>{stale?label('최근 Base 수집','Last Base capture','直近のBase取得'):label('Base 거래 수집','Base transfers','Base 取引の取得')}</strong>
      <time dateTime={new Date(q.through).toISOString()}>{stamp(q.through)}</time>
    </div>
    <button type="button" disabled={busy} onClick={refresh}>
      {busy?label('확인 중','Checking','確認中'):label('다시 확인','Refresh','再確認')}
    </button></header>
    {failed&&<p>{label('연결이 지연돼 마지막 기록을 표시해요.','Showing the last available reading.','前回の取得結果を表示しています。')}</p>}
    {q.events>0&&<>
      <div className="b6-row">
        <span>{label('공용 계약에서 분류한 거래','Shared transfers classified','共通契約の分類済み取引')}</span>
        <b>{n(count)} / {n(q.events)}</b>
      </div>
      <progress value={count} max={q.events} aria-label={label('분류 진행률','Classification progress','分類の進捗')}/>
      <div className="b6-row">
        <span>{label('tripleS 확인','Verified tripleS','tripleS 確認済み')} <b>{n(q.known)}</b></span>
        <span>{label('확인 대기','Pending','未分類')} <b>{n(q.pending)}</b></span>
      </div>
      {q.cards==='access'&&q.pending>0&&<p>{label('카드 정보 요청이 거절돼 잠시 쉬고 있어요.','Card access was denied. Requests are paused.','カード情報の取得が拒否され、一時停止中です。')}</p>}
      {q.cards==='limit'&&q.pending>0&&<p>{label('카드 조회 한도에 도달해 재시도를 기다려요.','Waiting for the card request limit to reset.','カード取得の再試行を待っています。')}</p>}
      {r&&show&&<section>
        <div className="b6-row"><strong>{label('최근 확인분','Verified so far','確認分の速報')}</strong><span>{stamp(edge)}</span></div>
        <div className="b6-stat">{[[label('민팅','Minted','発行'),r.minted],[label('스핀 투입','Spin','スピン'),r.spun],[label('전송','Sent','転送'),r.sent]].map(([k,v])=>
          <div key={k}><span>{k}</span><b>{n(Number(v))}</b></div>)}</div>
        <p>{label('선택한 기간의 집계예요. 미분류 거래는 제외했어요.','Selected period, excluding unclassified transfers.','選択期間の集計です。未分類分を除きます。')}</p>
      </section>}
      {!show&&q.pending>0&&<p>{label('카드 정보가 확인되면 원래 거래 시각에 반영해요.','Verified cards appear at the original transaction time.','確認後、元の取引時刻に反映します。')}</p>}
    </>}
    <footer>{label('확정 집계','Finalized through','確定集計')} <time>{stamp(Math.floor(q.at/60000)*60000)}</time></footer>
  </div>
}
