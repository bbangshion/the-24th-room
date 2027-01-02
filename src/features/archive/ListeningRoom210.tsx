import {useState} from 'react'
import {L} from '../../i18n/inline183'
import {dateText} from '../../app/dates'
import {href} from '../../app/routes'
import {releases} from '../../data/catalog'
import {albumArtwork} from '../../data/albumArtwork'
import {asset} from '../../data/DataSyncService'
import {recordText} from '../../i18n/records'

// A small selection of real releases with local artwork. No player is created here.
const shelf=['andless','love-pop-pt1','dream-drip','assemble24','access'].flatMap(id=>{
  const r=releases.find(item=>item.id===id)
  return r&&!r.upcoming&&r.tracks.length?[r]:[]
})
export default function ListeningRoom210(){
  const [index,pick]=useState(0)
  const r=shelf[index]
  if(!r)return null
  const lead=r.tracks.find(t=>t.lead)??r.tracks[0]
  const title=recordText(r.title)
  return <section className="musicHero210" aria-label={L('WAV가 고른 음반','WAV selections','WAVの選んだ作品')}>
    <div className="sleeve210" aria-hidden="true">
      <div className="press210"><div className="discArt210"><img src={asset(albumArtwork(r.id))} alt=""/></div>
        <img key={r.id} className="jacket210" src={asset(albumArtwork(r.id))} alt=""/>
      </div>
    </div>
    <div className="sleeveText210">
      <div className="editionLine210"><span>WAV SELECTION</span><span>{String(index+1).padStart(2,'0')} / {String(shelf.length).padStart(2,'0')}</span></div>
      <div aria-live="polite" aria-atomic="true">
        <h2>{title}</h2>
        <div className="pressMeta210"><b>{recordText(r.artist)}</b><time dateTime={r.date}>{dateText(r.date)}</time></div>
        {lead.title!==r.title&&<p>{L('타이틀곡','Title track','タイトル曲')}　{recordText(lead.title)}</p>}
      </div>
      <a href={href('archive','discography',{release:r.id})}>{L('수록곡 보기','Tracklist','収録曲を見る')}</a>
      <div className="shelf210" role="group" aria-label={L('음반 선택','Choose a release','作品を選ぶ')}>
        {shelf.map((item,i)=><button type="button" key={item.id} onClick={()=>pick(i)}
          aria-label={recordText(item.title)} aria-pressed={index===i}>
          <img src={asset(albumArtwork(item.id))} alt=""/>
        </button>)}
      </div>
    </div>
  </section>
}
