import { StepLabel205 } from '../StepLabel205'
import { wording } from '../../i18n/wording.js'
import {useToday} from '../../app/dates'
import {useState} from 'react'
import {href} from '../../app/routes'
import {members} from '../../data/catalog'
import {useWav} from '../../app/wavState'
import {memberName,nameFor} from '../../i18n/records'
import type {MemberId} from '../../data/model'
import {encodeShare} from '../share/codec'
import {L,num,portrait,useLocal,link,storageWarning,CopyLink} from './common'
import type {Paper} from '../share/shareModel'
interface Exhibit {id:string;title:string;intro:string;rooms:MemberId[];paper:Paper}
const blank:Exhibit={id:'',title:'',intro:'',rooms:[],paper:'linen'}
export default function Studio({passport}:{passport:boolean;query:URLSearchParams}){
 const wav=useWav()
 const [books,save,failed]=useLocal<Exhibit[]>('exhibits',[])
 const [book,change]=useState<Exhibit>(blank)
 const [msg,say]=useState('')
 function patch(next:Partial<Exhibit>){change({...book,...next});say('')}
 function move(i:number,step:number){const rooms=[...book.rooms];const [item]=rooms.splice(i,1);rooms.splice(i+step,0,item);patch({rooms})}
 if(passport)return <>
 <CheckIn stamps={Object.keys(wav.stamps)}/>
 <div className="osPanel osPassport"><div className="osTiny">THE 24TH PLATFORM WAV PASSPORT</div>
 <strong className="osBig">{Object.keys(wav.stamps).length} / 24</strong>
 <p>{L('각 방에서 관람 도장을 찍어 수집하세요','Collect a visit stamp in each room','各展示室で観覧スタンプを集めよう')}</p>
 <div className="osStats">{[[L('시청','Watched','視聴'),wav.watched],['Objekt',wav.owned],[L('티켓','Tickets','チケット'),wav.tickets],[L('보관','Saved','保存'),wav.saved]].map(([k,v])=><div key={String(k)}>{String(k)}<strong>{num(Object.keys(v).length)}</strong></div>)}</div>
 <div className="osStamp">{members.map(m=><a href={href('exhibition',m.id)} key={m.id} data-done={!!wav.stamps[m.id]}>
  <img alt="" src={portrait(m.id)}/><b>{m.id} {memberName(m)}</b><small>{wav.stamps[m.id]??'—'}</small></a>)}</div></div>
 <div className="osActions"><button className="osBtn" onClick={()=>window.print()}>{L('인쇄 PDF','Print or PDF','印刷・PDF')}</button><a className="osBtn" href={link('build')}>{L('전시 만들기','Build exhibit','展示を作る')}</a></div></>
 const valid=book.rooms.length>0&&!!book.title.trim()
 const share=valid?new URL(href('my','shared',{share:encodeShare({version:1,owned:[],wish:[],exhibition:{title:book.title,intro:book.intro,paper:book.paper,stops:book.rooms.map(s=>s.toLowerCase()),music:null}})}),location.href).href:''
 return <><div className="osActions"><button className="osBtn" onClick={()=>{change(blank);say('')}}>＋ {L('새 전시','New','新規')}</button>
 {books.map(x=><button className="osBtn" key={x.id} aria-pressed={x.id===book.id} onClick={()=>{change(x);say('')}}>{wording(x.title)}</button>)}</div>
 <div className="osDuo"><div className="osPanel"><input placeholder={L('전시 제목','Exhibit title','展示タイトル')} maxLength={60} value={book.title} onChange={e=>patch({title:e.target.value})}/>
 <textarea placeholder={L('전시 소개','Introduction','紹介文')} maxLength={220} value={book.intro} onChange={e=>patch({intro:e.target.value})}/>
 <select value={book.paper} aria-label={L('테마','Theme','テーマ')} onChange={e=>patch({paper:e.target.value as Paper})}>{['linen','umber','graphite'].map(v=><option key={v}>{v}</option>)}</select>
 <p>{L('관람 순서','Visit order','観覧順')} {book.rooms.length}/12</p>
 <div className="osThumbs">{members.map(m=><button key={m.id} aria-pressed={book.rooms.includes(m.id)}
 disabled={!book.rooms.includes(m.id)&&book.rooms.length>=12} onClick={()=>patch({rooms:book.rooms.includes(m.id)?book.rooms.filter(x=>x!==m.id):[...book.rooms,m.id]})}><img src={portrait(m.id)} alt=""/>{memberName(m)}</button>)}</div></div>
 <div className="osPanel" data-paper={book.paper}><h2>{book.title||'WAV'}</h2><p>{book.intro}</p>
 {book.rooms.map((x,i)=><div className="osLine" key={x}><b>{i+1} {nameFor(x)}</b><div className="osActions"><button className="osBtn" disabled={!i} onClick={()=>move(i,-1)}><StepLabel205 action="up"/></button><button className="osBtn" disabled={i===book.rooms.length-1} onClick={()=>move(i,1)}><StepLabel205 action="down"/></button></div></div>)}
 <div className="osActions"><button className="osBtn" disabled={!valid||(!book.id&&books.length>=24)} onClick={()=>{const b={...book,id:book.id||String(Date.now())};change(b);save([b,...books.filter(x=>x.id!==b.id)]);say('saved')}}>{L('기기에 저장','Save locally','端末に保存')}</button>
 {valid&&<><a className="osBtn" href={share}>{L('미리보기','Preview','プレビュー')}</a><CopyLink url={share}/><a className="osBtn" href={link('gallery',{rooms:book.rooms.join(',')})}>3D</a></>}
 {book.id&&<button className="osBtn" onClick={()=>{if(confirm(L('이 전시를 지울까요?','Delete this exhibit?','削除しますか？'))){save(books.filter(x=>x.id!==book.id));change(blank);say('')}}}>{L('삭제','Delete','削除')}</button>}</div>
 <p role="status">{failed?storageWarning():msg?L('저장했어요','Saved','保存しました'):L('링크에 제목과 소개, 관람 순서가 포함돼요','Links include your title, introduction and route','リンクにはタイトル・紹介・観覧順が含まれます')}</p></div></div></>
}

function CheckIn({stamps}:{stamps:string[]}){
 const today=useToday()
 const [days,save,failed]=useLocal<string[]>('checkins',[])
 const checked=days.includes(today)
 function exportCard(){
  const card=document.createElement('canvas')
  card.width=1080;card.height=1350
  const c=card.getContext('2d')
  if(!c)return
  c.fillStyle='#100f12';c.fillRect(0,0,1080,1350)
  c.strokeStyle='#ad8467';c.strokeRect(46,46,988,1258)
  c.fillStyle='#deba96';c.font='bold 32px sans-serif';c.fillText('THE 24TH PLATFORM    /    WAV PASSPORT',100,152)
  c.fillStyle='#faf4ec';c.font='106px Georgia,serif';c.fillText(days.length+' DAYS',100,338)
  c.font='38px sans-serif';c.fillText(stamps.length+' / 24   ROOM STAMPS',100,433)
  members.forEach(({id},i)=>{
   const x=104+i%4*221,y=513+Math.floor(i/4)*110,done=stamps.includes(id)
   c.fillStyle=done?'#dfbc98':'#252326';c.fillRect(x,y,203,92)
   c.fillStyle=done?'#151114':'#aaa4a0';c.fillText(id,x+62,y+60)
  })
  c.fillStyle='#deba96';c.font='30px sans-serif';c.fillText(today+'  KST     /     tripleS',100,1244)
  const a=document.createElement('a');a.href=card.toDataURL();a.download='WAV-'+today+'.png';a.click()
 }
 return <article className="osPanel"><p>{today} KST {days.length} DAYS {L('이 기기','This device','この端末')}</p>
 <div className="osActions"><button className="osBtn" disabled={checked} onClick={()=>save([...days,today])}>{checked?L('출석 완료','Checked in','出席済み'):L('오늘 출석','Check in','チェックイン')}</button>
 <button className="osBtn" onClick={exportCard}>{L('공유 카드 저장','Save card','カード保存')} PNG</button></div>
 {failed&&<p>{storageWarning()}</p>}</article>
}
