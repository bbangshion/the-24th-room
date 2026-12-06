import { nameFor, recordText } from '../i18n/records'
import { t } from '../i18n/locale'
import { href } from '../app/routes'
import { dimensionIndex } from '../data/catalog'
import type { GravityTarget } from '../data/competitions'
import type { MemberId } from '../data/model'
import { Empty, TextLink } from './ui'

export function MemberLinks({ members }: { members:MemberId[] }) {
  return <span className="competition-members">{members.map(id => <a className="small-link" key={id} href={href('members',id)}>{id} {nameFor(id)}</a>)}</span>
}

function targetHref(target: GravityTarget, gravityId: string) {
  if (target.type === 'dimension') return href('archive','dimensions',{dimension:target.id,gravity:gravityId})
  if (target.type === 'release') return href('archive','discography',{release:target.id,gravity:gravityId},target.track)
  if (target.type === 'badge-war') return href('media','badge-war',{season:target.id})
  return href('media','all',{video:target.id,gravity:gravityId})
}
export function CompetitionTargets({ targets, gravityId }: { targets:GravityTarget[]; gravityId:string }) {
  return targets.length > 0 && <div className="competition-links">{targets.map(target =>
    <TextLink key={`${target.type}:${target.id}:${target.track ?? ''}`} href={targetHref(target,gravityId)}>
      {target.type === 'dimension' ? recordText(dimensionIndex.get(target.id)?.title ?? target.label) : recordText(target.label)}
    </TextLink>
  )}</div>
}

export function CompetitionLoading({ failed, retry }: { failed:boolean; retry:()=>void }) {
  return failed
    ? <Empty action={<button type="button" className="button outline" onClick={retry}>{t('다시 불러오기')}</button>}>{t('기록을 불러올 수 없어요')}</Empty>
    : <p className="feed-note" role="status">{t('기록을 불러오는 중')}</p>
}
