import {useDeferredValue,useMemo,useState} from 'react'
import {useFeed} from '../../data/DataSyncService'
import {members,watchAt} from '../../data/catalog'
import {memberName,recordText} from '../../i18n/records'
import {href} from '../../app/routes'
import {Pagination,usePagination} from '../../components/ui'
import {PhotoCard,VideoCard,PhotoModal,VideoModal} from '../../components/Cards'
import {outfit} from '../command/scenes'
import {L,num,CopyLink,storageWarning} from '../os/common'
import {download} from './Correction'
import {useRoll} from './roll'
import {empty,initial,result,pureMedia,recordYear,type Moment,type Filter} from './timeline'
import './roll.css'

const looks=()=>new Map([
 ['pinkHair',L('분홍 머리','Pink hair','ピンクの髪')],['blackHair',L('검은 머리','Black hair','黒髪')],
 ['pink',L('분홍 옷','Pink outfit','ピンクの服')],['white',L('흰 옷','White outfit','白い服')],['black',L('검은 옷','Black outfit','黒い服')],
 ['blue',L('파란 옷','Blue outfit','青い服')],['red',L('빨간 옷','Red outfit','赤い服')],['cap',L('모자','Hat','帽子')],
 ['tie',L('넥타이','Tie','ネクタイ')],['jacket',L('재킷','Jacket','ジャケット')],['dress',L('원피스','Dress','ワンピース')],
 ['skirt',L('치마','Skirt','スカート')],['denim',L('데님','Denim','デニム')],['plaid',L('체크','Plaid','チェック')],['uniform',L('교복','Uniform','制服')]
])
function review(rows:Moment[]){
 const quote=(s:string)=>'"'+(/^[\s=+@-]/.test(s)?"'":'')+s.replaceAll('"','""')+'"'
 const list=rows.filter(x=>!x.members.length||!x.date).map(x=>[x.id,x.kind,x.title,x.members.join(' '),x.date||'',recordYear(x),x.kind==='photo'?x.source:watchAt(x.id),
   x.kind==='photo'?'':x.memberBasis||x.descriptionState||(x.members.length?'credited':'pending'),
   x.kind==='photo'?'':x.tagged?.join(' ')||''])
 download('\ufeff'+[['ID','Type','Title','Members','Date','Year','Source','CreditStatus','MentionedIDs'],...list].map(row=>row.map(quote).join(',')).join('\r\n'),'WAV-review.csv','text/csv')
}
export default function Timeline({query}:{query:URLSearchParams}){
 const photos=useFeed('archive'),videos=useFeed('videos')
 const {ids,volatile,local}=useRoll()
 const [f,set]=useState(()=>initial(query)),[opened,open]=useState<Moment>()
 const [expanded,expand]=useState(false)
 const deferred=useDeferredValue(f)
 const {index,eras,years,styles}=useMemo(()=>{
   const data:Moment[]=[...photos.value.photos,...videos.value.items]
   if(f.mode==='saved'&&local.length){
    const known=new Set(photos.value.photos.map(x=>x.id))
    data.push(...local.filter(p=>!known.has(p.id)))
   }
   const names=new Map(members.map(m=>[m.id,[m.id,m.ko,m.en,m.fullNameEn,memberName(m)].join(' ')]))
   const eras=new Set<string>(),years=new Set<string>(),styles=new Set<string>()
   const index=data.map(item=>{
    if(item.era)eras.add(item.era)
    if(recordYear(item))years.add(recordYear(item))
    const tags=item.kind==='photo'?outfit(item.id):[]
    for(const t of tags)styles.add(t)
    const words=[item.title,item.era,item.date,item.members.map(id=>names.get(id)).join(' '),item.kind==='photo'?item.collection:item.channel].join(' ').normalize('NFKC').toLowerCase()
    return {item,words,looks:tags,pure:pureMedia(item)}
   })
   return {index,eras:[...eras].sort(),years:[...years].sort().reverse(),styles}
 },[photos.value,videos.value,local,f.mode==='saved'])
 const rows=useMemo(()=>result(index,deferred,ids),[index,deferred,ids])
 const shots=useMemo(()=>rows.filter(x=>x.kind==='photo'),[rows])
 const pending=photos.status==='fallback'||videos.status==='fallback'
 const key=JSON.stringify(deferred)
 const page=usePagination(rows,key,18)
 const active=f.mode==='saved'
 const patch=(next:Partial<Filter>)=>set(old=>({...old,...next}))
 const membersList=(exclude='')=>members.filter(m=>m.id!==exclude).map(m=><option key={m.id} value={m.id}>{m.id} {memberName(m)}</option>)
 const modes=[['',L('전체','All','すべて')],['photo',L('사진','Photos','写真')],['video',L('영상','Videos','動画')],['saved',L('내 사진첩','My album','マイアルバム')]]
 const missing=rows.filter(x=>!x.members.length).length
 const undated=rows.filter(x=>!x.date).length
 const share=href('archive','photos',Object.fromEntries(Object.entries(f).filter(([,v])=>!!v)))
 return <section className="wavRoll">
 <header>
  <h2>{active?L('내 사진첩','My album','マイアルバム'):L('사진과 영상','Photos and videos','写真と動画')}</h2>
  <div className="rollModes">{modes.map(([id,title])=><button type="button" key={id} aria-pressed={f.mode===id} onClick={()=>set(id==='saved'?{...empty,mode:id,order:'saved'}:{...f,mode:id,scope:id==='photo'&&f.scope==='description'?'':f.scope,look:id==='photo'?f.look:'',order:active?'':f.order})}>{title}{id==='saved'?' '+num(ids.length):''}</button>)}</div>
 </header>
 <p>{active?L('사진을 열고 ‘사진첩에 보관’을 누르면 이 브라우저에 남아요.','Open a photo to save it in this browser.','写真を開き、このブラウザのアルバムに保存できます。'):L('한 명을 고르거나, 함께 보고 싶은 두 명을 골라 보세요. 같은 컷으로 확인된 사진은 한 번만 보여 드려요.','Pick one or two members. Matched copies appear once.','メンバーを1人、または2人選べます。同じ写真は1枚にまとめています。')}</p>
 {volatile&&active&&<p role="alert">{storageWarning()}</p>}
 <div className="rollFields">
  <label>{L('멤버','Member','メンバー')}<select value={f.member} onChange={e=>patch({member:e.target.value,with:'',scope:f.scope==='unknown'||f.scope==='pair'?'':f.scope})}><option value="">{modes[0][1]}</option>{membersList()}</select></label>
  <label>{L('함께 나온 멤버','With','一緒に写るメンバー')}<select disabled={!f.member} value={f.with} onChange={e=>patch({with:e.target.value,scope:''})}><option value="">{L('선택 안 함','Anyone','指定なし')}</option>{membersList(f.member)}</select></label>
  <label>{L('범위','Scope','範囲')}<select value={f.scope} onChange={e=>patch({scope:e.target.value,...(e.target.value==='description'?{look:''}:{})})}>
    <option value="">{f.with?L('단체 포함','Include groups','集合も含む'):modes[0][1]}</option>
    <option value="pair">{L('두 명만','Duos only','2人のみ')}</option>
    {!f.with&&<option value="solo">{L('한 명만','Solo only','1人のみ')}</option>}
    {!f.member&&<><option value="tagged">{L('멤버 태그 있음','Tagged','タグあり')}</option><option value="unknown">{L('멤버 미확인','No member tags','メンバー未確認')}</option></>}
    <option value="sourced">{L('태그 출처 있음','Sourced tags','出典付きタグ')}</option>
    {(!f.mode||f.mode==='video')&&<option value="description">{L('영상 설명란 태그','Video description tags','動画の概要欄タグ')}</option>}
    <option value="nodate">{L('날짜 미확인','No exact date','日付未確認')}</option>
  </select></label>
  <label>{L('제목·멤버 검색','Search titles or members','タイトル・メンバー検索')}<input type="search" maxLength={125} value={f.q} onChange={e=>patch({q:e.target.value})}/></label>
 </div>
 <details className="moreRoll" open={expanded} onToggle={e=>expand(e.currentTarget.open)}>
  <summary>{L('날짜 · 활동기 · 착장과 머리색','Date, era and styling','日付・活動期・衣装と髪色')}{[f.year,f.date,f.era,looks().get(f.look)].filter(Boolean).map(x=><b key={x}>{x}</b>)}</summary>
  <div className="rollFields">
   <label>{L('연도','Year','年')}<select value={f.year} onChange={e=>patch({year:e.target.value,date:''})}><option value="">{modes[0][1]}</option>{years.map(y=><option key={y}>{y}</option>)}</select></label>
   <label>{L('하루만 보기','Exact day','日付指定')}<input type="date" value={f.date} onChange={e=>patch({date:e.target.value,year:'',scope:f.scope==='nodate'?'':f.scope})}/></label>
   <label>{L('활동기','Era','活動期')}<select value={f.era} onChange={e=>patch({era:e.target.value})}><option value="">{modes[0][1]}</option>{eras.map(x=><option key={x} value={x}>{recordText(x)}</option>)}</select></label>
   <label>{L('착장과 머리색 · 사진','Style · photos','衣装と髪色・写真')}<select value={f.look} onChange={e=>patch({look:e.target.value,scope:e.target.value&&f.scope==='description'?'':f.scope,mode:active?'saved':e.target.value?'photo':f.mode})}><option value="">{modes[0][1]}</option>{[...looks()].filter(([id])=>styles.has(id)).map(([id,k])=><option key={id} value={id}>{k}</option>)}</select></label>
  </div>
  <p>{L('날짜는 각 자료의 기록일이나 게시일이에요. 착장과 머리색은 확인한 사진만 나와요.','Dates reflect records or publication. Styling covers reviewed photos only.','日付は記録日または公開日です。衣装と髪色は確認した写真に限ります。')}</p>
 </details>
 {!active&&<div className="rollModes"><button type="button" aria-pressed={f.pure==='1'} onClick={()=>patch({pure:f.pure?'':'1'})}>
   {f.pure?'✓ ':''}{L('인스타 제외','Exclude Instagram','Instagram を除く')}
 </button>{f.pure&&<small>{L('출처에 인스타그램이 표시된 자료와 열 수 없는 항목을 제외해요.','Hides marked Instagram sources and unavailable items.','Instagram と明記された資料と閲覧不可の項目を除きます。')}</small>}</div>}
 <div className="rollBar">
  <span aria-live="polite">{pending?L('기본 자료로 표시 중','Showing sample data','基本データを表示中'):L('사진 '+num(shots.length)+'장 · 영상 '+num(rows.length-shots.length)+'편',num(shots.length)+' photos · '+num(rows.length-shots.length)+' videos','写真 '+num(shots.length)+'枚 · 動画 '+num(rows.length-shots.length)+'本')}</span>
  <select aria-label={L('정렬','Sort','並び順')} value={f.order} onChange={e=>patch({order:e.target.value})}>
   {active&&<option value="saved">{L('최근 보관순','Recently saved','保存順')}</option>}
   <option value="">{L('최신순','Newest','新しい順')}</option><option value="old">{L('오래된 순','Oldest','古い順')}</option>
  </select>
  {!active&&<CopyLink key={share} url={new URL(share,location.href).href}/>}
  <button type="button" onClick={()=>set(active?{...empty,mode:'saved',order:'saved'}:empty)}>{L('초기화','Reset','リセット')}</button>
 </div>
 <div ref={page.section} className="rollGrid" aria-busy={deferred!==f}>
  {page.rows.map(x=>x.kind==='photo'?<PhotoCard key={x.id} photo={x} open={()=>open(x)}/>:<VideoCard key={x.id} video={x} open={()=>open(x)}/>)}
 </div>
 {!rows.length&&!pending&&<p className="rollEmpty">{active&&!ids.length?L('아직 보관한 사진이 없어요.','No photos saved yet.','まだ保存した写真はありません。'):L('이 조건에 맞는 기록이 없어요.','No matching records.','該当する記録がありません。')}</p>}
 <Pagination page={page.page} size={page.size} total={rows.length} change={page.move}/>
 {!pending&&!!rows.length&&<details className="rollReview"><summary>{L('이 목록에서 더 확인할 기록','Records for review','この一覧の未確認記録')}</summary>
  <p>{L('멤버 태그 없음','No member tags','メンバータグなし')} {num(missing)} · {L('정확한 날짜 없음','No exact day','日付なし')} {num(undated)}</p>
  <p>{L('게시물에 이름이 있어도 사진 한 장의 멤버가 확인되지 않으면 비워 둬요.','Album credits alone do not identify people in a single photo.','アルバムの参加者を各写真のメンバーにはしていません。')}</p>
  {!!(missing||undated)&&<button className="button" onClick={()=>review(rows)}>{L('확인할 목록 저장','Save review list','確認リストを保存')} (.csv)</button>}
 </details>}
 {opened&&(opened.kind==='photo'?<PhotoModal photo={opened} photos={shots} select={open} onClose={()=>open(undefined)}/>:<VideoModal video={opened} onClose={()=>open(undefined)}/>)}
 </section>
}
