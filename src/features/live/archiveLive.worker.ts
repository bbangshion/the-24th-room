import { readLiveArchive } from './readLiveArchive'
import type { LiveQuery } from './readLiveArchive'

self.addEventListener('message', (message: MessageEvent<{base:string;query:LiveQuery}>) => {
  const {base,query} = message.data
  const controller = new AbortController()
  const timer = setTimeout(()=>controller.abort(),8000)
  readLiveArchive(new URL(base),query,controller.signal).then(
    value => self.postMessage({value}),
    () => self.postMessage({value:null}),
  ).finally(()=>clearTimeout(timer))
}, {once:true})
