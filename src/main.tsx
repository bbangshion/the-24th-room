import {desktopRequest} from './features/desktop/viewport2206'
import { createRoot } from 'react-dom/client'
import {getLocale,initLanguage,t} from './i18n/locale'
import App from './app/App'
import { asset, refreshOnFocus } from './data/DataSyncService'
import './styles/app.css'
import './styles/words.css'
import './styles/gallery.css'

import './styles/record.css'
import './styles/edition205.css'

function mount(){
  const container=document.getElementById('root')!
  if(!location.search&&/^#?\/?(?:home\/?)?$/.test(location.hash)&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    let welcome=true
    try{welcome=!localStorage.getItem('24th.opened.4')}catch{/* opening checks sessionStorage as well */}
    if(welcome)void import('./features/home/opening').then(m=>m.opening()).catch(()=>{})
  }
  const loading=window.setTimeout(()=>{
    const status=document.createElement('p')
    status.className='wrap page'
    status.setAttribute('role','status')
    status.textContent=t('기록을 불러오는 중')
    container.replaceChildren(status)
  },200)
  void initLanguage().then(()=>{
    window.clearTimeout(loading)
    createRoot(container).render(<App />)
  })
  refreshOnFocus()

  if (import.meta.env.PROD && 'serviceWorker' in navigator && window.isSecureContext) {
    const register = () => {
      void navigator.serviceWorker.register(asset('sw.js'),{updateViaCache:'none'}).then(reg=>{
        let checked=Date.now()
        document.addEventListener('visibilitychange',()=>{
          if (!document.hidden && navigator.onLine && Date.now()-checked>900000) {
            checked=Date.now()
            void reg.update().catch(()=>{})
          }
        })
      }).catch(()=>{})
    }
    if (document.readyState === 'complete') register()
    else window.addEventListener('load', register, { once: true })
  }
}
document.documentElement.lang=getLocale()
if(window.self===window.top&&innerWidth<1280&&desktopRequest()){
  void import('./features/desktop/fit2206').then(m=>m.fitDesktop(mount),mount)
}else{
  if(window.frameElement?.id==='wav-desktop-2206'||new URLSearchParams(location.search).get('layout')==='pc'){
    document.documentElement.dataset.wavView='pc'
  }
  mount()
}
