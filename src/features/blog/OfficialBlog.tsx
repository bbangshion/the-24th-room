import './copy'
import Reader187,{PostDate} from './Reader187'
import {members} from '../../data/catalog'
import {memberName} from '../../i18n/records'
import {L} from '../../i18n/inline183'
import {byName,findArticles} from './search187'
import {useMarks,saveMark} from './frame187'
import './blog.css'
import {useEffect,useRef,useState} from 'react'
import {Heart,Images,History,BookImage,X} from 'lucide-react'
import {href} from '../../app/routes'
import type {IntranetRoute} from '../../app/routes'
import {asset} from '../../data/DataSyncService'
import {blogRoot,briefTitle,filterPosts,postDay,readBlogIndex} from '../../data/officialBlog'
import type {BlogCard} from '../../data/officialBlog'
import {Empty,Eyebrow,formatted,LazyImage,Pagination,Select,TextLink,TextSearch} from '../../components/ui'
import {t,getLocale,sourceCopy} from '../../i18n/locale'
import {recordText} from '../../i18n/records'

// Keep newly synced titles intact unless the full title or a known template matches.
function displayTitle(post:BlogCard){
  const locale=getLocale()
  if(locale==='ko')return post.title
  const existing=sourceCopy(post.title)
  if(existing)return existing
  const match=briefTitle(post.title).match(/^(.+?)\s+(포토|자켓|재킷|뮤직비디오|M\/V) 비하인드(?:\s+(\d+)탄)?$/u)
  if(!match)return post.title
  const [,subject,category,part]=match
  const ja=locale==='ja'
  const event=recordText(subject.replace('<운명의 미소녀>',ja?'「運命の美少女」':' My Destiny SonYo'))
  if(/[가-힣]/.test(event))return post.title
  const kind=/자켓|재킷/.test(category)?(ja?'ジャケット撮影':'cover shoot'):category==='포토'?'':(ja?'MV撮影':'music video')
  if(ja)return event+kind+'の舞台裏'+(part?' 第'+part+'弾':'')
  return [event,kind,'Behind the scenes',part?'Part '+part:''].filter(Boolean).join(' ')
}

const listSize=12
const number=(s:string|null,max:number)=>Math.min(max,Math.max(1,Math.trunc(Number(s))||1))
function replace(path:string){
  history.replaceState(history.state,'',path)
  window.dispatchEvent(new Event('popstate'))
}
function useBlog(){
  const [posts,setPosts]=useState<BlogCard[]>()
  const [lookup,setLookup]=useState<string>()
  const [error,setError]=useState(false)
  const [nonce,setNonce]=useState(0)
  useEffect(()=>{
    let active=true,pending=false,last=0
    let controller:AbortController|undefined
    async function load(){
      if(pending||Date.now()-last<60_000||document.visibilityState==='hidden')return
      pending=true
      controller=new AbortController()
      const timeout=setTimeout(()=>controller?.abort(),16000)
      try{
        const response=await fetch(asset('data/blog.json'),{cache:'no-cache',signal:controller.signal})
        if(!response.ok)throw Error()
        const feed=await response.json()
        const data=readBlogIndex(feed)
        if(active){setLookup(feed.lookup);setPosts(data);setError(false);last=Date.now()}
      }catch{if(active)setError(true)}
      finally{clearTimeout(timeout);pending=false}
    }
    load()
    const timer=window.setInterval(load,5*60_000)
    document.addEventListener('visibilitychange',load)
    return ()=>{active=false;controller?.abort();clearInterval(timer);document.removeEventListener('visibilitychange',load)}
  },[nonce])
  return {posts,lookup,error,retry:()=>{setError(false);setNonce(n=>n+1)}}
}
function useBodies(path:string|undefined,enabled:boolean){
  const [result,update]=useState<{path:string;data:Record<string,string>}>()
  const [failure,fail]=useState(''),[nonce,retry]=useState(0)
  const ready=result?.path===path
  useEffect(()=>{
    if(!path||!enabled||ready)return
    const ctl=new AbortController()
    let active=true
    const deadline=setTimeout(()=>ctl.abort(),15000)
    fail('')
    fetch(asset(path),{signal:ctl.signal}).then(async r=>{
      if(!r.ok)throw Error()
      const data=await r.json()
      if(!data||Array.isArray(data)||typeof data!=='object'||Object.entries(data).some(([id,body])=>
        !/^\d{1,16}$/.test(id)||typeof body!=='string'||body.length>30000))throw Error()
      if(active)update({path,data})
    }).catch(()=>{if(active)fail(path)}).finally(()=>clearTimeout(deadline))
    return ()=>{active=false;ctl.abort();clearTimeout(deadline)}
  },[path,enabled,ready,nonce])
  return {bodies:ready?result?.data||{}:{},busy:enabled&&!!path&&!ready&&failure!==path,
    failed:enabled&&!!path&&failure===path,retry:()=>retry(n=>n+1)}
}
export default function OfficialBlog({route}:{route:IntranetRoute}){
  const {posts,lookup,error,retry}=useBlog()
  const anchor=useRef<HTMLDivElement>(null)
  const {query,detail}=route
  const q=(query.get('q')||'').slice(0,120)
  const selected=byName(members,q)
  const only=!!selected&&query.get('proof')==='1'
  const order=query.get('order')||'new'
  const date=query.get('day')||'',month=date.slice(0,7)
  const all=posts||[],current=all.find(p=>p.id===detail)
  const shelf=query.get('saved')==='1'
  const journal=useMarks('history')
  const picks=useMarks('picks')
  const [frame]=useMarks('frame')
  const last=journal.find(m=>all.some(p=>p.id===m.post))
  const [saveError,fail]=useState(false)
  const search=useBodies(lookup,!!q.trim()&&!only&&!shelf)
  const sorted=filterPosts(all,'',date,order,displayTitle,getLocale())
  const list=findArticles(sorted,q,selected,search.bodies,displayTitle,only)
  const total=list.reduce((n,r)=>n+r.post.count,0)
  const proven=list.reduce((n,r)=>n+r.positions.length,0)
  const count=shelf?picks.length:list.length
  const page=number(query.get('p'),Math.max(1,Math.ceil(count/listSize)))
  const visible=list.slice((page-1)*listSize,page*listSize)
  const months=[...new Set(all.map(p=>postDay(p).slice(0,7)))].sort().reverse()
  const dates=[...new Set(all.map(postDay))].sort().reverse()
  const params=Object.fromEntries(query)
  delete params.i
  delete params.pick
  delete params.frame
  const to=(updates:Record<string,string>,id?:string)=>href('home','blog',
    Object.fromEntries(Object.entries({...params,...updates}).filter(([,v])=>v)),id)
  const change=(data:Record<string,string>)=>replace(to({p:'',...data}))
  const reset=()=>replace(href('home','blog'))
  const clear=<button className="text-link" onClick={reset}>{t('조건 지우기')}</button>
  const saved=query.get('frame')==='1'&&frame?.post===detail?frame:
    picks.find(p=>p.post===detail&&(p.key||String(p.at))===query.get('pick'))
  return <section className="wrap blog" aria-labelledby="blog-title">
    <header className="blog-heading">
      <div><Eyebrow>tripleS PHOTO JOURNAL</Eyebrow><h1 id="blog-title">{t('공식 블로그')}</h1></div>
      <TextLink external href={blogRoot+'?page=1&limit=9'}>{t('공식 블로그 열기')}</TextLink>
    </header>
    {error&&<Empty action={<button className="button outline" onClick={retry}>{t('다시 불러오기')}</button>}>{t(posts?'기존 목록을 표시하고 있어요':'블로그에 연결하지 못했어요')}</Empty>}
    {!posts&&!error&&<Empty>{t('기록을 불러오는 중')}</Empty>}
    {posts&&<>
      <div ref={anchor} className="bar187">
        <button aria-pressed={!shelf} onClick={()=>change({saved:''})}><BookImage/>{L('모든 글','Journal','すべての記事')}</button>
        <button aria-pressed={shelf} onClick={()=>change({saved:'1'})}><Heart/>{L('즐겨찾기','Favorites','お気に入り')} <b>{picks.length}</b></button>
        <a href={href('archive','photos',{mode:'saved',order:'saved'})}><Images/>{L('내 사진첩','My album','マイアルバム')}</a>
        {last&&<a className="resume187" href={to({},last.post)}><History/>{L('이어보기','Resume','続きから')} <span>{briefTitle(displayTitle(all.find(p=>p.id===last.post)!))}</span> <b>#{last.at}</b></a>}
      </div>
      {shelf?<div className="shelf187">
        <p className="blog-note">{L('하트를 누른 사진을 이 기기에 모아뒀어요','Your favorites on this device','この端末でお気に入りにした写真です')}</p>
        {saveError&&<p role="alert">{L('저장 공간을 확인해 주세요','Check device storage','空き容量をご確認ください')}</p>}
        {picks.length?<div className="blog-grid">{picks.slice((page-1)*listSize,page*listSize).map(mark=>{
          const post=all.find(p=>p.id===mark.post)
          return <article key={mark.post+mark.url} className="pick187">
            {post?<a href={to({pick:mark.key||String(mark.at)},mark.post)}>
              <LazyImage src={mark.url} alt="" label="tripleS" aspect="4 / 3"/>
              <b>#{mark.at}</b> {briefTitle(displayTitle(post))}
            </a>:<p>{t('공개 목록에 없는 글이에요')}</p>}
            <button aria-label={L('즐겨찾기에서 빼기','Remove favorite','お気に入りを解除')} onClick={()=>fail(!saveMark('picks',mark))}><X size={17}/></button>
          </article>
        })}</div>:<Empty>{L('사진을 보다가 마음에 들면 하트를 눌러 봐요','Tap the heart on a photo to keep it here','好きな写真にハートをつけてみてね')}</Empty>}
      </div>:<>
      <div className="blog-filters">
        <TextSearch label={L('제목과 본문 검색','Search titles and text','タイトルと本文を検索')} placeholder={L('시온, S20, 장충 검색','ShiOn, S20, Taipei','シオン、S20、台北')} value={q} onChange={v=>change({q:v,proof:''})}/>
        <Select label={L('멤버 선택','Member','メンバー選択')} choices={[[ '',L('모든 멤버','Members','全メンバー')],...members.map(m=>[m.id,m.id+' '+memberName(m)] as const)]}
          value={selected?.id||''} onChange={v=>change({q:v,proof:''})}/>
        <Select label={t('월 선택')} choices={[['','모든 달'],...months.map(m=>[m,m.replace('-','.')] as const)]} value={month} onChange={v=>change({day:v})}/>
        <Select label={t('날짜 선택')} choices={[[month,'모든 날짜'],...dates.filter(d=>d.startsWith(month)).map(d=>[d,d.replaceAll('-','.')] as const)]}
          value={date} onChange={v=>change({day:v})}/>
        <Select label={t('글 정렬')} value={order} choices={[['new','최근 글부터'],['old','이전 글부터'],['title','제목순']]} onChange={v=>change({order:v})}/>
      </div>
      <div className="blog-summary">
        <strong aria-live="polite">{t('글 {0}개',formatted(list.length))} <span> </span>
          {selected?L('태그된 사진 '+formatted(proven)+'장',formatted(proven)+' tagged photos','タグ付き写真 '+formatted(proven)+'枚'):t('사진 {0}장',formatted(total))}</strong>
        {selected&&<button className="subset187" aria-pressed={only} onClick={()=>change({proof:only?'':'1'})}>
          {only?L('본문에 나온 글도 보기','Include mentions','本文も含める'):L('사진 태그만','Tagged photos only','写真タグのみ')}</button>}
        {(q||date||order!=='new')&&list.length>0&&clear}
      </div>
      {search.failed&&<p className="blog-note" role="status">{L('본문을 불러오지 못해 제목과 사진 태그에서 찾았어요','Showing title and photo matches only','タイトルと写真タグの検索結果です')} <button className="text-link" onClick={search.retry}>{t('다시 불러오기')}</button></p>}
      {selected?<p className="blog-note">{L('멤버 이름이 나온 글과 사진에 태그된 글을 구분해요','Photo tags are shown separately from mentions in the text','記事内の名前と写真のタグを区別しています')}</p>:
        all.some(row=>row.published?.startsWith('2026-09'))&&<p className="blog-note">{t('블로그 게시일 기준이에요. 이전한 글은 촬영일이나 최초 공개일과 다를 수 있어요')}</p>}
      {all.some(row=>!row.published)&&<p className="blog-note">{t('게시일을 알 수 없는 글은 공식 사이트의 수정일로 분류해요')}</p>}
      {visible.length?<div className="blog-grid" aria-label={t('공식 블로그 목록')}>
        {visible.map(({post,positions,body})=><article key={post.id} className="blog-card">
          <a href={to(positions.length?{i:String(positions[0])}:{},post.id)} title={displayTitle(post)}>
            <LazyImage src={post.preview||post.cover} backup={post.preview?post.cover:undefined} alt="" label="tripleS" aspect="3 / 2"/>
            <div className="blog-byline"><PostDate post={post}/><span><Images size={14} aria-hidden/>{t('사진 {0}장',formatted(post.count))}</span></div>
            <h2>{briefTitle(displayTitle(post))}</h2>
            {!!(q.trim()||selected)&&<span className="evidence187" data-tagged={!!positions.length}>{positions.length&&selected?
              memberName(selected)+L(' 태그 '+positions.length+'장',' tagged in '+positions.length+(positions.length===1?' photo':' photos'),' タグ付き '+positions.length+'枚'):
              body?L('본문에 나와요','In the text','本文にあります'):L('제목과 글 정보','Title or date','タイトルと記事情報')}</span>}
          </a>
        </article>)}
      </div>:search.busy?<p role="status">{t('기록을 불러오는 중')}</p>:<Empty action={clear}>{t('해당하는 공식 글이 없어요')}</Empty>}
      </>}
      {detail&&!current&&<Empty action={clear}>{t('공개 목록에 없는 글이에요')}</Empty>}
      <Pagination page={page} total={count} size={listSize} change={v=>{replace(to({p:String(v)}));anchor.current?.scrollIntoView({block:'start'})}}/>
      {current&&<Reader187 key={current.id+current.revision} post={current} title={displayTitle(current)} selected={shelf?undefined:selected}
        resume={saved||journal.find(m=>m.post===detail)} explicit={query.has('i')?number(query.get('i'),current.count):undefined}
        move={i=>{if(i>=1&&i<=current.count)replace(to({i:String(i)},current.id))}} close={()=>replace(to({}))}/>}
    </>}
  </section>
}
