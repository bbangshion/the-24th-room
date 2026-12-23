import {useState} from 'react'
import {useWav} from '../../app/wavState'
import {useFeed} from '../../data/DataSyncService'
import {members,dimensions} from '../../data/catalog'
import {memberName,recordText} from '../../i18n/records'
import {dayCount,useToday} from '../../app/dates'
import {L,read} from '../os/common'
import {saveFile} from '../../app/export'
import type {History} from './TV'
import './style.css'
export default function Recap70({year}:{year:string}){
 const wav=useWav(),today=useToday(),videos=useFeed('videos').value.items
 const [msg,note]=useState('')
 const matches=(s:string)=>year==='all'||s.startsWith(year+'-')
 const months=Array<number>(12).fill(0),plays=new Map<string,number>()
 let seconds=0
 for(const [date,log] of Object.entries(read<History>('tv.history',{}))){
  if(!matches(date))continue
  for(const [id,v] of Object.entries(log)){
   if(!Number.isFinite(v?.sec)||!Number.isFinite(v?.plays))continue
   seconds+=v.sec;plays.set(id,(plays.get(id)||0)+v.plays)
  }
 }
 const complete=Object.entries(wav.watched).filter(([,d])=>matches(d)),collected=Object.values(wav.owned).filter(matches)
 for(const date of [...collected,...complete.map(([,d])=>d)])months[+date.slice(5,7)-1]++
 const ids=new Set(complete.map(([id])=>id))
 const viewed=videos.filter(v=>ids.has(v.id)||v.alternateIds?.some(id=>ids.has(id))||plays.has(v.id))
 const top=members.map(m=>({name:memberName(m),n:viewed.filter(v=>v.members.includes(m.id)).length,color:m.color})).filter(x=>x.n>0).sort((a,b)=>b.n-a.n).slice(0,5)
 const sig=videos.filter(v=>v.kind==='signal'&&plays.has(v.id)).sort((a,b)=>plays.get(b.id)!-plays.get(a.id)!)[0]
 const dim=dimensions.map(m=>({name:m.title,n:viewed.filter(v=>v.dimension===m.id).length})).filter(x=>x.n).sort((a,b)=>b.n-a.n)[0]
 const time=Math.floor(seconds/3600)+'h '+Math.floor(seconds%3600/60)+'m '+Math.floor(seconds%60)+'s'
 const since=wav.since?dayCount(wav.since,today):0
 const labels=[['WAV TV',time],['Objekt',String(collected.length)],[L('시청 체크','Checked','視聴済み'),String(complete.length)],[L('입덕 후 오늘까지','Days as WAV','WAV歴'),since?String(since)+' D':'—']]
 async function exportCard(){
  const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1920
  const c=canvas.getContext('2d')!
  function line(t:string,x:number,y:number,font:string,color='#f6efe6',w=935){c.font=font;c.fillStyle=color;c.fillText(t,x,y,w)}
  const g=c.createLinearGradient(0,0,1080,1920);g.addColorStop(0,'#302625');g.addColorStop(.6,'#100f13');g.addColorStop(1,'#251f2b');c.fillStyle=g;c.fillRect(0,0,1080,1920)
  line('THE 24TH PLATFORM     /     '+(year==='all'?'ALL TIME':year),70,104,'32px sans-serif','#dfb995')
  line('My WAV Recap',65,277,'italic 142px Georgia')
  labels.forEach(([k,v],i)=>{line(k,72,410+81*i,'36px sans-serif','#dfb995');line(v,580,410+81*i,'bold 46px sans-serif','#ffffff',420)})
  line('TOP MEMBERS',72,830,'33px sans-serif','#dfb995')
  top.forEach((x,i)=>{c.fillStyle=x.color;c.fillRect(72,885+i*90,8,50);line('0'+(i+1)+'     '+x.name,116,927+i*90,'bold 47px sans-serif');line(String(x.n),890,927+i*90,'42px Georgia','#dfb995',115)})
  line('MONTHLY ACTIVITY',72,1445,'30px sans-serif','#dfb995')
  months.forEach((n,i)=>{const h=Math.max(2,200*n/Math.max(...months,1));c.fillStyle='#d4abc1';c.fillRect(76+78*i,1700-h,46,h);line(String(i+1),78+78*i,1750,'26px sans-serif')})
  line('FROM A WAV',72,1850,'28px sans-serif')
  const blob=await new Promise<Blob|null>(r=>canvas.toBlob(r,'image/png'))
  if(!blob)throw Error()
  saveFile('WAV-Story-'+year+'.png',blob)
 }
 return <section className="panel70 recap70">
 <small>WAV RECAP　/　{year==='all'?'ALL TIME':year}</small>
 <div className="tiles70">{labels.map(([label,value])=><div key={label}><small>{label}</small><b>{value}</b></div>)}</div>
 <h3>{L('많이 본 멤버','Top members','よく見たメンバー')}</h3>
 {top.map((x,i)=><div key={x.name} className="rank70" style={{borderColor:x.color}}><span>0{i+1}　{x.name}</span><b>{x.n}</b></div>)}
 <small>{L('시청 체크와 WAV TV에서 본 영상의 멤버 태그 기준이에요. 같은 영상은 한 번만 세요.','Counts distinct checked or TV videos tagged with each member.','視聴済みとTV動画のタグ別集計。重複なし。')}</small>
 {dim&&<p>DIMENSION　{recordText(dim.name)} ({dim.n})</p>}
 {sig&&<p>SIGNAL　{recordText(sig.title)} ({plays.get(sig.id)})</p>}
 <h3>{L('월별 소장과 시청 체크','Monthly collection and check-ins','月別の所持と視聴済み')}</h3>
 <div className="bars70">{months.map((n,i)=><span key={i}>{n}<i style={{height:Math.max(2,n/Math.max(1,...months)*88)}}/>{i+1}</span>)}</div>
 <small>{L('TV 시간과 SIGNAL 재생 횟수는 이 기기에서 새로 기록된 WAV TV 재생만 반영해요.','TV time and SIGNAL plays include only new WAV TV sessions on this device.','TV時間とSIGNAL再生数はこの端末の新しいWAV TV記録のみです。')}</small>
 <button className="button outline" onClick={()=>exportCard().catch(()=>note(L('저장 실패','Save failed','保存失敗')))}>{L('스토리 카드 저장','Save story','ストーリー保存')}</button>{msg}
 </section>
}
