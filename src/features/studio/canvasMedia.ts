export type PrintContext = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D
export type PrintableImage = ImageBitmap | HTMLImageElement
const fontFamily = 'ArchiveExport, ArchiveSans, "Noto Sans CJK KR", sans-serif'

export function printText(context:PrintContext, value:string, x:number, y:number, width:number, size:number, color:string, weight=500) {
  context.font=`${weight} ${size}px ${fontFamily}`
  context.fillStyle=color
  context.fillText(value,x,y,width)
}
export function paintCover(context:PrintContext, image:PrintableImage, x:number, y:number, w:number, h:number) {
  const sourceWidth='naturalWidth' in image?image.naturalWidth:image.width
  const sourceHeight='naturalHeight' in image?image.naturalHeight:image.height
  const scale=Math.max(w/sourceWidth,h/sourceHeight)
  const cropW=w/scale, cropH=h/scale
  context.drawImage(image,(sourceWidth-cropW)/2,(sourceHeight-cropH)/2,cropW,cropH,x,y,w,h)
}
export function closeImage(image?: PrintableImage) {
  if (image && 'close' in image) image.close()
  else if (image) image.removeAttribute('src')
}
const byteLimit = 2_500_000
async function readImage(url:string,signal:AbortSignal) {
  const response=await fetch(url,{signal,credentials:'omit',mode:'cors',referrerPolicy:'no-referrer'})
  if (!response.ok) throw new Error('Image unavailable')
  const mime=response.headers.get('content-type')?.split(';')[0]?.toLowerCase()
  const binary=mime==='application/octet-stream'
  if (!binary && !mime?.match(/^image\/(avif|webp|png|jpe?g)$/)) throw new Error('Image format unavailable')
  if (Number(response.headers.get('content-length'))>byteLimit || !response.body) throw new Error('Image size unavailable')
  const reader=response.body.getReader()
  const chunks: Uint8Array<ArrayBuffer>[]=[]
  let size=0
  try {
    while (true) {
      const result=await reader.read()
      if (result.done) break
      size+=result.value.byteLength
      if (size>byteLimit) throw new Error('Image too large')
      chunks.push(new Uint8Array(result.value))
    }
  } catch(error) {
    await reader.cancel().catch(()=>undefined)
    throw error
  } finally { reader.releaseLock() }
  const data=new Blob(chunks,{type:mime})
  if(!binary)return data
  const header=new Uint8Array(await data.slice(0,16).arrayBuffer())
  if(header.length>=12 && String.fromCharCode(...header.slice(0,4),...header.slice(8,12))==='RIFFWEBP')
    return new Blob([data],{type:'image/webp'})
  throw new Error('Unknown binary image')
}
export async function printableImage(url:string|undefined,width:number,signal:AbortSignal,html=false) {
  if (!url || signal.aborted) return
  const scope = new AbortController()
  const cancel = () => scope.abort(signal.reason)
  signal.addEventListener('abort',cancel,{once:true})
  const timer=setTimeout(()=>scope.abort(),1_500)
  try {
    const blob=await readImage(url,scope.signal)
    scope.signal.throwIfAborted()
    if (typeof createImageBitmap === 'function') {
      try {
        const image = await createImageBitmap(blob,{resizeWidth:width,resizeQuality:'medium'})
        if (scope.signal.aborted) { image.close(); return }
        return image
      } catch(error) {
        if (!html) throw error
      }
    }
    if (html) {
      const image=new Image()
      const resource=URL.createObjectURL(blob)
      const stop=()=>image.removeAttribute('src')
      scope.signal.addEventListener('abort',stop,{once:true})
      try {
        image.src=resource
        await image.decode()
        scope.signal.throwIfAborted()
        return image
      } finally {
        scope.signal.removeEventListener('abort',stop)
        URL.revokeObjectURL(resource)
      }
    }
  } catch { /* A card can be printed with its archive identifier when its artwork is unavailable */ }
  finally { clearTimeout(timer);signal.removeEventListener('abort',cancel) }
}

const installedFonts=new Set<string>()

export function loadPrintFonts(urls: readonly string[], signal: AbortSignal) {
  const scope = new AbortController()
  const cancel=()=>scope.abort(signal.reason)
  if(signal.aborted) cancel()
  else signal.addEventListener('abort',cancel,{once:true})
  const timer = setTimeout(()=>scope.abort(),1600)
  return Promise.all(urls.map(async (url,index)=>{
    try {
      if (installedFonts.has(url)) return
      const response=await fetch(url,{signal:scope.signal})
      if (!response.ok) return
      const face=await new FontFace('ArchiveExport',await response.arrayBuffer(),index===0
        ? {weight:'100 900'} : {unicodeRange:'U+3040-30FF, U+3400-9FFF, U+FF00-FFEF'}).load()
      scope.signal.throwIfAborted()
      const target = (globalThis as typeof globalThis & {fonts?: FontFaceSet}).fonts
      if(installedFonts.has(url)) return
      if(target) target.add(face)
      else if(typeof document !== 'undefined') document.fonts.add(face)
      installedFonts.add(url)
    } catch { /* Browser fonts remain available */ }
  })).finally(()=>{clearTimeout(timer);signal.removeEventListener('abort',cancel)})
}

export async function paintImages<T extends {url?:string;backup?:string}>(items: readonly T[], size:number, signal:AbortSignal,
  render:(item:T,index:number,image?:PrintableImage)=>void, html=false) {
  let current=0
  let missing=0
  const acquisition=new AbortController()
  const abort=()=>acquisition.abort(signal.reason)
  if(signal.aborted)abort()
  else signal.addEventListener('abort',abort,{once:true})
  const deadline=setTimeout(()=>acquisition.abort(),5_400)
  async function lane() {
    while (current<items.length) {
      signal.throwIfAborted()
      const index=current++
      const {url,backup}=items[index]
      const image=await printableImage(url,size,acquisition.signal,html) ??
        (backup && backup!==url?await printableImage(backup,size,acquisition.signal,html):undefined)
      try {
        signal.throwIfAborted()
        if (!image) missing++
        render(items[index],index,image)
      } finally { closeImage(image) }
      if (html) await new Promise<void>(resolve=>setTimeout(resolve,0))
    }
  }
  try{
    const settled=await Promise.allSettled(Array.from({length:Math.min(items.length,4)},lane))
    const failure=settled.find(result=>result.status==='rejected')
    if(failure?.status==='rejected')throw failure.reason
    return missing
  }finally{clearTimeout(deadline);signal.removeEventListener('abort',abort)}
}
export function htmlPng(canvas:HTMLCanvasElement,signal:AbortSignal) {
  return new Promise<Blob>((resolve,reject)=>{
    if (signal.aborted) { reject(signal.reason); return }
    const onAbort=()=>reject(signal.reason)
    signal.addEventListener('abort',onAbort,{once:true})
    try { canvas.toBlob(blob=>{
      signal.removeEventListener('abort',onAbort)
      if (blob && !signal.aborted) resolve(blob)
      else reject(signal.reason ?? new Error('PNG unavailable'))
    },'image/png') } catch(error) {
      signal.removeEventListener('abort',onAbort)
      reject(error)
    }
  })
}
