import {registerCopy} from '../../i18n/locale'
import {tokyo191} from './tokyo191'

const copy:Record<string,string[]>={
 '2026 AAA — DAY 2 출연':['2026 AAA — Day 2','2026 AAA 2日目出演'],
 '가오슝 내셔널 스타디움 · AAA 넥스트 제너레이션 수상 · LALALA 메들리 + Baby Flower':['Kaohsiung National Stadium · AAA Next Generation award · LALALA medley + Baby Flower','高雄ナショナルスタジアム · AAAネクストジェネレーション受賞 · LALALAメドレー + Baby Flower'],
 '2026 KBS 가요대축제 글로벌 페스티벌':['2026 KBS Song Festival Global Festival','2026 KBS歌謡大祭典 グローバルフェスティバル'],
 'KBS 2TV · 서울 KBS아레나 · 초월 (Chowall) + Baby Flower':['KBS 2TV · KBS Arena, Seoul · Chowall + Baby Flower','KBS 2TV · ソウル KBSアリーナ · Chowall + Baby Flower'],
 '파시피코 요코하마 국립대홀 · 15:00 입장, 16:00 공연':['Pacifico Yokohama National Convention Hall · Doors 15:00, show 16:00','パシフィコ横浜 国立大ホール · 15:00開場、16:00開演'],
}
const en=tokyo191('en'),ja=tokyo191('ja')
tokyo191().forEach((r,i)=>{
 copy[r.title]=[en[i].title,ja[i].title]
 if(r.detail)copy[r.detail]=[en[i].detail!,ja[i].detail!]
})
registerCopy(copy)
