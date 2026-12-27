import {useWav,quantity} from '../../app/wavState'
import type {WavState} from '../../app/wavState'
import {L} from '../os/common'
import './records.css'

export default function BackupDiff({other}:{other:WavState}){
 const wav=useWav()
 const counts=(a:string[],b:string[])=>{
  const left=new Set(a),right=new Set(b)
  return [a.filter(k=>!right.has(k)).length,b.filter(k=>!left.has(k)).length]
 }
 const rows=[
  [L('최애','Bias','推し'),...counts(wav.favorites,other.favorites)],
  ...(['owned','wish','watched','saved','stamps'] as const).map((key,i)=>[
   [L('소장','Owned','所持'),L('위시','Wishlist','希望'),L('시청 완료','Watched','視聴済み'),L('보관함','Saved','保存'),L('도장','Stamps','スタンプ')][i],
   ...counts(Object.keys(wav[key]),Object.keys(other[key]))])
 ]
 const different=Object.keys(wav.owned).filter(id=>other.owned[id]&&quantity(wav,id)!==quantity(other,id)).length
 return <div className="backupDiff">
 <table><caption>{L('병합 전 항목 비교','Compare before merging','統合前の比較')}</caption>
 <thead><tr><th>{L('기록','Items','記録')}</th><th>{L('기기에만','Device only','端末のみ')}</th><th>{L('백업에만','Backup only','バックアップのみ')}</th></tr></thead>
 <tbody>{rows.map(([label,a,b])=><tr key={label}><th>{label}</th><td>{a}</td><td>{b}</td></tr>)}</tbody></table>
 <p className="recHint">{L('공통 카드 중 수량이 다른 종류','Shared cards with different quantities','枚数が異なる共通カード')} · {different}　{L('병합하면 더 많은 수량을 유지해요.','Merging retains the larger count.','統合時は多い方を保持します。')}</p>
 </div>
}
