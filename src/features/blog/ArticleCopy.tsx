import {useState} from 'react'
import {getLocale} from '../../i18n/locale'
type Translator={translate:(s:string)=>Promise<string>;destroy:()=>void}
type Engine={create:(p:{sourceLanguage:string;targetLanguage:string})=>Promise<Translator>}
export default function ArticleCopy({source,original}:{source:string;original:string}){
 const locale=getLocale()
 const [text,set]=useState(''),[busy,wait]=useState(false),[failed,fail]=useState(false)
 const engine=(globalThis as typeof globalThis&{Translator?:Engine}).Translator
 const ja=locale==='ja'
 async function translate(){
  if(!engine||busy)return
  wait(true);fail(false)
  let instance:Translator|undefined
  try{
   instance=await engine.create({sourceLanguage:'ko',targetLanguage:locale})
   const lines=[]
   for(const line of source.split('\n')){
    const parts=[]
    for(const chunk of line.match(/.{1,600}/gu)??[])parts.push(chunk.trim()?await instance.translate(chunk):chunk)
    lines.push(parts.join(' '))
   }
   set(lines.join('\n'))
  }catch{fail(true)}finally{instance?.destroy();wait(false)}
 }
 const external='https://translate.google.com/translate?sl=ko&tl='+locale+'&u='+encodeURIComponent(original)
 return <div style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere',lineHeight:1.7,marginBlock:12}}>
 {locale!=='ko'&&<div className="blog-links">
 {source&&engine&&!text&&<button className="button outline" disabled={busy} onClick={translate}>{busy?'…':ja?'端末で翻訳':'Translate on device'}</button>}
 <a className="text-link" rel="noreferrer" target="_blank" href={external}>{ja?'公式記事を Google 翻訳で開く':'Open full article in Google Translate'} ↗</a>
 </div>}
 {failed&&<small>{ja?'端末で翻訳できません':'On-device translation unavailable'}</small>}
 {text&&<p lang={locale}>{text}</p>}
 {source&&(locale==='ko'?<p lang="ko">{source}</p>:<details><summary>{ja?'韓国語の本文':'Korean text'}</summary><p lang="ko">{source}</p></details>)}
 </div>
}
