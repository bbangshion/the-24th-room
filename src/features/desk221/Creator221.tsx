import {useEffect, useMemo, useRef, useState} from 'react'
import {kstDay} from '../../app/dates'
import {useWav} from '../../app/wavState'
import {PhotoModal} from '../../components/Cards'
import {media, useFeed} from '../../data/DataSyncService'
import {publicUrl} from '../../data/feedValidation'
import type {Photo} from '../../data/model'
import {L} from '../../i18n/inline183'
import {useLocale} from '../../i18n/locale'
import {memberNames, optionsForMembers} from '../../i18n/records'
import {wording} from '../../i18n/wording.js'
import {useRoll} from '../records/roll'
import {capacity, creatorKey, photoIndex, readPlan, type Plan} from './creatorPlan221'
import {portraitPreviews} from './creatorPortrait221'
import './creator221.css'

const size = 12
const number = (i:number) => String(i+1).padStart(2,'0')
const title = (p:Photo) => wording(p.title)
const tags = (p:Photo) => memberNames(p.members) || L('멤버 태그 없음','No member tags','メンバータグなし')
const credit = (p:Photo) => p.credit || L('크레딧 확인 필요','Check credit','クレジット要確認')
const day = (p:Photo) => p.date || L('날짜 미상','Undated','日付不明')

function restore() {
  try {return {plan:readPlan(),local:true}}
  catch {return {plan:{edit:[],used:new Map<string,string>()} as Plan,local:false}}
}

function Preview({photo,measure}:{photo:Photo;measure?:(path:string,vertical:boolean)=>void}) {
  const [failed,setFailed] = useState('')
  const src = media(photo.image)
  return src && failed!==src ?
    <img src={src} alt={title(photo)} loading="lazy" referrerPolicy="no-referrer" decoding="async"
      onError={()=>setFailed(src)} onLoad={({currentTarget:img})=>{
        if (img.naturalWidth && photo.image) measure?.(photo.image,img.naturalHeight>img.naturalWidth)
      }}/> :
    <span className="cr221-missing">{title(photo)}</span>
}

export default function Creator221() {
  useLocale()
  const {value:{photos},status} = useFeed('archive')
  const {favorites} = useWav()
  const {ids} = useRoll()
  const [{plan,local},setState] = useState(restore)
  const [pool,setPool] = useState('studio')
  const [member,setMember] = useState('')
  const [portrait,setPortrait] = useState(false)
  const [usage,setUsage] = useState('new')
  const [vertical,setVertical] = useState(portraitPreviews)
  const [page,setPage] = useState(0)
  const [preview,setPreview] = useState<Photo>()
  const [notes,setNotes] = useState('')
  const [notice,setNotice] = useState('')
  const [undo,setUndo] = useState<Plan>()
  const sheet = useRef<HTMLElement>(null)
  const strip = useRef<HTMLElement>(null)
  const copyBox = useRef<HTMLTextAreaElement>(null)
  const index = useMemo(()=>photoIndex(photos),[photos])
  const saved = useMemo(()=>new Set(ids.map(index.key)),[ids,index])
  const edit = useMemo(()=>[...new Set(plan.edit.map(index.key))],[plan,index])
  const used = useMemo(()=>new Map([...plan.used].map(([id,date])=>[index.key(id),date])),[plan,index])
  const rows = useMemo(()=>index.rows.filter(([id,p])=>{
    if (pool==='studio' && (p.members.length!==1 || p.image?.startsWith('https:'))) return false
    if (pool==='saved' && !saved.has(id)) return false
    if (usage!=='all' && used.has(id)!==(usage==='used')) return false
    if (portrait && !vertical.has(p.image!)) return false
    if (member==='fav') return p.members.some(mid=>favorites.includes(mid))
    return !member || p.members.some(mid=>mid===member)
  }),[index,saved,pool,usage,used,portrait,vertical,member,favorites])
  const last = Math.max(0,Math.ceil(rows.length/size)-1)
  const current = Math.min(last,page)
  const selected = edit.map(id=>index.byId.get(id))
  const complete = !!edit.length && selected.every(Boolean)
  const fresh = edit.filter(id=>!used.has(id))
  const list = selected.map((p,i)=>p ? [
    number(i)+'   '+title(p), [day(p),tags(p),credit(p)].join(' / '),
    publicUrl(p.source)?p.source:''
  ].join('\n'):'').join('\n\n')
  useEffect(()=>{
    function sync(event:StorageEvent) {
      if (local && (!event.key || event.key===creatorKey)) {
        setState(restore()); setUndo(undefined); setNotice(''); setNotes('')
      }
    }
    window.addEventListener('storage',sync)
    return ()=>window.removeEventListener('storage',sync)
  },[local])

  function update(next:Plan) {
    let ok = local
    if (ok) try {localStorage.setItem(creatorKey,JSON.stringify({edit:next.edit,used:[...next.used]}))}
    catch {ok=false}
    setState({plan:next,local:ok})
    setNotes('');setNotice('');setUndo(undefined)
  }
  function toggle(id:string) {
    if (!edit.includes(id) && edit.length>=capacity) return
    update({used,edit:edit.includes(id)?edit.filter(x=>x!==id):[...edit,id]})
  }
  function move(i:number,offset:number) {
    if (i+offset<0 || i+offset>=edit.length) return
    const ordered = edit.slice()
    ordered.splice(i+offset,0,...ordered.splice(i,1))
    update({edit:ordered,used})
    requestAnimationFrame(()=>strip.current?.querySelectorAll('li')[i+offset]?.scrollIntoView({block:'nearest'}))
  }
  function mark() {
    if (!complete || !fresh.length) return
    const next = new Map(used)
    const date = kstDay()
    fresh.forEach(id=>next.set(id,date))
    update({used:next,edit:[]}); setUndo(plan)
    setNotice(L('사용 기록에 남겼어요','Marked as used','使用記録に保存しました')+'  '+date+' KST')
  }
  function measure(path:string,isPortrait:boolean) {
    if (vertical.has(path)===isPortrait) return
    setVertical(old=>{
      const next = new Set(old)
      if (isPortrait) next.add(path)
      else next.delete(path)
      return next
    })
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(list)
      setNotes('');setNotice(L('순서대로 출처를 복사했어요','Credits copied in order','並び順で出典をコピーしました'))
    } catch {
      setNotes(list); setNotice(L('아래 목록을 직접 복사해 주세요','Copy the list below manually','下のリストを手動でコピーしてください'))
      requestAnimationFrame(()=>{copyBox.current?.focus();copyBox.current?.select()})
    }
  }
  function resetFilters() {
    setMember('');setPortrait(false);setPage(0);setUsage('all');setPool('all')
  }
  function focus(node:HTMLElement|null) {
    node?.focus({preventScroll:true});node?.scrollIntoView({block:'start'})
  }

  return <><div className="cr221">
    <section ref={sheet} tabIndex={-1} className="cr221-sheet">
      <header>
        <div><small>CONTACT SHEET</small><h2>{L('눈길이 머문 사진','Photo picks','心に残った写真')}</h2></div>
        <button className="cr221-jump" onClick={()=>focus(strip.current)}>{L('구성 보기','View set','構成を見る')} {edit.length} / {capacity}</button>
      </header>
      <div className="cr221-filters">
        <select aria-label={L('사진 모음','Collection','写真一覧')} value={pool} onChange={e=>{setPool(e.target.value);setPage(0)}}>
          <option value="studio">{L('인물 셀렉트','Portrait picks','ポートレート特選')}</option>
          <option value="all">{L('전체 최신순','Latest first','すべて新着順')}</option>
          <option value="saved">{L('저장한 사진','Saved photos','保存した写真')}</option>
        </select>
        <select aria-label={L('멤버 태그','Member tag','メンバータグ')} value={member} onChange={e=>{setMember(e.target.value);setPage(0)}}>
          <option value="">{L('모든 멤버','All members','全メンバー')}</option>
          <option value="fav">{L('내 최애','My favorites','推し')}</option>
          {optionsForMembers().map(([id,label])=><option key={id} value={id}>{label}</option>)}
        </select>
        <select aria-label={L('사용 기록','Usage','使用記録')} value={usage} onChange={e=>{setUsage(e.target.value);setPage(0)}}>
          <option value="new">{L('미사용만','Unused only','未使用のみ')}</option>
          <option value="used">{L('사용한 사진','Used photos','使用済み')}</option>
          <option value="all">{L('사용 여부 전체','Any usage','すべての状態')}</option>
        </select>
        <button className="cr221-orient" aria-pressed={portrait} onClick={()=>{setPortrait(!portrait);setPage(0)}}>
          {L('세로 사진만','Portrait only','縦長のみ')}
        </button>
      </div>
      <div className="cr221-meta">
        <b>{rows.length.toLocaleString()}</b>
        <span>{portrait ? L('미리보기에서 세로로 확인된 사진만 보여요','Only previews verified as portrait are shown','プレビューで縦長と確認できた写真のみ表示') :
          L('사진을 눌러 크게 보고 출처를 확인하세요','Open a photo to inspect it and check the source','写真を開いて詳細と出典をご確認ください')}</span>
      </div>
      {status!=='live' && <p>{L('현재 불러온 자료만 보여요','Showing available records only','取得済みの資料のみ表示しています')}</p>}
      {rows.length===0 && <div className="cr221-empty">
        <p>{member==='fav' && !favorites.length ? L('멤버 프로필에서 최애를 등록해 주세요','Choose favorites in member profiles','プロフィールから推しを登録してください') :
          L('조건에 맞는 사진이 없어요','No matching photos','条件に合う写真がありません')}</p>
        <button onClick={resetFilters}>{L('전체 사진 보기','Show all photos','すべて表示')}</button>
      </div>}
      <div className="cr221-grid" data-feed={status}>
        {rows.slice(current*size,(current+1)*size).map(([id,p])=>{
          const i = edit.indexOf(id)
          return <article key={id} data-photo={id}>
            <button className="cr221-picture" onClick={()=>setPreview(p)} aria-label={title(p)}>
              <Preview photo={p} measure={measure}/>
              {i>=0 && <b>{number(i)}</b>}
            </button>
            <strong title={tags(p)}>{p.members.length?tags(p):title(p)}</strong>
            <span>{day(p)}</span>
            <button className="cr221-pick" aria-label={(i>=0?L('선택 해제','Remove','選択解除'):L('담기','Add','追加'))+' '+title(p)} aria-pressed={i>=0} disabled={i<0&&edit.length>=capacity} onClick={()=>toggle(id)}>
              {i>=0?L('선택 해제','Remove','選択解除'):L('담기','Add','追加')}
            </button>
            {used.has(id) && <div className="cr221-used">
              <span>{L('사용','Used','使用')} {used.get(id)}</span>
              <button onClick={()=>{const next=new Map(used);next.delete(id);update({edit,used:next});setUndo(plan);setNotice(L('미사용 사진으로 옮겼어요','Marked unused','未使用に戻しました'))}}>
                {L('미사용으로','Mark unused','未使用に戻す')}
              </button>
            </div>}
          </article>
        })}
      </div>
      {last>0 && <nav aria-label={L('사진 페이지','Photo pages','写真ページ')}>
        <button disabled={!current} onClick={()=>{setPage(current-1);focus(sheet.current)}}>{L('이전','Previous','前へ')}</button>
        <span>{current+1} / {last+1}</span>
        <button disabled={current>=last} onClick={()=>{setPage(current+1);focus(sheet.current)}}>{L('다음','Next','次へ')}</button>
      </nav>}
    </section>
    <aside className="cr221-strip" ref={strip} tabIndex={-1}>
      <header><small>CAROUSEL</small><b>{edit.length} / {capacity}</b></header>
      <h2>{L('한 편의 사진첩','Your edit','私のフォトブック')}</h2>
      <p>{L('첫 장은 표지가 돼요  사진을 나눌 때는 원 게시물의 이용 조건을 먼저 확인해 주세요','The first photo is your cover  Check each source for reuse terms before sharing','最初の写真が表紙です  共有前に元の投稿で利用条件をご確認ください')}</p>
      {edit.length===0 && <div className="cr221-cover">
        <i>01</i><span>{L('표지로 남기고 싶은 사진을 담아 주세요','Choose a photo for the cover','表紙にしたい写真を選んでください')}</span>
      </div>}
      <ol>{edit.map((id,i)=>{
        const p = selected[i]
        return <li key={id} data-photo={id}>
          <div>
            <b>{number(i)} {i===0 && L('표지','Cover','表紙')}</b>
            {p && <button className="cr221-thumb" onClick={()=>setPreview(p)} aria-label={title(p)}><Preview photo={p}/></button>}
          </div>
          <div>
            {p ? <>
              <strong>{title(p)}</strong>
              <span>{L('기록일','Record date','記録日')} {day(p)}</span>
              <span>{L('태그','Tags','タグ')} {tags(p)}</span>
              <span>{wording(credit(p))}</span>
              {publicUrl(p.source) && <a href={p.source} target="_blank" rel="noopener noreferrer">{L('출처 확인','Check source','出典を見る')}</a>}
            </> : <strong>{L('자료 확인 대기','Record unavailable','資料を確認中')}</strong>}
            {used.has(id) && <b>{L('사용','Used','使用')} {used.get(id)}</b>}
          </div>
          <div className="cr221-order">
            <button disabled={!i} onClick={()=>move(i,-1)}>{L('앞으로','Earlier','前へ')}</button>
            <button disabled={i===edit.length-1} onClick={()=>move(i,1)}>{L('뒤로','Later','後へ')}</button>
            <button onClick={()=>toggle(id)}>{L('빼기','Remove','外す')}</button>
          </div>
        </li>
      })}</ol>
      <div className="cr221-actions">
        <button disabled={!complete} onClick={copy}>{L('출처 목록 복사','Copy credits','出典一覧をコピー')}</button>
        <button disabled={!complete||!fresh.length} onClick={mark}>{L('사용 기록 후 비우기','Mark used and clear','使用済みにして空にする')}</button>
      </div>
      <div role="status">{notice} {undo && <button onClick={()=>update(undo)}>{L('실행 취소','Undo','元に戻す')}</button>}</div>
      {notes && <textarea aria-label={L('출처 목록','Source list','出典一覧')} ref={copyBox} value={list} readOnly rows={6}/>}
      <p>{local?L('이 브라우저에만 저장돼요  자동으로 게시되지 않아요','Saved in this browser only  Nothing is posted automatically','このブラウザにのみ保存されます  自動投稿はありません'):
        L('저장할 수 없어 이 화면에서만 유지돼요','Storage unavailable  Changes last until you leave','保存できないためこの画面でのみ保持されます')}</p>
      <footer>
        <button onClick={()=>{setPool('all');setMember('');setPortrait(false);setUsage('used');setPage(0);focus(sheet.current)}}>
          {L('사용 기록','Used photos','使用記録')} {used.size}
        </button>
        <button onClick={()=>focus(sheet.current)}>{L('사진 고르기','Pick photos','写真を選ぶ')}</button>
      </footer>
    </aside>
  </div>
    {preview && <PhotoModal photo={preview} onClose={()=>setPreview(undefined)}/>}
  </>
}
