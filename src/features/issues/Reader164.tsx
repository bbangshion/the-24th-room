import {useEffect,useRef,useState,type ReactNode,type CSSProperties} from 'react'
import {media} from '../../data/DataSyncService'
import {L} from '../os/common'
import type {LeafData} from './Personal'
import {pad} from './model'
import {temporaryCopy} from './cabinet164'
import './monthly164.css'
export function FolioDialog({children,label,close,kind}:{children:ReactNode;label:string;close:()=>void;kind:string}){
  const dialog=useRef<HTMLDialogElement>(null)
  useEffect(()=>{
    const el=dialog.current!
    el.showModal()
    return ()=>el.close()
  },[])
  return <dialog aria-label={label} ref={dialog} className={'mf164 '+kind} onCancel={e=>{e.preventDefault();e.stopPropagation();close()}}
    onKeyDown={e=>e.stopPropagation()}>{children}</dialog>
}
function Image164({p,small,reading}:{p:LeafData;small?:boolean;reading?:boolean}){
  const [bad,fail]=useState(0)
  const mayScale=reading&&p.masterWidth&&p.art&&/^media\/press164\/[a-f0-9]{24}\.webp$/.test(p.art)
  const mid=mayScale?p.art!.replace('.webp','-m.webp'):undefined
  const save=(navigator as Navigator&{connection?:{saveData?:boolean}}).connection?.saveData
  const url=[...new Set([mid,small?p.thumb:undefined,p.art,p.original,p.fallback].map(media).filter(Boolean))][bad]
  return url?<img key={url} src={url}
    srcSet={mid&&!bad&&!save?media(mid)+' 840w, '+media(p.art)+' '+p.masterWidth+'w':undefined}
    sizes={mid?'(max-width: 740px) 86vw, min(58vh, 80vw)':undefined}
    loading={small?'lazy':'eager'} alt={p.title} decoding="async" referrerPolicy="no-referrer" onError={()=>fail(n=>n+1)}/>:
    <span className="mfAbsent">{p.art?L('사진을 불러오지 못했어요','Image unavailable','画像を読み込めません'):p.title}</span>
}
export const Notice=()=>temporaryCopy()?<div role="alert">{L('저장 공간이 부족해요  이번 방문에만 남아요','Not saved beyond this visit','この画面でのみ保持されます')}</div>:null
type Props={pages:LeafData[];title:string;accent:string;page:number;change:(n:number)=>void;close:()=>void;bind?:()=>void;sofa?:boolean;bound?:boolean}
export function Reader164({pages,title,accent,page,change,close,bind,sofa,bound}:Props){
  const [double,toggle]=useState(()=>window.innerWidth>740&&window.innerWidth/window.innerHeight>1.02)
  const [zoom,enlarge]=useState<LeafData>()
  const touch=useRef<number[]>([])
  const focus=useRef<HTMLDivElement>(null)
  useEffect(()=>{focus.current?.focus({preventScroll:true})},[])
  const end=pages.length-1,pos=Math.min(page,end)
  const left=!double||pos===0?pos:pos%2===0?pos-1:pos
  const range=double&&left!==0&&left<end?[left,left+1]:[left]
  const last=range.at(-1)!
  const [forward,going]=useState(true)
  function move(n:number){
    if(n<0||n>end)return
    going(n>left);change(n)
  }
  const label=L('월간 화보','Monthly issue','月刊写真集')
  return <FolioDialog label={label} close={close} kind={'mfReader'+(sofa?' mfLounge':'')}>
    <div className="mfRead" tabIndex={-1} ref={focus} style={{'--mf-tone':accent} as CSSProperties}
      onKeyDown={e=>{
        if(zoom)return
        if(['ArrowRight','ArrowLeft','Home','End'].includes(e.key)){
          e.preventDefault();move(e.key==='Home'?0:e.key==='End'?end:e.key==='ArrowRight'?last+1:left-1)
        }
      }}>
      <div className="mfToolbar">
        <span>{sofa?L('거실 소파','Lounge','ソファ'):'WAV'}　/　{title}</span>
        <button aria-pressed={double} onClick={()=>toggle(!double)}>{double?L('한 쪽','Single','単頁'):L('두 쪽','Spread','見開き')}</button>
        <button onClick={close}>{L('닫기','Close','閉じる')}</button>
      </div>
      <div className="mfSurface" onTouchStart={e=>{touch.current=e.touches.length===1?[e.touches[0].clientX,e.touches[0].clientY]:[]}}
        onTouchEnd={e=>{
          const [x,y]=touch.current,dx=x-e.changedTouches[0].clientX
          if(Math.abs(dx)>48&&Math.abs(dx)>Math.abs(y-e.changedTouches[0].clientY)*1.4)move(dx>0?last+1:left-1)
          touch.current=[]
        }}>
        <div key={left+'-'+range.length} className={'mfBook '+(range.length>1?'mfPair ':'')+(forward?'mfForward':'mfBack')}>
          {range.map(n=>{
            const p=pages[n]
            return <article key={n} className={'mfPage '+(!n?'mfCover':p.caption.includes('ANDLESS')?'mfNight':'')}>
              <div className="mfMast"><i>WAV</i><span>THE 24TH PLATFORM<br/>{title}</span></div>
              {p.art?<button className="mfPhoto" type="button" onClick={()=>enlarge(p)} aria-label={L('사진 확대','Enlarge photo','写真を拡大')}>
                <Image164 key={p.art} p={p} reading/></button>:<div className="mfNote">{p.title}</div>}
              <div className="mfHeadline"><strong>{p.art?p.title:p.head.split('/').at(-1)}</strong><small>{pad(n+1)}　/　{pad(pages.length)}</small></div>
              <div className="mfCredit">{p.caption}</div>
            </article>
          })}
        </div>
      </div>
      <div className="mfDock">
        <div className="mfProgress" aria-live="polite">{range.map(n=>pad(n+1)).join(' – ')}　/　{pad(pages.length)}</div>
        <input aria-label={L('페이지 이동','Turn to page','ページへ移動')} type="range" min={1} max={pages.length} value={pos+1} onChange={e=>move(+e.target.value-1)}/>
        <button disabled={!left} onClick={()=>move(left-1)}>{L('이전','Prev','前へ')}</button>
        <button disabled={last===end} onClick={()=>move(last+1)}>{L('다음','Next','次へ')}</button>
        {bind&&<button className="mfGold" onClick={bind}>{bound?L('책장 보기','Bookshelf','本棚を見る'):L('책장에 꽂기','Shelve','本棚に置く')}</button>}
      </div>
      <Notice/>
      {zoom&&<FolioDialog kind="mfZoom" label={zoom.title} close={()=>enlarge(undefined)}>
        <button onClick={()=>enlarge(undefined)} aria-label={L('원래 크기','Return','戻る')}><Image164 p={zoom}/></button>
      </FolioDialog>}
    </div>
  </FolioDialog>
}
type EditorProps={initial:LeafData[];all:LeafData[];pages:LeafData[];name:string;title?:string;save:(title:string,order:string[])=>void;close:()=>void}
export function Editor164({initial,all,pages,name,title='',save,close}:EditorProps){
  const [value,caption]=useState(title)
  const [list,set]=useState(pages)
  const [index,pick]=useState(0)
  const extras=all.filter(p=>!list.some(x=>x.uid===p.uid))
  function swap(to:number){
    const a=list.slice()
    a[to]=list[index];a[index]=list[to];set(a);pick(to)
  }
  const label=L('화보 편집','Edit issue','写真集を編集')
  return <FolioDialog kind="mfDesk" label={label} close={close}>
    <div className="mfEdit">
      <div className="mfToolbar"><span>WAV　/　{label}</span><button onClick={close}>{L('취소','Cancel','キャンセル')}</button>
        <button className="mfGold" onClick={()=>save(value.trim(),list.map(p=>p.uid!))}>{L('저장','Save','保存')}</button></div>
      <div className="mfCaption"><label>{L('표지 제목','Cover line','表紙タイトル')}
        <input type="text" maxLength={36} value={value} onChange={e=>caption(e.target.value)} placeholder={name}/></label>
        <button onClick={()=>{set(initial);pick(0);caption('')}}>{L('처음대로','Reset','リセット')}</button></div>
      <div className="mfGrid">{list.map((p,n)=><button key={p.uid} onClick={()=>pick(n)} aria-pressed={index===n} aria-label={pad(n+1)}>
        <Image164 p={p} small/><b>{pad(n+1)}</b></button>)}</div>
      <div className="mfCommands">
        <span>{pad(index+1)}</span>
        <button disabled={!index} onClick={()=>swap(0)}>{L('표지로','Cover','表紙に')}</button>
        <button disabled={!index} onClick={()=>swap(index-1)}>{L('앞으로','Earlier','前へ')}</button>
        <button disabled={index===list.length-1} onClick={()=>swap(index+1)}>{L('뒤로','Later','後ろへ')}</button>
      </div>
      {extras.length>0&&<><p>{L('아래에서 고른 사진으로 바꿔요','Pick a replacement below','差し替える写真を選択')}</p>
        <div className="mfGrid mfAlt">{extras.map(p=><button key={p.uid} onClick={()=>set(list.map((x,i)=>i===index?p:x))}>
          <Image164 p={p} small/></button>)}</div></>}
    </div>
  </FolioDialog>
}
