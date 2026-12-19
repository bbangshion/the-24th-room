import {useDeferredValue,useMemo,useState} from 'react'
import {parseInstagram,instagramProfile} from '../../data/instagramSchema.mjs'
import type {InstagramPost} from '../../data/instagramSchema.mjs'
import {useHistoryFile} from '../instagram/useInstagramHistory'
import {PostCard,PostDialog} from '../instagram/InstagramPosts'
import {useLiveArchive} from '../live/useLiveArchive'
import {formatted,Empty,Pagination,Select,TextLink,TextSearch,usePagination} from '../../components/ui'
import {searchText,sortedOptions} from '../../data/search'
import {memberName} from '../../i18n/records'
import {displayText} from '../instagram/caption'
import {registerCopy,t,useLocale} from '../../i18n/locale'
import type {Member} from '../../data/model'
import '../media/camera.css'
registerCopy({
  '공식 계정에서 {0} 태그를 붙인 사진과 캐러셀':['Photos and carousels tagged with {0} by the official account','公式アカウントで{0}のタグが付いた写真・カルーセル'],
  '게시물 {0}개':['{0} posts','投稿 {0}件'],
  '사진 게시물 검색':['Search photo posts','写真投稿を検索'],
  '인스타그램 원문 열기':['Open Instagram','Instagramで開く'],
  '게시물 목록을 불러오지 못했어요':['Couldn’t load posts','投稿を読み込めませんでした'],
  '미리보기가 없는 사진은 원문에서 확인할 수 있어요':['Open the original post when a preview is unavailable','プレビューがない写真は元の投稿から確認できます'],
})
const empty:InstagramPost[]=[]
export default function MemberPosts({member}:{member:Member}){
  const decode=useMemo(()=>(input:unknown)=>{
    if(!input||typeof input!=='object'||!('member' in input)||input.member!==member.id)return null
    const data=parseInstagram(input,2400)
    return data?.items.every(p=>p.kind!=='video'&&p.assets[0]?.kind==='image')?data:null
  },[member.id])
  const res=useHistoryFile('data/member-posts/'+member.id+'.json',decode,1800000)
  const posts=res?.value?.items??empty
  const [focus,open]=useState<InstagramPost|null>(null)
  const [year,setYear]=useState('all')
  const [q,setQ]=useState('')
  const locale=useLocale()
  const text=searchText(useDeferredValue(q))
  const indexed=useMemo(()=>posts.map(post=>({post,key:searchText(post.caption+' '+post.day+' '+(text?displayText(post):''))})),[posts,locale,!!text])
  const items=useMemo(()=>indexed.filter(({key,post})=>(year==='all'||post.day.startsWith(year))&&
    (!text||text.split(' ').every(word=>key.includes(word)))).map(row=>row.post),[text,year,indexed])
  const page=usePagination(items,member.id+'|'+year+'|'+text,9)
  const months=[...new Set(page.rows.map(p=>p.day.slice(0,7)))].slice(0,3).join(',')
  const {value:mirrors}=useLiveArchive('mirrors',months)
  if(!res)return <p role="status">{t('기록을 불러오는 중')}</p>
  if(!res.value)return <Empty action={<TextLink href={instagramProfile} external>@triplescosmos</TextLink>}>{t('게시물 목록을 불러오지 못했어요')}</Empty>
  return <section className="instagram-feed" aria-label={t('공식 인스타그램')}>
    <p className="feed-note">{t('공식 계정에서 {0} 태그를 붙인 사진과 캐러셀',memberName(member))}</p>
    <div className="instagram-controls">
      <TextSearch label={t('사진 게시물 검색')} value={q} onChange={setQ}/>
      <Select label={t('연도')} value={year} onChange={setYear} choices={[['all',t('전체')],...sortedOptions(posts.map(row=>row.day.slice(0,4)),'desc')]}/>
    </div>
    <div className="portrait-line"><span className="result-count" role="status">{t('게시물 {0}개',formatted(items.length))}</span>
      <TextLink href={instagramProfile} external>@triplescosmos</TextLink></div>
    <p className="feed-note">{t('미리보기가 없는 사진은 원문에서 확인할 수 있어요')}</p>
    <div className="instagram-grid" ref={page.section}>{page.rows.map(post=><div key={post.id} className="member-post">
      <PostCard post={post} compact mirrors={mirrors} open={()=>open(post)}/>
      <TextLink href={post.permalink} external>{t('인스타그램 원문 열기')}</TextLink>
    </div>)}</div>
    {!items.length&&<Empty>{t('일치하는 게시물이 없어요')}</Empty>}
    <Pagination page={page.page} size={page.size} total={items.length} change={page.move}/>
    {focus&&<PostDialog post={focus} close={()=>open(null)}/>}
  </section>
}
