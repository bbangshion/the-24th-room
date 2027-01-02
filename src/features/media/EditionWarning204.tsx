import {useEffect,useState} from 'react'
import {filmArtwork} from '../../data/albumArtwork'
import {asset} from '../../data/DataSyncService'
import type {Film196} from '../../data/musicIndex196'
import {L} from '../os/common'
import {verifyFiles204,type Problem204} from './edition204'
import './edition204.css'

type Result={film:Film196;issue?:Problem204}
export function useEditionCheck204(film?:Film196,problem?:Problem204){
  const [done,set]=useState<Result>()
  useEffect(()=>{
    if(!film||problem){set(undefined);return}
    set(undefined)
    let current=true
    const controller=new AbortController()
    const timeout=window.setTimeout(()=>controller.abort(),5000)
    fetch(asset(filmArtwork(film)),{signal:controller.signal,cache:'no-cache'})
      .then(async r=>{
        if(!r.ok||Number(r.headers.get('content-length'))>2000000)throw Error()
        const bytes=await r.arrayBuffer()
        if(bytes.byteLength>2000000)throw Error()
        return verifyFiles204(film.id,bytes)
      }).then(issue=>{if(current)set({film,issue})})
      .catch(()=>{if(current)set({film,issue:'unavailable'})})
      .finally(()=>window.clearTimeout(timeout))
    return ()=>{current=false;controller.abort();window.clearTimeout(timeout)}
  },[film,problem])
  const checking=!!film&&!problem&&done?.film!==film
  return {checking,issue:problem??(done?.film===film?done?.issue:undefined)}
}
export const held204=()=>L('분석 보류','Analysis on hold','分析保留')
export function EditionWarning204({issue,retry}:{issue:Problem204;retry?:()=>void}){
  const details={
    catalogue:L('영상과 수록 음반의 판본이 달라요','The video and release do not match','映像と収録盤が一致しません'),
    artwork:L('이 판본의 표지가 일치하지 않아요','Cover art does not match this edition','この版のジャケットが一致しません'),
    timing:L('이 판본과 파트 시각이 맞지 않아요','The timing does not match this cut','この版とパート時刻が一致しません'),
    review:L('이 판본의 검수표를 확인할 수 없어요','The review could not be verified for this edition','この版の確認表を検証できません'),
    unavailable:L('판본 확인을 마치지 못했어요','Edition check unavailable','この版を確認できませんでした')
  }
  return <div className="edition204-notice" role="status" data-blocked={issue}>
    <span><b>{held204()}</b>　{details[issue]}</span>
    {retry&&<button type="button" onClick={retry}>{L('다시 확인','Check again','再確認')}</button>}
  </div>
}
