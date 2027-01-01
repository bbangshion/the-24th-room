import {useDeferredValue,useEffect,useMemo,useRef,useState} from 'react'
import {monthNames,notes195} from './yearNotes195'
import './year195.css'

type Row={d:string;k:string;t:string;u:string;b?:string;m?:number[];a?:[string,string][];gallery?:boolean}
type Counts=Record<string,number>
export type YearData={index:{names:string[][];stats:Counts[]};loaders:(()=>Promise<Row[]>)[]}
type Lang='ko'|'en'|'ja'
const labels:Record<string,string[]>={
 videos:['유튜브 영상','YouTube videos','YouTube動画'],posts:['게시물','Posts','投稿'],
 main:['주요 기록','Highlights','主な記録'],all:['전체 기록','Everything','全記録'],
 tour:['콘서트','Concerts','コンサート'],stage:['축제와 행사','Events','イベント'],music:['음악방송','Music shows','音楽番組'],
 release:['발매','Releases','リリース'],award:['수상과 1위','Awards and wins','受賞と1位'],broadcast:['방송과 라이브','Broadcasts','番組とライブ'],
 fan:['팬 이벤트','Fan events','ファンイベント'],badge:['배지전쟁','Badge War','バッジ戦争'],date:['기념일','Anniversaries','記念日'],
 video:['콘텐츠','Videos','コンテンツ'],base:['SecretBase'],mv:['MV'],signal:['SIGNAL'],live:['SIGNAL LIVE'],gravity:['Gravity'],
 cam:['직캠','Fancams','チッケム'],short:['쇼츠','Shorts','ショート'],fanclip:['팬 영상','Fan videos','ファン動画'],social:['SNS'],photo:['사진','Photos','写真'],
 objekt:['Objekt'],news:['공개와 공지','Announcements','お知らせ'],change:['취소와 변경','Changes','中止と変更'],
 signals:['시그널 영상','SIGNAL videos','SIGNAL映像'],cosmo:['COSMO LIVE'],log:['시그널 방송 기록','SIGNAL listings','SIGNAL放送記録']
}
const main=new Set('tour stage music release award broadcast badge signal live log date change mv base gravity'.split(' '))
const groups=['main','all','videos','posts','tour','release','signals','stage','music','award','broadcast','badge','video','base','mv','live','signal','log','cosmo','fan','cam','short','fanclip','photo','social','gravity','objekt','date','news','change']
const month=(d:string)=>Number(d.slice(5,7))
const two=(n:number)=>String(n).padStart(2,'0')
const normalize=(x:string)=>x.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')
const total=(values:Counts[],k:string)=>values.reduce((s,x)=>s+(x[k]||0),0)
const source=(url:string)=>new URL(url).hostname.replace(/^www\./,'')
const videos=new Set('signal live badge cam video fanclip short base mv'.split(' '))
const sns=(r:Row)=>r.k==='social'||r.k==='photo'&&/^https:\/\/(?:www\.)?(?:x|twitter|instagram)\.com\//.test(r.u)
const matches=(r:Row,k:string)=>k==='all'||
 k==='videos'&&videos.has(r.k)||
 k==='posts'&&(sns(r)||r.k==='photo'&&r.u.includes('triplescosmos.com/channels/'))||
 k==='social'&&sns(r)||k==='photo'&&!!r.gallery||
 k==='main'&&(main.has(r.k)||r.k==='fan'&&r.b!=='직캠 제목 기준')||k==='signals'&&['signal','live'].includes(r.k)||k==='badge'&&/배지전쟁/.test(r.t)&&['badge','signal','video'].includes(r.k)||r.k===k
const count=(n:number)=>n.toLocaleString('en-US')
const nameAliases=(names:string[],index:number)=>names.join(' ')+' S'+two(index+1)+' S'+(index+1)
const picks=['01-01','02-28','03-01','04-04','05-30','06-10','07-18','08-01','09-11','10-10','11-26','12-31']
const parts=['signal','tour','tour','tour','stage','award','stage','release','badge','tour','tour','broadcast']
export default function YearBook({year,lang,cover,params=new URLSearchParams()}:{year:YearData;lang:Lang;cover:string;params?:URLSearchParams}){
 const ix=lang==='ko'?0:lang==='en'?1:2
 const say=(ko:string,en:string,ja:string)=>[ko,en,ja][ix]
 const name=(key:string)=>labels[key]?.[ix]||labels[key]?.[0]||key
 const {names,stats}=year.index
 const md=Number(params.get('month')??1)
 const [mo,setMo]=useState(Number.isInteger(md)&&md>=0&&md<=12?md:1)
 const [cat,setCat]=useState(groups.includes(params.get('type')||'')?params.get('type')!:'main')
 const [who,setWho]=useState(0),[q,setQ]=useState(''),[day,setDay]=useState(''),[rev,reverse]=useState(false)
 const [limit,more]=useState(40),[loaded,setLoaded]=useState<Record<number,Row[]>>({})
 const [retry,tryAgain]=useState(0),[error,fail]=useState(false)
 const anchor=useRef<HTMLDivElement>(null),headline=useRef<HTMLDivElement>(null)
 const query=useDeferredValue(q)
 const allMonths=mo===0
 const months=useMemo(()=>mo?[mo]:monthNames.map((_,i)=>i+1),[mo])
 const busy=months.some(m=>!loaded[m])
 useEffect(()=>{
  let old=false
  fail(false)
  const missing=months.filter(n=>!loaded[n])
  if(missing.length)Promise.all(missing.map(async n=>[n,await year.loaders[n-1]()] as const))
   .then(pairs=>{if(!old)setLoaded(prev=>({...prev,...Object.fromEntries(pairs)}))})
   .catch(()=>{if(!old)fail(true)})
  return ()=>{old=true}
 },[months,year,loaded,retry])
 const rows=useMemo(()=>months.flatMap(i=>loaded[i]||[]),[months,loaded])
 const search=useMemo(()=>rows.map(r=>normalize([r.d,r.d.slice(5),r.t,r.b,labels[r.k].join(' '),source(r.u),...(r.a||[]).map(([n])=>n),...((r.m?.length||0)<24?r.m||[]:[]).map(n=>nameAliases(names[n-1],n-1)),
  r.k==='signal'||r.k==='live'||r.k==='log'?'시그널':'',r.k==='cosmo'?'코스모 라이브':'',r.k==='base'?'시크릿 베이스':'',r.k==='tour'?'콘서트 tour':'',r.k==='badge'?'Badge War':'',/미소녀즈|msnz/i.test(r.t)?'미소녀즈 msnz':''].join(' '))),[rows,names])
 const filtered=useMemo(()=>{
  const words=query.split(/\s+/).map(normalize).filter(Boolean)
  const result=rows.filter((r,i)=>matches(r,cat)&&(!who||r.m?.includes(who))&&(!day||r.d===day)&&words.every(w=>search[i].includes(w)))
  return rev?result.sort((a,b)=>b.d.localeCompare(a.d)):result
 },[rows,search,query,day,who,cat,rev])
 const shown=filtered.slice(0,limit)
 const diary=useMemo(()=>{
  const byDay:Record<string,number>={}
  for(const row of rows)byDay[row.d]=(byDay[row.d]||0)+1
  return byDay
 },[rows])
 const week=useMemo(()=>new Intl.DateTimeFormat(lang,{weekday:'short',timeZone:'UTC'}),[lang])
 const reset=()=>{setCat('main');setWho(0);setQ('');setDay('');more(40);reverse(false)}
 const select=(m:number)=>{setMo(m);setDay('');more(40)}
 const jump=(m:number)=>{select(m);reset();headline.current?.scrollIntoView({block:'start'})}
 const focus=(d:string)=>{reset();setCat('all');select(month(d));setDay(d);requestAnimationFrame(()=>anchor.current?.scrollIntoView({block:'start'}))}
 const filter=(k:string)=>{setCat(k);more(40)}
 const all=say('한 해 전체','All year','年間')
 const monthTitle=(m:number)=>m?say(m+'월',monthNames[m-1],m+'月'):all
 const signalCount=total(stats,'signal')+total(stats,'live')
 const allCount=stats.reduce((a,v)=>a+Object.values(v).reduce((s,n)=>s+n,0),0)
 const note=mo?notes195[mo-1]:[]
 const pin=mo?rows.find(r=>r.d.endsWith(picks[mo-1])&&r.k===parts[mo-1]):undefined
 const people=(r:Row)=>r.m?.length===24?'OT24':r.m?.map(n=>names[n-1][ix]).join(', ')
 const monthStats=mo?[stats[mo-1]]:stats
 const searchHint=say('제목, 멤버, 날짜 검색','Search titles, names or dates','タイトル、名前、日付を検索')
 const clear=say('초기화','Reset','リセット')
 const amount=say('건',' records','件')
 return <section className="yb195" aria-label={say('2026 돌아보기','2026 in review','2026年を振り返る')}>
  <header className="yb-cover">
   <img src={cover} width="1024" height="682" alt="tripleS LOVE&POP"/>
   <div className="yb-title">
    <small>THE 24TH ARCHIVE　 /　 WAV</small>
    <h1>2026</h1>
    <h2>{say('스물넷과 보낸 열두 달','Our year with tripleS','私たちの2026年')}</h2>
    <p>{say('미소녀즈와 맞은 새해부터 12월 31일 가요대제전까지','From My Secret New Zone to the last night at MBC','ミソニョズと迎えた新年から大晦日のMBCまで')}<br/>{say('WAV 여러분은 어느 날로 돌아가고 싶으세요?','One WAV’s diary of all twenty-four, in date order','大好きな24人の一年を日付順に集めました')}</p>
    <div className="yb-totals">{[['tour',total(stats,'tour')],['release',total(stats,'release')],['signals',signalCount]].map(([key,value])=>
     <button type="button" key={key} onClick={()=>{reset();select(0);filter(String(key));anchor.current?.scrollIntoView({block:'start'})}}><span>{name(String(key))}</span><b>{value}</b></button>)}</div>
   </div>
  </header>
  <div className="yb-mast" ref={headline}>
   <b>01.01 — 12.31</b>
   <button type="button" onClick={()=>select(0)} aria-pressed={allMonths}>{all} <span>{count(allCount)}</span></button>
  </div>
  <nav className="yb-months" aria-label={say('월별 기록','Months','月別')}>
   {monthNames.map((n,i)=><button type="button" key={n} aria-label={monthTitle(i+1)} aria-pressed={i+1===mo} onClick={()=>select(i+1)}><b>{two(i+1)}</b><small>{n.slice(0,3)}</small></button>)}
  </nav>
  <div className="yb-note">
   <div className="yb-chapter"><i>{mo?two(mo):'26'}</i><span>{mo?monthNames[mo-1]:'JAN — DEC'}</span></div>
   <div><h3>{mo?note[ix*2]:say('고마웠어요, 트리플에스','Thank you, tripleS','今年もお疲れさま、tripleS')}</h3>
    <p>{mo?note[ix*2+1]:say('눈밭에서 놀던 한림즈부터 가요대제전 무대에 선 스물넷까지 한자리에 모았어요\n기억에 남는 무대나 보고 싶은 멤버의 이름으로 찾아보세요','From Hanlim in the snow to the year-end stage  Search across all twelve months here','雪の中のハンリムズから大晦日のステージまで　12か月まとめて探せます')}</p>
    {pin&&<button type="button" className="yb-pin" onClick={()=>focus(pin.d)}>{pin.d.slice(5).replace('-','.')}　{say('이날 기록 보기','Open this day','この日の記録')} <span aria-hidden>›</span></button>}
   </div>
  </div>
  {!!mo&&<details key={mo} className="yb-days">
   <summary>{say('달력에서 하루 고르기','Pick a date','カレンダーで選ぶ')}</summary>
   <div>{[1,2,3,4,5,6,7].map(n=><span key={n}>{week.format(new Date(Date.UTC(2026,1,n)))}</span>)}
    {Array.from({length:new Date(Date.UTC(2026,mo,0)).getUTCDate()},(_,i)=>{
     const d='2026-'+two(mo)+'-'+two(i+1)
     const n=diary[d]||0
     return <button type="button" key={d} disabled={!n} aria-label={d+' '+n+amount} aria-pressed={day===d} style={i===0?{gridColumnStart:new Date(d).getUTCDay()+1}:undefined} onClick={()=>focus(d)}>
      {i+1}<small>{n}</small>
     </button>
    })}
   </div>
  </details>}
  <div className="yb-panel" ref={anchor}>
   <div className="yb-lead"><h3>{day?day.slice(5).replace('-','.'):monthTitle(mo)} <em>{!busy&&count(filtered.length)+amount}</em></h3>
    <button type="button" onClick={()=>{reverse(!rev);more(40)}}>{rev?say('최신순','Newest first','新しい順'):say('오래된순','Oldest first','古い順')} ⇅</button>
   </div>
   <div className="yb-kinds">
    {['main','all','videos','posts','tour','release','signals','stage','broadcast','video','cosmo','fan','photo'].map(k=><button type="button" key={k} onClick={()=>filter(k)} aria-pressed={cat===k}>{name(k)}</button>)}
   </div>
   <div className="yb-filters">
    <input type="search" value={q} maxLength={110} placeholder={searchHint} aria-label={searchHint} onChange={e=>{setQ(e.target.value);if(cat==='main')setCat('all');more(40)}}/>
    <select value={cat} aria-label={say('분류','Category','種類')} onChange={e=>filter(e.target.value)}>{groups.map(k=><option key={k} value={k}>{name(k)}</option>)}</select>
    <select aria-label={say('멤버','Member','メンバー')} value={who} onChange={e=>{setWho(Number(e.target.value));if(cat==='main')setCat('all');more(40)}}>
     <option value="0">{say('모든 멤버','All members','全メンバー')}</option>{names.map((a,i)=><option key={a[0]} value={i+1}>S{two(i+1)} {a[ix]}</option>)}
    </select>
   </div>
   <div className="yb-sub">
    <button type="button" onClick={()=>select(mo?0:1)}>{mo?say('12개월에서 찾기','Search all months','年間で探す'):say('월별로 보기','By month','月別で見る')}</button>
    {day&&<button type="button" onClick={()=>{setDay('');more(40)}}>{day} ×</button>}
    <button type="button" onClick={reset}>{clear}</button>
   </div>
  </div>
  <div className="yb-list" aria-busy={busy}>
   {error?<div className="yb-none"><button type="button" onClick={()=>tryAgain(retry+1)}>{say('기록을 불러오지 못했어요  다시 시도하기','Could not load this month  Retry','再読み込み')}</button></div>:busy?<div className="yb-none" role="status">{say('기록을 불러오는 중','Loading records','読み込み中')}</div>:<>
    {shown.map((r,i)=>{
     const first=!i||shown[i-1].d!==r.d
     const dayName=week.format(new Date(r.d))
     const label=people(r)
     return <article className={'yb-entry'+(first?' yb-first':'')} key={[r.d,r.k,r.u,r.t,i].join('/')}>
      {first?<button className="yb-date" type="button" aria-label={r.d} onClick={()=>focus(r.d)}><time dateTime={r.d}>{r.d.slice(5).replace('-','.')}</time><small>{dayName}</small></button>:<span/>}
      <div><div className="yb-kicker"><b data-kind={r.k}>{name(r.k)}</b>{label&&<span>{label}</span>}</div>
       <a className="yb-link" href={r.u} target="_blank" rel="noopener noreferrer">{r.t}</a>
       <small className="yb-meta">{r.b&&<span>{r.b}</span>}<span>{source(r.u)}</span></small>
       {r.a?.length?<div className="yb-extra">{r.a.map(([n,url])=><a key={url} href={url} target="_blank" rel="noopener noreferrer">{n} <span aria-hidden>›</span></a>)}</div>:null}
      </div>
     </article>
    })}
    {!shown.length&&<div className="yb-none"><p>{say('선택하신 조건에 맞는 기록이 없어요','No matching records','該当する記録がありません')}</p>{mo!==0&&<button type="button" onClick={()=>select(0)}>{all}</button>} <button type="button" onClick={reset}>{clear}</button></div>}
    {shown.length<filtered.length&&<button className="yb-more" type="button" onClick={()=>more(n=>n+40)}>{say('이어서 보기','Show more','もっと見る')}　{count(shown.length)} / {count(filtered.length)}</button>}
   </>}
  </div>
  {mo!==0&&<div className="yb-foot"><button type="button" onClick={()=>jump(mo-1)}>‹　{monthTitle(mo-1)}</button><button type="button" onClick={()=>jump(mo===12?0:mo+1)}>{monthTitle(mo===12?0:mo+1)}　›</button></div>}
  <details className="yb-help"><summary>{say('기록은 이렇게 모았어요','About the records','記録について')}</summary>
   <p>{say('해외 공연은 현지 날짜로, 시그널과 블로그 글은 공개일로 정리했어요\n직캠은 제목에서 확인한 촬영일을 따르되, 날짜가 없거나 예전에 찍은 영상을 2026년에 올린 경우에는 게시일을 적었어요','Shows use local dates  SIGNAL uses release dates, fan recordings use the title or upload date, and blog posts may include older photographs','海外公演は現地の日付　SIGNALは公開日、ファン動画は題名の日付か投稿日、ブログは投稿日なので過去の写真も含みます')}</p>
   <p>{say('공연, 발매, 영상, 게시물, 사진 묶음, 도감 등록은 각각 한 건으로 세었어요\n한 무대에 직캠이 여러 편일 수 있고, 취소되거나 연기된 공연은 콘서트 횟수에서 제외했어요','Totals count entries including releases, posts, photo sets and catalogue listings  One stage may have many clips  Cancelled shows are excluded from concerts','件数にはリリース、投稿、写真のまとめ、図鑑も含まれます　同じ公演の映像は複数あります　中止は公演数に含みません')}</p>
   <p>{say('공식 채널과 주최사 공지, 방송사, 더 케이팝, WAV분들이 남겨 주신 세트리스트와 직캠을 참고했어요\n제목을 누르면 원문이 열려요\n멤버별로는 이름을 확인할 수 있는 자료만 모았고, 비공개나 삭제된 기록은 빠져 있을 수 있어요','Sources include official channels, organizers, broadcasters, The Kpop, fan setlists and recordings  Titles link to sources  Member filters use credits only  Some posts may be missing','公式チャンネル、主催者、放送局、The Kpop、ファンのセットリストと映像を参照　名前が確認できるものをメンバー別に整理しました　非公開や削除された記録は含まれない場合があります')}</p>
   <p>{say('COSMO LIVE는 나무위키에 남아 있는 방송 날짜와 진행 멤버만 정리했어요\n다시보기를 찾지 못한 시그널은 방송 기록으로 따로 남겼어요','COSMO LIVE lists hosts by day from NamuWiki  No recordings are included  SIGNAL listings without a replay are counted separately','COSMO LIVEはナムウィキの記録を日付と配信者で整理しています　アーカイブ映像のないSIGNALは別に集計しています')}</p>
   <p>{say('릴스는 ‘게시물’에서, 무대와 직캠은 ‘유튜브 영상’에서 찾아보세요\n사진이 여러 장이어도 같은 게시물이라면 한 번만 세었어요','Older recordings uploaded in 2026 appear on their posting date  Find reels in Posts and fancams in YouTube videos  Each photo post counts once','以前の撮影分を2026年に公開した動画は投稿日に掲載　リールは投稿、チッケムはYouTube動画から　同じ投稿の写真はまとめて1件です')}</p>
   <p>SIGNAL {total(monthStats,'signal')}　 SIGNAL LIVE {total(monthStats,'live')}　 COSMO LIVE {total(monthStats,'cosmo')}{say('일',' days','日')}</p>
  </details>
 </section>
}
