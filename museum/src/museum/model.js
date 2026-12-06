import { byId, rooms } from '../registry.js'

export const roomIds = rooms.map(room=>room.id)
export const templates = ['swiss','gallery','cinematic','quiet','type','mono','grid','minimal']
export const formats = {
  print:[1080,1350], story:[1080,1920], square:[1080,1080], wallpaper:[1440,2560], landscape:[1920,1080],
}
export const papers = ['linen','graphite','umber']
const layoutStyles = ['fold','aperture','arc','strata']
const titleLimit = 60
const introLimit = 220
const maxToken = 2300

const texts = {
  's12-s19':[['푸른 정원','Blue Garden','青い庭'],["연지 방의 푸른 유리와 하연 방의 잎 그림자를 한곳에 놓았어요","YeonJi’s blue glass beside the leaf shadows from HaYeon’s room","ヨンジの青いガラスとハヨンの部屋の葉影を一つの場所に"]],
  's20-s21':[['빛이 머문 필름','Soft Reverie','光の残るフィルム'],["시온 방의 천에 퍼지는 빛을 채원 방의 분홍 필름 쪽으로 옮겨 봐요","Move the light from ShiOn’s cloth towards ChaeWon’s pink film","シオンの布に広がる光を、チェウォンのピンクのフィルムの方へ"]],
  's12-s20':[['한 창의 두 온도','Blue & Warmth','一つの窓、二つの温度'],["연지 방의 파란 선 옆에 시온 방의 따뜻한 빛을 뒀어요","A line of blue from YeonJi’s glass beside the warm light in ShiOn’s room","ヨンジのガラスの青い線とシオンの部屋の暖かな光をひとつの窓に"]],
  's19-s21':[['봄의 잔상','Spring Dream','春の残像'],["하연 방에서 가져온 잎 그림자가 채원 방의 분홍 필름과 만나요","The shadows from HaYeon’s leaves meet ChaeWon’s pink film","ハヨンの葉影とチェウォンのピンクのフィルムが重なる"]],
}

const writing = {
  fold:["빛을 옮기면 접힌 벽의 앞 면과 안쪽 면이 차례로 밝아져요","Move the light across the fold and watch its two surfaces light up in turn","折れた壁に沿って光を動かすと、手前と奥の面が順に明るくなる"],
  aperture:["두 벽 사이 좁은 틈으로 빛이 어디까지 들어가는지 봐요","Watch how far the light travels through the gap between the walls","二つの壁の細い隙間から、光がどこまで届くか見る"],
  arc:["두 방 사이의 선을 옮기며 곡선 옆 여백을 봐요","Move the seam between the rooms and look at the space beside the curve","二つの部屋の境目を動かし、曲線の横の余白を見る"],
  strata:["결이 다른 두 방에 같은 높이의 수평선을 걸었어요","A shared horizon runs through two rooms with different textures","手触りの違う二つの部屋を、同じ高さの水平線でつなぐ"],
}
const family = ['aperture','fold','strata','arc','strata','aperture','arc','strata','arc','fold','aperture','strata','arc','fold','strata','arc','aperture','fold','arc','aperture','fold','strata','strata','aperture']

export function idOfPair(a,b) {
  if (a===b || !Object.hasOwn(byId,a) || !Object.hasOwn(byId,b)) return null
  return [a,b].sort().join('-')
}

export function resolveWork(id) {
  if (typeof id!=='string') return null
  if (Object.hasOwn(byId,id)) return id
  const parts = id.split('-')
  return parts.length===2 ? idOfPair(...parts) : null
}

export function pairProfile(value,languageIndex=0) {
  const id = resolveWork(value)
  if (!id?.includes('-')) return null
  const [a,b] = id.split('-').map(key=>byId[key])
  const style = family[a.index]===family[b.index] ? family[a.index] : layoutStyles[(a.index*3+b.index*7)%layoutStyles.length]
  return {
    id, rooms:[a,b], style,
    title:texts[id]?.[0][languageIndex] || a.title+' / '+b.title,
    essay:texts[id]?.[1][languageIndex] || writing[style][languageIndex],
    palette:[a.accent,b.accent],
  }
}

export function cleanText(text,max) {
  return typeof text==='string' ? Array.from(text.replace(/[\u0000-\u001F\u007F]/g,' ').trim()).slice(0,max).join('') : ''
}

export function cleanPersonal(data,strict=false) {
  if (!data || data.v!==1 || !Array.isArray(data.stops) || data.stops.length>12) return null
  const normalized = data.stops.map(resolveWork)
  if (strict && (normalized.includes(null) || new Set(normalized).size!==normalized.length)) return null
  const stops = [...new Set(normalized.filter(Boolean))]
  if (!stops.length) return null
  const title=cleanText(data.title,titleLimit), intro=cleanText(data.intro,introLimit)
  if (strict && (title!==data.title || intro!==data.intro || !papers.includes(data.paper) ||
    (data.music!==null && (!Object.hasOwn(byId,data.music) || !stops.some(id=>id.split('-').includes(data.music)))))) return null
  const music = stops.some(id=>id.split('-').includes(data.music)) ? data.music : null
  return {v:1,title,intro,stops,paper:papers.includes(data.paper)?data.paper:'linen',music}
}

export const posterTypes=['single','dual','personal','season','constellation','completion']

export function cleanPoster(data) {
  if (!data || data.v!==1 || !posterTypes.includes(data.type)) return null
  let work=resolveWork(data.work)
  if (data.type==='single' && !byId[work]) return null
  if (data.type==='dual' && !work?.includes('-')) return null
  if (data.type!=='single' && data.type!=='dual') work=null
  const personal = data.type==='personal' ? cleanPersonal(data.personal,true) : null
  if (data.type==='personal' && !personal) return null
  const date = typeof data.date==='string' && /^\d{4}-\d{2}-\d{2}$/.test(data.date) &&
    !Number.isNaN(Date.parse(data.date)) && new Date(data.date).toISOString().slice(0,10)===data.date ? data.date : ''
  return {
    v:1,type:data.type,work,personal,format:Object.hasOwn(formats,data.format)?data.format:'print',
    template:templates.includes(data.template)?data.template:'gallery',paper:papers.includes(data.paper)?data.paper:'linen',
    title:cleanText(data.title,titleLimit),subtitle:cleanText(data.subtitle,85),number:cleanText(data.number,22),
    date,margin:['tight','wide'].includes(data.margin)?data.margin:'standard',
    align:data.align==='center'?'center':'left',frame:data.frame===true,
    image:data.image===true,placement:data.placement==='right'?'right':'left',serif:data.serif!==false,
    credit:cleanText(data.credit,30),stars:Number.isInteger(data.stars)&&data.stars>=0&&data.stars<2**24?data.stars:0,
  }
}

function browserEncode(bytes) {
  let binary=''
  for (const byte of bytes) binary+=String.fromCharCode(byte)
  return btoa(binary).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
}

export function encodeShare(value) {
  const token=browserEncode(new TextEncoder().encode(JSON.stringify(value)))
  return token.length<=maxToken ? token : ''
}

export function decodeShare(token,validate) {
  if (typeof token!=='string' || token.length>maxToken || !/^[\w-]+$/.test(token)) return null
  try {
    const bytes=Uint8Array.from(atob(token.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))
    return validate(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)),true)
  } catch { return null }
}

export function visitedMask(visited) {
  return roomIds.reduce((mask,id,index)=>visited[id] ? mask | (1<<index) : mask,0)
}

export function maskVisits(mask) {
  return Object.fromEntries(roomIds.filter((id,index)=>mask & (1<<index)).map(id=>[id,true]))
}

export function artistTitle(id) {
  return byId[id]?.title || pairProfile(id,1)?.title || ''
}

export function localIso(date=new Date()) {
  return [date.getFullYear(),date.getMonth()+1,date.getDate()].map((x,i)=>String(x).padStart(i?2:4,'0')).join('-')
}

export const defaultPoster = {v:1,type:'single',work:'s21',template:'gallery',format:'print',paper:'linen',title:'',subtitle:'',number:'',personal:null,date:'',margin:'standard',align:'left',frame:true,image:false,placement:'left',serif:true,credit:'',stars:0}
