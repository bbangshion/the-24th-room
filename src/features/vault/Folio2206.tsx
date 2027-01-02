import {useState} from 'react'
import {useToday} from '../../app/dates'
import {href} from '../../app/routes'
import {memberIndex, members} from '../../data/catalog'
import {memberName} from '../../i18n/records'
import {L} from '../../i18n/inline183'
import type {MemberId,Member} from '../../data/model'
import {Portrait} from '../era/guidePortrait2205'
import {link} from './library'
import './folio2206.css'

type Copy = [ko:string,en:string,ja:string]
type Leaf = {label:Copy; note:Copy}
const pages = {
  feed:{
    label:['인스타그램','Instagram','Instagram'],
    note:['처음 저장했던 사진이 기억나세요? 그날의 날짜로 검색하고 함께 올라온 사진도 한 장씩 넘겨 보세요',
      'Remember the first photo you saved? Search for that date and leaf through the rest of the post',
      '初めて保存した写真を覚えていますか？その日付で検索して、一緒に投稿された写真もめくってみてください'],
  },
  style:{
    label:['스타일','Style','スタイル'],
    note:['멤버를 고르고 기억에 남은 머리색부터 찾아보세요  착장을 하나 더 고르면 두 조건이 한 장에 담긴 사진만 남아요',
      'Pick a member and a hair colour you remember, then add an outfit to find both details in the same frame',
      'メンバーと髪色を選んだら、衣装も加えてみてください  両方の条件が一枚にそろった写真を探せます'],
  },
  journey:{
    label:['멤버의 여정','Member story','メンバーの歩み'],
    note:['첫 공개 날부터 좋아하는 무대가 나온 달까지 천천히 내려가 보세요  그 사이에 어떤 유닛으로 만났는지도 알 수 있어요',
      'Start at her first introduction and scroll down to the month of your favourite stage to see the units she joined along the way',
      '初公開の日から好きなステージがあった月までたどると、途中で出会ったユニットも見えてきます'],
  },
  chemi:{
    label:['케미 연대기','Together','ケミの記録'],
    note:['같이 있으면 더 웃음이 나는 두 사람을 골라 보세요  연도별 칸을 누르면 그때 함께 태그된 기록이 펼쳐져요',
      'Pick two members who make you smile together and choose a year in the grid to see posts that tagged them both',
      '一緒にいると笑顔になれるふたりを選んでみてください  表の年のマスから、ふたりがタグ付けされた記録を開けます'],
  },
  stage:{
    label:['무대 직캠','Stage cams','ステージ'],
    note:['한 번은 무대 전체를, 다음엔 눈길이 가던 멤버를 따라가 보세요  같은 날의 다른 시점이 있으면 보던 구간부터 이어져요',
      'Watch the formation first, then follow the member who caught your eye by switching to another available angle from the same performance',
      '一度目はステージ全体を、次は気になったひとりを  同じ公演の別アングルがあれば、見ていた場面から続けられます'],
  },
  chapters:{
    label:['장면 찾기','Scene finder','シーン検索'],
    note:['제목보다 멤버가 했던 말이 더 선명할 때가 있죠  기억나는 짧은 한마디로 자막이 있는 장면을 찾아보세요',
      'Sometimes a line stays with you longer than the title  Try a few words you remember to find the scene in the available captions',
      'タイトルよりもひと言が心に残ることってありますよね  覚えている言葉で字幕のあるシーンを探せます'],
  },
  radio:{
    label:['tripleS Radio','tripleS Radio','tripleS Radio'],
    note:['오늘은 고르느라 시간 쓰지 말고 최애를 골라 한 편부터 시작해요  아직 안 본 공식 영상이 먼저 기다리고 있어요',
      'Choose a member and start a queue of official videos, with the ones you haven’t marked as watched first',
      '好きなメンバーを選んで再生してみてください  視聴済みにしていない公式映像から優先して並びます'],
  },
  calendar:{
    label:['일정','Calendar','予定'],
    note:['다음에 만날 날을 찾아 달력에 담아 두세요  날짜를 누르면 그날의 다른 일정도 함께 볼 수 있어요',
      'Save a date to your calendar and select the day to see what else is happening',
      '次に会える日をカレンダーに残しましょう  日付を選ぶと、その日のほかの予定も確認できます'],
  },
  complete:{
    label:['Objekt 도감','Objekt catalogue','Objekt図鑑'],
    note:['바인더의 빈칸이 궁금할 땐 멤버와 시즌을 고르고 미소장만 켜 보세요  같은 카드가 여러 장이어도 소장률은 한 종류로 세요',
      'Choose a member and season, then show missing cards to find the gaps in your binder  Duplicate cards count once toward completion',
      'メンバーとシーズンを選んで未所持のカードに絞ると、バインダーの空きが分かります  同じカードは何枚あっても一種類です'],
  },
  replay:{
    label:['WAV Replay','WAV Replay','WAV Replay'],
    note:['아무리 바빠도 틈만 나면 찾아보던 달이 있었죠  막대를 눌러 그달에 시청과 보관을 몇 번 기록했는지 돌아보세요',
      'Which month did you keep coming back? Pick a bar to revisit your watch marks and saves from that month',
      '忙しくてもつい見に来ていたのは何月でしたか？棒を選ぶと、その月の視聴チェックと保存の回数を振り返れます'],
  },
  health:{
    label:['기록 점검','Archive status','記録の確認'],
    note:['찾던 사진이 검색되지 않나요? 날짜와 멤버 표시가 비어 있는 자료가 얼마나 있는지 먼저 확인해 보세요',
      'Can’t find a photo? Check how many records are missing dates or member tags before trying a different search',
      '写真が見つからないときは、日付やメンバーのタグがない記録がどれくらいあるか確認してみてください'],
  },
} satisfies Record<string,Leaf>
export type Section2206=keyof typeof pages
export const tabLabel=(id:Section2206)=>L(...pages[id].label)
const order=Object.keys(pages) as Section2206[]
const valid=(s:string|null):s is Section2206=>!!s&&Object.hasOwn(pages,s)
const key='wav.plus.start.2206'
function readHome(){
  try{
    const choice=localStorage.getItem(key)
    if(valid(choice))return choice
  }catch{/* Storage is optional */}
  return null
}
export function resolveVaultTab(request:string|null):Section2206{
  if(request===null)return readHome()??'feed'
  return valid(request)?request:'feed'
}

function frontPrints(ids:MemberId[],day:string){
  const start=Math.floor(Date.parse(day+'T00:00:00Z')/86400000)%members.length
  const choices=ids.map(id=>memberIndex.get(id)).filter((m):m is Member=>!!m)
  const rotation=[...members.slice(start),...members.slice(0,start)]
  return Array.from(new Set([...choices,...rotation])).slice(0,3)
}
export function Folio2206({tab,ids}:{tab:Section2206;ids:MemberId[]}){
  const day=useToday()
  const [pinned,pin]=useState(readHome)
  const [blocked,warn]=useState(false)
  function toggleHome(){
    try{
      if(pinned===tab){localStorage.removeItem(key);pin(null)}
      else{localStorage.setItem(key,tab);pin(tab)}
      warn(false)
    }catch{warn(true)}
  }
  const index=order.indexOf(tab)
  const next=order[(index+1)%order.length]
  const groups:[string,Section2206[]][]=[
    [L('사진과 사람','Faces','写真と人'),['feed','style','journey','chemi']],
    [L('다시 보기','Watch','映像'),['stage','chapters','radio']],
    [L('나의 기록','My archive','私の記録'),['calendar','complete','replay','health']],
  ]
  return <>
    <header className="vFolio2206">
      <div className="vLetter2206">
        <div className="vNumber2206">THE 24TH ARCHIVE <span>{String(index+1).padStart(2,'0')} / {order.length}</span></div>
        <h1>WAV<em>+</em></h1>
        <p>{L(...pages[tab].note)}</p>
        <div className="vRoute2206">
          <button type="button" onClick={toggleHome} aria-pressed={pinned===tab}>
            {pinned===tab?L('WAV+ 첫 화면 해제','Unpin start page','最初の画面から外す'):L('WAV+ 첫 화면으로','Set as WAV+ start page','WAV+の最初の画面に設定')}
          </button>
          <a href={link(next)}><span>{L('다음 추천','Up next','次のおすすめ')}</span>{tabLabel(next)}</a>
        </div>
        {blocked&&<p role="alert">{L('이 브라우저에서는 첫 화면을 저장할 수 없어요','This browser could not save your start page','このブラウザでは最初の画面を保存できません')}</p>}
      </div>
      <div className="vPrints2206" role="group" aria-label={L('오늘의 멤버 표지','Today’s cover portraits','今日の表紙')}>
        {frontPrints(ids,day).map(m=>
          <a key={m.id} href={href('members',m.id)} aria-label={m.id+' '+memberName(m)}>
            <Portrait m={m}/><span>{m.en}</span>
          </a>)}
      </div>
    </header>
    <nav className="vNav vNav2206" aria-label={L('WAV+ 탐색','Explore WAV+','WAV+を探す')}>
      {groups.map(([label,items])=><div key={label}>
        <span>{label}</span>
        <div>{items.map(id=>
          <a key={id} href={link(id)} data-leaf={id} aria-current={tab===id?'page':undefined}>{tabLabel(id)}</a>
        )}</div>
      </div>)}
    </nav>
  </>
}
