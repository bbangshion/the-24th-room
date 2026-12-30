import {useEffect,useState} from 'react'
import {instagramPermalink} from '../../data/instagramSchema.mjs'
import {useLocale} from '../../i18n/locale'
import './clip.css'

// The player is created only in response to an explicit viewing action.
// Its document is cross-origin. A load event cannot prove media is playable.
export function InstagramEmbed({permalink}:{permalink:string}) {
  const locale=useLocale()
  const L=(ko:string,en:string,ja:string)=>locale==='ja'?ja:locale==='en'?en:ko
  const url=instagramPermalink(permalink)?.url
  const reel=url?.includes('/reel/')
  const [revision,reload]=useState(0)
  const [hidden,hide]=useState(document.hidden)
  useEffect(()=>{
    const suspend=()=>{if(document.hidden) hide(true)}
    document.addEventListener('visibilitychange',suspend)
    return ()=>document.removeEventListener('visibilitychange',suspend)
  },[])
  if(!url)return null
  return <div className="igOfficial">
    {!hidden&&<iframe key={url+revision} title={reel?'Instagram Reels':'Instagram'} src={url+'embed/'}
      sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
      allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen
      referrerPolicy="strict-origin-when-cross-origin"/>}
    <div className="igPlayerBar">
      <button type="button" onClick={()=>{hide(false);reload(i=>i+1)}}>{L('다시 불러오기','Reload','再読み込み')}</button>
      <a href={url} target="_blank" rel="noopener noreferrer">{reel?L('원본 릴스 열기','Open original','元のリールを開く'):L('원본 게시물 열기','Open post','元の投稿を開く')}</a>
    </div>
  </div>
}
