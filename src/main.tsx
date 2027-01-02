import {opening} from './features/home/opening'
import { createRoot } from 'react-dom/client'
import {getLocale,initLanguage,t} from './i18n/locale'
import App from './app/App'
import { asset, refreshOnFocus } from './data/DataSyncService'
import './styles/app.css'
import './styles/words.css'
import './styles/gallery.css'

const container=document.getElementById('root')!
document.documentElement.lang=getLocale()
opening()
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
import './styles/record.css'
import './styles/edition205.css'
