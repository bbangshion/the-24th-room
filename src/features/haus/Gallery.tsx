import {Source183} from '../../components/Sources183'
import {L} from '../os/common'
import { wording } from '../../i18n/wording.js'
import { usePrints } from './prints'
import { useState, useRef, useEffect, type CSSProperties } from 'react'
import {
  artist,
  highJacket,
  memberAlbums,
  recordCover,
  records,
  recordMap,
  selectedPrint,
  trackUnit,
} from './collection'
import { members, memberIndex, namesOf } from '../../data/catalog'
import { media, asset, useFeed } from '../../data/DataSyncService'
import { currentPortrait } from '../../data/currentPortrait'
import type { Member, MemberId, Release } from '../../data/model'
import type { Tune } from './Room'
import './gallery.css'

type Open = (id: string) => void
type Play = (v: Tune) => void
export function ImagePrint({
  src,
  high,
  alt,
  onFailure,
  zoom = false,
}: {
  src: string
  high?: string
  alt: string
  onFailure?: () => void
  zoom?: boolean
}) {
  // Keep the local print visible throughout download and on offline WebViews.
  const [ready, set] = useState('')
  return (
    <span className="hpImage" data-zoom={zoom}>
      <img alt={alt} decoding="async" src={src} onError={onFailure} />
      {high && high !== src && (
        <img
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
          key={high}
          src={high}
          referrerPolicy="no-referrer"
          data-visible={ready === high}
          onLoad={() => set(high)}
          onError={() => set('')}
        />
      )}
    </span>
  )
}
export function PortraitPrint({ m, open, inside = false }: { m: Member; open: Open; inside?: boolean }) {
  const [pos, setPos] = useState(0),
    [zoom, magnify] = useState(false)
  const prints = usePrints()
  const [missing, failed] = useState(false)
  const candidate = useFeed('latest').value.officialPortraits[m.id]
  const page =
    candidate?.members.length === 1 &&
    candidate.members[0] === m.id &&
    candidate.source &&
    !candidate.unavailable
      ? candidate
      : undefined
  const win = selectedPrint(m.id),
    edition = currentPortrait(m.id)
  const images = [
    !missing
      ? prints[m.id]
      : {
          label: '이번 전시',
          src: asset(win.image),
          high: win.original,
          credit: win.credit + ' ' + win.date,
          source: win.source,
        },
    {
      label: '공식 프로필',
      src: media(page?.image) || asset(edition.image),
      high: media(page?.high) || asset(edition.high),
      credit: page?.credit || edition.credit,
      source: page?.source || edition.source,
    },
    {
      label: '다른 컷',
      src: asset(edition.image),
      high: asset(edition.high),
      credit: edition.credit + ' ' + edition.released,
      source: edition.source,
    },
  ]
  const pick = images[pos]
  return (
    <div className="hpPortrait" style={{ '--swatch': m.color } as CSSProperties}>
      <button
        className="hpZoom"
        aria-label={zoom ? '사진 줄이기' : '사진 크게 보기'}
        onClick={() => magnify(!zoom)}
      >
        <ImagePrint
          onFailure={() => {
            failed(true)
            setPos(0)
          }}
          key={pick.src}
          src={pick.src}
          high={zoom ? pick.high : undefined}
          alt={m.id + ' ' + m.ko}
          zoom={zoom}
        />
      </button>
      <div className="hpCopy">
        <div className="hpMeta">
          {m.id}　/　{wording(m.room.title)}
        </div>
        <h2>
          {m.ko} <i>{m.en}</i>
        </h2>
        <div className="hpTabs">
          {images.map((im, i) => (
            <button key={im.label} aria-pressed={pos === i} onClick={() => setPos(i)}>
              {im.label}
            </button>
          ))}
        </div>
        <small>{pick.credit}</small>
        <p className="hpDate">
          공개일　{m.reveal.replaceAll('-', '.')} 생일　{m.birth.slice(-5).replace('-', '.')}
        </p>
        <div className="hsRow">
          {inside ? (
            <a className="hot" href={'#/members/' + m.id}>
              멤버 아카이브
            </a>
          ) : (
            <button className="hot" onClick={() => open(m.id)}>
              {m.ko}의 방 입장
            </button>
          )}
          <Source183 group="HAUS" url={pick.source} label={L('전시 사진','Exhibit photo','展示写真')}/>
          {pick.high && (
            <a href={pick.high} target="_blank" rel="noreferrer">
              큰 사진
            </a>
          )}
        </div>
        {!inside && (
          <button className="hpTextLink" onClick={() => open('portraits')}>
            S01 – S24 전체 보기
          </button>
        )}
      </div>
    </div>
  )
}

function RecordDetail({ r, play, open }: { r: Release; play: Play; open: Open }) {
  const [wide, enlarge] = useState(false)
  const ordered = [...records].reverse()
  const ix = ordered.findIndex((v) => v.id === r.id)
  const songs = r.tracks
  const video = songs.find((t) => t.lead && t.video) || songs.find((t) => t.video)
  return (
    <article className="hpDetail">
      <div className="hpAlbum">
        <button
          className="hpZoom"
          onClick={() => enlarge(!wide)}
          aria-label={wide ? '재킷 줄이기' : '재킷 크게 보기'}
        >
          <ImagePrint
            src={recordCover(r.id)}
            high={wide ? highJacket(r.id) : undefined}
            alt={wording(r.title)}
            zoom={wide}
          />
        </button>
        <div className="hpCopy">
          <div className="hpMeta">
            {r.date.replaceAll('-', '.')}　/　{r.kind.toUpperCase()}
          </div>
          <h2>{wording(r.title)}</h2>
          <p>{artist(r)}</p>
          <div className="hsRow">
            {video?.video && (
              <button className="hot" onClick={() => play({ ch: 1, video: video.video })}>
                HAUS TV로 보기
              </button>
            )}
            <Source183 group="HAUS" url={r.source} label={wording(r.title)}/>
          </div>
        </div>
      </div>
      <div className="hpNav">
        <button disabled={ix === ordered.length - 1} onClick={() => open('album-' + ordered[ix + 1].id)}>
          이전 발매
        </button>
        <button onClick={() => open('albums')}>전체 음반</button>
        <button disabled={ix === 0} onClick={() => open('album-' + ordered[ix - 1].id)}>
          다음 발매
        </button>
      </div>
      {r.members.length > 0 && (
        <div className="hpLineup">
          {r.members.length === 24 ? (
            <button onClick={() => open('portraits')}>tripleS 24인</button>
          ) : (
            r.members.map((id) => (
              <button key={id} onClick={() => open('face-' + id)}>
                {memberIndex.get(id)?.ko}
              </button>
            ))
          )}
        </div>
      )}
      <div className="hpMeta hpRule">TRACKS　/　{String(songs.length).padStart(2, '0')}</div>
      <ol className="hpTracks">
        {songs.map((t, i) => {
          const unit = trackUnit(r, t.title)
          return (
            <li key={i}>
              <span>{String(i + 1).padStart(2, '0')}</span>
              <div>
                {wording(t.title)} {t.lead && <em>타이틀</em>}
                {unit ? (
                  <small>{unit}</small>
                ) : (
                  !!t.members.length && t.members.length < 24 && <small>{namesOf(t.members)}</small>
                )}
                {t.credits?.map((credit, n) => (
                  <small key={n}>
                    {memberIndex.get(credit.member)?.ko}　{credit.roles.join(' ')}
                  </small>
                ))}
              </div>
              <div className="dual18">
              <button onClick={()=>open('listen18/'+r.id+'/'+i)} aria-label={t.title+' '+L('노래만 듣기','Audio only','曲を聴く')}>{L('노래만 듣기','Audio only','曲を聴く')}</button>
              {t.video ? (
                <button aria-label={t.title + ' TV 재생'} onClick={() => play({ ch: 1, video: t.video })}>
                  {L('영상 보기','Watch video','映像を見る')}
                </button>
              ) : t.source ? (
                <a href={t.source} target="_blank" rel="noreferrer">
                  곡 정보
                </a>
              ) : null}
              </div>
            </li>
          )
        })}
      </ol>
    </article>
  )
}
export function AlbumTiles({ open, member }: { open: Open; member?: MemberId }) {
  const [year, setYear] = useState('')
  const [unit, setUnit] = useState('')
  const [only, filter] = useState('all')
  const [q, search] = useState('')
  const base = (member ? memberAlbums(member) : [...records]).reverse()
  const found = base.filter(
    (r) =>
      (!year || r.date.startsWith(year)) &&
      (!unit || artist(r) === unit || r.tracks.some((t) => trackUnit(r, t.title) === unit)) &&
      (only === 'all' || (r.members.length > 1 && r.members.length < 24) || r.id === 'beyond-beauty') &&
      [
        r.title,
        r.date,
        artist(r),
        namesOf(r.members),
        ...r.tracks.flatMap((t) => [t.title, trackUnit(r, t.title) || '']),
      ]
        .join(' ')
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  )
  return (
    <>
      {!member && (
        <div className="hpFilter">
          <input
            type="search"
            aria-label="발매곡 검색"
            placeholder="곡, 유닛, 멤버 검색"
            value={q}
            onChange={(e) => search(e.target.value)}
          />
          <button aria-pressed={only === 'all'} onClick={() => filter('all')}>
            전체
          </button>
          <button aria-pressed={only === 'unit'} onClick={() => filter('unit')}>
            유닛
          </button>
        </div>
      )}
      {!member && (
        <div className="heSelect">
          <select aria-label="발매 연도" value={year} onChange={(e) => setYear(e.target.value)}>
            <option value="">모든 연도</option>
            {[...new Set(base.map((r) => r.date.slice(0, 4)))].map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>
          <select
            aria-label="아티스트와 유닛"
            value={unit}
            onChange={(e) => {
              setUnit(e.target.value)
              filter('all')
            }}
          >
            <option value="">모든 아티스트</option>
            {[...new Set(base.flatMap((r) => [artist(r), ...r.tracks.map((t) => trackUnit(r, t.title))]))]
              .filter(Boolean)
              .map((a) => (
                <option key={a}>{a}</option>
              ))}
          </select>
        </div>
      )}
      <div className="hpTiles">
        {found.map((r) => (
          <button key={r.id} data-release={r.id} onClick={() => open('album-' + r.id)}>
            <img alt="" loading="lazy" decoding="async" src={recordCover(r.id)} />
            <span>{wording(r.title)}</span>
            <small>{r.date.replaceAll('-', '.')}</small>
          </button>
        ))}
      </div>
      {!found.length && <p>일치하는 음반이 없어요</p>}
    </>
  )
}
export function Gallery({ panel, open, play }: { panel: string; open: Open; play: Play }) {
  const m = memberIndex.get(panel.slice(5) as MemberId)
  const r = recordMap.get(panel.slice(6))
  const prints = usePrints()
  const list = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const sheet = list.current?.closest('.hsSheet')
    if (sheet) sheet.scrollTop = 0
  }, [panel])
  return (
    <div className="hpGallery" ref={list}>
      {panel === 'albums' ? (
        <AlbumTiles open={open} />
      ) : panel === 'portraits' ? (
        <div className="hpTiles hpPeople">
          {members.map((m) => (
            <button key={m.id} onClick={() => open('face-' + m.id)} data-member={m.id}>
              <img
                alt=""
                loading="lazy"
                decoding="async"
                src={prints[m.id].src}
                onError={(e) => {
                  const url = asset(selectedPrint(m.id).image)
                  if (e.currentTarget.src !== url) e.currentTarget.src = url
                }}
              />
              <span>
                <i style={{ background: m.color }} />
                {m.id} {m.ko}
              </span>
            </button>
          ))}
        </div>
      ) : m ? (
        <PortraitPrint m={m} open={open} />
      ) : r ? (
        <RecordDetail r={r} play={play} open={open} />
      ) : null}
    </div>
  )
}
