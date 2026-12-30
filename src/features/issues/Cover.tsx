import { useState, type CSSProperties } from 'react'
import { useToday } from '../../app/dates'
import { memberIndex } from '../../data/catalog'
import { memberFullName } from '../../i18n/records'
import type { MemberId } from '../../data/model'
import { L } from '../os/common'
import { pad, issueMember, issueWeek, editionUrl, fileFor, albumUrl, diaryUrl } from './model'
import { shots } from './looks'
import Swatch from './Swatch'
import './cover.css'

export function copyFor(id: MemberId) {
  switch (id) {
    case 'S21':
      return [
        'Sunlit Pink',
        L(
          '햇살 아래 핑크빛으로 물든 채원이',
          'ChaeWon in the pink light of sun',
          '日差しに染まるチェウォンのピンク',
        ),
      ]
    case 'S19':
      return [
        'In Bloom',
        L(
          '장미와 무대 사이에 남은 하연이의 금빛',
          'HaYeon in gold, from roses to the stage',
          'バラとステージを彩るハヨンのブロンド',
        ),
      ]
    case 'S20':
      return [
        'Red Light',
        L(
          '계단에 내려앉은 햇빛과 시온이의 붉은 머리',
          'ShiOn in red on sunlit steps',
          '階段の光とシオンの赤い髪',
        ),
      ]
    case 'S12':
      return [
        'A Fine Line',
        L('앞머리 아래로 시선이 닿던 순간', 'A look beneath YeonJi’s fringe', 'ヨンジの前髪の下のまなざし'),
      ]
    default:
      return [
        'In Focus',
        L(
          '한 사람을 따라 다시 보는 활동의 기록',
          'One member’s story through the eras',
          '一人を追う活動の記録',
        ),
      ]
  }
}
export function coverFor(id: MemberId) {
  return shots.find((p) => p.members[0] === id)?.image || fileFor(id)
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
  const [color, tint] = useState(member.color)
  const [title, subtitle] = copyFor(id)
  return (
    <section className="wrap weShelf" data-testid="wav-weekly">
      <a href={editionUrl(id)} className="weFront" style={{ '--we-tint': color } as CSSProperties}>
        <span className="weVisual">
          <Swatch key={id} id={id} src={coverFor(id)} alt={memberFullName(member)} tint={tint} />
        </span>
        <span className="weLabel">
          <small>WAV EDITIONS　/　{pad(week + 1)}</small>
          <b>{title}</b>
          <strong>
            {id}　{memberFullName(member)}
          </strong>
          <span>{subtitle}</span>
          <em>{L('이번 호 읽기', 'Read this issue', '今週号を読む')}</em>
        </span>
        <span className="weStamp" aria-hidden>
          {id}
        </span>
      </a>
      <Links />
    </section>
  )
}
