import { createServer } from 'node:http'
import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const dist = fileURLToPath(new URL('../dist',import.meta.url))
const base = process.env.PREVIEW_BASE || ''
const port = Number(process.env.PREVIEW_PORT || 4173)
const types = {html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',png:'image/png',webp:'image/webp',avif:'image/avif',woff2:'font/woff2'}

const server = createServer(async (req,res)=>{
  try {
    const raw = decodeURIComponent(new URL(req.url,'http://localhost').pathname)
    if (base && raw===base) {
      res.writeHead(301,{Location:base+'/'})
      return res.end()
    }
    if (base && !raw.startsWith(base+'/')) throw new Error('Outside base path')
    const path = raw.slice(base.length)
    let file = resolve(dist,'.'+path)
    if (file!==dist && !file.startsWith(dist+sep)) throw new Error('Outside project')
    if ((await stat(file)).isDirectory()) {
      if (!raw.endsWith('/')) {
        res.writeHead(301,{Location:raw+'/'})
        return res.end()
      }
      file=resolve(file,'index.html')
    }
    const info=await stat(file)
    const suffix=file.split('.').pop()
    res.writeHead(200,{'Content-Type':types[suffix]||'text/plain','Content-Length':info.size,'Cache-Control':'no-cache'})
    if (req.method==='HEAD') return res.end()
    createReadStream(file).pipe(res)
  } catch {
    res.writeHead(404,{'Content-Type':'text/html; charset=utf-8'})
    createReadStream(resolve(dist,'404.html')).on('error',()=>res.end('Run npm run build first.')).pipe(res)
  }
})
server.listen(port,'0.0.0.0',()=>console.log(`http://localhost:${port}${base}/`))
