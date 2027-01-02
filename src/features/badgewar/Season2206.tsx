import {useState} from 'react'
import {href} from '../../app/routes'
import {Source183} from '../../components/Sources183'
import {memberIndex} from '../../data/catalog'
import type {MemberId} from '../../data/model'
import type {BadgeSeason} from '../../data/competitions'
import {nameFor,recordText} from '../../i18n/records'
import {L} from '../../i18n/inline183'
import {t} from '../../i18n/locale'
import {Portrait} from '../era/guidePortrait2205'
import './season2206.css'

const notes: Record<string,()=>string>={
  s1:()=>L('서로 등을 맡겼던 두 사람이 다음 게임에선 상대편이 될 수도 있어요  무섬마을에서 처음 한 팀이 된 얼굴들을 기억해 두세요',
    'Remember who teamed up in Museom Village  Friends from one mission might be rivals in the next',
    'ムソム村で最初にチームを組んだ顔を覚えておいてください　次のゲームでは仲間がライバルになるかもしれません'),
  s2:()=>L('스물넷이 처음 함께 뛰는 시즌이에요  두 번째 편은 양쪽 팀에 숨어 있는 X맨을 같이 찾아봐요',
    'All 24 compete together for the first time  Try to spot the hidden X-man on each team in episode two',
    '24人が初めて一緒に走るシーズンです　第2話では両チームに潜むXマンを一緒に探しましょう'),
  s3:()=>L('제주 바다에서 건진 첫 배지가 어디까지 따라갈까요?  두 번째 편은 릴레이가 끝나도 잠깐만 더 지켜보세요',
    'How far can a badge from the sea off Jeju take you? Stay a little longer after the relay in episode two',
    '済州の海で手にしたバッジはどこまで力になるでしょうか？　第2話はリレーが終わっても少しだけ見届けてください'),
  s4:()=>L('첫 테이블에서 가장 믿음이 간 멤버를 한 명 떠올려 보세요  마지막에 그 선택이 그대로일지 궁금해요',
    'Pick the person you trust most at the first table  Would you still pick her at the last one?',
    '最初のテーブルでいちばん信じたいひとりを決めてみてください　最後までその気持ちは変わらないでしょうか？'),
  mvp:()=>L('영도에서의 심리전을 다 봤다면 두 편만 더 남겨 두세요  요원과 스파이가 이번엔 MVP를 두고 다시 만나요',
    'Save this two-part special for after Yeongdo  Agents and spies meet again to decide their MVP',
    '影島での心理戦を見終えたらこの2本をどうぞ　エージェントとスパイが今度はMVPをかけて再会します'),
  extras:()=>L('시즌 4를 한 편씩 보고 나서 같은 회차의 코멘터리를 열어 보세요  멤버들은 우리가 놓친 장면을 기억하고 있을지도 몰라요',
    'After each season four episode, watch its commentary to see what the members noticed that you might have missed',
    'シーズン4を1話ずつ見たあとに同じ回のコメンタリーをどうぞ　メンバーの視点なら見逃していた場面に気づくかもしれません'),
}
const no=(n:number)=>String(n).padStart(2,'0')

function Log({season,id,jump}:{season:BadgeSeason;id:MemberId;jump:(id:string)=>void}){
  const name=nameFor(id)
  return <div className="bwLog">
    <details>
      <summary>{name}　{L('회차별 게임 결과','Episode results','各話の結果を見る')}</summary>
      <p>{L('배지를 얻거나 잃은 순간과 기록에 남은 팀 변동만 모았어요','Only recorded badge changes and game standings are shown','記録のあるバッジの増減とゲームの状況をまとめました')}</p>
      {season.episodes.map(ep=>{
        const changes=ep.rounds?.flatMap(round=>{
          const delta=round.changes.find(item=>item.id===id)?.count
          return delta?[recordText(round.label)+' '+(delta>0?'+':'')+delta]:[]
        })??[]
        const steps=ep.steps?.flatMap(step=>step.groups.filter(group=>group.members.includes(id))
          .map(group=>recordText(step.label)+'  '+recordText(group.label)))??[]
        return <div key={ep.id} className="bwLogRow">
          <button type="button" onClick={()=>jump(ep.id)}>EP {no(ep.number)}</button>
          <div>{changes.length+steps.length?[...changes,...steps].map((line,i)=><span key={i}>{line}</span>):
            <span>{L('해당 기록 없음','No entry','記録なし')}</span>}</div>
        </div>
      })}
    </details>
    <a href={href('members',id)}>{t('프로필')}</a>
  </div>
}

export function Season2206({season,watched,jump}:{season:BadgeSeason;watched:Record<string,string>;jump:(id:string)=>void}){
  const [pick,select]=useState<MemberId>()
  function inspect(id:MemberId){
    select(pick===id?undefined:id)
    if(id!==pick&&window.matchMedia('(max-width:880px)').matches){
      requestAnimationFrame(()=>{
        const node=document.querySelector<HTMLElement>('.badge-war .bwLog summary')
        if(!node)return
        node.focus({preventScroll:true})
        if(node.getBoundingClientRect().bottom>window.innerHeight-82)node.scrollIntoView({block:'center'})
      })
    }
  }
  const n=season.episodes.length
  const done=season.episodes.filter(ep=>watched[ep.id]).length
  const next=season.episodes.find(ep=>!watched[ep.id])??season.episodes[0]
  const note=Object.hasOwn(notes,season.id)?notes[season.id]:undefined
  return <>
    <div className="bwSpread">
      <div className="bwCover">
        <div className="bwPrint">{season.number?'SEASON '+no(season.number):'SIDE STORIES'}<span>{season.episodes[0]?.date.slice(0,4)}</span></div>
        <h2>{recordText(season.title)}</h2>
        <strong>{recordText(season.theme)}</strong>
        {typeof note==='function'&&<p>{note()}</p>}
        <div className="bwProgress">
          <div><span>{t('시청 완료')}</span><b>{done} / {n}</b></div>
          <div className="bwStrip" aria-hidden>{season.episodes.map(ep=><i data-seen={!!watched[ep.id]} key={ep.id}/>)}</div>
        </div>
        {next&&<button className="bwJump" onClick={()=>jump(next.id)} type="button">
          <span>{done===n?L('다시 보기','Revisit','もう一度'):done?L('다음 미시청 회차','Next unwatched','次の未視聴回'):L('첫 회차로','First episode','第1話へ')}</span>
          <b>EP {no(next.number)}　{recordText(next.title)}</b></button>}
      </div>
      <div className="bwRoster">
        <div className="bwPrint">{season.members.length?L('촬영 참여','Cast','参加メンバー')+'  '+t('{0}인',season.members.length):L('외전 차례','Specials','番外編')}
          <span>{season.place&&recordText(season.place)}</span></div>
        {season.members.length?<><div className="bwFaces" data-small={season.members.length<19}>
          {season.members.map(id=>{
            const m=memberIndex.get(id)
            return m&&<button key={id} type="button" onClick={()=>inspect(id)} aria-label={id+' '+nameFor(id)} aria-pressed={id===pick}>
              <Portrait m={m}/><span>{nameFor(id)}</span>
            </button>
          })}
        </div>
        {pick?<Log key={pick} id={pick} season={season} jump={jump}/>:<p className="bwHint">{L(
          '한 명을 고르면 그 멤버의 기록을 따로 볼 수 있어요  결과는 열기 전까지 가려 둘게요',
          'Choose a member to follow her game  Results stay hidden until you open them',
          'ひとりを選ぶと個人の記録が見られます　結果は開くまで表示されません')}</p>}</>:
        <div className="bwIndex">{season.episodes.map(ep=>
          <button key={ep.id} type="button" onClick={()=>jump(ep.id)}><i>{no(ep.number)}</i><strong>{recordText(ep.title)}</strong><span>{watched[ep.id]?t('시청 완료'):ep.date}</span></button>)}</div>}
        <Source183 url={season.source} label={recordText(season.title)} group="BADGE WAR"/>
      </div>
    </div>
    {season.rules.length>0&&<div className="bwRules"><strong>{L('첫 회를 보기 전에','Before you watch','見る前に')}</strong>
      <div>{season.rules.map(rule=><span key={rule}>{recordText(rule)}</span>)}</div>
      {season.gravity&&<a href={href('archive','gravity',undefined,season.gravity)}>{t('연결된 Gravity')}</a>}
    </div>}
    {!season.rules.length&&season.gravity&&<a className="text-link" href={href('archive','gravity',undefined,season.gravity)}>{t('연결된 Gravity')}</a>}
  </>
}

