// Discover only public, same-origin asset names. Fetch as text and JSON, never run upstream code.
import seed from '../../content/explorer-clips.json' with {type:'json'}
const base='https://chemiexplorer.com'
const formats=new Set(seed.rows.map(r=>r.genre))
const sources=new Set(seed.rows.map(r=>r.source))
const short=(s,max)=>typeof s==='string'&&s.trim().length>0&&s.length<=max
export async function publicCredits(read){
  const html=await read(base+'/',800000)
  const theme=html.match(/["'](\/assets\/theme-[\w-]+\.js)["']/)?.[1]
  if(!theme)throw Error('No public metadata index')
  const index=await read(base+theme,500000)
  async function load(key){
    const path=index.match(new RegExp('["\\x27](/assets/'+key+'-[\\w-]+\\.json)["\\x27]'))?.[1]
    if(!path)throw Error('Missing '+key+' reference')
    return JSON.parse(await read(base+path,6500000))
  }
  const [{channels},videos]=await Promise.all([load('core'),load('videos')])
  if(!Array.isArray(channels)||!Array.isArray(videos)||videos.length>30000||videos.length<seed.rows.length*.85)throw Error('Unrecognized catalog')
  const rows=new Map(seed.rows.map(r=>[r.id,r]))
  let valid=0
  for(const {id,t,p,k,c,m,src} of videos){
    if(!Number.isInteger(c)||!short(channels[c],160)||!short(t,280)||!/^[\w-]{11}$/.test(id)||
      !/^\d{4}-\d\d-\d\d$/.test(p)||p<'2022-05-01'||!sources.has(src)||!formats.has(k)||
      !Array.isArray(m)||m.length>24||!m.length||!m.every(s=>/^s([1-9]|1\d|2[0-4])$/.test(s)))continue
    const channel=channels[c].trim()
    if(src==='official'&&channel!=='tripleS official')continue
    valid++
    const members=[...new Set(m)].map(n=>'S'+n.slice(1).padStart(2,'0')).sort()
    const old=rows.get(id)
    // Corrections which remove previously credited performers require review.
    if(old&&old.members.some(s=>!members.includes(s)))continue
    rows.set(id,{id,title:t.trim(),date:p,genre:k,channel,members,source:src})
  }
  if(valid<videos.length*.9)throw Error('Credits require review')
  return [...rows.values()]
}

export async function creditsForSync(enabled){
  if(!enabled)return seed.rows
  const signal=AbortSignal.timeout(12000)
  try{
    return await publicCredits(async(url,limit)=>{
      const res=await fetch(url,{redirect:'error',signal})
      if(!res.ok||!res.body||Number(res.headers.get('content-length'))>limit)throw Error('Catalog response '+res.status)
      const chunks=[]
      let bytes=0
      for await(const chunk of res.body){
        bytes+=chunk.length
        if(bytes>limit)throw Error('Oversized credit catalog')
        chunks.push(chunk)
      }
      return Buffer.concat(chunks).toString('utf8')
    })
  }catch(e){
    console.warn('Chemi Explorer · using packaged credits:',e.message)
    return seed.rows
  }
}
