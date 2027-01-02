import type {ReactNode} from 'react'
import {navigation} from './navigation'
import {href, type Section} from './routes'
import {L} from '../i18n/inline183'
import {t} from '../i18n/locale'
import {asset} from '../data/DataSyncService'
import {changeLayout} from '../features/desktop/viewport2206'
import './section-index.css'

export default function SectionIndex({section,close,children}:{section:Section;close:()=>void;children:ReactNode}){
  const pc=document.documentElement.dataset.wavView==='pc'
  const offer=pc||navigator.maxTouchPoints>0||innerWidth<1280
  const entries:Record<Section,[string,string]>={
    home:[t('홈'), L('오늘의 WAV, 블로그, WAV OS','WAV Today, blog, WAV OS','今日のWAV、ブログ、WAV OS')],
    exhibition:[t('전시'), L('24개의 방과 전시 지도','24 rooms and the exhibition map','24の部屋と展示マップ')],
    members:[t('멤버'), L('프로필과 멤버별 기록','Profiles and journals','プロフィールと活動記録')],
    archive:[t('아카이브'), L('검색, 일정, 음반, Gravity','Search, calendar, albums, Gravity','検索、予定、アルバム、Gravity')],
    objekt:['Objekt', L('도감, 내 바인더, 실시간 활동','Catalogue, binder, live activity','図鑑、バインダー、最新の動き')],
    media:[t('미디어'), L('뮤비, 파트 분석, SIGNAL','Music videos, parts, SIGNAL','MV、パート分析、SIGNAL')],
    lab:['WAV LAB', L('조회수, 차트, 온체인 기록','Views, charts, onchain records','再生数、チャート、オンチェーン記録')],
    my:['MY WAV', L('최애, 시청 기록, 보관함','Favorites, watch history, saves','推し、視聴履歴、保存したもの')],
  }
  return <>
    <div className="index206">
      <div className="plate206">
        <div className="indexTitle206">The <em>Index</em></div>
        <div className="where206"><span>{L('지금 보는 곳','You are here','現在のページ')}</span><strong>{entries[section][0]}</strong></div>
        <div className="print206">
          <img src={asset('media/hero-640.webp')} width={640} height={426} alt="tripleS"/>
          <p>{L('처음 만난 날부터 오늘까지 스물네 명과 함께한 순간들을 모았어요','From our first hello to today, memories of all twenty-four together','初めて出会った日から今日まで、24人と過ごした瞬間を集めました')}</p>
        </div>
      </div>
      <nav className="menu-list" aria-label={t('전체 메뉴')}>
        {navigation.map(({id},i)=><a key={id} href={href(id)} onClick={close} aria-current={id===section?'page':undefined}>
          <em aria-hidden>{String(i+1).padStart(2,'0')}</em>
          <strong>{entries[id][0]}</strong><span>{entries[id][1]}</span>
        </a>)}
      </nav>
    </div>
    <div className="tools206">{children}
      {offer&&<button type="button" className="view2206" onClick={()=>changeLayout(!pc)}>
        {pc?L('기본 화면','Default view','標準表示'):L('PC 화면','Desktop view','PC表示')}
      </button>}
    </div>
  </>
}
