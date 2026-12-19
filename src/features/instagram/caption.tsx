import {getLocale, sourceCopy, t, uiCopy} from '../../i18n/locale'
import {recordText} from '../../i18n/records'
import type {InstagramPost} from '../../data/instagramSchema.mjs'

const hangul=/[\u1100-\u11FF가-힣]/
function translatedLine(line:string){
  const raw=line.trim()
  if(!hangul.test(raw))return uiCopy(raw)
  const body=raw.replace(/(^|\s)#[^\s]+/gu,'$1').trim()
  const tags=new Set<string>()
  for(const [,tag] of raw.matchAll(/(?:^|\s)#([^\s]+)/gu)){
    const label=tag==='트리플에스'?'tripleS':recordText(tag)
    if(label&&!hangul.test(label))tags.add('#'+label.replace(/\s/g,''))
  }
  const text=sourceCopy(body)??sourceCopy(uiCopy(body))??recordText(body)
  return [text,...tags].filter(Boolean).join(' ')||uiCopy(raw)
}
export function displayText(post:InstagramPost){
  return post.caption.split('\n').map(getLocale()==='ko'?uiCopy:translatedLine).join('\n').trim()
}

export function OriginalCaption({post}:{post:InstagramPost}){
  if(getLocale()==='ko'||!hangul.test(post.caption))return null
  const machine=post.caption.split('\n').some(s=>sourceCopy(s.replace(/(^|\s)#[^\s]+/gu,'$1').trim()))
  return <details className="source-text">
    <summary>{machine&&t('자동 번역')+' · '}{t('원문')}</summary><p lang="ko">{post.caption}</p>
  </details>
}
