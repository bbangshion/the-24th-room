import { decodeShare, encodeShare, ShareUrlTooLong } from './codec'
import type { ShareRequest, ShareResponse } from './workerProtocol'

self.addEventListener('message', (event: MessageEvent<ShareRequest>) => {
  const request=event.data
  let reply: ShareResponse
  try {
    reply=request.mode==='encode'
      ? { token:encodeShare(request.state) }
      : { state:decodeShare(request.token) }
  } catch(error) {
    reply={error:error instanceof ShareUrlTooLong?'long':'invalid'}
  }
  self.postMessage(reply)
})
