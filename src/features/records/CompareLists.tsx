import { wording } from '../../i18n/wording.js'
import {useMemo,useState} from 'react'
import {useWav,toggleItem} from '../../app/wavState'
import {tradeTokens} from '../trade/matching'
import {decodeShare} from '../share/codec'
import {L,num} from '../os/common'
import type {Objekt} from '../../data/model'
import {collectionDiff} from './collection'
import {href} from '../../app/routes'
import {LazyImage} from '../../components/ui'
type List={owned:string[];wish:string[]}
function unpack(line:string):List{
 if(line.length>4200)throw Error()
 if(!line.includes('w1-')){
   const u=new URL(line,location.origin)
   if(!/^#\/home\/os\/trade\?/.test(u.hash))throw Error()
   const lists=(new URLSearchParams(u.hash.split('?')[1]).get('list')||'').split('~')
   if(lists.length!==2)throw Error()
   const [owned,wish]=lists.map(s=>s?s.split(','):[])
   if(!owned.length&&!wish.length||owned.length>24||wish.length>24||[...owned,...wish].some(id=>!/^[-\w:]{3,145}$/.test(id)))throw Error()
   return {owned,wish}
 }
 const tokens=tradeTokens(line)
 if(tokens.length!==1)throw Error()
 return decodeShare(tokens[0].token)
}
export default function CompareLists({cards}:{cards:Objekt[]}){
 const w=useWav()
 const [a,left]=useState(''),[b,right]=useState('')
 const [lists,load]=useState<[List|null,List]>()
 const [problem,fail]=useState(false),[field,choose]=useState<'owned'|'wish'>('owned')
 const [scope,show]=useState<'onlyA'|'onlyB'|'shared'>('onlyB')
 const [take,more]=useState(12)
 const index=useMemo(()=>new Map(cards.map(o=>[o.id,o])),[cards])
 const diff=useMemo(()=>lists?collectionDiff(lists[0]?.[field]??Object.keys(w[field]),lists[1][field]):null,[lists,field,w])
 function run(){
  fail(false);more(12)
  try{load([a.trim()?unpack(a.trim()):null,unpack(b.trim())])}catch{fail(true);load(undefined)}
 }
 return <div className="recordShelf">
 <p>{L('A를 비워 두면 내 목록과 비교해요 이 플랫폼의 공유 링크를 기기에서만 읽습니다 선택해서 공유한 카드만 비교할 수 있어요','Leave A blank to use your list Links from this platform are read locally and include only shared cards','Aが空欄なら自分の一覧と比較します。このサイトの共有リンク内のカードだけを端末で読み込みます')}</p>
 <div className="twoLists">
 {([a,b]).map((line,i)=><label key={i}>{i?'B':'A'}　{i?L('비교할 링크','Shared link','比較リンク'):L('내 목록 또는 링크','My list or link','自分の一覧またはリンク')}
 <textarea rows={2} value={line} spellCheck={false} maxLength={4201} onChange={e=>{(i?right:left)(e.target.value);load(undefined);fail(false)}}/></label>)}
 </div>
 <div className="recTools"><button disabled={!b.trim()} onClick={run}>{L('목록 비교','Compare lists','一覧比較')}</button>
 <a href={href('my','share')}>{L('내 링크 만들기','Create a link','リンク作成')}</a>
 <a href={href('my','trade')}>{L('교환표','Trade sheet','交換表')}</a></div>
 {problem&&<p role="alert">{L('링크를 읽지 못했어요 각 칸에 24TH 링크 한 개를 넣어 주세요','Enter one valid 24TH link per field','各欄に有効な24THリンクを1つ入れてください')}</p>}
 {diff&&<>
 <div className="recTools">{(['owned','wish'] as const).map(k=><button key={k} aria-pressed={field===k} onClick={()=>{choose(k);more(12)}}>{k==='owned'?L('소장','Owned','所持'):L('위시','Wishes','希望')}</button>)}</div>
 <div className="recTools">{(['onlyA','shared','onlyB'] as const).map((k,i)=><button key={k} aria-pressed={scope===k} onClick={()=>{show(k);more(12)}}>{[L('A에만','A only','Aのみ'),L('공통','Both','共通'),L('B에만','B only','Bのみ')][i]} {num(diff[k].length)}</button>)}</div>
 <div className="recordChoices">{diff[scope].slice(0,take).map(id=>{
  const o=index.get(id)
  return o?<button key={id} disabled={!!w.owned[id]||!!w.wish[id]} onClick={()=>{if(!w.owned[id]&&!w.wish[id])toggleItem('wish',id)}}>
  <LazyImage as="span" aspect="2/3" src={o.image} backup={o.original} alt=""/><span>{wording(o.title)}<br/>{w.owned[id]?L('소장 중','Owned','所持'):w.wish[id]?L('위시 등록됨','Wished','希望済み'):L('＋ 위시','＋ Wish','＋ 希望')}</span></button>:<small key={id}>{id} {L('도감 미확인','Not in catalog','未確認')}</small>
 })}</div>
 {take<diff[scope].length&&<button className="recButton" onClick={()=>more(take+12)}>{L('더 보기','More','さらに表示')}</button>}
 </>}
 </div>
}
