import {createHash} from 'node:crypto'
import {readFile,writeFile} from 'node:fs/promises'

export function offlineWorker(html, template) {
  const files = new Set(Array.from(html.matchAll(/(?:src|href)="(\.\/assets\/[^"?#]+)"/g),m=>m[1]))
  if (![...files].some(name=>name.endsWith('.js'))) throw Error('Platform entry missing')
  const id = createHash('sha256').update(html).update(template).digest('hex').slice(0,24)
  return template.replace('__CORE_FILES__',JSON.stringify(['./index.html',...files])).replace('__BUILD_ID__',id)
}
export async function publishWorker(){
  const root = new URL('../',import.meta.url)
  const html = await readFile(new URL('dist/index.html',root),'utf8')
  const template = await readFile(new URL('scripts/platform-worker.js',root),'utf8')
  await writeFile(new URL('dist/sw.js',root),offlineWorker(html,template))
}
