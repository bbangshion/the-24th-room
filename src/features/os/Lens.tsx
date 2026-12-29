import { wording } from '../../i18n/wording.js'
import {useMemo,useState} from 'react'
import {useFeed} from '../../data/DataSyncService'
import {nameFor,recordText} from '../../i18n/records'
import type {MemberId} from '../../data/model'
import {L,useJson,num,link,portrait} from './common'
interface Entry {id:string;kind:'objekt'|'photo'|'blog'|'person';hash:string;image?:string;title?:string;url?:string}
export default function Lens(){
 const entries=useJson<Entry[]>('data/os/lens.json',[])
 const {objekts,photos}=useFeed('archive').value
 const [hash,set]=useState<Uint8ClampedArray>(),[error,warn]=useState(false)
 const [kind,filter]=useState('')
 const rows=useMemo(()=>{
  const byId=new Map([...objekts,...photos].map(x=>[x.id,x]))
  return entries.flatMap(e=>{
   const item=byId.get(e.id),member=e.kind==='person'
   const image=member?portrait(e.id):item?.image??e.image
   const title=member?nameFor(e.id as MemberId):recordText(item?.title??e.title??e.id)
   const url=member?link('desk',{member:e.id}):e.kind==='objekt'?link('ar',{card:e.id}):item?.source??e.url
   return image&&url&&/^(https:\/\/|#\/)/.test(url)&&e.hash.length===256?[{...e,title,image,url}]:[]
  })
 },[entries,objekts,photos])
 const pool=kind?rows.filter(x=>x.kind===kind):rows
 const score=(s:string)=>{
  if(!hash)return 0
  let d=0
  const raw=atob(s)
  for(let i=0;i<192;i++)d+=(raw.charCodeAt(i)-hash[i+Math.floor(i/3)])**2
  return d
 }
 const picks=hash?pool.map(e=>({...e,d:score(e.hash)})).sort((a,b)=>a.d-b.d || Number(b.kind==="person")-Number(a.kind==="person")).slice(0,12):[]
 async function read(file:File){
  warn(false);set(undefined)
  try{
   if(file.size>15*1024*1024||!/^image\/(webp|png|jpeg)$/.test(file.type))throw Error()
   const bmp=await createImageBitmap(file)
   const c=document.createElement('canvas');c.width=c.height=8
   const ctx=c.getContext('2d')!
   ctx.imageSmoothingQuality='high'
   ctx.drawImage(bmp,0,0,8,8);bmp.close()
   set(ctx.getImageData(0,0,8,8).data)
  }catch{warn(true)}
 }
 return <>
 <div className="osPanel"><div className="osTiny">{L('검색 대상','Indexed','検索対象')} {num(pool.length)}</div>
 <p>{L('선택한 사진을 기기에서만 분석해요 색상과 배치가 비슷한 후보이며 동일 사진을 보장하지 않아요','Photo processed on device Color and layout similarity does not guarantee an exact match','端末内で処理します。配色や構図の近い候補で、同じ写真とは限りません')}</p>
 <div className="osActions"><select aria-label={L('범위','Scope','範囲')} value={kind} onChange={e=>filter(e.target.value)}>
 {['','person','blog','photo','objekt'].map((x,i)=><option key={x} value={x}>{[L('전체','All','すべて'),L('프로필','Profiles','プロフィール'),L('블로그','Blog','ブログ'),L('사진','Photos','写真'),'Objekt'][i]}</option>)}</select>
 <label>JPG PNG WebP / 15 MB <input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>{const f=e.target.files?.[0];if(f)void read(f)}}/></label></div>
 {error&&<p role="alert">{L('파일 크기와 형식을 확인하세요','Check size and format','サイズと形式をご確認ください')}</p>}</div>
 <div className="osTiles">{picks.map(e=><a className="osMatch" key={e.id} href={e.url} rel="noreferrer"><img loading="lazy" src={e.image} alt=""/><small>{wording(e.title)}</small></a>)}</div></>
}
