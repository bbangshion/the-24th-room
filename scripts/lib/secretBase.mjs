import seeds from '../../content/secret-base.json' with {type:'json'}
import {channel} from '../../content/curation.mjs'
import {clean,kstDate,mergeVideos} from './records.mjs'
const pattern=/secret[\s_-]*base|시크릿\s*베이스/i
export function owners(title,members){
 const s=title.normalize('NFKC').toLowerCase().replace(/secret[\s_-]*base|season\s*\d+/gi,' ')
 const words=s.split(/[^a-z0-9가-힣]+/).filter(Boolean)
 return members.filter(m=>words.some(w=>w===m.id.toLowerCase()||w==='s'+Number(m.id.slice(1))||w===m.ko||m.ko.length===3&&!['S09','S11'].includes(m.id)&&w===m.ko.slice(1)||w.endsWith(m.en.toLowerCase())&&['','kim','yoon','jeong','jung','lee','gong','seo','kwak','park'].includes(w.slice(0,-m.en.length)))).map(m=>m.id)
}
export async function uploads(key,request=fetch,all=null){
 const rows=[]
 if(!key)return rows
 let token=''
 const end=Date.now()+65000
 try{
  for(let page=0;page<150&&Date.now()<end;page++){
   const params=new URLSearchParams({part:'snippet,contentDetails,status',playlistId:'UU'+channel.slice(2),maxResults:'50',key,fields:'nextPageToken,items(snippet(title,videoOwnerChannelId),contentDetails(videoId,videoPublishedAt),status/privacyStatus)'})
   if(token)params.set('pageToken',token)
   const r=await request('https://www.googleapis.com/youtube/v3/playlistItems?'+params,{signal:AbortSignal.timeout(9000)})
   if(!r.ok)throw Error()
   const data=await r.json()
   for(const x of data.items){
    const title=clean(x.snippet?.title),id=x.contentDetails?.videoId
    if(!title||x.snippet.videoOwnerChannelId!==channel||x.status?.privacyStatus!=='public'||!/^[\w-]{11}$/.test(id||''))continue
    const date=kstDate(x.contentDetails.videoPublishedAt)
    if(date&&all)all.push({id,title,date})
    if(date&&pattern.test(title))rows.push({id,title,date})
   }
   token=data.nextPageToken
   if(!token)break
  }
  if(token)console.warn('SecretBase · upload scan incomplete')
 }catch{console.warn('SecretBase · API unavailable, retaining archive and RSS')}
 return rows
}
export function includeSecretBase(existing,members,day,api=[]){
 const mapped=[...api,...seeds].filter(r=>r.date<=day).map(r=>({...r,official:true,kind:'official',channel:'tripleS official',members:[]}))
 return mergeVideos([...existing,...mapped]).map(v=>{
  if(!v.official||!pattern.test(v.title)||v.channel!=='tripleS official')return v
  const ids=owners(v.title,members)
  return {...v,kind:'official',signalKind:undefined,members:ids.length?ids:v.members}
 })
}
