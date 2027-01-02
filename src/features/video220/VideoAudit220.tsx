import {useMemo} from 'react'
import type {Video} from '../../data/model'
import {href} from '../../app/routes'
import {L,num} from '../os/common'
import './audit220.css'

export default function VideoAudit220({rows}:{rows:Video[]}){
 const result=useMemo(()=>{
  const kinds=['signal','official','stage','fancam','fan'] as const
  const counts=kinds.map(kind=>{
   const films=rows.filter(r=>r.kind===kind)
   return {kind,total:films.length,cast:films.filter(r=>r.members.length>0).length}
  })
  const empty=rows.filter(r=>!r.members.length)
  return {counts,empty:empty.length,mentions:empty.filter(r=>r.tagged?.length).length,
    backed:rows.filter(r=>r.credit220&&r.members.length).length}
 },[rows])
 const names={signal:'SIGNAL',stage:L('무대','Stage','ステージ'),fancam:L('직캠','Fancam','チッケム'),
  official:L('공식과 기획 영상','Official and series','公式と企画'),fan:L('팬 영상','Fan clips','ファン動画')}
 return <section className="castAudit220">
  <header><h2>{L('영상 멤버 태그','Video member tags','動画のメンバータグ')}</h2>
    <span>{L('출연 정보 연결','With cast','出演情報あり')}　{num(rows.length-result.empty)} / {num(rows.length)}</span></header>
  <div className="castKinds220">{result.counts.map(s=><div key={s.kind}>
    <span>{names[s.kind]}</span><strong>{num(s.cast)} <small>/ {num(s.total)}</small></strong>
    <meter min="0" max={s.total||1} value={s.cast} aria-label={names[s.kind]}/>
  </div>)}</div>
  <p>{L('한 명 이상 출연 정보가 있는 영상을 세요　같은 방송의 직캠에서 확인한 멤버만 연결된 무대도 있어요',
   'Counts videos with at least one credit　Some stages list only members matched to cameras from that performance',
   '1人以上の出演情報がある動画の数です　同じステージの個人映像で確認したメンバーのみの記録もあります')}</p>
  <nav><a href={href('media','all',{cast:'missing'})}>{L('출연 미확인','Cast pending','出演未確認')}　{num(result.empty)}</a>
   <a href={href('media','all',{cast:'mentioned'})}>{L('그중 언급만 확인','Mentions only','言及のみ')}　{num(result.mentions)}</a>
   <a href={href('media','all',{cast:'linked220'})}>{L('보완한 영상','Updated credits','更新した動画')}　{num(result.backed)}</a></nav>
 </section>
}
