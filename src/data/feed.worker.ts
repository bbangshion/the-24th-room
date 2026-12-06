import { fromFeed } from './feedValidation'
import type { Dataset } from './model'

self.addEventListener('message', async (event: MessageEvent<{ key: Dataset; url: string }>) => {
  const { key, url } = event.data
  try {
    const response = await fetch(url, { cache: 'no-cache' })
    if (!response.ok) throw new Error(String(response.status))
    self.postMessage({ value: fromFeed(key, await response.json()) })
  } catch {
    self.postMessage({ error: true })
  }
})
