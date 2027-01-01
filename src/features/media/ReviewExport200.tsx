import {useState} from 'react'
import {L} from '../os/common'
import type {Film196} from '../../data/musicIndex196'
import type {Cut} from './mvParts197'
import {reviewDraft,type Sheet200} from './partCheck200'

function Download({sheet}:{sheet:Sheet200}){
  const [checks,change]=useState([false,false,false])
  const [done,downloaded]=useState(false)
  const save=()=>{
    if(!checks.every(Boolean))return
    const url=URL.createObjectURL(new Blob([JSON.stringify(sheet)],{type:'application/json'}))
    const link=document.createElement('a')
    link.href=url
    link.download=sheet.id+'.json'
    link.click()
    window.setTimeout(()=>URL.revokeObjectURL(url),5000)
    downloaded(true)
  }
  return <div className="p200-export">
    <h3>{L('전체 영상 검수','Full video review','全編の確認')}</h3>
    {[L('모든 구간의 가창 멤버를 확인했어요','I checked every singer credit','全区間の歌唱者を確認しました'),
      L('본편에서 각 파트의 시작과 끝을 확인했어요','I checked every start and end against the video','各パートの開始と終了を確認しました'),
      L('전주와 간주, 마지막 가창 뒤의 시간을 제외했어요','I excluded all instrumental breaks and the outro','前奏と間奏と後奏を除外しました')
      ].map((s,i)=><label key={i}>
        <input type="checkbox" checked={checks[i]} onChange={()=>{downloaded(false);change(checks.map((v,n)=>n===i?!v:v))}}/>{s}
      </label>)}
    <button type="button" disabled={!checks.every(Boolean)} onClick={save}>
      {L('검수본 저장','Save review','確認記録を保存')}</button>
    <p role="status">{done?L('저장한 검수본은 자동으로 공개되지 않아요','Your review stays private until published','保存した記録は自動公開されません'):
      L('영상 ID와 구간별 시간, 멤버 번호만 파일로 저장해요','Saves the edition, times and singer numbers to a file','動画IDと時間とメンバー番号を保存します')}</p>
  </div>
}
export function ReviewExport({film,rows,marked,duration}:{film:Film196;rows:Cut[];marked:number;duration:number}){
  const draft=reviewDraft(film,rows,duration,marked)
  if(!draft)return <p className="p200-incomplete">
    {L('모든 멤버와 전환점, 마지막 가창 종료 시각을 기록하면 검수본을 저장할 수 있어요',
        'Mark all singers, transitions and the final end before saving a review.',
        '全員の歌唱と切り替えと最後の終了を記録すると確認記録を保存できます')}</p>
  return <Download key={JSON.stringify(draft)} sheet={draft}/>
}
