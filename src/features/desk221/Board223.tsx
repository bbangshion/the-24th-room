import {useState} from 'react'
import {href} from '../../app/routes'
import {asset} from '../../data/DataSyncService'
import {members,memberIndex} from '../../data/catalog'
import type {MemberId} from '../../data/model'
import {memberName} from '../../i18n/records'
import {kstTimestamp} from '../../app/dates'
import {L} from '../../i18n/inline183'
import {usePicks212} from '../brief/picks212'
import {albumPortrait,firstLook,focusPoint} from '../members/portraitSet205'
import {cast223,playlist223,source223,useReplays223,type Episode223} from './replays223'
import './board223.css'

const name=(id:MemberId)=>memberName(memberIndex.get(id)!)
function Portrait({id,hero}:{id:MemberId;hero:boolean}){
 const m=memberIndex.get(id)!
 const i=firstLook[m.index-1]
 return <img alt="" src={asset(albumPortrait(m,i,hero))} loading={hero?'eager':'lazy'} style={{objectPosition:focusPoint(m,i)+' 26%'}}/>
}
function Roles({label,ids}:{label:string;ids:MemberId[]}){
 if(!ids.length)return null
 return <div className="credit223"><span>{label}</span><div>{ids.map(id=><a key={id} href={href('members',id)} data-wav-member={id}>{name(id)}</a>)}</div></div>
}
function Episode({ep,hero}:{ep:Episode223;hero:boolean}){
 const link='https://www.youtube.com/watch?v='+ep.id+'&list='+playlist223
 const cast=cast223(ep)
 const portrait=(ep.hosts.length?ep.hosts:cast).slice(0,hero?3:2)
 const title=ep.label||ep.title
 const hosts=ep.hosts.map(name).join('  ')
 return <article className={hero?'cover223':'item223'} data-replay={ep.id}>
  <a className="photo223" aria-label={L('다시보기','Replay','アーカイブ')+' '+title} href={link} target="_blank" rel="noopener noreferrer">
   {portrait.map(id=><Portrait id={id} hero={hero} key={id}/>)}
  </a>
  <div className="copy223">
   <div className="dates223">
    {ep.day&&<time dateTime={ep.day}>{ep.day.replaceAll('-',' / ')}　{L('방송','Show','配信')}</time>}
    {hero&&<span>{L('최근 영상','Latest match','新着動画')}</span>}
   </div>
   <h3><a href={link} target="_blank" rel="noopener noreferrer" title={ep.title}>{hero&&hosts?hosts:title}</a></h3>
   {hero&&hosts&&<p className="original223"><span>{L('영상 제목','Video title','動画タイトル')}</span> {title}</p>}
   <div className="credits223">
    <Roles label={L('진행','Hosts','配信者')} ids={ep.hosts}/>
    <Roles label={L('중간 합류','Joined later','途中参加')} ids={ep.joined||[]}/>
    <Roles label={L('함께 출연','Guests','ゲスト')} ids={ep.guests.filter(id=>!ep.joined?.includes(id))}/>
    <Roles label={L('목소리 출연','Voice only','声のみ')} ids={ep.voices}/>
   </div>
   <time className="upload223" dateTime={ep.publishedAt}>{L('업로드','Uploaded','公開')}　{kstTimestamp(ep.publishedAt)}</time>
   {hero&&<a className="watch223" href={link} target="_blank" rel="noopener noreferrer">{L('YouTube에서 보기','Watch on YouTube','YouTube で見る')}</a>}
  </div>
  {!hero&&<a className="view223" target="_blank" rel="noopener noreferrer" href={link} aria-label={L('YouTube에서 보기','Watch on YouTube','YouTube で見る')+' '+title}>YouTube</a>}
 </article>
}
export function Board223(){
 const {items,busy,error,retry}=useReplays223()
 const {ids}=usePicks212()
 const [filter,set]=useState('')
 const [limit,expand]=useState(5)
 const rows=items.filter(ep=>!filter||cast223(ep).some(id=>filter==='four'?ids.includes(id):filter===id))
 return <section className="public223" aria-labelledby="publicHeading223">
   <div className="publicHead223">
    <div><div className="kicker223">COSMO LIVE</div>
     <h2 id="publicHeading223">{L('다시보기','Replays','アーカイブ')}</h2></div>
    <div className="tools223">
     <select aria-label={L('참여 멤버','Participants','参加メンバー')} value={filter} onChange={e=>{set(e.target.value);expand(5)}}>
       <option value="">{L('전체 멤버','All members','全メンバー')}</option>
       <option value="four">MY FOUR</option>
       {members.map(m=><option key={m.id} value={m.id}>{m.id}　{memberName(m)}</option>)}
     </select>
     <button className="check223" onClick={retry} disabled={busy}>{L('새로고침','Refresh','更新')}</button>
    </div>
   </div>
   <div role="status" className="hint223">
    {error?(items.length?L('최근에 불러온 목록을 보여드려요','Showing the last saved list','前回の一覧を表示しています'):L('목록을 가져오지 못했어요  아래에서 원본을 열어 주세요','Unable to load the list  Open the playlist below','一覧を取得できません  下の再生リストをご覧ください')):
     !rows.length?(busy?L('다시보기를 불러오고 있어요','Loading replays','読み込み中'):L('최근 목록에 해당하는 영상이 없어요','No matching replays in this list','該当する動画はありません')):''}
   </div>
   {rows.slice(0,limit).map((e,i)=><Episode key={e.id} ep={e} hero={!i}/>)}
   {rows.length>limit&&<button className="more223" onClick={()=>expand(n=>n+5)}>{L('더 보기','More','もっと見る')}　{limit} / {rows.length}</button>}
   <footer className="source223">
    <span>{L('주주님의 재생목록에 공개된 영상 기준이에요','Public uploads from 주주 on YouTube','주주 さんの公開プレイリストより')}</span>
    <a href={source223} target="_blank" rel="noopener noreferrer">{L('전체 재생목록','Full playlist','再生リスト')}</a>
   </footer>
 </section>
}
