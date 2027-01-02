import {changeLayout} from './viewport2206'

export async function fitDesktop(mount:()=>void){
  const width=1440
  const meta=document.querySelector<HTMLMetaElement>('meta[name="viewport"]')
  if(meta){
    meta.content='width='+width+', viewport-fit=cover'
    await new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())))
    if(innerWidth>=width-1){
      document.documentElement.dataset.wavView='pc'
      mount()
      return
    }
  }
  // Some browsers lock the requested desktop viewport at 980 CSS pixels even after
  // a meta update. Give the app a true, same-origin 1440px layout context in that case.
  // The outer page never mounts React, opens a player or starts feed subscriptions.
  const frame=document.createElement('iframe')
  frame.id='wav-desktop-2206'
  frame.title='THE 24TH PLATFORM PC'
  frame.allowFullscreen=true
  frame.style.cssText='position:fixed;inset:0 auto auto 0;display:block;max-width:none;border:0;transform-origin:0 0'
  document.documentElement.style.overflow='hidden'
  document.documentElement.dataset.wavView='fit'
  function fit(){
    const w=Math.max(width,window.innerWidth)
    const ratio=window.innerWidth/w
    frame.style.width=w+'px'
    frame.style.height=Math.ceil(window.innerHeight/ratio)+'px'
    frame.style.transform='scale('+ratio+')'
  }
  fit()
  window.addEventListener('resize',fit)
  window.addEventListener('pageshow',fit)
  const retry=document.createElement('button')
  retry.type='button'
  retry.textContent=({ko:'기본 화면으로 열기',en:'Use default view',ja:'標準表示で開く'} as Record<string,string>)[document.documentElement.lang]||'Use default view'
  retry.style.cssText='position:fixed;top:16px;left:16px;background:#f1e5ce;color:#29221c;padding:14px;z-index:1'
  retry.onclick=()=>changeLayout(false)
  const timer=setTimeout(()=>document.body.append(retry),12000)
  frame.addEventListener('load',()=>{
    const inner=frame.contentWindow
    if(!inner||!frame.contentDocument?.getElementById('root'))return
    clearTimeout(timer)
    retry.remove()
    const sync=()=>{
      if(inner.location.origin!==location.origin||inner.location.pathname!==location.pathname)return
      if(inner.location.href!==location.href)history.replaceState(history.state,'',inner.location.href)
      document.documentElement.lang=inner.document.documentElement.lang
      document.title=inner.document.title
    }
    inner.addEventListener('hashchange',sync)
    inner.addEventListener('popstate',sync)
    new MutationObserver(sync).observe(inner.document.documentElement,{attributes:true,attributeFilter:['lang']})
    sync()
  })
  window.addEventListener('hashchange',()=>{
    const inner=frame.contentWindow
    if(inner&&frame.contentDocument&&inner.location.hash!==location.hash)inner.location.replace(location.href)
  })
  frame.src=location.href
  document.body.replaceChildren(frame)
}

