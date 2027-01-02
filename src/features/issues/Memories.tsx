import { useEffect, useState } from 'react'
import { saveFile } from '../../app/export'
import {readDiary, saveDiary} from './diary18'
import { useToday } from '../../app/dates'
import { useWav } from '../../app/wavState'
import { useFeed } from '../../data/DataSyncService'
import { LazyImage, Modal } from '../../components/ui'
import { L } from '../os/common'
import { useHaus } from '../haus/store'
import { clock, slips, momentId, findSpot, type Moment } from '../haus/moments'
import book from '../haus/andless.json'
import { Links } from './Cover'
import { queueMemory } from './revisit'
import { blankDiary, transact, type Diary } from './privateAlbum'
import { pad } from './model'
import './issues.css'

function PersonalPhoto({ blob, large = false }: { blob: Blob; large?: boolean }) {
  const [src, set] = useState('')
  useEffect(() => {
    const url = URL.createObjectURL(blob)
    set(url)
    return () => URL.revokeObjectURL(url)
  }, [blob])
  return src ? (
    <img
      src={src}
      className={large ? 'weLarge' : ''}
      alt={L('내 사진', 'Private photograph', '自分の写真')}
      loading="lazy"
      decoding="async"
    />
  ) : null
}
function SetList({ day }: { day: number }) {
  const list = book.lists[day - 1]
  if (!list) return null
  return (
    <details className="weSet">
      <summary>
        DAY {day}　/　{L('영상 순서', 'Playlist order', '動画順')}
      </summary>
      <ol>
        {list.ids.slice(list.opening).map((id, i) => (
          <li key={id}>
            <span>{pad(i + 1)}</span>
            {book.videos[id as keyof typeof book.videos].title}
          </li>
        ))}
      </ol>
    </details>
  )
}
function Attached({ ids }: { ids: string[] }) {
  const all = useFeed('archive').value.objekts
  return (
    <div className="weRow">
      {ids.map((key) => {
        const c = all.find((item) => item.id === key)
        return (
          <a href={'#/objekt/catalog?edition=' + encodeURIComponent(key)} key={key} className="weSouvenir">
            {c ? (
              <LazyImage src={c.image} backup={c.original} alt={c.title} label={c.serial} aspect="11 / 17" />
            ) : (
              key
            )}
          </a>
        )
      })}
    </div>
  )
}
export default function Memories() {
  const [pages, list] = useState<Diary[]>([]),
    [draft, edit] = useState<Diary>(),
    [busy, wait] = useState(true)
  const [confirm, ask] = useState(''),
    [msg, say] = useState(''),
    [focus, zoom] = useState<Blob>()
  const [failed, fail] = useState(false)
  const [incoming,preview]=useState<Diary>()
  const [images,include]=useState(false)
  function download(row:Diary) {
    try{saveFile('WAV-'+row.date+'.wavdiary',saveDiary(row,images))}
    catch{say(L('이 일기를 저장하지 못했어요','Could not export entry','書き出せません'))}
  }
  async function inspect(file:File){
    wait(true);say('');preview(undefined)
    try{
      const entry=await readDiary(file)
      if(pages.some(p=>p.key===entry.key))say(L('이미 있는 일기라 그대로 두었어요','Already on this device No changes','既存の日記を保持しました'))
      else preview(entry)
    }catch{say(L('일기 파일을 확인해 주세요','Check the diary file','日記ファイルを確認してください'))}
    finally{wait(false)}
  }
  const day = useToday(),
    moments = slips(useHaus()),
    owned = Object.keys(useWav().owned)
  async function update(mode: 'read' | 'write' | 'delete', entry?: Diary) {
    wait(true)
    say('')
    try {
      const result = await transact(mode, entry)
      list(result)
      preview(undefined)
      edit(undefined)
      ask('')
      fail(false)
      if (mode !== 'read')
        say(
          mode === 'delete'
            ? L('기록을 지웠어요', 'Entry deleted', '削除しました')
            : L('이 기기에 저장했어요', 'Saved on this device', 'この端末に保存しました'),
        )
    } catch {
      if (mode === 'read') fail(true)
      say(
        L(
          '저장 공간 또는 다른 탭의 변경을 확인해 주세요',
          'Check device storage or changes in another tab',
          '空き容量または別タブの変更を確認してください',
        ),
      )
    } finally {
      wait(false)
    }
  }
  useEffect(() => {
    void update('read')
  }, [])
  function change(diff: Partial<Diary>) {
    if (draft) edit({ ...draft, ...diff })
  }
  function create(andless: boolean) {
    edit({
      ...blankDiary(),
      key:
        typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-'),
      date: andless ? '2026-10-11' : day,
      day: andless ? 2 : 0,
      title: andless ? 'ANDLESS IN SEOUL' : '',
      seat: '',
    })
    say('')
    ask('')
  }
  const choices = Array.from(
    new Map([...(draft?.stages ?? []), ...moments].map((m) => [momentId(m), m])).values(),
  )
  const includes = (m: Moment) => draft?.stages.some((v) => momentId(m) === momentId(v))
  return (
    <section className="wePage weJournal">
      <Links />
      <div className="weHead">
        <h1>{L('공연 일기', 'Concert diary', '公演日記')}</h1>
        <span>MY WAV</span>
      </div>
      <p className="weMuted">
        {L(
          '사진과 기록은 이 브라우저에만 남아요  사이트 데이터를 지우면 사라지며 기존 백업에는 포함되지 않아요',
          'Only in this browser, outside the regular backup  Clearing site data erases the diary',
          'このブラウザだけに保存します　通常のバックアップ対象外でサイトデータを消すと失われます',
        )}
      </p>
      {!draft&&!failed&&<details className="weSet export18">
        <summary>{L('일기 한 편 옮기기','Transfer a diary entry','日記を移す')}</summary>
        <p>{L('이 파일에는 내 자리와 메모가 담겨요', 'This file includes your seat and notes','座席とメモが保存されます')}</p><p>{L('직접 찍은 사진은 아래에서 고르면 함께 담을 수 있어요','Choose below to include your original photos','写真の追加は任意です')}</p>
        {pages.length>0&&<><label><input type="checkbox" checked={images} onChange={e=>include(e.target.checked)}/> {L('원본 사진 포함','Include original photos','元の写真を含める')}</label>
        {pages.map(p=><div key={p.key} className="weRow"><button disabled={busy} onClick={()=>download(p)}>{L('저장','Save','保存')}　{p.date}　{p.title}</button></div>)}</>}
        <label className="button outline upload-input">{L('일기 파일 선택','Choose diary file','日記ファイルを選ぶ')}
        <input type="file" accept=".wavdiary" disabled={busy} onChange={e=>{const f=e.target.files?.[0];e.target.value='';if(f)void inspect(f)}}/></label>
        {incoming&&<div className="weRow"><strong>{incoming.date}　{incoming.title}　/　{L('사진','Photos','写真')} {incoming.photos.length}</strong>
        <button disabled={busy} onClick={()=>void update('write',incoming)}>{L('이 기기에 가져오기','Import on this device','この端末に読み込む')}</button>
        <button disabled={busy} onClick={()=>preview(undefined)}>{L('취소','Cancel','キャンセル')}</button></div>}
      </details>}
      {failed && (
        <button className="weBtn" onClick={() => void update('read')}>
          {L('다시 열기', 'Retry', '再試行')}
        </button>
      )}
      {!draft && !failed && (
        <div className="weRow">
          <button className="wePrimary" disabled={busy} onClick={() => create(true)}>
            ANDLESS　/　SEOUL
          </button>
          <button disabled={busy} onClick={() => create(false)}>
            {L('새 일기', 'New entry', '新しい日記')}
          </button>
          <a href="#/home/haus/lobby?panel=arena">WAV Arena</a>
        </div>
      )}
      {draft && (
        <form
          className="weForm"
          onSubmit={(e) => {
            e.preventDefault()
            if (draft.title.trim() && !busy) void update('write', { ...draft, title: draft.title.trim() })
          }}
        >
          <fieldset disabled={busy}>
            <label>
              {L('공연 이름', 'Title', '公演名')}
              <input
                maxLength={92}
                required
                value={draft.title}
                onChange={(e) => change({ title: e.target.value })}
              />
            </label>
            <div className="weDuo">
              <label>
                {L('공연 날짜', 'Date', '公演日')}
                <input
                  type="date"
                  required
                  value={draft.date}
                  onChange={(e) => change({ date: e.target.value })}
                />
              </label>
              <label>
                {L('내 자리', 'Seat', '座席')}
                <input
                  maxLength={42}
                  placeholder="B2 171"
                  value={draft.seat}
                  onChange={(e) => change({ seat: e.target.value })}
                />
              </label>
            </div>
            <label>
              {L('함께 남길 공연 목록', 'Concert playlist', '公演リスト')}
              <select
                value={draft.day}
                onChange={(e) => {
                  const day = Number(e.target.value)
                  change({ day, ...(day ? { date: '2026-10-' + (9 + day) } : {}) })
                }}
              >
                <option value={0}>{L('선택 안 함', 'None', 'なし')}</option>
                {[1, 2].map((n) => (
                  <option key={n} value={n}>
                    ANDLESS SEOUL　DAY {n}
                  </option>
                ))}
              </select>
            </label>
            <SetList day={draft.day} />
            <label>
              {L('오래 기억하고 싶은 순간', 'Memories', '思い出')}
              <textarea
                rows={5}
                maxLength={5000}
                value={draft.notes}
                onChange={(e) => change({ notes: e.target.value })}
              />
            </label>
            <label>
              {L('직접 찍은 사진과 소장품', 'My photos and keepsakes', '自分の写真と記念品')}　
              {draft.photos.length} / 6
              <input
                accept="image/jpeg,image/webp,image/png"
                type="file"
                multiple
                disabled={draft.photos.length >= 6}
                onChange={(e) => {
                  const files = Array.from(e.target.files || [])
                  e.target.value = ''
                  if (
                    files.length + draft.photos.length > 6 ||
                    files.some(
                      (f) => !['image/jpeg', 'image/webp', 'image/png'].includes(f.type) || f.size > 8_000_000,
                    )
                  ) {
                    say(
                      L(
                        'JPG  PNG  WebP 한 장당 8MB 이하로 최대 6장까지 담을 수 있어요',
                        'Up to 6 JPG, PNG or WebP photos, 8 MB per file',
                        'JPG PNG WebP　1枚8MBまで　6枚まで',
                      ),
                    )
                    return
                  }
                  say('')
                  change({ photos: [...draft.photos, ...files] })
                }}
              />
            </label>
            <div className="wePrints">
              {draft.photos.map((p, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => change({ photos: draft.photos.filter((_, j) => j !== i) })}
                >
                  <PersonalPhoto blob={p} />
                  {L('빼기', 'Remove', '外す')}
                </button>
              ))}
            </div>
            <label>
              {L('이날 함께한 옵젝', 'Owned cards', '所持カード')}　{draft.cards.length} / 6
              <select
                value=""
                disabled={draft.cards.length >= 6}
                onChange={(e) => {
                  if (e.target.value) change({ cards: [...draft.cards, e.target.value] })
                }}
              >
                <option value="">{L('소장 카드 고르기', 'Pick a card', 'カードを選ぶ')}</option>
                {owned
                  .filter((id) => !draft.cards.includes(id))
                  .map((id) => (
                    <option key={id} value={id}>
                      {id}
                    </option>
                  ))}
              </select>
            </label>
            <div className="weRow">
              {draft.cards.map((key) => (
                <button
                  type="button"
                  key={key}
                  onClick={() => change({ cards: draft.cards.filter((v) => v !== key) })}
                >
                  {key}　×
                </button>
              ))}
            </div>
            <h3>{L('공연장에서 남긴 장면', 'Saved arena scenes', '保存したシーン')}</h3>
            {!choices.length && (
              <small>
                {L(
                  'WAV Arena에서 남긴 순간을 여기에 붙일 수 있어요',
                  'Save a moment in WAV Arena to attach it here',
                  'WAV Arenaで保存したシーンをここに追加できます',
                )}
              </small>
            )}
            <div className="weRow">
              {choices.map((m) => (
                <button
                  key={momentId(m)}
                  type="button"
                  aria-pressed={includes(m)}
                  onClick={() =>
                    change({
                      stages: includes(m)
                        ? draft.stages.filter((v) => momentId(m) !== momentId(v))
                        : [...draft.stages, m],
                    })
                  }
                >
                  D{findSpot(m)?.day}　{m.title}　{clock(m.seconds)}
                </button>
              ))}
            </div>
            <div className="weRow">
              <button className="wePrimary" type="submit" disabled={!draft.title.trim()}>
                {L('일기 저장', 'Save entry', '日記を保存')}
              </button>
              <button
                type="button"
                onClick={() => {
                  edit(undefined)
                  say('')
                }}
              >
                {L('취소', 'Cancel', 'キャンセル')}
              </button>
            </div>
          </fieldset>
        </form>
      )}
      <a className="button outline" href="#/home/haus/mine?panel=frame18">{L('내 방에 장면 걸기','Frame a moment','部屋にシーンを飾る')}</a>
      <p role="status">{msg}</p>
      {!draft && !failed && !busy && !pages.length && (
        <div className="weEmpty">
          <em>Ticket No 01</em>
          <p>
            {L(
              '첫 공연의 날짜와 자리를 남겨 보세요',
              'Keep a date and a seat from your first show',
              '最初の公演の日付と席を残しましょう',
            )}
          </p>
        </div>
      )}
      {!draft &&
        pages.map((p) => (
          <article key={p.key} className="weTicket">
            <header>
              <small>{p.date}</small>
              <h2>{p.title}</h2>
              <span>{p.seat}</span>
            </header>
            <div className="wePrints">
              {p.photos.map((blob, i) => (
                <button key={i} onClick={() => zoom(blob)}>
                  <PersonalPhoto blob={blob} />
                </button>
              ))}
            </div>
            {p.notes && <p>{p.notes}</p>}
            {p.cards.length > 0 && <Attached ids={p.cards} />}
            {p.stages.map((m) => (
              <a
                className="weFilm"
                key={momentId(m)}
                href="#/home/haus/lobby?panel=arena&revisit=1"
                onClick={() => queueMemory(m)}
              >
                <small>{clock(m.seconds)}</small>
                {m.title}
              </a>
            ))}
            <SetList day={p.day} />
            <div className="weRow">
              {confirm === p.key ? (
                <>
                  <button disabled={busy} onClick={() => void update('delete', p)}>
                    {L('사진과 일기 삭제', 'Delete with photos', '写真と日記を削除')}
                  </button>
                  <button onClick={() => ask('')}>{L('취소', 'Cancel', 'キャンセル')}</button>
                </>
              ) : (
                <>
                  <button
                    onClick={() => {
                      edit(p)
                      say('')
                      ask('')
                      document.querySelector('.weJournal')?.scrollIntoView()
                    }}
                  >
                    {L('수정', 'Edit', '編集')}
                  </button>
                  <button onClick={() => ask(p.key)}>{L('삭제', 'Delete', '削除')}</button>
                </>
              )}
            </div>
          </article>
        ))}
      {focus && (
        <Modal label={L('내 사진', 'My photograph', '写真')} onClose={() => zoom(undefined)}>
          <PersonalPhoto blob={focus} large />
        </Modal>
      )}
    </section>
  )
}
