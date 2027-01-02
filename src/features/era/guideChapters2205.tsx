import {useRef, useState} from 'react'
import {href} from '../../app/routes'
import {memberIndex, releases} from '../../data/catalog'
import type {Member} from '../../data/model'
import {asset} from '../../data/DataSyncService'
import {L} from '../../i18n/inline183'
import {t} from '../../i18n/locale'
import {memberName} from '../../i18n/records'
import {Portrait} from './guidePortrait2205'
import {editionMap204} from '../media/editionMap204'
import {eraRoute} from './eraCatalog'

const records=[
  ['0cZ7o0Wn_dc','Acid Angel from Asia',()=>{
    return L('혜린, 유연, 나경, 유빈 네 명이 휴대폰을 들고 노는 모습을 보세요  친구들이 찍어 준 영상처럼 가까워서 자꾸 다시 보게 돼요',
      'Watch HyeRin, YooYeon, NaKyoung and YuBin with their phones out  It feels like a clip a friend would send you',
      'ヘリン、ユヨン、ナギョン、ユビンのスマホを手にした姿に注目  友だちが撮ってくれた映像みたいで何度も見たくなります')
  }],
  ['3TQd2ahq6oU','ASSEMBLE',()=>L('방금 본 네 명을 열 명 사이에서 찾아보세요  안무를 따라가다 익숙한 얼굴을 발견하면 벌써 반가울 거예요',
    'See if you can find those four in a lineup of ten  It’s a small thrill to spot a familiar face in the choreography',
    '今見た4人を10人の中から探してみてください  振りを目で追ううちに知っている顔が見つかるとうれしくなります')],
  ['2tda_TCjz8w','ASSEMBLE24',()=>L('스물넷이 처음 함께한 타이틀곡이에요  한 번은 좋아하는 멤버를 따라가고, 다음엔 대형 전체가 움직이는 걸 봐 주세요',
    'Their first title track as 24  Follow one member the first time, then watch how the whole formation moves together',
    '初めて24人がそろったタイトル曲です  一度目は気になるひとりを、二度目は全員の動きを追ってみてください')]
] as const

export function Listening({pick}:{pick:(m:Member)=>void}){
  const [roster,show]=useState('')
  const list=useRef<HTMLDivElement>(null)
  function toggle(id:string){
    show(id===roster?'':id)
    if(id!==roster)requestAnimationFrame(()=>{
      const node=list.current
      if(node&&node.getBoundingClientRect().top>window.innerHeight*.64){
        node.focus({preventScroll:true})
        node.scrollIntoView({block:'start'})
      }
    })
  }
  const song=editionMap204[roster]
  const cast=song&&releases.find(r=>r.id===song.album)?.members
  return <section tabIndex={-1} className="fgChapter" id="fg-songs">
    <div className="fgHead">
      <div><span className="fgLabel">02　FIRST LISTEN</span>
        <h2>{L('네 명에서 스물넷까지','From four to twenty-four','4人から24人へ')}</h2></div>
      <a className="fgLine" href={href('archive','discography')}>{t('디스코그래피')}</a>
    </div>
    <div className="fgRecords">
      {records.map(([id,label,note])=>{
        const {cover,album,title}=editionMap204[id]
        const release=releases.find(r=>r.id===album)
        if(!release?.members?.length)return null
        const n=release.members.length
        const mv=href('media','mv',{video:id})
        return <article key={id} data-record={id}>
          <a className="fgSleeve" href={mv} aria-label={title+' MV'}>
            <img src={asset(cover)} loading="lazy" alt=""/>
            <div><small>{release.date.slice(0,4)}　{L(n+'인',n+' MEMBERS',n+'人')}</small>
            <h3>{title}</h3><span>{label}</span></div>
          </a>
          <p>{note()}</p>
          <div className="fgLinks">
            <a href={mv}>{L('뮤비 보기','Watch MV','MVを見る')}</a>
            <a href={href('media','parts',{video:id})}>{L('파트 분석','Line distribution','パート分析')}</a>
            <button type="button" aria-expanded={roster===id} aria-controls="fg-roster" onClick={()=>toggle(id)}>
              {roster===id?L('접기','Close','閉じる'):L('멤버 '+n+'명',n+' members',n+'人のメンバー')}
            </button>
          </div>
        </article>
      })}
    </div>
    <div id="fg-roster" ref={list} tabIndex={-1} hidden={!cast} aria-live="polite">
      {cast&&<><div className="fgReturn"><h3>{song.title}</h3><button type="button" className="fgLine" onClick={()=>{
        document.querySelector<HTMLButtonElement>('.fgRecords [aria-expanded=true]')?.focus()
        show('')
      }}>{L('목록 닫기','Close list','一覧を閉じる')}</button></div><p>{L('얼굴을 누르면 멤버의 첫 영상과 추천 두 편을 만날 수 있어요','Pick a face to see her introduction and two more films','写真を選ぶと紹介映像とおすすめの2本が見られます')}</p>
        <div>{cast.map(id=>{
          const m=memberIndex.get(id)
          if(!m)return null
          return <button key={id} type="button" data-cast={id} onClick={()=>pick(m)}>
            <Portrait m={m}/>
            <span><small>{id}</small>{memberName(m)}</span>
          </button>
        })}</div></>}
    </div>
  </section>
}

export function Story(){
  const chapters=[
    ['2024-02-15','vote-reaction',L('결과를 모르던 날','Before the results','結果が出る前に'),L('아직 어느 곡이 뽑힐지 모르는 멤버들의 표정부터 봐요','Watch their faces while the title track is still anyone’s guess','どの曲になるかまだ分からないメンバーの表情に注目です')],
    ['2024-02-19','title-vote',L('WAV가 고른 한 곡','The song WAV chose','WAVが選んだ一曲'),L('결선에 오른 Too Hot과 Girls Never Die의 투표 결과를 열어 보세요','See how the final vote came down to Too Hot and Girls Never Die','決選に残ったToo HotとGirls Never Dieの投票結果を見てみましょう')],
    ['2024-04-02','mv-shoot',L('카메라가 돌아가기 전','On the MV set','MVの撮影現場へ'),L('뮤비에서 기억에 남은 장면이 어떻게 찍혔는지 찾아보세요','Find the shot you remember and see how it came together','心に残ったあのシーンがどう撮られたのか探してみてください')],
    ['2024-05-22','comments',L('댓글이 멤버에게 닿은 날','When they read the comments','コメントが届いた日'),L('이제 멤버들이 WAV의 이야기를 읽을 차례예요','Now it’s their turn to hear what WAV had to say','今度はメンバーがWAVの声を読む番です')]
  ] as const
  return <section tabIndex={-1} className="fgChapter fgStory" id="fg-story">
    <div>
      <span className="fgLabel">03　BEHIND THE SONG　2024</span>
      <h2>Girls Never <em>Die</em></h2>
      <p>{L('이 노래도 처음엔 투표 후보 중 한 곡이었어요  멤버들이 결과를 기다리던 2월부터 WAV의 댓글을 읽던 5월까지 함께 봐요',
      'After the MV, I always want to go back to February, when the song we know so well was still a name on the ballot',
      'MVを見終わると、あの曲がまだ候補のひとつだった2月に戻りたくなります')}</p>
      <a href={eraRoute('assemble24','album')} className="fgLine">ASSEMBLE24</a>
    </div>
    <ol>{chapters.map(([date,id,title,note])=>
      <li key={id}><a href={eraRoute('assemble24',id)}><time dateTime={date}>{date.slice(5).replace('-',' / ')}</time>
        <div><strong>{title}</strong><p>{note}</p></div>
        <small>{id==='title-vote'?'Gravity':'SIGNAL'}</small></a></li>
    )}</ol>
  </section>
}

export function Words(){
  const terms=[
    ['WAV',L('트리플에스 팬을 부르는 이름이에요  웨이브라고 읽어요  멤버들이 영상에서 WAV를 부르면 우리한테 말하는 거예요',
      'WAV, pronounced “wave”, is the name for tripleS fans  When the members say WAV, they’re talking to us',
      'tripleSのファンの名前で、ウェーブと読みます  映像でWAVと呼びかけている相手は私たちです'),L('팬의 댓글을 읽는 날','Reading fan comments','コメントを読む日'),eraRoute('assemble24','comments')],
    ['SIGNAL',L('연습실부터 숙소까지 멤버들의 하루를 담은 영상이에요  제목 끝의 220509는 2022년 5월 9일을 뜻해요',
      'Video diaries from practice rooms, home and everywhere in between  The date code 220509 means May 9, 2022',
      '練習室や宿舎での毎日を記録した映像です  タイトルの220509は2022年5月9日のことです'),L('시그널 모아보기','Browse SIGNAL','SIGNAL一覧'),href('media','signal')],
    ['HAUS',L('멤버들이 지내는 집을 하우스라고 불러요  이곳의 HAUS는 WAV가 꾸미고 영상을 볼 수 있는 가상의 방이에요',
      'HAUS is what the members call their home  Here it’s also a virtual space for WAV to decorate and watch videos',
      'メンバーの暮らす家のことです  このサイトのHAUSは、部屋を飾ったり映像を見たりできる仮想の空間です'),L('우리의 HAUS','Visit HAUS','HAUSへ'), '#/home/haus/lobby'],
    ['DIMENSION',L('활동에 따라 달라지는 멤버 조합을 디멘션이라고 해요  Generation을 부른 네 명은 Acid Angel from Asia예요',
      'A Dimension is a lineup for a particular project  The four members of Generation form Acid Angel from Asia',
      '活動ごとに組まれるユニットです  Generationを歌った4人はAcid Angel from Asiaです'),t('디멘션 보기'),href('archive','dimensions',{dimension:'aaa'})],
    ['Gravity',L('WAV가 참여하는 투표예요  타이틀곡을 정하기도 하고 어떤 멤버가 함께 활동할지 고르기도 해요',
      'Votes where WAV help choose things like title tracks and who will perform together',
      'WAVが参加する投票です  タイトル曲やユニットの組み合わせを決めることもあります'),L('투표 기록','Voting archive','投票記録'),href('archive','gravity')],
    ['COSMO',L('모드하우스의 공식 앱이에요  실제 투표는 COSMO에서 진행되고 여기서는 지난 결과를 다시 볼 수 있어요',
      'The official app from MODHAUS  Voting happens on COSMO and you can revisit past results here',
      'MODHAUSの公式アプリです  投票はCOSMOで行われ、このサイトでは過去の結果を確認できます'),L('유닛이 정해진 과정','How units were chosen','ユニットが決まるまで'),eraRoute('msnz','gravity-announcement')],
    ['Objekt',L('오브젝트는 멤버 사진을 모으는 포토카드예요  같은 멤버라도 시즌과 카드 번호에 따라 다른 사진을 찾을 수 있어요',
      'Collectible photo cards  Look up a member by season and card number to find different portraits',
      'メンバーのフォトカードです  同じメンバーでもシーズンや番号によって違う写真に出会えます'),L('도감 보기','View the catalogue','図鑑を見る'),href('objekt','catalog')],
    ['COMO',L('그래비티 투표에 쓰는 단위로 꼬모라고 읽어요  한 사람이 여러 개를 쓸 수 있어서 합계가 참여 인원과 같지는 않아요',
      'COMO is used to vote in Gravity  One person can spend multiple COMO, so the total doesn’t tell you how many people voted',
      'Gravityで投票に使うコモのことです  ひとりで複数使えるため、合計は投票人数とは異なります'),L('타이틀곡 결선','Title track final','タイトル曲の決選'),href('archive','gravity',undefined,'cosmo-49')]
  ]
  return <section className="fgChapter fgWords" id="fg-words" tabIndex={-1}>
    <div className="fgHead"><div><span className="fgLabel">04　WAV GLOSSARY</span><h2>{L('처음 듣는 말이 있다면','Words you’ll hear','初めて聞く言葉')}</h2></div></div>
    <div className="fgLexicon">{terms.map(([key,body,label,url])=>
      <details key={key}><summary>{key}</summary><p>{body}</p><a className="fgLine" href={url}>{label}</a></details>)}
    </div>
    <div className="fgNext">
      <a href={href('media','badge-war')}><span>{L('예능으로 친해지고 싶다면','For a good laugh','バラエティからなら')}</span><strong>Badge War</strong></a>
      <a aria-label="Beyond Beauty" href={eraRoute('msnz','gravity-announcement')}><span>{L('유닛 조합이 궁금하다면','Explore the units','ユニットが気になるなら')}</span><strong>Beyond Beauty</strong></a>
      <a href={eraRoute('msnz')}><span>{L('다른 활동기도 보고 싶다면','Discover another era','ほかの活動をたどるなら')}</span><strong>{t('활동기 다시 보기')}</strong></a>
    </div>
  </section>
}

