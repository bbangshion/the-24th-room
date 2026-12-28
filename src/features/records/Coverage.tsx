import {useMemo} from 'react'
import {kstTimestamp} from '../../app/dates'
import type {Video} from '../../data/model'
import {L,num,useJson,link} from '../os/common'
import {hasEvidence,languages,useSegments} from './segments'
export default function Coverage({videos,current,change,segments,partial}:{videos:Video[];current:string;change:(key:string)=>void;segments:ReturnType<typeof useSegments>;partial:boolean}){
 const {ready,failed,byVideo}=segments
 const stats=useJson<{at:string|null;checked:number;total:number}|null>('data/os/coverage.json',null)
 const groups=[
  ['all',L('전체','All','すべて')],['missing',L('출연진 미확인','Cast unknown','出演未確認')],['title',L('제목 기준','Title tags','タイトル基準')],
  ['officialSignal',L('공식 SIGNAL','Official SIGNAL','公式SIGNAL')],['chapters',L('공개 챕터','Public chapters','公開チャプター')],
  ['subs',L('내 자막','Local captions','端末字幕')],['notes',L('내 메모','My notes','メモ')],
  ['sources',L('출연 출처 있음','Sourced cast','出典あり')],['mentioned',L('언급만 확인','Mention only','言及のみ')]]
 const keys=groups.map(g=>g[0])
 const counts=useMemo(()=>{
  const count:Record<string,number>={}
  for(const key of keys)count[key]=videos.reduce((n,v)=>n+Number(hasEvidence(v,key,byVideo)),0)
  return count
 },[videos,byVideo])
 return <div className="coverage14">
 <p className="recHint">{L('전체 분류 기준이에요. ‘언급만 확인’은 출연 미확인 영상에 포함되며 함께 출연한 멤버로 집계하지 않아요.','Mention-only entries are included in unknown cast and excluded from co-appearance counts.','この分類全体の集計です。タイトルの名前は実際の出演と異なる場合があります。')}</p>
 <div className="recTools">{groups.map(([key,text])=><button key={key} aria-pressed={current===key||(key==='subs'&&current.startsWith('sub-'))} onClick={()=>change(key)}>
 {text} <b>{(['chapters','subs','notes'].includes(key)&&!ready)||(key==='chapters'&&!stats?.checked&&!counts.chapters)?'—':num(counts[key])}</b></button>)}</div>
 {(current==='subs'||current.startsWith('sub-'))&&<div className="recTools"><label>{L('가져온 자막 언어','Imported language','端末字幕の言語')}
 <select value={current} onChange={e=>change(e.target.value)}>{languages().map(([key,text])=><option key={key} value={key==='all'?'subs':'sub-'+key}>{key==='all'?L('모든 언어','Any language','全言語'):text}</option>)}</select></label></div>}
 <p className="recHint">{partial&&L('기본 자료 · ','Sample data · ','基本資料 · ')}{L('공식 SIGNAL 설명란 확인','Official SIGNAL descriptions checked','公式SIGNAL概要欄の確認')}　{stats?.checked?num(stats.checked)+' / '+num(stats.total)+' · '+kstTimestamp(stats.at||undefined):L('확인 전','Pending','未確認')}　{failed&&L('일부 구간 확인 실패','Incomplete segment index','一部未確認')}</p>
 <a className="recordLink" href={link('scenes')}>{L('장면 검색 · 자막 추가','Search moments · add subtitles','場面検索・字幕追加')} ↗</a>
 </div>
}
