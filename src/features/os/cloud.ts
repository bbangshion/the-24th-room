import {createClient} from '@supabase/supabase-js'
const url=String(import.meta.env.VITE_WAV_URL||'').replace(/\/$/,'')
const key=String(import.meta.env.VITE_WAV_PUBLIC||'')
export const service=/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url)&&/^sb_publishable_[A-Za-z0-9_-]+$/.test(key)?
 createClient(url,key,{auth:{storageKey:'wav9.auth.'+new URL(url).hostname,detectSessionInUrl:false,persistSession:true,autoRefreshToken:true}}):null
