// THE 24TH PLATFORM 18.5. Public, read-only lookup and collection data. The browser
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

const owner=(v:unknown):v is string=>typeof v==='string'&&/^0x(?!0{40}$)[a-f0-9]{40}$/i.test(v)
const validName=(s:string)=>/^[\p{L}\p{M}\p{N}_.-][\p{L}\p{M}\p{N}_ .-]{0,49}$/u.test(s)&&!/^0x[a-f0-9]{8,}/i.test(s)
function photo(v:unknown){
 if(typeof v!=='string'||!v||v.length>768)return
 try{
  const url=new URL(v)
  if(['https://resources.cosmo.fans','https://static.cosmo.fans','https://cdn.cosmo.fans'].includes(url.origin)&&
    !url.username&&!url.password&&!url.search&&!url.hash&&url.pathname.startsWith('/images/'))return url.href
 }catch{/* no picture */}
}
const cleanDate=(v:unknown)=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().startsWith(v)
const price=(v:unknown)=>typeof v==='number'&&Number.isFinite(v)&&v>=0?v:null
const count=(v:unknown)=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0?v:null

export async function wallet(req:Request,read:typeof fetch=fetch){
 if(req.headers.get('origin')!==site)return reply({error:'origin'},403)
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers:cors})
 if(req.method!=='POST')return reply({error:'method'},405)
 if(req.headers.get('content-type')?.split(';')[0]!=='application/json')return reply({error:'type'},415)
 const invalid=()=>reply({error:'request'},400)
 let input
 try{input=await json(req.body,512)}catch{return invalid()}
 if(!input||typeof input!=='object'||Array.isArray(input))return invalid()
 const only=(...keys:string[])=>Object.keys(input).every(k=>keys.includes(k))
 const get=async(url:URL,limit=384000)=>{
   const response=await read(url,{method:'GET',headers:{accept:'application/json'},redirect:'error',
    credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(16500)})
   if(!response.ok){await response.body?.cancel();throw Error(response.status===429?'slow':'source')}
   return json(response.body,limit)
 }
 const base='https://objekt.top/api/v1/'
 try{
  if(only('nickname')&&typeof input.nickname==='string'){
   const nickname=input.nickname.normalize('NFC').trim().replace(/^@/,'')
   if(!validName(nickname))return invalid()
   const url=new URL(base+'users/search')
   url.searchParams.set('query',nickname)
   const result=await get(url,1024000)
   if(!Array.isArray(result?.results)||result.results.length>500)throw Error()
   // The upstream search also returns prefixes. No partial hits leave this function.
   const hits=result.results.filter((r:Record<string,unknown>)=>typeof r?.nickname==='string'&&
     r.nickname.normalize('NFC').toLowerCase()===nickname.toLowerCase())
   if(!hits.length)return reply({profile:null})
   if(hits.length!==1||!owner(hits[0].address))return reply({profile:null,ambiguous:true})
   const row=hits[0]
   const profile=Array.isArray(row.userProfiles)?row.userProfiles.find((v:{artistId:string})=>v?.artistId==='tripleS'):null
   return reply({profile:{nickname:row.nickname,address:row.address.toLowerCase(),
    photo:photo(profile?.image?.thumbnail)??photo(row.profileImageUrl)}})
  }
  if(only('slug','range')&&typeof input.slug==='string'){
   const {slug,range}=input
   if(!/^[a-z0-9][a-z0-9-]{0,143}$/.test(slug)||!['7d','30d','90d'].includes(range))return invalid()
   const market=base+'market/'+slug+'/'
   const [current,history]=await Promise.all([get(new URL(market+'stats')),get(new URL(market+'history?range='+range))])
   if(count(current?.total)==null||count(current?.sellers)==null||!Array.isArray(history?.points)||history.points.length>400)throw Error()
   const points=history.points.flatMap((p:Record<string,unknown>)=>cleanDate(p?.date)&&price(p.floorUsd)!==null&&
    price(p.medianUsd)!==null&&count(p.listingCount)!==null?[{date:p.date,floorUsd:p.floorUsd,medianUsd:p.medianUsd,listingCount:p.listingCount}]:[])
   return reply({slug,range,points,current:{total:current.total,sellers:current.sellers,
    floorPrice:price(current.floorPrice),medianPrice:price(current.medianPrice)},at:new Date().toISOString()})
  }
  if(!owner(input.address))return invalid()
  const address=input.address.toLowerCase()
  if(only('address','locks')&&input.locks===true){
    const list=await get(new URL(base+'profiles/'+address+'/locked-objekts'),1600000)
    if(!Array.isArray(list)||list.length>25000||!list.every(v=>token(v?.tokenId)))throw Error()
    return reply({address,locked:list.map(v=>v.tokenId)})
  }
  if(!only('address','cursor','at'))return invalid()
  const url=new URL(api+address)
  const at=input.at
  if(at!==undefined){
   if(typeof at!=='string'||!/^\d{4}-\d\d-\d\dT14:59:59\.999Z$/.test(at)||
    !cleanDate(at.slice(0,10))||Date.parse(at)>=Date.now())return invalid()
   url.searchParams.set('at',at)
  }
  if(input.cursor!=null){
   const cur=cursor(input.cursor)
   if(!cur)return invalid()
   url.searchParams.set('cursor[receivedAt]',cur.receivedAt)
   url.searchParams.set('cursor[id]',cur.id)
  }
  const data=await get(url,16*1024*1024)
  if(!Array.isArray(data?.objekts)||data.objekts.length>12000)throw Error()
  const nextCursor=cursor(data.nextCursor)
  if(data.nextCursor!=null&&!nextCursor)throw Error()
  const objekts=[]
  for(const row of data.objekts){
   if(!token(row?.id)||row.tokenId!=null&&String(row.tokenId)!==row.id){if(at)throw Error();continue}
   const slug=typeof row.slug==='string'&&/^[a-z0-9-]{1,144}$/.test(row.slug)?row.slug:undefined
   const serial=Number.isSafeInteger(row.serial)&&row.serial>0?row.serial:undefined
   const artist=typeof row.artist==='string'&&/^[a-z0-9_-]{1,48}$/i.test(row.artist)?row.artist.toLowerCase():undefined
   const collectionId=typeof row.collectionId==='string'&&row.collectionId.length<=180?row.collectionId:undefined
   const receivedAt=typeof row.receivedAt==='string'&&row.receivedAt.length<=40?row.receivedAt:undefined
   const transferable=typeof row.transferable==='boolean'?row.transferable:undefined
   const mintedAt=typeof row.mintedAt==='string'&&row.mintedAt.length<=40?row.mintedAt:undefined
   if(at&&receivedAt&&Date.parse(receivedAt)>Date.parse(at))throw Error('time')
   objekts.push({id:row.id,slug,artist,collectionId,serial,receivedAt,transferable,mintedAt})
  }
  return reply({address,at,objekts,nextCursor})
 }catch(e){return reply({error:'source'},e instanceof Error&&e.message==='slow'?429:502)}
}

const runtime=(globalThis as typeof globalThis & {Deno?:{serve:(fn:(req:Request)=>Promise<Response>)=>void}}).Deno
runtime?.serve(req=>wallet(req))
