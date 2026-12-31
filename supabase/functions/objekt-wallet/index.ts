// THE 24TH PLATFORM 18.4. Public, read-only candidate list. The browser
// checks ownerOf against the same Base block it used for balanceOf.
const site = 'https://bbangshion.github.io'
const api = 'https://objekt.top/api/v1/objekts/owned-by/'
const cors = {
  'Access-Control-Allow-Origin':site,
  'Access-Control-Allow-Headers':'content-type, apikey, x-client-info',
  'Access-Control-Allow-Methods':'POST, OPTIONS',
  'Cache-Control':'no-store',
  'Vary':'Origin',
  'X-Content-Type-Options':'nosniff',
}
const reply=(value:unknown,status=200)=>Response.json(value,{status,headers:cors})
const token=(id:unknown):id is string=>typeof id==='string'&&/^[1-9]\d{0,17}$/.test(id)
function cursor(v:unknown){
  if(!v||typeof v!=='object'||!('id' in v)||!token(v.id)||!('receivedAt' in v)||typeof v.receivedAt!=='string'||
    !/^\d{4}-\d{2}-\d{2}[ T]\d\d:\d\d:\d\d(?:\.\d{1,6})?(?:Z|[+-]\d\d(?::?\d\d)?)$/.test(v.receivedAt))return
  return {id:v.id,receivedAt:v.receivedAt}
}

async function json(stream:ReadableStream<Uint8Array>|null,limit:number){
  if(!stream)throw Error()
  const reader=stream.getReader(),decoder=new TextDecoder('utf-8',{fatal:true})
  let bytes=0
  const parts:string[]=[]
  try{
    for(;;){
      const {value,done}=await reader.read()
      if(done)break
      bytes+=value.byteLength
      if(bytes>limit)throw Error()
      parts.push(decoder.decode(value,{stream:true}))
    }
    parts.push(decoder.decode())
    return JSON.parse(parts.join(''))
  }finally{await reader.cancel().catch(()=>{});reader.releaseLock()}
}

export async function wallet(req:Request,read:typeof fetch=fetch){
  if(req.headers.get('origin')!==site)return reply({error:'origin'},403)
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers:cors})
  if(req.method!=='POST')return reply({error:'method'},405)
  if(req.headers.get('content-type')?.split(';')[0]!=='application/json')return reply({error:'type'},415)
  let address:string,url:URL
  try{
    const input=await json(req.body,512)
    if(!input||typeof input.address!=='string'||!/^0x(?!0{40}$)[a-f0-9]{40}$/i.test(input.address)||
      Object.keys(input).some(k=>!['address','cursor'].includes(k)))throw Error()
    address=input.address.toLowerCase()
    url=new URL(api+address)
    if(input.cursor!=null){
      const cur=cursor(input.cursor)
      if(!cur)throw Error()
      url.searchParams.set('cursor[receivedAt]',cur.receivedAt)
      url.searchParams.set('cursor[id]',cur.id)
    }
  }catch{return reply({error:'request'},400)}
  try{
    const response=await read(url,{method:'GET',headers:{accept:'application/json'},redirect:'error',
      credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(16500)})
    if(!response.ok){await response.body?.cancel();return reply({error:'source'},response.status===429?429:502)}
    const data=await json(response.body,16*1024*1024)
    if(!Array.isArray(data?.objekts)||data.objekts.length>12000)throw Error()
    const nextCursor=cursor(data.nextCursor)
    if(data.nextCursor!=null&&!nextCursor)throw Error()
    const objekts=[]
    for(const row of data.objekts){
      if(!token(row?.id)||row.tokenId!=null&&String(row.tokenId)!==row.id)continue
      // Never forward account names, images, source URLs or unrelated properties.
      const slug=typeof row.slug==='string'&&/^[a-z0-9-]{1,144}$/.test(row.slug)?row.slug:undefined
      const serial=Number.isSafeInteger(row.serial)&&row.serial>=0?row.serial:undefined
      const artist=typeof row.artist==='string'&&/^[a-z0-9_-]{1,48}$/i.test(row.artist)?row.artist.toLowerCase():undefined
      const collectionId=typeof row.collectionId==='string'&&row.collectionId.length<=180?row.collectionId:undefined
      const receivedAt=typeof row.receivedAt==='string'&&row.receivedAt.length<=40?row.receivedAt:undefined
      objekts.push({id:row.id,slug,artist,collectionId,serial,receivedAt})
    }
    return reply({address,objekts,nextCursor})
  }catch{return reply({error:'source'},502)}
}

const runtime=(globalThis as typeof globalThis & {Deno?:{serve:(fn:(req:Request)=>Promise<Response>)=>void}}).Deno
runtime?.serve(req=>wallet(req))
