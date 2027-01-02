import { StepLabel205 } from '../features/StepLabel205'
import {SourceArea183} from './Sources183'
import {retryImage} from './retry173'
import { t } from '../i18n/locale'
import { ImageOff, Search, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { media } from '../data/DataSyncService'

export const formatted = (value: number) => value.toLocaleString('ko-KR')
export const styleVar = (key: string, value: string) => ({[key]:value}) as CSSProperties
export function Eyebrow({ children }: { children: ReactNode }) { return <span className="eyebrow">{typeof children==='string'?t(children):children}</span> }
export function Heading({ tag, title, description, children, art }: { art?:ReactNode; tag: string; title: string; description?: string; children?: ReactNode }) {
  const line=t(title),tail=line.lastIndexOf(' ')+1
  return <header className="page-heading folio210">
    <div><Eyebrow>{tag}</Eyebrow><h1 tabIndex={-1}>{line.slice(0,tail)}<em>{line.slice(tail)}</em></h1>{description && <p>{description}</p>}</div>
    {art}{children && <div className="heading-actions">{children}</div>}
  </header>
}
export function SectionTitle({ tag, title, children }: { tag?: string; title: string; children?: ReactNode }) {
  return <div className="section-heading"><div>{tag && <Eyebrow>{tag}</Eyebrow>}<h2>{title}</h2></div>{children}</div>
}
export function TextLink({ href, children, external = false, className = '' }: { href: string; children: ReactNode; external?: boolean; className?: string }) {
  return <a className={`text-link ${className}`} href={href} {...(external ? {target:'_blank', rel:'noopener noreferrer'} : {})}>{children}</a>
}
export function External({ href, children, className = '' }: { href: string; children: ReactNode; className?: string }) {
  return <a href={href} target="_blank" rel="noopener noreferrer" className={className}>{children}</a>
}
export function Empty({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return <div className="empty" role="status"><p>{children}</p>{action}</div>
}
export function FeedNote({ fallback }: { fallback: boolean }) {
  return fallback && <p className="feed-note" role="status">{t('기본 자료 표시 중 · 연결이 복구되면 전체 자료 동기화')}</p>
}
export function Select({ label, value, onChange, choices, className = '' }: {
  label:string; value:string; onChange:(value:string)=>void; choices:readonly (readonly [string,string])[]; className?:string
}) {
  return <label className={`field ${className}`}><span>{label}</span><select aria-label={label} value={value} onChange={e=>onChange(e.target.value)}>{choices.map(([id,title])=><option value={id} key={id}>{t(title)}</option>)}</select></label>
}
export function TextSearch({ label = t('검색'), value, onChange, placeholder = t('제목 또는 검색어'), className = '' }: {
  label?: string; value:string; onChange:(value:string)=>void; placeholder?:string; className?:string
}) {
  return <label className={`field search-field ${className}`}><span>{label}</span><span className="search-input"><Search size={17} aria-hidden /><input type="search" value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder} maxLength={120}/></span></label>
}
export function Tabs<T extends string>({ value, choices, onChange, label }: { value:T; choices:readonly (readonly [T,string])[]; onChange:(value:T)=>void; label:string }) {
  return <div className="tabs" role="group" aria-label={label}>{choices.map(([id,title])=>
    <button type="button" key={id} aria-pressed={id===value} onClick={()=>onChange(id)}>{t(title)}</button>)}</div>
}
export function Pagination({ page, size, total, change }: {page:number;size:number;total:number;change:(page:number)=>void}) {
  const max = Math.max(1,Math.ceil(total/size))
  if (max <= 1) return null
  return <nav className="pagination" aria-label={t('페이지')}>
    <button type="button" className="icon-button" aria-label={t('이전 페이지')} onClick={()=>change(page-1)} disabled={page<=1}><StepLabel205 action="prev"/></button>
    <span aria-live="polite">{formatted(page)} / {formatted(max)}</span>
    <button type="button" className="icon-button" aria-label={t('다음 페이지')} onClick={()=>change(page+1)} disabled={page>=max}><StepLabel205 action="next"/></button>
  </nav>
}
export function usePagination<T>(rows: T[], key: string, size=18, start=1) {
  const [location, setLocation] = useState({ key, page:start })
  const page = location.key===key?Math.min(location.page,Math.max(1, Math.ceil(rows.length/size))):1
  const section = useRef<HTMLDivElement>(null)
  const move = (next: number) => {
    setLocation({key,page:next})
    section.current?.scrollIntoView({block:'start'})
  }
  return {rows:rows.slice((page-1)*size,page*size),page,size,move,section}
}
export function LazyImage({ src, backup, alt, accent = '#413830', label, className = '', sizes, aspect, srcSet, fillEdges = false, as:Tag='div' }: {
  src?:string; backup?:string; alt:string; accent?:string; label?:string; className?:string; sizes?:string; aspect?:string; srcSet?:string; fillEdges?:boolean; as?:'span'|'div'
}) {
  const primary = media(src)
  const next = media(backup)
  const [candidateError,skipCandidates]=useState<string>()
  const choices=srcSet&&candidateError!==primary?srcSet:undefined
  const [failure,setFailure]=useState<{primary?:string;secondary?:string}>({})
  const useFirst = !!primary && failure.primary!==primary
  const current = useFirst ? primary : next && failure.secondary!==next && next!==primary ? next : undefined
  const isCard=!!(primary&&/media\.objekt\.top|cosmo\.fans|imagedelivery\.net/.test(primary))
  const [retry,bump]=useState(0)
  useEffect(()=>{
    if(!isCard||current)return
    const reset=()=>{bump(n=>n+1);setFailure({})}
    return retryImage(reset,retry)
  },[isCard,current,retry])
  const [backdrop,setBackdrop] = useState<{src:string; url:string}>()
  const fill = current && backdrop?.src===current ? backdrop.url : undefined
  const style = {'--image-accent':accent,'--image-backdrop':fill,aspectRatio:aspect} as CSSProperties
  return <Tag className={`image-frame ${className}`} style={style} data-image-backdrop={fill ? '' : undefined}>
    {current ? <img key={current+retry} referrerPolicy={isCard?'no-referrer':undefined} src={current} alt={alt} sizes={sizes} srcSet={useFirst?choices:undefined} loading={srcSet&&src?.includes("hero-")?"eager":"lazy"} fetchPriority={src?.includes("hero-")?"high":"auto"} decoding="async"
      onLoad={fillEdges ? ({currentTarget:image}) => {
        if (useFirst && next && className==="video-thumbnail" && image.naturalWidth<=120){setFailure({...failure,primary});return}
        const ratio = image.naturalWidth / image.naturalHeight
        if (Math.abs(ratio - image.width / image.height) > .025) {
          setBackdrop({src:current,url:`url(${JSON.stringify(image.currentSrc)})`})
        }
      } : undefined}
      onError={() => useFirst&&choices?skipCandidates(primary):setFailure(useFirst ? {...failure, primary} : {...failure, secondary:next})}/> :
      <Tag className="image-fallback" role={alt?'img':undefined} aria-label={alt?t('{0} · 사진 원문',alt):undefined}><ImageOff size={18} aria-hidden />{label && <span aria-hidden>{label}</span>}</Tag>}
  </Tag>
}
export function Modal({ label, onClose, children, className = '' }: {label:string;onClose:()=>void;children:ReactNode;className?:string}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const close = useRef(onClose)
  close.current=onClose
  useEffect(()=>{
    const elm=dialog.current
    const returnTo=document.activeElement instanceof HTMLElement?document.activeElement:null
    if (!elm) return
    if (typeof elm.showModal === 'function') { if(!elm.open) elm.showModal() }
    else elm.setAttribute('open','')
    const scroll=document.body.style.overflow
    document.body.style.overflow='hidden'
    return () => { document.body.style.overflow=scroll; if (elm.open && typeof elm.close==='function') elm.close(); returnTo?.focus({preventScroll:true}) }
  },[])
  return <dialog ref={dialog} className={`modal ${className}`} aria-label={label} onCancel={event=>{event.preventDefault();close.current()}}
    onClick={event=>{if (event.target===event.currentTarget) close.current()}} onKeyDown={event=>{if(event.key==='Escape') { event.preventDefault(); close.current() }}}>
    <div className="modal-content"><header><h2>{label}</h2><button type="button" className="icon-button" aria-label={t('닫기')} onClick={onClose}><X aria-hidden size={20}/></button></header><SourceArea183>{children}</SourceArea183></div>
  </dialog>
}
