import { readCatalog } from './readCatalog'
import type { Dataset } from './model'

self.addEventListener('message', async (event: MessageEvent<{ key: Dataset; url: string }>) => {
  const { key, url } = event.data
  try {
    self.postMessage({ value: await readCatalog(key,url) })
  } catch {
    self.postMessage({ error: true })
  }
})
