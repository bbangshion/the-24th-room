import portraits, { archivePortraits } from './portraits.js'
import { byId, languages } from './registry.js'
import { escape } from './exhibition/shared.js'

const copy = {
  official: ['ANDLESS 공식 포토','Official ANDLESS photos','ANDLESS公式フォト'],
  archive: ['ASSEMBLE24 사진 아카이브','ASSEMBLE24 photo archive','ASSEMBLE24写真アーカイブ'],
  member: ['멤버 선택','Select a member','メンバーを選ぶ'],
  print: ['현재 전시 사진','Portrait on display','現在の展示写真'],
  posted: ['공식 게시일 · KST','Official post date · KST','公式投稿日・韓国時間'],
  postedRange: ['공식 공개 기간 · KST','Official release window · KST','公式公開期間・韓国時間'],
  openPost: ['X 게시물로 사진 보기','Show X post here','Xの投稿をここで表示'],
  closePost: ['공식 사진 닫기','Close official photo','公式写真を閉じる'],
  sourcePost: ['공식 게시물 열기','Open the official post','公式投稿を開く'],
  allPosts: ['공식 개인 포토 시리즈','Official individual photo series','公式個人フォトシリーズ'],
  unavailable: ['개인 게시물 주소를 확인 중이에요','Individual post link is unconfirmed','個人投稿のリンクは未確認'],
  loading: ['공식 게시물 불러오는 중','Loading the official post','公式投稿を読み込み中'],
  failed: ['여기서 안 열리면 공식 게시물에서 봐요','Couldn’t load here · Open the official post','読み込めませんでした・公式投稿で見る'],
  officialGuide: ['2026년 10월에 공개된 ANDLESS 개인 포토 모아 보기','Individual concept photos for all 24 members, released in October 2026','2026年10月に公開された24人の個人コンセプトフォト'],
  archiveGuide: ['2024년 5월 8일 ASSEMBLE24 쇼케이스의 초상 24점','24 portraits from the ASSEMBLE24 showcase on 8 May 2024','2024年5月8日のASSEMBLE24ショーケースの肖像24点'],
}
export const portraitWords = language => {
  const locale=languages.indexOf(language)
  return Object.fromEntries(Object.entries(copy).map(([key,values])=>[key,values[locale] || values[1]]))
}

export function portraitFor(id,archive=false) {
  return (archive?archivePortraits:portraits)[id]
}

export function pictureMarkup(photo,{getFile,alt,sizes,priority=false}) {
  if (!photo) return ''
  const srcset=kind=>photo.variants.map(file=>escape(getFile(file[kind]))+' '+file.width+'w').join(', ')
  return `<picture data-portrait-series="${escape(photo.series || 'assemble24')}">
    <source type="image/avif" srcset="${srcset('avif')}" sizes="${escape(sizes)}">
    <img src="${escape(getFile(photo.variants[0].webp))}" srcset="${srcset('webp')}" sizes="${escape(sizes)}"
      width="${photo.width}" height="${photo.height}" ${priority?'fetchpriority="high"':'loading="lazy"'} decoding="async"
      alt="${escape(alt)}"></picture>`
}

export function portraitPicture(id,ctx,sizes='(max-width: 700px) 55vw, 340px',priority=false,archive=false) {
  const room=byId[id]
  const photo=portraitFor(id,archive)
  if (!room || !photo) return ''
  const alt=ctx.copy.photoAlt.replace('{name}',room.name[ctx.language]).replace('{event}',photo.event)
  return pictureMarkup(photo,{...ctx,alt,sizes,priority})
}

export function creditsFor(photo,id='') {
  if (!photo) return ''
  const name=id?byId[id].code+' · '+photo.author:photo.author
  const external=(url,label)=>`<a class="text-link" href="${escape(url)}" target="_blank" rel="noopener noreferrer">${escape(label)}</a>`
  return external(photo.source,name)+' · '+external(photo.licenseUrl,photo.license)
}

export function portraitLink(ctx,id='',archive=false,style='text-link',label='') {
  const words=portraitWords(ctx.language)
  const route='portraits'+(archive?'/assemble24':'')+(Object.hasOwn(byId,id)?'/'+id:'')
  return ctx.anchor(route,escape(label || (archive?words.archive:words.official)),style)
}

export function archivePreview(ctx,ids) {
  const words=portraitWords(ctx.language)
  const choices=[...new Set(ids)].filter(id=>Object.hasOwn(byId,id))
  if(!choices.length)return ''
  const pictures=choices.map(id=>`<figure>
    ${ctx.anchor('portraits/assemble24/'+id,portraitPicture(id,ctx,'(max-width:700px) 38vw, 142px',false,true),'archive-print-link')}
    <figcaption>${escape(byId[id].code+' · '+byId[id].name[ctx.language])}<br>${creditsFor(portraitFor(id,true),id)}</figcaption>
    </figure>`).join('')
  return `<details class="portrait-archive-preview"><summary>${escape(words.archive)}</summary>
    <div class="portrait-archive-samples">${pictures}</div>${portraitLink(ctx,choices[0],true,'text-link')}</details>`
}
