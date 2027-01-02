import {lazy,Suspense,useEffect,useMemo,useState,type CSSProperties} from 'react'
import {asset,useFeed} from '../../data/DataSyncService'
import {members} from '../../data/catalog'
import {currentPortrait} from '../../data/currentPortrait'
import type {Activity,Member,Objekt,Video} from '../../data/model'
import {memberName,activityTitle,recordText} from '../../i18n/records'
import {useLocale} from '../../i18n/locale'
import {L} from '../../i18n/inline183'
import {wording} from '../../i18n/wording.js'
import {LazyImage} from '../../components/ui'
import {VideoModal} from '../../components/Cards'
import {selection,turn} from './dailyPick'
import {homeLabel} from './homeLabel'
import {useWav} from '../../app/wavState'
import {href} from '../../app/routes'
import {albumPortrait,firstLook,focusPoint} from '../members/portraitSet205'
import {onThisDay186,visibleVideo} from '../archive/activity186'
import {covers207,events207,slot207,wide207,type Edition207} from './edition207'
import {call207,dailyClip207,selected207} from './dailyClips207'
import './dailyCards.css'
import './journal207.css'
const Detail=lazy(()=>import('../objekt/ObjektCards').then(m=>({default:m.ObjektModal})))
const prints=new Set<string>([
 "cream02-sohyun-322a",
 "divine02-chaewon-318z",
 "divine02-chaewon-319z",
 "divine02-chaewon-321z",
 "divine02-chaeyeon-318z",
 "divine02-chaeyeon-319z",
 "divine02-chaeyeon-321z",
 "divine02-dahyun-318z",
 "divine02-dahyun-319z",
 "divine02-dahyun-321z",
 "divine02-hayeon-318z",
 "divine02-hayeon-321z",
 "divine02-hyerin-318z",
 "divine02-hyerin-319z",
 "divine02-hyerin-321z",
 "divine02-jiwoo-318z",
 "divine02-jiwoo-321z",
 "divine02-jiyeon-318z",
 "divine02-jiyeon-321z",
 "divine02-joobin-318z",
 "divine02-joobin-321z",
 "divine02-kaede-318z",
 "divine02-kaede-321z",
 "divine02-kotone-318z",
 "divine02-kotone-319z",
 "divine02-kotone-321z",
 "divine02-lynn-318z",
 "divine02-lynn-321z",
 "divine02-mayu-318z",
 "divine02-mayu-319z",
 "divine02-mayu-321z",
 "divine02-nakyoung-318z",
 "divine02-nakyoung-319z",
 "divine02-nakyoung-321z",
 "divine02-nien-318z",
 "divine02-nien-319z",
 "divine02-nien-321z",
 "divine02-seoah-318z",
 "divine02-seoah-319z",
 "divine02-seoah-321z",
 "divine02-seoyeon-318z",
 "divine02-seoyeon-319z",
 "divine02-seoyeon-321z",
 "divine02-shion-318z",
 "divine02-shion-321z",
 "divine02-sohyun-321z",
 "divine02-soomin-318z",
 "divine02-soomin-321z",
 "divine02-sullin-318z",
 "divine02-sullin-321z",
 "divine02-xinyu-318z",
 "divine02-xinyu-319z",
 "divine02-xinyu-321z",
 "divine02-yeonji-318z",
 "divine02-yeonji-321z",
 "divine02-yooyeon-318z",
 "divine02-yooyeon-319z",
 "divine02-yooyeon-321z",
 "divine02-yubin-318z",
 "divine02-yubin-321z"
])
function localPrint(card:Objekt){
 const portrait=currentPortrait(card.members[0])
 if(prints.has(card.id))return 'portraits/dec26/'+card.id+'-m.webp'
 if(portrait.high.endsWith('/'+card.id+'.webp'))return portrait.high
}

function DisplayCards({date,person}:{date:string;person:Member}){
 const {owned,wish}=useWav()
 const [attempt,retry]=useState(0)
 const [result,set]=useState<Objekt[]>()
 const [open,show]=useState<Objekt>()
 const member=person.id
 const {cycle}=turn(date)
 const [broken,fail]=useState<string[]>([])
 const again=()=>{set(undefined);fail([]);retry(n=>n+1)}
 useEffect(()=>{
   const abort=new AbortController()
   let expired=false
   const timeout=window.setTimeout(()=>{expired=true;abort.abort();set([])},10000)
   function reconnect(){if(!document.hidden)again()}
   window.addEventListener('online',reconnect)
   fetch(asset('data/daily-objekt/'+member+'.json'),{signal:abort.signal,cache:'no-cache'}).then(r=>{
     if(!r.ok)throw Error()
     return r.json()
   }).then((rows:Objekt[])=>{
     if(!abort.signal.aborted)set(rows.filter(c=>c?.kind==='objekt'&&c.members.length===1&&c.members[0]===member&&c.image&&!c.unavailable&&(!c.date||c.date<=date)))
   }).catch(()=>{if(!abort.signal.aborted&&!expired)set([])})
   .finally(()=>clearTimeout(timeout))
   return ()=>{clearTimeout(timeout);abort.abort();window.removeEventListener('online',reconnect)}
 },[date,member,attempt])
 const cards=useMemo(()=>{
   if(!result)return
   const picks=selection(result,cycle).sort((a,b)=>(a.date||'').localeCompare(b.date||''))
   // If both remote renditions fail, switch the entire item, including title, ID and modal.
   // Never overlay one card's number on a different photograph.
   const spare=result.filter(c=>!broken.includes(c.id)&&localPrint(c)&&!picks.some(p=>p.id===c.id))
   return picks.map(c=>broken.includes(c.id)?spare.shift()||c:c)
 },[result,cycle,broken])
 return <div className="shelf207">
  <div className="hd207"><h3>{L('오늘의 Objekt',"Today’s Objekt",'今日のObjekt')}</h3>
   <a href={href('objekt','catalog',{member})}>{L('도감 보기','Catalogue','図鑑を見る')}</a></div>
  <div className="todayRow" aria-busy={!cards}>
   {!cards?[0,1,2].map(i=><i aria-hidden key={i}/>):cards.length===3?cards.map(card=>
    <button key={card.id} type="button" aria-label={wording(card.title)} aria-haspopup="dialog" onClick={()=>show(card)}
      onErrorCapture={e=>{
       const img=e.target as HTMLImageElement
       if(!localPrint(card)&&(!card.original||img.src===card.original||card.image===card.original))
         fail(prev=>prev.includes(card.id)?prev:[...prev,card.id])
      }}>
      <LazyImage as="span" src={localPrint(card)||card.image} backup={localPrint(card)?card.image:card.original} alt="" label={card.serial}/>
      {(owned[card.id]||wish[card.id])&&<small>{owned[card.id]?L('소장','Owned','所持'):L('위시','Wish','希望')}</small>}
      <span className="issue207">{card.season}</span><strong>{card.serial}</strong>
      {card.date&&<time dateTime={card.date}>{card.date.slice(0,4)}</time>}
    </button>):<div className="retry23"><a href={href('objekt','catalog',{member})}>{L('도감에서 보기','View catalogue','図鑑を見る')}</a>
    <button type="button" onClick={again}>{L('다시 불러오기','Retry','再読み込み')}</button></div>}
  </div>
  {open&&<Suspense fallback={<progress/>}><Detail item={open} onClose={()=>show(undefined)}/></Suspense>}
 </div>
}

function occasion({member,type,years}:Edition207){
 const name=homeLabel(memberName(member))
 if(type==='intro')return L(name+' 공개 '+years+'주년',name+'’s reveal anniversary ('+years+')',name+' 公開'+years+'周年')
 if(type==='birthday')return L(name+' 생일',name+'’s birthday',name+'の誕生日')
 return name
}
function greeting(m:Member,years:number){
 const call=call207(m.id)||m.ko
 return L(call+', 벌써 '+years+'년이래',years+(years===1?' year with ':' years with ')+m.en,m.ja+'と出会ってもう'+years+'年')
}
function Letter({edition,stamp,videos,children}:{edition:Edition207;stamp:string;videos:Video[];children?:React.ReactNode}){
 const {member:m,type,years}=edition
 const special=type!=='rotation'
 const slot=type==='rotation'?slot207(stamp):type
 const choice=dailyClip207(m.id,slot)
 const clip=useMemo(()=>choice&&videos.find(v=>v.id===choice.id&&visibleVideo(v,stamp)&&v.members.includes(m.id)),[videos,choice?.id,stamp,m.id])
 const [playing,play]=useState<Video>()
 const split=m.en.slice(1).search(/[A-Z]/)+1
 const index=(special?wide207:firstLook)[m.index-1]
 const headline=type==='intro'?greeting(m,years):type==='birthday'?(choice?.line||L('생일 축하해','Happy birthday','お誕生日おめでとう')):clip&&choice?choice.line:L('오늘은 이 순간을 다시 볼래','A moment worth revisiting','もう一度見たい瞬間')
 const action=type==='intro'?L('첫 소개 영상 보기','Watch the introduction','初紹介の映像を見る'):type==='birthday'?L('생일 영상 보기','Watch the birthday video','誕生日の映像を見る'):L('영상 보기','Watch video','動画を見る')
 const route=href('members',m.id)
 const suffix=type==='intro'?L('우리 처음 만난 날의 설렘이 아직도 선명해','Let’s revisit the day we first met','初めて会った日を今年も一緒に振り返ろう'):type==='birthday'?L('오늘은 네가 제일 많이 웃는 날이면 좋겠어','Here’s to a day full of your smile','今日は誰よりもたくさん笑えますように'):clip&&choice?choice.title:undefined
 return <div className={'letter207 '+(special?'print207':'regular207')} data-slot={slot} style={{'--tint207':m.color,'--fx207':focusPoint(m,index)} as CSSProperties}>
   <a className="photo207" href={route} aria-label={occasion(edition)}>
     <LazyImage key={m.id+index} src={albumPortrait(m,index,true)} backup={currentPortrait(m.id).high} alt={m.en} label={m.id}/>
   </a>
   <div className="note207" aria-live="polite">
     <div className="by207"><b>{m.id}</b><span>{occasion(edition)}</span></div>
     <h3 lang="en" data-long={m.en.length>=7}>{split&&!special?<>{m.en.slice(0,split)}<em>{m.en.slice(split)}</em></>:m.en}</h3>
     <p>{homeLabel(headline)}</p>
     {suffix&&<div className="caption207">{homeLabel(suffix)}</div>}
     <div className="actions207">
       {clip&&<button onClick={()=>play(clip)} aria-haspopup="dialog" type="button">{action}</button>}
       <a href={route}>{L('멤버 기록','Member archive','メンバー記録')}</a>
     </div>
   </div>
   {children}
   {playing&&<VideoModal video={playing} autoPlay onClose={()=>play(undefined)}/>}
 </div>
}

function Memories({stamp,events,videos,edition}:{stamp:string;events:Activity[];videos:Video[];edition:Edition207}){
 const lang=useLocale()
 const [more,expand]=useState(false)
 const day=stamp.slice(0,10)
 const list=useMemo(()=>{
   // Favour the archive's curated clips on their exact upload anniversary.
   // Keep the timeline date and respect withdrawn and future video flags.
   const chosen=new Map<string,Video>()
   const active=dailyClip207(edition.member.id,edition.type==='rotation'?slot207(stamp):edition.type)?.id
   for(const v of videos){
     if(v.id!==active&&v.date&&v.date<day&&v.date.slice(5)===day.slice(5)&&selected207.has(v.id)&&
        v.channel==='tripleS official'&&visibleVideo(v,stamp)&&!chosen.has(v.date))chosen.set(v.date,v)
   }
   return onThisDay186(events,videos,stamp).map(r=>{
     const v=chosen.get(r.date)
     return 'video' in r&&v?{...r,video:v}:r
   }).filter(r=>!(edition.type==='intro'&&
    (r.id===edition.member.id.toLowerCase()+'-reveal'||('video' in r&&r.video.id===dailyClip207(edition.member.id,'intro')?.id))))},
    [events,videos,stamp,edition])
 const count=edition.type==='rotation'?4:3
 const shown=list.slice(0,more?list.length:count)
 return <div className="mem207">
   <div className="hd207"><h3>{L('그해 오늘','On this day','あの日の今日')}</h3>
   <em lang="en">{new Intl.DateTimeFormat('en-US',{month:'long',day:'numeric',timeZone:'UTC'}).format(Date.parse(day))}</em></div>
   <div className="memlist207">{shown.map(row=>{
    const clip='video' in row?row.video:null
    const caption=clip&&selected207.get(clip.id)
    const title=caption?L(...caption):'video' in row?recordText(row.video.title.split(/\s*[|｜]|\s+#/)[0],lang)
      .replace(/^tripleS(?:\([^)]+\)| 트리플에스)?\s*(?::\s*)?/i,'')
      .replace(/\s+feat\.\s.*$/i,'').replace('Official Dance Practice',L('안무 연습','Dance Practice','ダンス練習')):activityTitle(row)
    const url=clip?href('media','all',{video:clip.id}):href('archive','schedule',{date:row.date,event:row.id})
    return <a key={row.id} href={url}>
       <time dateTime={row.date}>{row.date.slice(0,4)}</time>
       <span><small>{clip?(clip.kind==='signal'?'SIGNAL':L('공식 영상','Official','公式動画')):L('기록','Archive','記録')}</small>
       <strong>{homeLabel(title)||L('이날의 영상','Video of the day','この日の動画')}</strong></span>
    </a>
   })}</div>
   {!list.length&&<a className="all207" href={href('home','day',{date:day})}>{L('오늘의 일정 보기','Today’s schedule','今日のスケジュール')}</a>}
   {list.length>count&&<button type="button" className="all207" aria-expanded={more} onClick={()=>expand(!more)}>{more?L('접기','Show less','閉じる'):L('기록 더 보기','More memories','もっと見る')}</button>}
 </div>
}

export default function DailyCards({stamp,events}:{stamp:string;events:Activity[]}){
 const date=stamp.slice(0,10)
 const choices=useMemo(()=>covers207(date,members),[date])
 const [index,pick]=useState(0)
 const current=choices[index]||choices[0]
 const special=current.type!=='rotation'
 const {value}=useFeed('videos')
 const cards=<DisplayCards key={current.member.id} date={date} person={current.member}/>
 const eventsNow=useMemo(()=>events207(date,events),[events,date])
 return <section className={'todayCards edition207 '+(special?'special207':'standard207')} aria-label={L('오늘의 멤버','Today’s member','今日のメンバー')}>
   {choices.length>1&&<div className="chooser207" role="group" aria-label={L('오늘의 표지','Today’s covers','今日の表紙')}>
     {choices.map((c,i)=><button type="button" key={c.member.id+c.type} aria-pressed={index===i} onClick={()=>pick(i)}>
       {c.type==='rotation'?L('오늘의 멤버 ','Daily pick ','今日のメンバー '):''}{occasion(c)}
     </button>)}
   </div>}
   <Letter edition={current} stamp={stamp} videos={value.items}>{!special&&cards}</Letter>
   <div className="spread207">
     {special&&cards}
     <Memories stamp={stamp} events={events} videos={value.items} edition={current}/>
   </div>
   {date.endsWith('-12-31')&&<a className="date207 yearend207" href={href('archive','schedule',{date})}>
      <em>{date.slice(0,4)}</em><strong>{L('올해도 스물넷과 함께여서 좋았어','Another year with all 24','今年も24人と一緒でよかった')}</strong>
      <span>{L('올해의 기록','Year in review','今年の記録')}</span>
   </a>}
   {eventsNow.map(e=><a className="date207" key={e.id} href={href('archive','schedule',{date,event:e.id})}>
     <em>{e.type==='release'?'Release Day':'On Stage'}</em><strong>{homeLabel(activityTitle(e))}</strong>
     <span>{e.time&&!e.localDate?e.time+' KST':L('일정 보기','Schedule','日程')}</span>
   </a>)}
 </section>
}
