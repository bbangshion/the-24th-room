import { homeLabel } from '../home/homeLabel'
import { useToday } from '../../app/dates'
import { memberIndex } from '../../data/catalog'
import { memberName } from '../../i18n/records'
import type { MemberId } from '../../data/model'
import { L } from '../os/common'
import { pad, issueMember, issueWeek, editionUrl, albumUrl, diaryUrl } from './model'
import { pressShot, useMasters } from './weeklyArt'
import { Favorite, memberInk, copyFor } from './Favorite'
import Swatch from './Swatch'
import './cover.css'

export function coverFor(id: MemberId, available?: ReadonlySet<string>) {
  return pressShot(id,0,available).src
}
export function Links() {
  return (
    <nav className="weLinks" aria-label={L('나의 아카이브', 'Personal archive', '個人アーカイブ')}>
      <a href="#/home/editions">{L('주간 화보', 'Weekly issue', '週刊画報')}</a>
      <a href={albumUrl()}>{L('소장 앨범', 'Collection', 'コレクション')}</a>
      <a href={diaryUrl}>{L('공연 일기', 'Concert diary', '公演日記')}</a>
    </nav>
  )
}
export default function Cover() {
  const week = issueWeek(useToday()),
    id = issueMember(week),
    member = memberIndex.get(id)!
  const masters = useMasters(id==='S20')
  const [title, subtitle] = copyFor(id)
  return (
    <section className="wrap weShelf" data-testid="wav-weekly">
      <a href={editionUrl(id)} className="weFront" style={memberInk(id)}>
        <span className="weVisual">
          <Swatch key={id} id={id} src={coverFor(id,masters)} alt="" />
        </span>
        <span className="weLabel">
          <small>WAV EDITIONS <span>/</span> {pad(week + 1)}</small>
          <b>{title}</b>
          <strong>
            <Favorite id={id} />
            {homeLabel(memberName(member))}
          </strong>
          <span className="weDeck">{homeLabel(subtitle)}</span>
          <span className="weRead">
            <em>{L('이번 호 읽기', 'Read this issue', '今週号を読む')}</em>
          </span>
        </span>
      </a>
      <Links />
    </section>
  )
}
