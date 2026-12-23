import {useState,useMemo,useEffect} from 'react'
import {members} from '../../data/catalog'
import {DataSyncService,useFeed} from '../../data/DataSyncService'
import type {MemberId,Objekt} from '../../data/model'
import {nameFor,recordText} from '../../i18n/records'
import {t,getLocale} from '../../i18n/locale'
import {href} from '../../app/routes'
import {useWav,recordWinner,toggleItem} from '../../app/wavState'
import {LazyImage,Eyebrow} from '../../components/ui'
import {shuffle} from './bracket'
import {begin,pick,type Game} from './cup'
import {poster} from './poster'
import './cup.css'
const L=(ko:string,en:string,ja:string)=>getLocale()==='ko'?ko:getLocale()==='en'?en:ja
type Book=Record<string,string[]>
const key='wav.objekt.cup.2'
function read<T,>(id:string,fallback:T):T{
 try{return JSON.parse(localStorage.getItem(key+id)||'null')??fallback}catch{return fallback}
}
function save(id:string,data:unknown){
 try{localStorage.setItem(key+id,JSON.stringify(data));return true}catch{return false}
}
function Result({rows}:{rows:Objekt[]}){
 const wav=useWav()
 const [light,tone]=useState(false),[file,set]=useState<File>(),[failed,fail]=useState(false),[msg,say]=useState('')
 const locale=getLocale()
 const [missing,count]=useState(0)
 useEffect(()=>{
  let active=true
  set(undefined);fail(false);count(0);say('')
  poster(rows,light).then(f=>{if(active){set(f.file);count(f.missing)}}).catch(()=>{if(active)fail(true)})
  return ()=>{active=false}
 },[rows,light,locale])
 const url=useMemo(()=>file&&URL.createObjectURL(file),[file])
 useEffect(()=>()=>{if(url)URL.revokeObjectURL(url)},[url])
 const link=new URL(href('objekt','worldcup',{top:rows.map(x=>x.id).join(',')}),location.href).href
 async function share(){
   if(!file||!url)return
   try{
     if(navigator.share&&(!navigator.canShare||navigator.canShare({files:[file]}))){
       await navigator.share({files:[file],title:'My Objekt TOP 4'})
       return
     }
   }catch(e){if((e as Error).name==='AbortError')return}
   const a=document.createElement('a')
   a.href=url;a.download=file.name;document.body.append(a);a.click();a.remove()
   say(L('파일 공유가 제한돼 PNG 저장을 요청했어요. 미리보기를 길게 눌러 저장할 수도 있어요.','File sharing unavailable. Save the PNG or press and hold the preview.','PNG保存を開始しました。プレビューの長押しでも保存できます。'))
 }
 async function copy(){try{await navigator.clipboard.writeText(link);say(L('링크 복사 완료','Link copied','リンクをコピーしました'))}catch{say(link)}}
 return <div className="cupResult">
 <div className="cupBoard">{rows.map((x,i)=><article key={x.id} className={i===0?'worldcup-winner':''}>
 <b>TOP {i+1}</b><LazyImage src={x.image} backup={x.original} alt={recordText(x.title)} label={x.serial}/>
 <strong>{nameFor(x.members[0])}</strong><span>{x.season} {x.serial}</span>
 <button className="button outline" aria-pressed={!!wav.wish[x.id]} onClick={()=>toggleItem('wish',x.id)}>{wav.wish[x.id]?t('위시 등록됨'):t('위시에 담기')}</button>
 </article>)}</div>
 <div className="cupExport"><Eyebrow>STORY EDITION　/　1080 × 1920</Eyebrow>
 <div className="inline-actions">{['Midnight Gold','Rose Paper'].map((v,i)=><button key={v} className="button outline" aria-pressed={light===!!i} onClick={()=>tone(!!i)}>{v}</button>)}</div>
 {url&&<img className="cupPrint" alt="My Objekt TOP 4" src={url}/>}
 {!!missing&&<p>{L('불러오지 못한 사진은 시즌과 카드 번호로 표시했어요.','Unavailable photos show season and serial instead.','取得できない画像はシーズンと番号で表示します。')}</p>}
 {failed?<p>{L('이미지를 불러올 수 없어 결과 링크로 공유해요','Images unavailable. Share the result link.','画像を取得できないためリンクで共有します')}</p>:!url&&<p>{L('포스터 제작 중…','Preparing poster…','ポスター作成中…')}</p>}
 <div className="inline-actions">{url&&<a className="button outline" href={url} download={file?.name}>{L('PNG 저장','Save PNG','PNG 保存')}</a>}
 <button className="button primary" disabled={!file} onClick={share}>{L('공유하기','Share','共有')}</button>
 <button className="button outline" onClick={copy}>{L('결과 링크 복사','Copy link','リンクをコピー')}</button></div>
 <p role="status">{msg}</p></div></div>
}
export default function WorldCup({top}:{top:string|null}){
 const {value:archive,status}=useFeed('archive'),wav=useWav()
 const [mode,change]=useState(0),[member,select]=useState<MemberId>(wav.favorites[0]||'S01'),[limit,size]=useState(16)
 const [book,update]=useState<Book>(()=>read('.book',{}))
 const [pending,store]=useState<{game:Game;owner:string}|null>(()=>read('.active',null))
 const [game,play]=useState<Game|null>(null),[view,show]=useState<string[]|null>(null),[warning,warn]=useState(false)
 const {map,pools}=useMemo(()=>{
 const map=new Map<string,Objekt>(),pools=new Map<MemberId,Objekt[]>(members.map(m=>[m.id,[]]))
 for(const x of archive.objekts)if(x.members.length===1&&(x.image||x.original)&&!map.has(x.id)&&pools.has(x.members[0])){
 map.set(x.id,x);pools.get(x.members[0])!.push(x)
 }
 return {map,pools}
 },[archive])
 const ids=useMemo(()=>top?top.split(','):view,[top,view])
 const rows=useMemo(()=>ids?.length===4&&new Set(ids).size===4&&ids.every(id=>map.has(id))?ids.map(id=>map.get(id)!):[],[ids,map])
 const pool=pools.get(member)!,owner=mode===0?'all':member
 const count=mode===0?24:limit||pool.length
 const ok=mode===0?[...pools.values()].every(p=>p.length):count>=4&&pool.length>=count
 const done=members.filter(m=>book[m.id]?.length===4)
 function commit(g:Game|null,k=owner){
 const val=g?{game:g,owner:k}:null
 if(!save('.active',val))warn(true)
 store(val);play(g)
 }
 function start(){
 if(!ok)return
 if(pending&&!confirm(L('진행 중인 대결을 새 대결로 바꿀까요?','Replace the unfinished cup?','進行中の対戦をやり直しますか？')))return
 const cards=mode===0?[...pools.values()].map(p=>p[Math.floor(Math.random()*p.length)]):shuffle(pool).slice(0,count)
 show(null);commit(begin(shuffle(cards.map(x=>x.id))))
 }
 function choose(id:string){
 if(!game)return
 const n=pick(game,id)
 if(!n.top.length){commit(n);return}
 const next={...book,[owner]:n.top}
 if(!save('.book',next))warn(true)
 update(next);recordWinner(n.top[0]);commit(null);show(n.top)
 }
 const stage=game&&(game.bronze.length?t('결승'):game.losers.length===2?L('3위 결정전','Third place','3位決定戦'):t('{0}강',Math.min(game.size,game.round.length+2*game.next.length)))
 const ready=status!=='fallback'&&pending&&[...pending.game.round,...pending.game.next,...pending.game.losers,...pending.game.bronze].every(id=>map.has(id))
 return <section className="worldcup-section cup" aria-label={t('Objekt 이상형 월드컵')}>
 <div className="worldcup-toolbar"><div><Eyebrow>OBJEKT WORLD CUP　 /　 {game&&mode?nameFor(member):'ALL SEASONS'}</Eyebrow><h2>{ids?t('최종 우승'):stage||L('나의 Objekt TOP 4','My Objekt Top 4','私のObjekt TOP 4')}</h2></div>
 {game&&<button className="button outline" onClick={()=>play(null)}>{L('일시 정지','Pause','一時停止')}</button>}</div>
 {warning&&<p>{L('기기 저장 실패','Local save failed','保存できませんでした')}</p>}
 {ids?<>{rows.length?<Result rows={rows}/>:<p>{L('결과 카드를 확인할 수 없어요','Result unavailable','結果が見つかりません')}</p>}
 <div className="inline-actions">{top?<a className="button primary" href={href('objekt','worldcup')}>{t('월드컵 시작')}</a>:<>
 <button className="button outline" onClick={()=>show(null)}>{t('처음으로')}</button>
 <button className="button primary" disabled={!ok} onClick={start}>{t('다시 시작')}</button>
 {mode===1&&<button className="button outline" onClick={()=>{select(members[(members.findIndex(m=>m.id===member)+1)%24].id);show(null)}}>{L('다음 멤버','Next member','次のメンバー')} – </button>}</>}</div></>:game?<><div className="progress-block"><label htmlFor="cupBar">{t('선택 진행')}　{game.step} / {game.size}</label><progress id="cupBar" value={game.step} max={game.size}/></div>
 <div className="worldcup-match">{game.round.slice(0,2).map(id=>{
 const x=map.get(id)
 return x?<button className="worldcup-choice" key={id} onClick={()=>choose(id)}>
 <LazyImage src={x.image} backup={x.original} alt={recordText(x.title)} label={x.serial}/>
 <span>{x.members[0]} {nameFor(x.members[0])}</span><strong>{x.season} {x.serial}</strong><span className="worldcup-pick">{t('이 카드 선택')}</span></button>:null
 })}</div></>:<div className="cupSetup">
 {ready&&<button className="button outline" onClick={()=>{change(pending.owner==='all'?0:1);if(pending.owner!=='all')select(pending.owner as MemberId);size([4,8,16,32,64,128].includes(pending.game.size)?pending.game.size:0);play(pending.game)}}>{L('이어서 하기','Resume','再開')} {pending.owner}　{pending.game.step}/{pending.game.size}</button>}
 <div className="inline-actions">{[L('24인 대표전','24 Members','24人対戦'),L('한 멤버 역대전','Solo All seasons','メンバー別歴代戦')].map((x,i)=><button key={x} className="button outline" aria-pressed={i===mode} onClick={()=>change(i)}>{x}</button>)}</div>
 {mode===0?<p>{L('전 시즌에서 멤버별 한 장씩 무작위 추첨 8장 부전승','One random card per member 8 byes','全シーズンから各1枚を抽選 8枚はシード')}</p>:<>
 <select aria-label={L('멤버','Member','メンバー')} value={member} onChange={e=>select(e.target.value as MemberId)}>{members.map(m=><option key={m.id} value={m.id}>{m.id}　{nameFor(m.id)}　 {pools.get(m.id)?.length}</option>)}</select>
 <div className="inline-actions">{[4,8,16,32,64,128,0].map(n=><button key={n} className="button outline" disabled={n>pool.length} aria-pressed={n===limit} onClick={()=>size(n)}>{n?t('{0}강',n):L('전체','All','全て')+' '+pool.length}</button>)}</div>
 <p>{L('개인 카드만 참가 전체를 고르면 모든 시즌의 카드를 빠짐없이 사용해요','Solo cards only All includes every season','個人カードのみ 全てで全シーズンの全カードが参加')}</p></>}
 <strong>{count} {L('번 선택 3위 결정전 포함','picks including third place','回選択 3位決定戦を含む')}</strong>
 <button className="button primary" onClick={start} disabled={!ok||status==='fallback'}>{t('월드컵 시작')}</button>
 {status==='fallback'&&<button className="button outline" onClick={()=>DataSyncService.archive.refresh(true)}>{L('전체 도감 다시 불러오기','Retry full catalog','全図鑑を再読込')}</button>}
 {book[owner]&&<button className="button outline" onClick={()=>show(book[owner])}>{L('지난 결과','Last result','前回の結果')} TOP 4</button>}
 <Eyebrow>{L('멤버별 TOP 4','Member TOP 4','メンバー別 TOP 4')}　{done.length} / 24</Eyebrow>
 <div className="cupMembers">{members.map(m=>{
 const win=map.get(book[m.id]?.[0])
 return <button key={m.id} aria-pressed={mode===1&&member===m.id} onClick={()=>{change(1);select(m.id);if(win)show(book[m.id]);document.querySelector('.cup')?.scrollIntoView({block:'start'})}}>
 {win&&<LazyImage src={win.image} backup={win.original} alt={win.serial}/>}<small>{m.id} {win?'✓':''}</small>{nameFor(m.id)}</button>
 })}</div>
 {!!wav.winners.length&&<details><summary>{t('지난 우승 카드')}</summary>{wav.winners.slice(0,5).map(({id},i)=><p key={i}>{recordText(map.get(id)?.title)||id}</p>)}</details>}
 </div>}
 </section>
}
