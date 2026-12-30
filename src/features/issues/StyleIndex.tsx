import { useMemo,useState } from 'react'
import { LazyImage } from '../../components/ui'
import { VideoThumbnail } from '../../components/VideoThumbnail'
import type { MemberId,Objekt,Photo,Video } from '../../data/model'
import { recordText } from '../../i18n/records'
import { L } from '../os/common'
import { setLook,useVolume } from './personalLog'
import './styleIndex.css'

type Props={id:MemberId;all:Photo[];special:Photo[];movies:Video[];cards:Objekt[];
  show:(p:Photo)=>void;watch:(v:Video)=>void;pick:(c:Objekt)=>void}
type Item=Photo|Objekt|Video
const styles:Record<string, [string,string,string,RegExp]>={
 pink:['핑크 헤어','Pink hair','ピンクヘア',/핑크\s*(머리|헤어|염색)|분홍머리|pink hair|ピンク髪/i],
 blonde:['금발','Blonde','金髪',/금발|blonde hair|金髪/i],
 red:['레드 헤어','Red hair','赤髪',/적발|빨간\s*머리|레드\s*헤어|red hair|赤髪/i],
 black:['흑발','Black hair','黒髪',/흑발|검은\s*머리|black hair|黒髪/i],
 bangs:['풀뱅','Full bangs','ぱっつん前髪',/풀뱅|full bangs|ぱっつん/i],
 airport:['공항','Airport','空港',/공항|airport|空港/i],
 selfie:['셀카','Selfies','セルカ',/셀카|셀피|selfie|セルカ/i],
 stage:['무대','Stage','ステージ',/무대|직캠|fancam|stage outfit|衣装/i],
 pick:['내가 고른 컷','My picks','お気に入り',/$a/],
}
const label=(key:string)=>{const [k,e,j]=styles[key];return L(k,e,j)}
type Kind='photo'|'movie'|'objekt'
function isPhoto(p:Item):p is Photo{return p.kind==='photo'}
function isCard(p:Item):p is Objekt{return p.kind==='objekt'}
export default function StyleIndex({id,all,special,movies,cards,show,watch,pick}:Props){
  const {looks}=useVolume()
  const [style,set]=useState(''),[era,group]=useState(''),[kind,choose]=useState<Kind|'all'>('all')
  const [size,limit]=useState(6),[error,warn]=useState(false)
  const index=useMemo(()=>{
    const curated=new Set(special.map(p=>p.id))
    const hair:Partial<Record<MemberId,string>>={S21:'pink',S20:'red',S19:'blonde',S12:'bangs'}
    const indexIt=(item:Item,source:Kind)=>{
      const key=id+'/'+source+'/'+item.id
      const match:string[]=[]
      if(isPhoto(item)&&curated.has(item.id)&&hair[id])match.push(hair[id]!)
      if(source==='movie'&&['stage','fancam'].includes(item.kind)||isPhoto(item)&&item.collection==='stage')match.push('stage')
      if(!isCard(item))for(const [k,v] of Object.entries(styles))if(v[3].test(item.title))match.push(k)
      if(looks?.[key])match.push(looks[key])
      return {key,item,source,match,era:isCard(item)?item.season:item.era||''}
    }
    const a=all.map(p=>indexIt(p,'photo'))
    const b=movies.filter(p=>p.kind==='fancam'||p.kind==='stage'||p.members.length===1).map(p=>indexIt(p,'movie'))
    const c=cards.filter(p=>!p.unavailable&&p.members.includes(id)).map(p=>indexIt(p,'objekt'))
    const list=[]
    for(let i=0;i<Math.max(a.length,b.length,c.length);i++)for(const r of [a[i],b[i],c[i]])if(r)list.push(r)
    return list
  },[id,all,special,movies,cards,looks])
  const eras=[...new Set(index.map(r=>r.era).filter(Boolean))].sort()
  const source=index.filter(r=>(!style||r.match.includes(style))&&(!era||r.era===era))
  const visible=source.filter(r=>kind==='all'||r.source===kind)
  const types=[['all',L('전체','All','全て')],['photo',L('사진','Photos','写真')],['movie',L('영상','Film','映像')],['objekt','Objekt']] as const
  return <section className="weSection vx" data-testid="style-index">
    <div className="weHead"><h2>{L('스타일 아카이브','Style archive','スタイル記録')}</h2>
      <select aria-label={L('활동기와 시즌','Era or season','活動期とシーズン')} value={era} onChange={e=>{group(e.target.value);choose('all');limit(6)}}>
        <option value="">{L('모든 활동기와 시즌','All eras and seasons','全ての期間')}</option>
        {eras.map(x=><option key={x}>{x}</option>)}
      </select>
    </div>
    <div className="vxRail">
      <button aria-pressed={!style} onClick={()=>{set('');group('');choose('all');limit(6)}}>{L('전체 보기','Reset','全て見る')}</button>
      {Object.keys(styles).filter(k=>k==='pick'||style===k||index.some(x=>x.match.includes(k))).map(k=>
        <button key={k} aria-pressed={style===k} onClick={()=>{set(style===k?'':k);choose('all');limit(6)}}>{label(k)}</button>)}
    </div>
    <div className="vxTypes">{types.map(([k,name])=><button key={k} aria-pressed={kind===k} onClick={()=>{choose(k);limit(6)}}>
      {name} <small>{k==='all'?source.length:source.filter(r=>r.source===k).length}</small></button>)}</div>
    <div className="vxGrid">{visible.slice(0,size).map(({item,key,source})=><div key={key}>
      <button className="vxShot" onClick={()=>isPhoto(item)?show(item):isCard(item)?pick(item):watch(item)}>
        <div className="vxImage">{isPhoto(item)||isCard(item)?
          <LazyImage src={item.image} backup={item.high||item.original} aspect="4 / 5" label={id} alt=""/>:
          <VideoThumbnail id={item.id}/>}</div>
        <small>{source==='movie'?'FILM':source.toUpperCase()}　{item.date?.replaceAll('-',' / ')}</small>
        <b>{recordText(item.title)}</b>
      </button>
      <select aria-label={L('이 컷 분류','Tag this item','分類')+' '+recordText(item.title)} value={looks?.[key]||''}
        onChange={e=>warn(!setLook(key,e.target.value))}>
        <option value="">{L('분류 지정','Add a tag','タグを選択')}</option>
        {Object.keys(styles).map(k=><option key={k} value={k}>{label(k)}</option>)}
      </select>
    </div>)}</div>
    {!visible.length&&<p>{L('조건에 맞는 기록이 없어요  전체 보기에서 컷을 분류해 보세요','No matches. Reset and tag a look.','一致する記録がありません')}</p>}
    {error&&<p role="alert">{L('분류를 저장하지 못했어요','Could not save the tag','保存できませんでした')}</p>}
    {visible.length>size&&<button className="weBtn" onClick={()=>limit(size+12)}>{L('더 보기','More','もっと見る')}　{size} / {visible.length}</button>}
    <p className="weMuted">{L('직접 고른 컷과 제목에 표시된 스타일을 모았어요  내 분류는 이 기기에만 남아요','Selected looks and explicit titles. Your tags stay on this device.','選んだカットとタイトルにあるスタイル  自分のタグは端末に保存されます')}</p>
  </section>
}
