import {useEffect,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {Modal} from '../../components/ui'
import {L} from '../os/common'
import {toggleSide,wide} from './session'

export function shortcut(e:KeyboardEvent){
 return wide()&&!e.isComposing&&!e.defaultPrevented&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&
  !location.hash.startsWith('#/home/haus')&&!document.querySelector('dialog[open],[aria-modal="true"]')&&
  !(e.target instanceof Element&&e.target.closest('input,textarea,select,[contenteditable],[role=textbox],[role=combobox],[role=slider]'))
}

export function Guide(){
 const [open,show]=useState(false)
 useEffect(()=>{
  function keys(e:KeyboardEvent){
   if(!shortcut(e))return
   const active=document.querySelector('[data-focus173]')
   if(e.shiftKey&&e.code==='KeyF'){
    const btn=(active||document).querySelector<HTMLButtonElement>('.expand173')
    if(btn){e.preventDefault();btn.click()}
    return
   }
   if(active||document.fullscreenElement)return
   if(e.key==='?'||e.shiftKey&&e.code==='Slash'){e.preventDefault();show(true);return}
   if(!e.shiftKey)return
   const target=({KeyD:'desk',KeyR:'replay',KeyT:'day'} as Record<string,string>)[e.code]
   if(target){e.preventDefault();location.hash='#/home/'+target}
   if(e.code==='KeyV'){e.preventDefault();toggleSide()}
  }
  function close(){show(false)}
  window.addEventListener('keydown',keys)
  window.addEventListener('hashchange',close)
  return ()=>{window.removeEventListener('keydown',keys);window.removeEventListener('hashchange',close)}
 },[])
 const title=L('단축키','Shortcuts','ショートカット')
 return <><button className="keys173" aria-haspopup="dialog" aria-keyshortcuts="Shift+/" onClick={()=>show(true)}>{title} <kbd>?</kbd></button>
 {open&&createPortal(<Modal className="guide173" label={title} onClose={()=>show(false)}>
 <dl>{[
  ['Ctrl / ⌘ + K',L('통합 검색','Search','検索')],
  ['Shift + D','MY WAV DESKTOP'],['Shift + R','STAGE REPLAY'],
  ['Shift + T',L('타임라인','Timeline','タイムライン')],
  ['Shift + V',L('분할 보기','Split view','分割表示')],
  ['Shift + F',L('무대와 감상 패널을 전체 화면으로 보기','Full screen for viewer or stage','プレビュー・ステージを全画面表示')],
  ['Esc',L('전체 화면 나가기 또는 닫기','Exit full screen or close','全画面を終了・閉じる')],
  ['?',title]
 ].map(([key,text])=><div key={key}><dt>{text}</dt><dd><kbd>{key}</kbd></dd></div>)}</dl>
 <h3>STAGE REPLAY</h3>
 <dl><div><dt>{L('이전, 재생과 정지, 다음','Back Play or pause Forward','戻る・再生と停止・進む')} (5s)</dt><dd><kbd>J　K　L</kbd></dd></div>
 <div><dt>{L('주 화면 선택','Main camera','メイン映像を選択')}</dt><dd><kbd>1 – 4</kbd></dd></div></dl>
 <p>{L('단축키는 입력창이나 영상 밖을 클릭하면 사용할 수 있어요','Click outside inputs and embedded videos to use shortcuts','入力欄や動画の外をクリックすると使えます')}</p>
 </Modal>,document.body)}</>
}

// Keep the same DOM and iframe instances. When fullscreen is disallowed the
// same controls work in a viewport-sized layer, with background controls inert.
export function Expand(){
 const [active,set]=useState(false)
 const restore=useRef<()=>void>(()=>{})
 useEffect(()=>()=>restore.current(),[])
 function toggle(button:HTMLButtonElement){
  if(active){restore.current();return}
  const view=button.closest<HTMLElement>('.side17,.screen173')
  if(!view||document.fullscreenElement||document.querySelector('[data-focus173]'))return
  const off=new AbortController(),opts={signal:off.signal}
  const locked:HTMLElement[]=[]
  const prior=document.activeElement
  let native=false
  function exit(){
   if(off.signal.aborted)return
   off.abort()
   restore.current=()=>{}
   if(document.fullscreenElement===view)void document.exitFullscreen().catch(()=>{})
   view!.removeAttribute('data-focus173')
   locked.forEach(el=>{el.inert=false})
   set(false)
   if(prior instanceof HTMLElement&&prior.isConnected)prior.focus({preventScroll:true})
  }
  restore.current=exit
  view.setAttribute('data-focus173','')
  set(true)
  const key=(e:KeyboardEvent)=>{
   if(e.key==='Escape'&&!document.querySelector('dialog[open]')){e.preventDefault();exit()}
  }
  window.addEventListener('keydown',key,opts)
  window.addEventListener('hashchange',exit,opts)
  window.addEventListener('resize',()=>{if(!wide())exit()},opts)
  document.addEventListener('fullscreenchange',()=>{
   if(document.fullscreenElement===view)native=true
   else if(native&&!document.fullscreenElement)exit()
  },opts)
  function fallback(){
   if(off.signal.aborted)return
   for(let el:HTMLElement|null=view;el?.parentElement;el=el.parentElement){
    for(const sib of el.parentElement.children)if(sib!==el&&sib instanceof HTMLElement&&!sib.inert){
     sib.inert=true
     locked.push(sib)
    }
   }
   button.focus({preventScroll:true})
  }
  if(view.requestFullscreen&&document.fullscreenEnabled){
   void view.requestFullscreen().then(()=>{
    if(off.signal.aborted&&document.fullscreenElement===view)void document.exitFullscreen().catch(()=>{})
    else if(document.fullscreenElement===view)native=true
   },fallback)
  }else fallback()
 }
 return <button type="button" className="btn17 expand173" aria-pressed={active} aria-keyshortcuts="Shift+F" onClick={e=>toggle(e.currentTarget)}>
  {active?L('전체화면 해제','Exit full screen','全画面を終了'):L('전체화면','Full screen','全画面表示')}
 </button>
}
