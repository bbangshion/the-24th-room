import {useMemo,useState} from 'react'
import type {Video} from '../../data/model'
import {Select,TextLink} from '../../components/ui'
import {L} from '../os/common'
import {recordText} from '../../i18n/records'
import './guide194.css'

const groups=[['SIGNAL','SIGNAL'],['WEEKLY','SIGNAL WEEKLY'],['SSSIGNAL','SSSIGNAL']] as const
const bili='https://www.bilibili.com/video/BV1Y2421Z7HA/'
export function EpisodeGuide({videos,open,params}:{videos:Video[];open:(v:Video)=>void;params:URLSearchParams}){
 const [expanded,toggle]=useState(Boolean(params.get('episode')))
 const [series,choose]=useState(groups.find(([s])=>s===params.get('series'))?.[0]??'SIGNAL')
 const current=params.get('episode')||''
 const [value,set]=useState(/^\d{1,4}$/.test(current)?current:'1')
 const index=useMemo(()=>{
  const rows=new Map<number,Video>()
  for(const v of videos)if(v.signalGuide?.series===series)rows.set(v.signalGuide.no,v)
  return rows
 },[series,videos])
 const no=Number(value)
 const linked=series==='SIGNAL'&&no===568
 const maximum=Math.max(series==='SIGNAL'?568:0,...index.keys())
 const row=index.get(no)
 const label=groups.find(([s])=>s===series)![1]
 const ref='https://triples.fandom.com/wiki/'+label.replace(' ','_')+'_'+no
 return <details className="guide194" open={expanded} onToggle={e=>toggle(e.currentTarget.open)}>
  <summary>{L('회차로 찾기','Find an episode','話数で探す')}</summary>
  <div className="guide194-tools">
   <Select label={L('시리즈','Series','シリーズ')} value={series} onChange={id=>{choose(groups.find(([s])=>s===id)![0]);set('1')}} choices={groups}/>
   <label className="field"><span>{L('회차','Episode','話数')}</span>
    <input inputMode="numeric" pattern="[0-9]*" maxLength={4} value={value} onFocus={e=>e.target.select()}
     onChange={e=>set(e.target.value.replace(/[^0-9]/g,''))} /></label>
   <div className="guide194-step">
    <button type="button" disabled={no<=1} onClick={()=>set(String(Math.min(maximum,no-1)))}>{L('이전','Prev','前へ')}</button>
    <button type="button" disabled={no>=maximum} onClick={()=>set(String(no+1))}>{L('다음','Next','次へ')}</button>
   </div>
  </div>
  <div className="guide194-hit" aria-live="polite">
   {row||linked?<><span>{label} #{no}　{linked?'2024-08-27':row?.date}</span>
    {linked?<TextLink href={bili} external>{L('비리비리 10만 기념 영상','100K on Bilibili','Bilibili 10万人記念')}</TextLink>:
      row&&!row.unavailable?<button type="button" onClick={()=>open(row)}>{recordText(row.title)}</button>:
      <p>{L('현재 재생할 수 없어요','Currently unavailable','現在視聴できません')}</p>}
    <TextLink external href={ref}>{L('회차 번호 출처','Episode numbering','話数の出典')} (tripleS Wiki)</TextLink></>:
   <p>{maximum?L('등록된 회차를 입력해 주세요','Enter a listed episode','登録された話数を入力してください')+' (1–'+maximum+')':L('회차를 불러오는 중','Loading episodes','読み込み中')}</p>}
  </div>
 </details>
}
