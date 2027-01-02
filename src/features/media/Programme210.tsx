import {useState} from 'react'
import {href} from '../../app/routes'
import {asset} from '../../data/DataSyncService'
import {L} from '../os/common'
import {editionMap204} from './editionMap204'

// Three full-group releases from the existing MV catalogue. Link to the
// selected edition rather than matching a song by a partial title.
export function Programme210(){
  const [current,select]=useState(0)
  const prints=[
    {id:'uqJ6GDJSyfY',year:'2026',line:L('다시 봐도 벅찬 스물넷의 한 장면','All twenty-four in a frame that still gets me','何度見ても胸がいっぱいになる24人の一瞬')},
    {id:'6q8UMVXhXsE',year:'2026',line:L('꽃이 피는 계절마다 다시 꺼내 볼 우리','One to revisit each time the flowers bloom','花が咲くたびに思い出す私たち')},
    {id:'2tda_TCjz8w',year:'2024',line:L('스물넷이 처음 함께한 그해 오월','That first May with all twenty-four','24人が初めてそろったあの5月')},
  ]
  const {id,year,line}=prints[current]
  const row=editionMap204[id]
  const watch=href('media','mv',{video:id})
  return <section className="programme210" data-plate={current} aria-label={L('다시 보고 싶은 뮤직비디오','Music videos to revisit','もう一度見たいMV')}>
    <div className="plate210">
      <a href={watch} className="print210" aria-label={row.title+' '+L('뮤직비디오 보기','Music video','MVを見る')}>
        <img src={asset(!current?'media/entrance-group-1024.jpg':row.cover)} alt="" decoding="async"/>
      </a>
      <div className="programmeText210">
        <small>WAV SELECTION <i/> {year}</small>
        <div aria-live="polite"><h2>{row.title}</h2><p>{line}</p></div>
        <div className="links210">
          <a href={watch}>{L('뮤비 보기','Watch MV','MVを見る')}</a>
          <a href={href('media','parts',{video:id})}>{L('파트 분석','Live parts','パート分析')}</a>
        </div>
      </div>
    </div>
    <div className="playbill210">
      {prints.map(({id,year},i)=><button type="button" key={id} aria-pressed={current===i} onClick={()=>select(i)} aria-label={editionMap204[id].title}>
        <small>0{i+1}</small><img width="56" height="56" src={asset(editionMap204[id].cover)} alt="" />
        <span>{editionMap204[id].title}</span><time>{year}</time>
      </button>)}
    </div>
  </section>
}
