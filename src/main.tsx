import { createRoot } from 'react-dom/client'
import App from './app/App'
import { asset, refreshOnFocus } from './data/DataSyncService'
import './styles/app.css'

createRoot(document.getElementById('root')!).render(<App />)
refreshOnFocus()

if (import.meta.env.PROD && 'serviceWorker' in navigator && window.isSecureContext) {
  const register = () => { void navigator.serviceWorker.register(asset('sw.js')).catch(() => undefined) }
  if (document.readyState === 'complete') register()
  else window.addEventListener('load', register, { once: true })
}
