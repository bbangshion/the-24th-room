import { useMemo } from 'react'
import { formatted } from '../../components/ui'
import { t,registerCopy } from '../../i18n/locale'
import type { Video,MemberId } from '../../data/model'
import './camera.css'
registerCopy({
  '촬영 출처':['Camera source','撮影元'],
  '기타 직캠':['Other fancams','その他のチッケム'],
  '그룹 직캠':['Group cams','グループ映像'],
  '제목과 채널로 분류한 팬 직캠 · 제목에 적힌 날짜 우선':['Fan footage is classified by title and channel. Dates in titles take precedence','タイトルとチャンネルで分類し、タイトルの日付を優先しています'],
})
export function videoSearchKey(v:Video,key:string) {
  if(v.kind!=='fancam')return key
  return key+' 직캠 직켐 fancam チッケム '+(v.fanFocus?'팬직캠 팬직켐 팬 촬영 fan shot fan filmed ファン撮影':v.broadcast?'방송사 음방 broadcast 放送局':'')
}
const camType=(v:Video)=>v.fanFocus?'fan':v.broadcast?.cut==='group'||v.members.length>1?'group':v.broadcast?'broadcast':'other'
export const matchesSource=(v:Video,key:string)=>key==='all'||camType(v)===key
export function CameraFilter({items,value,change}:{items:Video[];value:string;change:(v:string)=>void}){
  const counts=useMemo(()=>{
    const numbers:Record<string,number>={all:items.length}
    for(const row of items){const key=camType(row);numbers[key]=(numbers[key]||0)+1}
    return numbers
  },[items])
  return <div className="focus-filters">
    <div role="group" className="camera-options" aria-label={t('촬영 출처')}>
      {[['all','전체'],['fan','팬 직캠'],['broadcast','방송사 직캠'],['group','그룹 직캠'],['other','기타 직캠']].map(([key,label])=>
        key==='all'||counts[key]||value===key?<button type="button" key={key} aria-pressed={key===value} onClick={()=>change(key)}>
          {t(label)} <span>{formatted(counts[key]??0)}</span>
        </button>:null)}
    </div>
    {(value==='fan'||value==='all')&&!!counts.fan&&<p className="feed-note">{t('제목과 채널로 분류한 팬 직캠 · 제목에 적힌 날짜 우선')}</p>}
  </div>
}
export function balanced(rows:Video[]){
  const bins=new Map<MemberId,Video[]>(),group:Video[]=[]
  for(const v of rows){
    if(v.members.length!==1){group.push(v);continue}
    const id=v.members[0],queue=bins.get(id)??[]
    queue.push(v)
    if(queue.length===1)bins.set(id,queue)
  }
  const output:Video[]=[],queues=[...bins.values()]
  let g=0
  for(let i=0;queues.length;i++){
    for(let n=0;n<queues.length;){
      const q=queues[n]
      output.push(q[i])
      if(q.length===i+1)queues.splice(n,1)
      else n++
    }
    if(i>0&&g<group.length){output.push(...group.slice(g,g+3));g+=3}
  }
  return output.concat(group.slice(g))
}
