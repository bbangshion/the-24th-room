import { LazyImage } from '../../components/ui'
import { VideoThumbnail } from '../../components/VideoThumbnail'
import { L } from '../../i18n/inline183'
import { recordText } from '../../i18n/records'
import { editionMap204 } from '../media/editionMap204'
import { homeLabel } from './homeLabel'
import type { useContinue206 } from './useContinue206'
import './playback2061.css'

// Keep the reviewed album bindings out of the first visit to the gallery.
export default function Playback({saved}:{saved:NonNullable<ReturnType<typeof useContinue206>>}){
  const {video,seconds,url}=saved
  const edition=editionMap204[video.id]
  const title=edition?.title||homeLabel(recordText(video.title))
  const time=new Date(seconds*1000).toISOString().slice(seconds>=3600?11:14,19)
  return <a className="film206" href={url} title={title}>
    {edition?<LazyImage as="span" src={edition.cover} alt="" label={title}/>:<VideoThumbnail id={video.id} label={title}/>}
    <span className="saved2061">
      <strong>{title}</strong>
      <span className="continue206">{L(time+'부터 이어 보기','Resume at '+time,time+' から再生')}</span>
    </span>
  </a>
}
