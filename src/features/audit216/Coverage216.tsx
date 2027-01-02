import {useEffect,useState} from 'react'
import {kstTimestamp} from '../../app/dates'
import {href} from '../../app/routes'
import {asset} from '../../data/DataSyncService'
import {L,num} from '../os/common'
import './coverage216.css'

const keys=['blog','youtube','ig','x','room','one'] as const
type Key=typeof keys[number]
type Row={count:number;state:string;latest:string|null;successAt:string|null;checkedAt:string|null;via:string;posts?:number}
type Doc={schema:1;generated:string;rows:Record<Key,Row>;albums:number;reels:number;totals:{photos:number;videos:number};gaps:{undatedPhotos:number;undatedVideos:number;notTagged:number;unavailable:number}}
const count=(v:number)=>Number.isSafeInteger(v)&&v>=0
const stamp=(v:string|null)=>v===null||typeof v==='string'&&Number.isFinite(Date.parse(v))
function parse(d:Doc){
 if(d?.schema!==1||!d.generated||!stamp(d.generated)||!d.rows||!count(d.albums)||!count(d.reels)||!count(d.totals?.photos)||!count(d.totals?.videos)||
   !count(d.gaps?.undatedPhotos)||!count(d.gaps?.undatedVideos)||!count(d.gaps?.notTagged)||!count(d.gaps?.unavailable))throw Error()
 for(const k of keys){
  const r=d.rows[k]
  if(!r||!count(r.count)||!stamp(r.successAt)||!stamp(r.checkedAt)||!stamp(r.latest)||
    !['ok','failed','stale','partial','unknown','off'].includes(r.state)||(['x','room'].includes(k)&&!count(r.posts!)))throw Error()
 }
 return d
}
const date=(v:string|null,now:number)=>v&&Date.parse(v)<=now?(kstTimestamp(v)??'—'):'—'
function status(k:Key,r:Row,now:number,retained:boolean){
 const n=Date.parse(r.successAt??'')
 if(retained)return L('저장본','Saved','保存分')
 if(r.state==='off')return L('자동 수집 꺼짐','Auto sync off','自動取得オフ')
 if(r.state==='failed'||r.state==='stale')return L('이전 자료 유지','Last known','前回分を維持')
 if(r.state==='partial')return L('일부 확인','Partial','一部確認')
 if(r.state!=='ok'||!Number.isFinite(n)||n>now)return L('확인 필요','Unverified','未確認')
 return now-n>(['x','room','one'].includes(k)?8:2)*3600000?L('확인 지연','Overdue','確認遅延'):L('수집 확인','Checked','確認済み')
}
type Props={epoch:number;now:number;offline:boolean;archive?:number;videos?:number}
export default function Coverage216({epoch,now,offline,archive,videos}:Props){
 const [doc,set]=useState<Doc>(),[failed,fail]=useState(false)
 useEffect(()=>{
  let active=true,loading=false
  const ctl=new AbortController()
  async function check(){
   if(loading||document.hidden)return
   loading=true
   try{
    const response=await fetch(asset('data/coverage216.json'),{signal:AbortSignal.any([ctl.signal,AbortSignal.timeout(10000)]),credentials:'omit',cache:'no-store'})
    if(!response.ok)throw Error()
    const raw=await response.text()
    if(raw.length>30000)throw Error()
    const d=parse(JSON.parse(raw))
    if(active){set(d);fail(false)}
   }catch{if(active)fail(true)}finally{loading=false}
  }
  void check()
  const t=setInterval(check,300000)
  document.addEventListener('visibilitychange',check)
  return ()=>{active=false;ctl.abort();clearInterval(t);document.removeEventListener('visibilitychange',check)}
 },[epoch,offline])
 const names={blog:L('공식 블로그','Official blog','公式ブログ'),youtube:'tripleS YouTube',ig:'Instagram',x:L('공식 X','Official X','公式X'),room:'COSMO Room',one:'1theK Originals'}
 const links={blog:href('home','blog'),youtube:href('media','official'),ig:href('media','instagram'),x:href('archive','social',{source:'x'}),room:href('archive','social',{source:'room'}),one:href('media','all',{q:'1theK Originals'})}
 const photos=(n:number)=>num(n)+L('장',' photos','枚')
 const posts=(n:number)=>num(n)+L('건',' posts','件')
 const mismatch=doc&&((archive!==undefined&&archive!==doc.totals.photos)||(videos!==undefined&&videos!==doc.totals.videos))
 const retained=offline||failed||!!mismatch
 return <section className="coverage216">
  <header><div><small>COLLECTION</small><h3>{L('사진과 영상 수집 현황','Photo and video sources','写真と映像の収集状況')}</h3></div>
   {doc&&<time>{L('배포 자료 점검','Snapshot check','データ確認')}　{date(doc.generated,now)}</time>}</header>
  {!doc?<p>{failed?L('수집 기록을 불러오지 못했어요','Source log unavailable','取得記録を読み込めません'):L('수집 기록을 확인하고 있어요','Loading source log','取得記録を確認中')}</p>:<>
   {retained&&<p role="status">{L('저장된 점검 결과예요  최신 수집 여부는 다시 확인해 주세요','Saved report  Refresh to confirm the latest status','保存された記録です　最新状況は再確認してください')}</p>}
   <div className="coverageRows216">{keys.map(k=>{
    const r=doc.rows[k],state=status(k,r,now,retained)
    const total=k==='blog'?posts(doc.albums)+'　'+photos(r.count):k==='ig'?posts(r.count)+'　'+L('영상 ','Videos ','動画 ')+doc.reels:
     k==='x'||k==='room'?posts(r.posts!)+'　'+photos(r.count):num(r.count)+L('편',' videos','本')
    return <a key={k} data-provider={k} href={links[k]} data-state={retained?'saved':r.state}>
     <div><strong>{names[k]}</strong><b>{state}</b></div>
     <div className="coverageCount216">{total}</div>
     <div><span>{L('최근 게시일','Latest post','最新投稿日')}</span><time>{r.latest??'—'}</time></div>
     <div><span>{L('마지막 성공','Last success','最終成功')}</span><time>{date(r.successAt,now)}</time></div>
    </a>
   })}</div>
   <p>{L('Room은 X에 공개된 팬 공유 사진만 모아요  Instagram은 최근 공식 게시물 기준이에요','Room includes only fan photos shared publicly on X  Instagram counts recent official posts','RoomはXで公開されたファンの写真のみ、Instagramは直近の公式投稿を集計しています')}</p>
   <details><summary>{L('확인이 더 필요한 기록','Records to review','要確認の記録')}</summary>
    <p>{L('날짜 미확인 사진 ','Undated photos ','日付不明の写真 ')}{num(doc.gaps.undatedPhotos)}　{L('날짜 미확인 영상 ','Undated videos ','日付不明の動画 ')}{num(doc.gaps.undatedVideos)}</p>
    <p>{L('멤버 태그 없는 사진 ','Photos without member tags ','メンバータグなしの写真 ')}{num(doc.gaps.notTagged)}　{L('이용 불가 표시 영상 ','Videos marked unavailable ','利用不可の動画 ')}{num(doc.gaps.unavailable)}</p>
    <p>{L('단체 사진도 포함해요  근거가 없는 촬영일이나 멤버는 비워 뒀어요','Group photos are included  Unconfirmed dates and member tags are left blank','集合写真も含みます　未確認の日付やメンバーは空欄です')}</p>
    {keys.map(k=><p key={k}>{names[k]}　{L('마지막 시도','Last attempt','最終確認')}　{date(doc.rows[k].checkedAt,now)}</p>)}
   </details>
  </>}
 </section>
}
