import {useMemo,useState} from 'react'
import {Clapperboard} from 'lucide-react'
import {dateText,useToday} from '../../app/dates'
import {href} from '../../app/routes'
import {PhotoModal} from '../../components/Cards'
import {LazyImage,Select,Tabs,Empty,TextLink,Pagination,usePagination} from '../../components/ui'
import {members,memberIndex} from '../../data/catalog'
import type {Photo,MemberId} from '../../data/model'
import {availableInstagramAsset,type InstagramPost} from '../../data/instagramSchema.mjs'
import {makeTagReader192} from '../../data/socialTags192'
import {parseSocial192,posted192,kst192,socialPhotos192,source192,type SocialRecord192} from '../../data/socialIndex192'
import {nameFor,optionsForMembers} from '../../i18n/records'
import {t,useLocale} from '../../i18n/locale'
import {L} from '../os/common'
import {PostDialog} from '../instagram/InstagramPosts'
import {useInstagramFeed} from '../instagram/useInstagramFeed'
import {useHistoryFile} from '../instagram/useInstagramHistory'
import './social192.css'

const channels=['all','x','ig','room'] as const
const tags=makeTagReader192(members)
type Item={stamp:number;ids:MemberId[]} & ({channel:'ig';post:InstagramPost}|{channel:'x'|'room';post:SocialRecord192})
type Viewer={photo:Photo;photos:Photo[]}|{post:InstagramPost}
export default function Social192({query}:{query:URLSearchParams}){
 const locale=useLocale(),today=useToday()
 const [mode,setMode]=useState(()=>channels.find(c=>c===query.get('source'))??'all')
 const [owner,setOwner]=useState<string>(()=>members.find(m=>m.id===query.get('member'))?.id??'')
 const [viewer,show]=useState<Viewer>()
 const wantsX=mode!=='ig',wantsIG=mode==='all'||mode==='ig'
 const index=useHistoryFile(wantsX?'data/social192.json':undefined,parseSocial192,320000)
 const {feed,status}=useInstagramFeed(wantsIG)
 const items=useMemo(()=>{
   const result:Item[]=[]
   if(wantsX)for(const post of index?.value?.posts??[]){
     const channel=post.handle==='triplescosmos'?'x':'room'
     if((mode!=='all'&&mode!==channel)||(owner&&post.owner!==owner)||post.day>today||kst192(post.post)>today)continue
     result.push({post,channel,stamp:posted192(post.post),ids:post.owner?[post.owner]:[]})
   }
   if(wantsIG)for(const post of feed.items){
     if(post.source!=='meta'||post.day>today)continue
     const ids=tags(post.caption)
     if(owner&&!ids.some(id=>id===owner))continue
     result.push({post,channel:'ig',ids,stamp:Date.parse(post.timestamp??post.day+'T00:00:00+09:00')})
   }
   return result.sort((a,b)=>b.stamp-a.stamp)
 },[owner,mode,index,wantsX,wantsIG,feed,today])
 const page=usePagination(items,mode+'|'+owner,12)
 const loading=(wantsX&&!index)||(wantsIG&&status==='idle')
 const archive=owner?href('members',owner,{source:'instagram'},'gallery'):href('media','instagram')
 const original=L('원문 열기','Original post','元の投稿')
 const official=L('공식 X','Official X','公式X')
 const recent=L('최근 Instagram','Recent Instagram','最新のInstagram')
 const fan=L('팬 공유','Fan post','ファン共有')
 return <section className="social192" aria-label={t('SNS 모아보기')}>
   <div className="s192-filters">
     <Tabs label={L('채널','Channel','チャンネル')} choices={[['all',t('전체')],['x',official],['ig',recent],['room','COSMO Room']]} value={mode} onChange={setMode}/>
     <Select label={t('멤버')} value={owner} onChange={setOwner} choices={[['',L('전체 멤버','All members','全メンバー')],...optionsForMembers(locale)]}/>
   </div>
   <div className="s192-meta">
     <span role="status">{loading?t('기록을 불러오는 중'):L('게시물 '+items.length+'개',items.length===1?'1 post':items.length+' posts','投稿 '+items.length+'件')}　KST</span>
     {owner&&(mode==='x'||mode==='room')&&<TextLink href={href('members',owner,{source:mode},'gallery')}>
       {mode==='x'?L('공식 X 사진','Official X photos','公式Xの写真'):L('Room 사진','Room photos','Roomの写真')}
     </TextLink>}
     <TextLink href={archive}>{owner?L('멤버 사진과 릴스','Member photos and reels','メンバー写真とリール'):L('Instagram 전체 기록','Instagram archive','Instagram全記録')}</TextLink>
   </div>
   {wantsX&&index&&!index.value&&<p role="status">{L('X와 Room 게시물을 불러오지 못했어요','X and Room posts are unavailable','XとRoomの投稿を読み込めませんでした')}</p>}
   {wantsIG&&status==='retained'&&<p role="status">{L('Instagram 갱신이 지연되고 있어요','Instagram refresh delayed','Instagramの更新が遅れています')}</p>}
   <div className="s192-grid" ref={page.section}>{page.rows.map(item=>{
     const ig=item.channel==='ig'?item.post:undefined
     const entry=item.channel==='ig'?undefined:item.post
     const member=entry?.owner?memberIndex.get(entry.owner):undefined
     const photos=entry?socialPhotos192(entry,member?.en??'',member?.ko??''):[]
     const first=ig?.assets[0]
     const preview=availableInstagramAsset(first?.preview)??photos[0]?.image
     const backup=first?.kind==='image'?availableInstagramAsset(first.original):photos[0]?.high
     const link=ig?ig.permalink:source192(entry!)
     const id=ig?.id??entry!.post
     const names=item.ids.length&&item.ids.length<24?item.ids.slice(0,2).map(i=>nameFor(i,locale)).join('　')+(item.ids.length>2?' +'+(item.ids.length-2):''):'tripleS'
     const channel=ig?'Instagram':item.channel==='x'?official:'COSMO Room'
     const pictures=ig?ig.assets.filter(a=>a.kind==='image').length:photos.length
     const clips=ig?ig.kind==='video'?1:ig.assets.filter(a=>a.kind==='video').length:entry!.clips
     const count=!pictures&&!clips?L('게시물','Post','投稿'):[pictures?L('사진 '+pictures,pictures===1?'1 photo':pictures+' photos','写真 '+pictures):'',clips?L('영상 '+clips,clips===1?'1 video':clips+' videos','動画 '+clips):''].filter(Boolean).join('　')
     const label=channel+'　'+names+'　'+dateText(item.post.day)+'　'+count
     return <article key={item.channel+id} data-channel={item.channel} data-post={id}>
       {ig||photos.length?<button className="s192-art" type="button" aria-label={label}
         onClick={()=>show(ig?{post:ig}:{photos,photo:photos[0]})}>
         <LazyImage as="span" src={preview} backup={backup} alt={names} label={channel}/>
         <span className="s192-count">{count}</span>
       </button>:<a className="s192-art s192-film" href={link} rel="noopener noreferrer" target="_blank" aria-label={label+'　'+original}>
         <Clapperboard size={31} aria-hidden/><span>{count}</span>
       </a>}
       <div className="s192-credit">{channel}{item.channel==='room'?'　'+fan+' @'+entry!.handle:''}</div>
       <strong>{names}</strong>
       <div className="s192-foot"><time dateTime={item.post.day}>{dateText(item.post.day)}</time>
         <TextLink external href={link}>{entry?.clips?L('영상 원문','Videos','動画の投稿'):original}</TextLink></div>
     </article>
   })}</div>
   {!loading&&!items.length&&(!wantsX||index?.value)&&<Empty>{L('조건에 맞는 게시물이 없어요','No matching posts','該当する投稿はありません')}</Empty>}
   <Pagination page={page.page} size={page.size} total={items.length} change={page.move}/>
   {viewer&&('post' in viewer?<PostDialog post={viewer.post} close={()=>show(undefined)}/>
    :<PhotoModal photo={viewer.photo} photos={viewer.photos} select={photo=>show({...viewer,photo})} onClose={()=>show(undefined)}/>)}
 </section>
}
