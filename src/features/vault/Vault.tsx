import { useMemo } from 'react'
import { Feed } from './Feed'
import { base, useGroup } from './library'
import {L} from '../../i18n/inline183'
import {useLocale} from '../../i18n/locale'
import { useActivity } from './activity'
import { Stage, Radio } from './Cinema'
import { Chemi, Chapters, Calendar, Journey } from './Explore'
import { Complete, Replay, Health } from './Personal'
import './vault.css'
import {Folio2206, resolveVaultTab, tabLabel} from './Folio2206'

export default function Vault({ query }: { query: URLSearchParams }) {
  const locale=useLocale()
  const request=query.get('tab')
  // Pinning affects future landings, never the current open player or explicit links.
  const tab=useMemo(()=>resolveVaultTab(request),[request])
  const label=tabLabel(tab)
  const a = useActivity()
  const check = tab === 'health' && !base
  const withPhotos = check || tab === 'style' || tab === 'chemi'
  const withIg =
    withPhotos ||
    tab === 'feed' ||
    tab === 'radio' ||
    tab === 'journey' ||
    tab === 'stage' ||
    tab === 'chapters'
  const withVideos = withIg && tab !== 'feed'
  const ig = useGroup('ig', withIg),
    video = useGroup('video', withVideos),
    photo = useGroup('photo', withPhotos)
  const events = useGroup('events', tab === 'calendar' || tab === 'journey'),
    cards = useGroup('cards', tab === 'complete')
  const cues = useGroup('cues', tab === 'chapters'),
    health = useGroup('health', tab === 'health' && !!base)
  const groups = [ig, video, photo, events, cards, cues, health]
  const posts = useMemo(
    () =>
      [
        ...((withIg && ig.value) || []),
        ...((withVideos && video.value) || []),
        ...((withPhotos && photo.value) || []),
      ].sort((x, y) => (y.day || '').localeCompare(x.day || '')),
    [ig.value, video.value, photo.value, withIg, withVideos, withPhotos],
  )
  return (
    <section className="v15 vStudio2206" aria-label="WAV+" lang={locale}>
      <Folio2206 tab={tab} ids={a.wav.favorites}/>
      <div className="vHead">
        <h2>{label}</h2>
        <small>{base ? L('아카이브 DB','Archive database','アーカイブDB') : L('배포본 기록','Published archive','公開済みの記録')}</small>
      </div>
      {a.error && (
        <p role="alert">
          {L('이 기기에 활동을 저장할 수 없어요  저장 공간과 브라우저 설정을 확인해 주세요','Check browser settings and free space to save activity on this device','活動を保存できません  空き容量とブラウザの設定を確認してください')}
        </p>
      )}
      <div key={tab}>
        {groups.some((g) => g.error) ? (
          <p role="alert">
            {L('자료를 가져오지 못했어요','Could not load the archive','記録を読み込めませんでした')}{' '}
            <button onClick={() => groups.filter((g) => g.error).forEach((g) => g.reload())}>
              {L('다시 시도','Retry','再試行')}
            </button>
          </p>
        ) : groups.some((g) => g.pending) ? (
          <p role="status">
            <progress aria-label={L('자료 불러오는 중','Loading','読み込み中')} />
            {L('기록을 펼치고 있어요','Loading the archive','記録を読み込んでいます')}
          </p>
        ) : tab === 'replay' ? (
          <Replay a={a} />
        ) : tab === 'style' || tab === 'feed' ? (
          <Feed a={a} posts={posts} style={tab === 'style'} />
        ) : tab === 'radio' ? (
          <Radio posts={posts} a={a} />
        ) : tab === 'stage' ? (
          <Stage posts={posts} a={a} />
        ) : tab === 'chemi' ? (
          <Chemi posts={posts} a={a} />
        ) : tab === 'journey' ? (
          <Journey posts={posts} events={events.value || []} a={a} />
        ) : tab === 'calendar' ? (
          <Calendar events={events.value || []} />
        ) : tab === 'chapters' ? (
          <Chapters posts={posts} cues={cues.value || []} a={a} />
        ) : tab === 'complete' ? (
          <Complete cards={cards.value || []} a={a} />
        ) : (
          <Health
            report={health.value}
            posts={posts}
            reload={() => [ig, video, photo, health].forEach((g) => g.reload())}
          />
        )}
      </div>
    </section>
  )
}
