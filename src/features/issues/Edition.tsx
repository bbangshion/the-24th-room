import { lazy, Suspense, useMemo, useState } from 'react'
import { useToday } from '../../app/dates'
import { memberIndex, members } from '../../data/catalog'
import { useFeed } from '../../data/DataSyncService'
import { memberName, recordText } from '../../i18n/records'
import type { MemberId, Objekt, Photo, Video } from '../../data/model'
import { PhotoModal, VideoModal } from '../../components/Cards'
import { LazyImage } from '../../components/ui'
import { L } from '../os/common'
import { portraitsFor } from '../exhibition/portraitBook'
import { Links, coverFor } from './Cover'
import Swatch from './Swatch'
import { Favorite, memberInk, copyFor } from './Favorite'
import { shots } from './looks'
import { masterFor, pressShot, useMasters } from './weeklyArt'
import { pad, issueMember, issueWeek, issueDate, editionUrl, albumUrl, uniquePhotos } from './model'
import './issues.css'

const Styles=lazy(()=>import('./StyleIndex'))
const Detail = lazy(() => import('../objekt/ObjektCards').then((m) => ({ default: m.ObjektModal })))
export default function Edition({ query }: { query: URLSearchParams }) {
  const week = issueWeek(useToday()),
    requested = query.get('member') as MemberId
  const index = Number(query.get('issue'))
  const n = query.has('issue') && Number.isSafeInteger(index) && index >= 0 && index <= week ? index : week
  const id = memberIndex.has(requested) ? requested : issueMember(n)
  const person = memberIndex.get(id)!
  return (
    <div className="wrap wePage weEdition" style={memberInk(id)}>
      <Links />
      <div className="weHead">
        <span>WAV EDITIONS</span>
        <label className="weChooser">
          <Favorite id={id} decorative />
          <select
            aria-label={L('멤버별 화보', 'Member editions', 'メンバー画報')}
            value={id}
            onChange={(e) => {
              location.hash = editionUrl(e.target.value as MemberId)
            }}
          >
            {members.map((m) => (
              <option value={m.id} key={m.id}>
                {memberName(m)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <Spread key={id} id={id} number={id === issueMember(n) ? n : undefined} />
      <section className="weSection">
        <h2>{L('지난 호 서재', 'Back issues', 'バックナンバー')}</h2>
        <div className="weShelfList">
          {Array.from({ length: Math.min(week + 1, 24) }, (_, i) => {
            const at = week - i,
              m = issueMember(at)
            return (
              <a
                key={at}
                style={memberInk(m)}
                href={'#/home/editions?issue=' + at}
                aria-current={at === n && id === m ? 'page' : undefined}
              >
                <Swatch id={m} src={coverFor(m)} alt="" />
                <span>
                  <small>
                    {pad(at + 1)}　{issueDate(at)}
                  </small>
                  <span className="weByline"><Favorite id={m} />{memberName(memberIndex.get(m)!)}</span>
                </span>
              </a>
            )
          })}
        </div>
        <p className="weMuted">
          {L(
            '월요일마다 한 명씩 새로 만나요',
            'A new cover every Monday in Seoul',
            '毎週月曜日に新しい表紙をお届けします',
          )}
        </p>
      </section>
      <section className="weSection">
        <h2>{L('24명의 화보', 'Portrait index', '24人の画報')}</h2>
        <div className="weIndex">
          {members.map((m) => (
            <a key={m.id} href={editionUrl(m.id)} style={memberInk(m.id)}
               aria-current={m.id === person.id ? 'page' : undefined}>
              <Swatch id={m.id} src={coverFor(m.id)} alt="" />
              <span className="weByline"><Favorite id={m.id} />{memberName(m)}</span>
            </a>
          ))}
        </div>
      </section>
    </div>
  )
}

function Spread({ id, number }: { id: MemberId; number?: number }) {
  const person = memberIndex.get(id)!,
    name = memberName(person)
  const archive = useFeed('archive'),
    latest = useFeed('latest').value,
    videos = useFeed('videos').value.items
  const [photo, show] = useState<Photo>(),
    [video, watch] = useState<Video>(),
    [card, pick] = useState<Objekt>()
  const [mode, select] = useState('all'),
    [size, more] = useState(8),
    [film, choose] = useState('signal')
  const masters = useMasters()
  const [title, line] = copyFor(id)
  const { all, special, eraNames, cover, previews } = useMemo(() => {
    const previews=new Map<string,string>()
    const library = portraitsFor(person, latest).map(p => {
      const high=masterFor(p.id.replace(/^exhibit-/,''),masters)
      return high ? {...p,high} : p
    })
    const source = shots.filter((x) => x.members[0] === id).map((p,i)=>{
      const art=pressShot(id,i,masters)
      if(art.src!==p.image)previews.set(p.id,art.src)
      return art.full===p.image ? p : {...p,high:art.full}
    })
    const special = id === 'S12' ? library.filter((x) => x.edition === 'concept') : source
    const cover = source[0] || library.find((x) => x.edition === 'concept') || library[0]
    const all = uniquePhotos([
      cover,
      ...source,
      ...library,
      ...archive.value.photos.filter((p) => p.members.length === 1 && p.members[0] === id),
    ])
    const eraNames = Array.from(new Set(all.map((p) => p.era).filter((v): v is string => !!v))).sort()
    return { all, special, eraNames, cover, previews }
  }, [archive.value, latest, id, person, masters])
  const matches = mode === 'look' ? special : mode === 'all' ? all : all.filter((p) => p.era === mode)
  const look =
    id === 'S21'
      ? L('핑크 헤어', 'Pink hair', 'ピンクヘア')
      : id === 'S19'
        ? L('금발', 'Blonde', 'ブロンド')
        : id === 'S20'
          ? L('레드 헤어', 'Red hair', '赤髪')
          : L('풀뱅', 'Full bangs', 'ぱっつん前髪')
  const cards = archive.value.objekts.filter((c) => c.members.length === 1 && c.members[0] === id).slice(0, 4)
  const [period, filterClips] = useState(''),
    [limit, setLimit] = useState(4)
  const memberVideos = useMemo(
    () => videos.filter((v) => !v.unavailable && v.members.includes(id)),
    [videos, id],
  )
  const periods = Array.from(new Set(memberVideos.map((v) => v.era).filter((v): v is string => !!v))).sort()
  const clips = memberVideos.filter((v) => (film === 'all' || v.kind === film) && (!period || v.era === period))
  const openCard = () => {
    if (card)
      return (
        <Suspense fallback={<progress />}>
          <Detail item={card} onClose={() => pick(undefined)} />
        </Suspense>
      )
  }
  return (
    <>
      <article className="weHero">
        <button
          className="weArt"
          aria-label={L('표지 크게 보기', 'View cover', '表紙を拡大')}
          onClick={() => show(cover)}
        >
          <Swatch id={id} src={coverFor(id,masters)} alt={name} />
        </button>
        <header>
          <div className="weDateline">
            <small>
              {number === undefined
                ? 'PORTRAIT'
                : 'ISSUE ' + pad(number + 1) + '　/　' + issueDate(number)}
            </small>
          </div>
          <h1>{title}</h1>
          <h2 className="weByline">
            {name}
            <span className="weTaste"><Favorite id={id} /></span>
          </h2>
          <p>{line}</p>
          <div className="weMiniLinks">
            <a href={'#/exhibition/' + id}>{L('전시실', 'Exhibition', '展示室')}</a>
            <a href={albumUrl(id)}>{L('소장 앨범', 'Collection', 'コレクション')}</a>
            <a href={'#/home/haus/cinema?member=' + id}>{L('시네마', 'Cinema', 'シネマ')}</a>
          </div>
        </header>
      </article>
      <div className="weDoor">
        <a href={'#/home/haus/hall?panel=press&member=' + id + (number === undefined ? '' : '&issue=' + number)}>
          <span>WAV EDITIONS</span>{L('방에서 잡지 펼치기', 'Read in HAUS', '部屋で雑誌を読む')}
        </a>
        <a href="#/home/haus/mine?panel=shelf">{L('내 방 책장', 'My bookshelf', '本棚')}</a>
      </div>
      <section className="weSection">
        <div className="weHead">
          <h2>{L('화보 노트', 'Contact sheet', 'グラビア')}</h2>
          <select
            aria-label={L('활동기별 사진', 'Era or look', '活動期別')}
            value={mode}
            onChange={(e) => {
              select(e.target.value)
              more(8)
            }}
          >
            <option value="all">{L('전체 사진', 'All photos', 'すべての写真')}</option>
            {special.length > 0 && <option value="look">{look}</option>}
            {eraNames.map((e) => (
              <option key={e} value={e}>
                {e}
              </option>
            ))}
          </select>
        </div>
        {special.length > 0 && (
          <div className="weRow">
            <button
              type="button"
              onClick={() => {
                select(mode === 'look' ? 'all' : 'look')
                more(8)
              }}
              aria-pressed={mode === 'look'}
            >
              {look}　{special.length}
            </button>
            <small className="weMuted">{L('직접 고른 사진', 'Handpicked photographs', 'セレクト写真')}</small>
          </div>
        )}
        <div className="wePhotos">
          {matches.slice(0, size).map((p) => (
            <button key={p.id} onClick={() => show(p)} aria-label={recordText(p.title)}>
              <LazyImage
                as="span"
                src={previews.get(p.id) || p.image}
                backup={previews.has(p.id) ? p.image : p.high || p.original}
                label={name}
                alt={recordText(p.title)}
                aspect="4 / 5"
              />
              <span>{p.era || p.date || p.year || name}</span>
            </button>
          ))}
        </div>
        {matches.length > size && (
          <button className="weBtn" onClick={() => more((s) => s + 12)}>
            {L('사진 더 보기', 'More photos', '写真をもっと見る')}　{size} / {matches.length}
          </button>
        )}
      </section>
      <Suspense fallback={null}><Styles id={id} all={all} special={special} movies={memberVideos} cards={archive.value.objekts} show={show} watch={watch} pick={pick}/></Suspense>
      <section className="weSection">
        <div className="weHead">
          <h2>{L('움직이는 기록', 'On film', '映像の記録')}</h2>
          <select
            aria-label={L('영상 분류', 'Video type', '動画タイプ')}
            value={film}
            onChange={(e) => {
              choose(e.target.value)
              setLimit(4)
            }}
          >
            <option value="all">{L('전체 영상', 'All videos', '全動画')}</option>
            <option value="signal">SIGNAL</option>
            <option value="fancam">{L('직캠', 'Fancams', 'チッケム')}</option>
            <option value="stage">{L('무대', 'Stage', 'ステージ')}</option>
            <option value="official">{L('공식 영상', 'Official', '公式映像')}</option>
          </select>
        </div>
        <div className="weRow">
          <select
            aria-label={L('영상 활동기', 'Video era', '動画の活動期')}
            value={period}
            onChange={(e) => {
              filterClips(e.target.value)
              setLimit(4)
              choose('all')
            }}
          >
            <option value="">{L('모든 활동기', 'All eras', '全活動期')}</option>
            {periods.map((e) => (
              <option key={e} value={e}>
                {e}
              </option>
            ))}
          </select>
          <small className="weMuted">{clips.length}</small>
        </div>
        {clips.slice(0, limit).map((v) => (
          <button className="weFilm" key={v.id} onClick={() => watch(v)}>
            <small>{v.date || name}</small>
            <span>{recordText(v.title)}</span>
          </button>
        ))}
        {clips.length > limit && (
          <div className="weRow">
            <button onClick={() => setLimit((n) => n + 8)}>
              {L('영상 더 보기', 'More videos', '動画をもっと見る')}
            </button>
          </div>
        )}
        {!clips.length && (
          <p className="weMuted">
            {L('멤버 태그가 확인된 영상이 없어요', 'No matching member tags', 'メンバータグは未確認です')}
          </p>
        )}
      </section>
      <section className="weSection">
        <div className="weHead">
          <h2>Objekt</h2>
          <a href={albumUrl(id)}>{L('소장 앨범 열기', 'Open collection', 'コレクションを見る')}</a>
        </div>
        <div className="wePhotos weCards">
          {cards.map((c) => (
            <button key={c.id} onClick={() => pick(c)}>
              <LazyImage
                as="span"
                src={c.image}
                backup={c.original}
                aspect="11 / 17"
                label={c.serial}
                alt={c.title}
              />
              <span>
                {c.season}　{c.serial}
              </span>
            </button>
          ))}
        </div>
      </section>
      {photo && (
        <PhotoModal
          photo={photo}
          photos={matches.includes(photo) ? matches : [photo]}
          select={show}
          onClose={() => show(undefined)}
        />
      )}
      {video && <VideoModal video={video} onClose={() => watch(undefined)} />}
      {openCard()}
    </>
  )
}
