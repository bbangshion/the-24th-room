import { Maximize2 } from 'lucide-react'
import { LazyImage, External } from '../../components/ui'
import { dateText } from '../../app/dates'
import { memberName } from '../../i18n/records'
import { registerCopy, t } from '../../i18n/locale'
import type { Member, Photo } from '../../data/model'
import { commonDay, reviewedOn, type Print, type Edition } from './portraitBook'

registerCopy({
  '멤버별 최신': ['Latest by member', 'メンバー別の最新'],
  '같은 날': ['Same date', '同日公開'],
  '공식 프로필': ['Official profile', '公式プロフィール'],
  '사진 선택': ['Select portrait', '写真を選択'],
  '개인 사진': ['Portraits', '個人写真'],
  '공연·기록': ['Archive', '公演・記録'],
  '사진 크게 보기': ['Enlarge photo', '写真を拡大'],
  등록일: ['Catalogued', '登録日'],
  '전시 사진 기준일': ['Selection as of', '写真選定日'],
  '전시 자료 종류': ['Exhibition collection', '展示資料の種類'],
  '사진 출처': ['Photo source', '写真の出典'],
  '대표 사진': ['Featured portrait', '代表写真'],
})
export function Picker({
  edition,
  change,
  official,
}: {
  edition: Edition
  change: (k: Edition) => void
  official: boolean
}) {
  return (
    <div className="epPick" role="group" aria-label={t('사진 선택')}>
      <button type="button" aria-pressed={edition === 'new'} onClick={() => change('new')}>
        {t('멤버별 최신')}
      </button>
      <button type="button" aria-pressed={edition === 'same'} onClick={() => change('same')}>
        {t('같은 날')} · {dateText(commonDay).slice(5)}
      </button>
      {official && (
        <button type="button" aria-pressed={edition === 'official'} onClick={() => change('official')}>
          {t('공식 프로필')}
        </button>
      )}
    </div>
  )
}
export function ExhibitImage({
  print,
  member,
  hero = false,
  decorative = false,
}: {
  print: Print
  member: Member
  hero?: boolean
  decorative?: boolean
}) {
  return (
    <LazyImage
      key={print.id}
      src={hero ? print.high || print.original || print.image : print.image}
      backup={hero ? print.image : print.preview || print.high}
      className={print.edition === 'official' ? 'epJP' : 'epCosmo'}
      alt={decorative ? '' : memberName(member) + ' · ' + t('대표 사진')}
      accent={member.room.accent}
      label={member.id}
    />
  )
}
export function Caption({ print, open }: { print: Print; open: (p: Photo) => void }) {
  return (
    <div className="epLine">
      <div aria-live="polite">
        <External className="epSource" href={print.source}>
          {print.credit} ↗
        </External>
        {print.date && (
          <small>
            {t('등록일')} <time dateTime={print.date}>{dateText(print.date)}</time>
          </small>
        )}
      </div>
      <button type="button" onClick={() => open(print)} className="button outline">
        <Maximize2 size={15} aria-hidden />
        {t('사진 크게 보기')}
      </button>
    </div>
  )
}
export function Reviewed() {
  return (
    <small className="epReviewed">
      {t('전시 사진 기준일')}　<time dateTime={reviewedOn}>{dateText(reviewedOn)}</time>
    </small>
  )
}
