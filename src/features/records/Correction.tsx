import {useState} from 'react'
import type {Video,Photo} from '../../data/model'
import {L} from '../os/common'
import {watchAt} from '../../data/catalog'
import './roll.css'

export function download(body:string,name:string,type='application/json'){
 const url=URL.createObjectURL(new Blob([body],{type:type+';charset=utf-8'}))
 const a=document.createElement('a')
 a.href=url
 a.download=name
 a.click()
 setTimeout(()=>URL.revokeObjectURL(url),5000)
}
export default function Correction({row}:{row:Video|Photo}){
 const [note,set]=useState(''),[source,cite]=useState(''),[done,finish]=useState(false)
 const [field,select]=useState('members')
 const original=row.kind==='photo'?row.source:watchAt(row.id)
 return <details className="rollCorrection">
 <summary>{L('기록 수정 제안','Suggest a correction','修正案を作成')}</summary>
 <form onChange={()=>finish(false)} onSubmit={e=>{
   e.preventDefault()
   if(!note.trim())return
   download(JSON.stringify({schema:1,id:row.id,kind:row.kind,title:row.title,original,field,proposal:note.trim(),evidence:source.trim()},null,2),'WAV-'+row.id+'.json')
   finish(true)
 }}>
  <select aria-label={L('수정 항목','Field','項目')} value={field} onChange={e=>select(e.target.value)}>
    <option value="members">{L('멤버 태그','Member tags','メンバータグ')}</option>
    <option value="date">{L('날짜','Date','日付')}</option>
    <option value="title">{L('제목','Title','タイトル')}</option>
    <option value="link">{L('열리지 않는 링크','Broken link','リンク切れ')}</option>
    <option value="duplicate">{L('중복 자료','Duplicate','重複')}</option>
  </select>
  <label>{L('어느 부분을 고치면 좋을까요?','What should change?','修正内容')}<textarea required maxLength={800} value={note} onChange={e=>set(e.target.value)}/></label>
  <label>{L('확인할 수 있는 링크 (선택)','Reference link (optional)','参照リンク（任意）')}<input type="url" pattern="https?://.+" maxLength={800} value={source} onChange={e=>cite(e.target.value)}/></label>
  <small>{L('기록 번호와 제안 내용을 파일로 저장해요. 운영자에게 자동 전송되지 않아요.','Saved as a file with the record ID. Nothing is sent automatically.','記録IDと修正案をファイルに保存します。自動送信はされません。')}</small>
  <button className="button" type="submit" disabled={!note.trim()}>{L('제안서 저장','Save suggestion','修正案を保存')} (.json)</button>
  {done&&<span role="status">{L('다운로드를 요청했어요.','Download requested.','ダウンロードを開始しました。')}</span>}
 </form>
 </details>
}
