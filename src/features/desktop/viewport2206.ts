// Width alone cannot distinguish a phone requesting a desktop site from a small PC window.
export function desktopRequest(){
  const setting=new URLSearchParams(location.search).get('layout')
  if(setting==='pc'||setting==='default')return setting==='pc'
  const agent=navigator.userAgent
  const phoneUA=/Mobile|iPhone|iPod|Windows Phone/i.test(agent)
  const desktopUA=/X11|Macintosh|Win64|Linux x86_64/i.test(agent)&&!phoneUA
  const touch=navigator.maxTouchPoints>0||matchMedia('(pointer:coarse)').matches
  const smallScreen=screen.width>0&&screen.width<940
  const virtualWidth=innerWidth>=960&&innerWidth<=1024
  // A few browsers leave the Android token in the desktop UA or expose a
  // virtual viewport much wider than the phone's screen.
  if(virtualWidth&&touch&&((smallScreen&&innerWidth-screen.width>100)||(/Android/i.test(agent)&&!phoneUA)))return true
  return desktopUA&&((virtualWidth&&(touch||smallScreen))||(touch&&smallScreen&&(!/Macintosh|Windows NT/i.test(agent)||screen.width<600)))
}
export function changeLayout(pc:boolean){
  const url=new URL(location.href)
  url.searchParams.set('layout',pc?'pc':'default')
  // Keep deep links and languages intact. Only the outer document changes layout.
  const host=window.frameElement?.id==='wav-desktop-2206'?parent:window
  host.location.replace(url.href)
}

