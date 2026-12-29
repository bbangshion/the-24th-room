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
  ['sources',L('출연 출처 있음','Sourced cast','出典あり')],['mentioned',L('언급만 확인','Mention only','言及のみ')],
  ['description',L('설명란 태그','Description tags','概要欄タグ')]]
 const queue=[
  ['missing',L('미확인 전체','All uncredited','未確認すべて')],
  ['missing-none',L('개별 태그 없음','No member tags','個人タグなし')],
  ['missing-roster',L('전체 명단','Full roster','全員の一覧')],
  ['missing-review',L('검토 필요','Needs review','要確認')],
  ['missing-pending',L('설명 확인 전','Not checked','確認前')]]
 const keys=[...groups,...queue.slice(1)].map(g=>g[0])
 const counts=useMemo(()=>{
  const count:Record<string,number>={}
  for(const key of keys)count[key]=videos.reduce((n,v)=>n+Number(hasEvidence(v,key,byVideo)),0)
  return count
 },[videos,byVideo])
 return <div className="coverage14">
 <p className="recHint">{L('이 분류에 속한 전체 영상 기준이에요. 설명란에서 찾은 개별 태그는 따로 볼 수 있어요. 언급만 있는 영상은 함께 출연한 횟수에 넣지 않아요.','Counts cover this category. Filter by description tags or mentions. Mentions do not count as appearances.','この分類全体の集計です。概要欄のタグで絞り込めます。言及のみの動画は共演に含めません。')}</p>
 <div className="recTools">{groups.map(([key,text])=><button key={key} aria-pressed={current===key||(key==='subs'&&current.startsWith('sub-'))} onClick={()=>change(key)}>
 {text} <b>{(['chapters','subs','notes'].includes(key)&&!ready)||(key==='chapters'&&!stats?.checked&&!counts.chapters)?'—':num(counts[key])}</b></button>)}</div>
 {current.startsWith('missing')&&<div className="castQueue">
  <p className="recHint">{L('출연 멤버가 비어 있는 이유를 확인하세요.','Explore gaps in cast information.','出演情報が未確認の理由を確認できます。')}</p>
  <div className="recTools">{queue.map(([key,text])=><button key={key} aria-pressed={current===key} onClick={()=>change(key)}>{text} <b>{num(counts[key])}</b></button>)}</div>
 </div>}
 {(current==='subs'||current.startsWith('sub-'))&&<div className="recTools"><label>{L('가져온 자막 언어','Imported language','端末字幕の言語')}
 <select value={current} onChange={e=>change(e.target.value)}>{languages().map(([key,text])=><option key={key} value={key==='all'?'subs':'sub-'+key}>{key==='all'?L('모든 언어','Any language','全言語'):text}</option>)}</select></label></div>}
 <p className="recHint">{partial&&L('기본 자료 · ','Sample data · ','基本資料 · ')}{L('공식 SIGNAL 설명란 확인','Official SIGNAL descriptions checked','公式SIGNAL概要欄の確認')}　{stats?.checked?num(stats.checked)+' / '+num(stats.total)+' · '+kstTimestamp(stats.at||undefined):L('확인 전','Pending','未確認')}　{failed&&L('일부 구간 확인 실패','Incomplete segment index','一部未確認')}</p>
 <a className="recordLink" href={link('scenes')}>{L('장면 검색 · 자막 추가','Search moments · add subtitles','場面検索・字幕追加')} ↗</a>
 </div>
}
