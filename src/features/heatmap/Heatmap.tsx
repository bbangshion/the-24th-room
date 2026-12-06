import { useMemo, useState } from 'react'
import { Empty, FeedNote, SectionTitle, Select, styleVar } from '../../components/ui'
import { dimensionIndex, dimensions, members } from '../../data/catalog'
import { useBadgeFeed, useGravityFeed } from '../../data/CompetitionFeeds'
import { useFeed } from '../../data/DataSyncService'
import { t, useLocale } from '../../i18n/locale'
import { memberName, recordText } from '../../i18n/records'
import { absent, buildMatrix, contentTypes } from './matrix'
import type { Axis, Metric } from './matrix'

const axes={year:'연도',dimension:'디멘션',content:'콘텐츠 유형'}
const metrics={member:'멤버 콘텐츠 수',gravity:'그래비티 참여 수',badge:'배지 획득 수'}
const additional={grand:'Grand',event:'Event',special:'Special',game:'게임 배지',benefit:'베네핏 배지'}
const notes:Record<Metric,string>={
  member:'콘텐츠에 함께 색인된 멤버마다 한 건씩 집계',
  gravity:'참여가 확인된 멤버와 결과로 연결된 디멘션을 기준으로 집계',
  badge:'본편 시즌 종료 시점의 게임 배지 기준 · 콘텐츠 유형에서 베네핏 비교',
}

export default function Heatmap() {
  const [axis,setAxis]=useState<Axis>('year'),[metric,setMetric]=useState<Metric>('member')
  const [focus,setFocus]=useState<{id:string;key:string}>()
  const locale=useLocale()
  const archive=useFeed('archive'), videos=useFeed('videos')
  const gravity=useGravityFeed(), badges=useBadgeFeed()
  const input=useMemo(()=>({archive:archive.value,videos:videos.value,gravity:gravity.value,badges:badges.value,dimensions}),
    [archive.value,videos.value,gravity.value,badges.value])
  const matrix=useMemo(()=>buildMatrix(input,axis,metric),[input,axis,metric])
  const number=new Intl.NumberFormat(locale)
  const columns=matrix.columns.map(key=>({key,label:key===absent?t(axis==='year'?'연도 미상':'연결 자료 없음'):
    axis==='dimension'?recordText(dimensionIndex.get(key)?.title||key):axis==='content'?t(({...contentTypes,...additional} as Record<string,string>)[key] || key):key}))
  const selectedMember=members.find(member=>member.id===focus?.id)
  const selectedColumn=columns.find(item=>item.key===focus?.key)
  const selectedCount=selectedMember&&selectedColumn ? matrix.totals.get(selectedMember.id)?.get(selectedColumn.key) : undefined
  const updateAxis=(next:string)=>{setFocus(undefined);setAxis(next as Axis)}
  const updateMetric=(next:string)=>{setFocus(undefined);setMetric(next as Metric)}
  return <section className="heatmap-page">
    <SectionTitle tag="CROSS ANALYSIS" title={t('교차 통계 히트맵')}/>
    <div className="filters">
      <Select label={t('X축 분류')} value={axis} onChange={updateAxis} choices={Object.entries(axes).map(([key,label])=>[key,t(label)])}/>
      <Select label={t('Y축 지표')} value={metric} onChange={updateMetric} choices={Object.entries(metrics).map(([key,label])=>[key,t(label)])}/>
    </div>
    <p className="feed-note">{t(notes[metric])}{axis==='dimension' && ` · ${t('원문 연결이 있는 디멘션만 반영')}`}</p>
    {metric==='member'&&<FeedNote fallback={archive.status==='fallback'||videos.status==='fallback'}/>}
    {columns.length?<>
      <div className="heatmap-key"><span>{t('열 안의 숫자는 멤버별 실제 집계')}</span><div aria-label={t('히트맵 색상 범위')}>
        <span>1</span>{[.15,.35,.58,.85,1].map(alpha=><i key={alpha} style={styleVar('--heat',String(alpha))}/>)}<span>{number.format(matrix.max)}</span></div></div>
      <div className="heatmap-scroll" role="region" aria-label={t('가로로 스크롤할 수 있는 히트맵')} tabIndex={0}>
        <table className="heatmap-table">
          <caption className="sr-only">{t('교차 통계 히트맵')}</caption>
          <thead><tr><th scope="col">{t('멤버')}</th>{columns.map(column=><th scope="col" key={column.key}>{column.label}</th>)}</tr></thead>
          <tbody>{members.map(member=><tr key={member.id}><th scope="row"><span>{member.id}</span> {memberName(member,locale)}</th>
            {columns.map(column=>{
              const count=matrix.totals.get(member.id)?.get(column.key)
              const intensity=count ? .14+.86*Math.sqrt(count/matrix.max) : 0
              return <td key={column.key}><button type="button" data-empty={count===undefined||undefined} data-strong={intensity>=.64||undefined}
                aria-pressed={focus?.id===member.id&&focus.key===column.key}
                aria-label={`${memberName(member,locale)} · ${column.label} · ${count===undefined?t('연결 자료 없음'):number.format(count)}`}
                style={styleVar('--heat',String(intensity))}
                onClick={()=>setFocus({id:member.id,key:column.key})}>{count===undefined?'–':number.format(count)}</button></td>
            })}</tr>)}</tbody>
        </table>
      </div>
      <p aria-live="polite" className="heatmap-status">{selectedMember&&selectedColumn ?
        `${selectedMember.id} ${memberName(selectedMember,locale)} · ${selectedColumn.label} · ${selectedCount===undefined?t('연결 자료 없음'):number.format(selectedCount)}`:
        t('셀을 고르면 집계값을 확인할 수 있어요')}</p>
    </>:<Empty>{t('이 조합에서 확인할 수 있는 집계가 없어요')}</Empty>}
  </section>
}
