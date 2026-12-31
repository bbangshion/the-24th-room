import {lazy,Suspense} from 'react'
import {useLocale} from '../../i18n/locale'
import {L} from '../os/common'
import type {IntranetRoute} from '../../app/routes'
import './edition.css'
const Replay=lazy(()=>import('./Replay'))
const Desk=lazy(()=>import('./Desk17'))
const Day=lazy(()=>import('./Day'))
export default function Edition({route}:{route:IntranetRoute}){
 useLocale()
 const tab=route.part
 return <div className="wrap edition17">
 <header><div><small>THE 24TH　 /　VOL. 18</small><h1>{tab==='day'?'Archive Timeline':tab==='desk'?'My WAV Desktop':'Stage Replay'}</h1></div>
 <nav>{[['desk',L('내 데스크','Desktop','デスク')],['replay',L('무대 다시 보기','Stage replay','ステージ')],['day',L('날짜별 기록','Timeline','日付別')]].map(([k,n])=><a key={k} href={'#/home/'+k} aria-current={k===tab?'page':undefined}>{n}</a>)}</nav></header>
 <Suspense fallback={<progress/>}>{tab==='desk'?<Desk/>:tab==='day'?<Day params={route.query}/>:<Replay params={route.query}/>}</Suspense>
 </div>
}
