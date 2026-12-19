import {useDeferredValue,useState} from 'react'
import {useSearch} from '../command/useSearch'
import {route,kind} from '../command/CommandPalette'
import {L,empty,num} from './common'
import {t} from '../../i18n/locale'
import {nameFor,recordText} from '../../i18n/records'
import {facets} from '../command/scenes'
import {members} from '../../data/catalog'
import {href} from '../../app/routes'
import {trainIntent} from './intent'

const classify=trainIntent()
export default function Finder(){
 const examples=[L('하연과 채원이 함께 나온 2025년 SIGNAL','SIGNAL with HaYeon and ChaeWon in 2025','ハヨンとチェウォンの2025年SIGNAL'),L('시온 팬 직캠','ShiOn fancam','シオン ファンカム'),L('연지 2026년 사진','YeonJi photos 2026','ヨンジ 2026 写真'),L('완전체 첫 활동','first full lineup','完全体 初活動')]
 const [input,set]=useState('')
 const [exact,literal]=useState(false)
 const raw=useDeferredValue(input.trim())
 const fansOnly=/팬\s*(?:촬영\s*)?직[캠켐]|fan[ -]?(?:shot|filmed)|ファン撮影/i.test(raw)
 const suggested=fansOnly?'fancam':classify(raw)
 const built=raw.replace(/팬\s*(?:촬영\s*)?직[캠켐]|fan[ -]?(?:shot|filmed)|ファン撮影/gi,' 직캠 ').replace(/같이|함께|참여한|출연한|나왔어|찾아줘|보여줘|추천해줘|알려줘|어디에|언제|보고 싶어|담긴|出た|一緒に|見せて|探して|共演|を探す|ください|教えて|\b(show me|give me|both|together|featuring|in|videos? of|find|watch)\b/gi,' ')
   .replace(/(서연|혜린|지우|채연|유연|수민|나경|유빈|카에데|다현|코토네|연지|니엔|소현|신위|마유|린|주빈|하연|시온|채원|설린|서아|지연)(이가|이랑|랑|이|가|와|과)(?=\s|$)/gu,'$1 ')
   .replace(/(20\d{2})年/g,'$1 ').replace(/팬\s*직[캠켐]|ファンカム|チッケム|fan ?cam|직켐/gi,' 직캠 ')
   .replace(/시그널|シグナル/gu,' SIGNAL ').replace(/포토|사진들?|写真|photos?|pics?|pictures?/gi,' 사진 ').trim()
 const parse=facets(built,members)
 const predicted=exact?'':suggested
 const query=exact?raw:built.replace(/\b(?:photos?|fancams?)\b|사진|직캠/gi,' ').trim()
 const filters={kind:predicted==='photo'?'photo':predicted==='signal'||predicted==='fancam'?'video':'all',member:'all',dimension:'all',era:'all',year:'all',record:'',page:1}
 const normalized=predicted==='fancam'?query+(fansOnly?' 팬 촬영':' fancam'):predicted==='signal'&&!/signal/i.test(query)?query+' signal':query
 const {response}=useSearch(normalized,!exact,raw?filters:undefined)
 const results=response?.results??[]
 return <>
 <div className="osPanel"><div className="osTiny">WAV · {L('기기 내 의도 분류와 기록 검색','On-device intent classification & retrieval','端末内の意図分類と検索')}</div>
 <input className="osSearch" type="search" placeholder={examples[0]} aria-label={L('자연어로 질문','Ask the curator','自然文で質問')} value={input} onChange={e=>set(e.target.value)} maxLength={140}/>
 <div className="osActions">{examples.map(s=><button className="osBtn" key={s} onClick={()=>{set(s);literal(false)}}>{s}</button>)}</div>
 <label><input type="checkbox" checked={exact} onChange={()=>literal(!exact)}/> {L('원문 키워드로 검색','Use exact keywords','元のキーワードで検索')}</label>
 {raw&&<p className="osHint">{[...parse.ids.map(x=>nameFor(x)),predicted==='photo'?t('사진'):predicted==='signal'?'SIGNAL':predicted==='fancam'?(fansOnly?L('팬 직캠','Fan-filmed','ファン撮影'):t('직캠')):'',raw.match(/20\d\d/)?.[0]].filter(Boolean).join(' · ')}</p>}</div>
 {raw&&(response?.failed?<p>{L('검색을 다시 시도해 주세요','Retry search','再検索してください')}</p>:!response?<p>…</p>:<>
 <p>{num(response.total??0)} · {L('카탈로그와 태그에 근거한 검색 결과','Catalogue and tag matches','収録データ・タグに基づく検索結果')}</p>
 {results.map(x=><a key={x.type+x.id} className="osLine" href={route(x)}><small>{x.date} · {t(kind[x.type])}</small><span>{recordText(x.title)}</span>↗</a>)}
 {!results.length&&<p>{empty()}</p>}
 <a className="osBtn" href={href('archive','search',{q:normalized,type:filters.kind})}>{L('전체 검색에서 보기','Explore all results','横断検索を開く')}</a>
 </>)}
 </>
}
