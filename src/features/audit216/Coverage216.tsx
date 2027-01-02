import {useEffect,useState} from 'react'
import {kstTimestamp} from '../../app/dates'
import {href} from '../../app/routes'
import {asset} from '../../data/DataSyncService'
import {L,num} from '../os/common'
import {release220,monitor220,proof220,matches220,type Monitor220,type Proof220,type Release220} from './receipts220'
import Status220 from './Status220'
import './coverage216.css'

const keys=['blog','youtube','ig','x','room','one'] as const
type Key=typeof keys[number]
type Row={count:number;state:string;latest:string|null;successAt:string|null;checkedAt:string|null;via:string;posts?:number;mode?:string;throughAt?:string|null;ingestedAt?:string|null;reason?:string|null;history?:string}
type Doc={schema:1;generated:string;rows:Record<Key,Row>;albums:number;reels:number;totals:{photos:number;videos:number};gaps:{undatedPhotos:number;undatedVideos:number;notTagged:number;unavailable:number}}
const count=(v:number)=>Number.isSafeInteger(v)&&v>=0
const stamp=(v:string|null)=>v===null||typeof v==='string'&&Number.isFinite(Date.parse(v))
function parse(d:Doc){
 if(d?.schema!==1||!d.generated||!stamp(d.generated)||!d.rows||!count(d.albums)||!count(d.reels)||!count(d.totals?.photos)||!count(d.totals?.videos)||
   !count(d.gaps?.undatedPhotos)||!count(d.gaps?.undatedVideos)||!count(d.gaps?.notTagged)||!count(d.gaps?.unavailable))throw Error()
 for(const k of keys){
  const r=d.rows[k]
  if(!r||!count(r.count)||!stamp(r.successAt)||!stamp(r.checkedAt)||!stamp(r.latest)||!stamp(r.throughAt??null)||!stamp(r.ingestedAt??null)||
    !['ok','failed','stale','partial','unknown','off'].includes(r.state)||(['x','room'].includes(k)&&!count(r.posts!)))throw Error()
 }
 return d
}
const date=(v:string|null|undefined,now:number)=>v&&Date.parse(v)<=now?(kstTimestamp(v)?.replaceAll('.','-')??'—'):'—'
function reason(k:Key,r:Row){
 if(k==='ig'&&r.state==='ok'&&r.history==='partial')return L('최근 게시물 확인　이전 기록은 일부 확인','Recent posts checked　History incomplete','新着を確認　過去の記録は一部のみ')
 switch(r.reason){
  case 'credits':return L('이용 잔액 확인 필요','Check API balance','利用残高を確認')
  case 'auth':return L('연결 권한 확인 필요','Check read access','読み取り権限を確認')
  case 'account':return L('계정 공개 상태 확인 필요','Check account visibility','アカウントの公開状態を確認')
  case 'rate':return L('호출 한도 도달','Request limit reached','利用制限に到達')
  case 'history':return L('이전 기록 확인 중','Checking older posts','過去の投稿を確認中')
  case 'backlog':return L('다음 수집에서 이어서 확인','Resuming on next check','次回の取得時に再開')
  case 'capacity':return L('저장 범위 확인 필요','Storage limit reached','保存範囲を確認')
  case 'invalid':return L('응답 형식 확인 필요','Invalid response','応答形式を確認')
 }
 return null
}
function status(k:Key,r:Row,now:number,retained:boolean){
 const n=Date.parse(r.throughAt??'')
 if(retained)return L('저장본','Saved','保存分')
 if(r.state==='off')return L('자동 수집 꺼짐','Auto sync off','自動取得オフ')
 if(r.state==='failed'||r.state==='stale')return L('이전 자료 유지','Last known','前回分を維持')
 if(r.state==='partial')return L('일부 확인','Partial','一部確認')
 if(r.state!=='ok'||!Number.isFinite(n)||n>now)return L('확인 필요','Unverified','未確認')
 return now-n>(['x','room','one'].includes(k)?480:30)*60000?L('확인 지연','Overdue','確認遅延'):r.mode==='probe'?L('조회 확인','Feed checked','一覧確認'):L('수집 확인','Checked','確認済み')
}
type Props={epoch:number;now:number;offline:boolean;archive?:number;videos?:number}
export default function Coverage216({epoch,now,offline,archive,videos}:Props){
 type View={doc?:Doc;release?:Release220;monitor?:Monitor220;proof?:Proof220;verified:boolean;conflict:boolean;failed:boolean}
 const [view,set]=useState<View>({verified:false,conflict:false,failed:false})
 const {doc,release,monitor,proof,conflict,verified,failed}=view
 useEffect(()=>{
  let active=true,loading=false
  const ctl=new AbortController()
  async function fetchJson(path:string){
   try{
    const res=await fetch(asset('data/'+path+'.json'),{signal:AbortSignal.any([ctl.signal,AbortSignal.timeout(9000)]),credentials:'omit',cache:'no-store'})
    if(!res.ok||Number(res.headers.get('content-length'))>65536)return
    const bytes=await res.arrayBuffer()
    if(bytes.byteLength>65536)return
    return {bytes,data:JSON.parse(new TextDecoder().decode(bytes))}
   }catch{return}
  }
  async function check(){
   if(loading||document.hidden)return
   loading=true
   try{
    const [cover,manifest,receipt,evidence]=await Promise.all(['coverage216','release220','monitor220','proof220'].map(fetchJson))
    const stamp=Date.now()
    const release=release220(manifest?.data,stamp)
    const monitor=monitor220(receipt?.data,stamp)
    const proof=proof220(evidence?.data,stamp)
    const checks=await Promise.all([matches220(release,'data/coverage216.json',cover?.bytes),
     matches220(release,'data/monitor220.json',receipt?.bytes),matches220(release,'data/proof220.json',evidence?.bytes)])
    const conflict=checks.includes('mismatch')
    const verified=!!proof&&!!monitor&&checks.every(v=>v==='ok')
    if(!active)return
    const doc=parse(cover?.data)
    if(Date.parse(doc.generated)>stamp)throw Error()
    if(conflict){
     // Only an isolated saved catalogue may remain visible, with no mixed release indicators.
     set(old=>({doc:old.doc??doc,conflict:true,verified:false,failed:true}))
     return
    }
    set({doc,release,monitor,proof,verified,conflict:false,failed:false})
   }catch{if(active)set(old=>({...old,failed:true,verified:false}))}finally{loading=false}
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
 return <>
 <Status220 {...{now,release,monitor,proof,conflict,verified}} offline={retained}/>
 <section className="coverage216">
  <header><div><small>COLLECTION</small><h3>{L('사진과 영상 수집 현황','Photo and video sources','写真と映像の収集状況')}</h3></div>
   {doc&&<time>{L('배포 자료 점검','Snapshot check','データ確認')}　{date(doc.generated,now)}</time>}</header>
  {!doc?<p>{failed?L('수집 기록을 불러오지 못했어요','Source log unavailable','取得記録を読み込めません'):L('수집 기록을 확인하고 있어요','Loading source log','取得記録を確認中')}</p>:<>
   {retained&&<p role="status">{L('저장된 점검 결과예요  최신 수집 여부는 다시 확인해 주세요','Saved report  Refresh to confirm the latest status','保存された記録です　最新状況は再確認してください')}</p>}
   <div className="coverageRows216">{keys.map(k=>{
    const r=doc.rows[k],state=status(k,r,now,retained),note=reason(k,r)
    const total=k==='blog'?posts(doc.albums)+'　'+photos(r.count):k==='ig'?posts(r.count)+'　'+L('영상 ','Videos ','動画 ')+doc.reels:
     k==='x'||k==='room'?posts(r.posts!)+'　'+photos(r.count):num(r.count)+L('편',' videos','本')
    return <a key={k} data-provider={k} href={links[k]} data-state={retained?'saved':r.state}>
     <div><strong>{names[k]}</strong><b>{state}</b></div>
     <div className="coverageCount216">{total}</div>
     <div><span>{L('최근 게시일','Latest post','最新投稿日')}</span><time>{r.latest??'—'}</time></div>
     <div><span>{L('원본 확인 기준','Checked through','確認基準')}</span><time>{date(r.throughAt,now)}</time></div>
     <div><span>{L('마지막 저장','Last change','最終保存')}</span><time>{date(r.ingestedAt,now)}</time></div>
     {note&&<div className="coverageReason220">{note}</div>}
    </a>
   })}</div>
   <p>{L('Room은 X에 공개된 팬 공유 사진만 모아요  Instagram은 최근 공식 게시물 기준이에요','Room includes only fan photos shared publicly on X  Instagram counts recent official posts','RoomはXで公開されたファンの写真のみ、Instagramは直近の公式投稿を集計しています')}</p>
   <details><summary>{L('확인이 더 필요한 기록','Records to review','要確認の記録')}</summary>
    <p>{L('날짜 미확인 사진 ','Undated photos ','日付不明の写真 ')}{num(doc.gaps.undatedPhotos)}　{L('날짜 미확인 영상 ','Undated videos ','日付不明の動画 ')}{num(doc.gaps.undatedVideos)}</p>
    <p>{L('멤버 태그 없는 사진 ','Photos without member tags ','メンバータグなしの写真 ')}{num(doc.gaps.notTagged)}　{L('이용 불가 표시 영상 ','Videos marked unavailable ','利用不可の動画 ')}{num(doc.gaps.unavailable)}</p>
    <p>{L('단체 사진도 포함해요  근거가 없는 촬영일이나 멤버는 비워 뒀어요','Group photos are included  Unconfirmed dates and member tags are left blank','集合写真も含みます　未確認の日付やメンバーは空欄です')}</p>
    <p>{L('간편 조회는 새 글을 확인하는 단계예요　원본을 읽고 저장한 뒤 공개 화면을 따로 점검해요','A feed check looks for new posts　Ingestion and publication are verified separately','一覧で新着を確認し、保存後に公開画面を別途確認します')}</p>
    {keys.map(k=><p key={k}><b>{names[k]}</b>　{L('마지막 시도','Last attempt','最終試行')}　{date(doc.rows[k].checkedAt,now)}　{L('전체 조회 성공','Complete read','全件確認')}　{date(doc.rows[k].successAt,now)}</p>)}
   </details>
  </>}
 </section>
 </>
}
