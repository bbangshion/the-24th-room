import {useLocale,t} from '../i18n/locale'
import type {Ref183} from './Sources183'
import './sources183.css'

export default function CreditLinks183({bottom,always,refs}:{bottom:boolean;always:boolean;refs:Ref183[]}){
 const lang=useLocale(), title=t('자료 출처')
 const groups=Array.from(new Set(refs.map(r=>r.group)))
 return <details className={'credits183'+(bottom?' wrap siteSources183':'')}>
  <summary>{bottom?(lang==='ko'?'이 화면의 출처':lang==='ja'?'このページの出典':'Sources on this page'):title}</summary>
  <div className="sourceGroups183">{groups.map(g=>
   <section key={g}><h4>{g}</h4>{refs.filter(r=>r.group===g).map(r=>
    <a key={r.url} href={r.url} target="_blank" rel="noopener noreferrer">{r.label}<span>{new URL(r.url).hostname.replace(/^www\./,'')}</span></a>
   )}</section>)}
   {always&&<section><h4>THE 24TH PLATFORM</h4><a href="#/archive/sources" target="_blank" rel="noopener noreferrer">
    {lang==='ko'?'전체 출처 보기':lang==='ja'?'すべての出典':'All sources'}</a></section>}
  </div>
 </details>
}

