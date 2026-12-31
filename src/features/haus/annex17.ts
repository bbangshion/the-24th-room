import {L} from '../os/common'
import type {Room,Spot} from './plan'
export const annex={vinyl:'음악 감상실',atelier:'사진 작업실',roof:'옥상',storage:'수장고',private:'개인 상영관'} as const
export type Annex=keyof typeof annex
export function isAnnex(room:string):room is Annex{return Object.hasOwn(annex,room)}
export const annexName=(room:Annex)=>L(annex[room],({vinyl:'Listening room',atelier:'Photo studio',roof:'Rooftop',storage:'Collections',private:'Private cinema'})[room],({vinyl:'音楽室',atelier:'写真室',roof:'屋上',storage:'収蔵庫',private:'上映室'})[room])
export function destinations(room:Room|Annex):Spot[]{
 if(!isAnnex(room))return []
 const title={
  vinyl:L('레코드와 트랙','Records and tracks','レコードと曲'),
  atelier:L('사진 선별','Choose photos','写真を選ぶ'),
  storage:L('내 소장품','My collection','コレクション'),
  roof:L('서울 하늘','Seoul sky','ソウルの空'),
  private:L('내 상영 목록','My screenings','上映リスト')
 }
 const list:Spot[]=[{id:'curate17',title:title[room],x:0,z:-1.98}]
 if(room==='atelier')list.push({id:'poster17',title:L('포스터 편집','Edit poster','ポスター編集'),x:-1.95,z:-.04})
 if(room==='storage')list.push({id:'tickets',title:L('티켓 벽','Ticket wall','チケット'),x:2.17,z:.3})
 list.push({id:'lobby',title:L('로비로','Lobby','ロビー'),x:0,z:2.23})
 return list
}
