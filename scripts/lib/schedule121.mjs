import {calendar191} from '../../src/features/archive/tokyo191.ts'
const taipei='https://kham.com.tw/Application/UTK02/UTK0201_.aspx?PRODUCT_ID=P1J91CNA'
const aura=['S01','S18','S20','S23']
const additions=[
 ['taipei-2027-sale','2026-12-21','15:00','2027 KOREA HOT TAIPEI · 일반 예매 시작','notice',taipei,'타이베이 현지 14:00 · KHAM',[],/hot.*taipei|타이베이.*예매/i],
 ['ena-27-record','2026-12-23',null,'ENA 케이팝업 차트쇼 27회 · 사전녹화','broadcast','https://x.com/triplescosmos/status/2135637792504102950','tripleS Aura · 일산 빛마루센터',aura,/케이팝업|k.pop up chart/i],
 ['yokohama-sale','2026-12-25','18:00','LOVE&POP COMPLETE STAGE in JAPAN · 일반 예매 시작','notice','https://www.qoo10.jp/gmkt.inc/Special/Special.aspx?sid=369901','요코하마 공연 · 선착순, 매진 시 종료',[],/complete stage.*(예매|販売|sale)/i],
 ['ena-27-aura','2026-12-29','17:40','tripleS Aura 케이팝업 차트쇼 27회','broadcast','https://www.youtube.com/watch?v=HKhcdGHbskE','윤서연, 주빈, 박시온, 서아',aura,/케이팝업|k.pop up chart/i],
 ['mbc-gayo-2026','2026-12-31','20:50','2026 MBC 가요대제전 : 샤라웃','broadcast','https://program.imbc.com/Enews/Detail/2026gayo?idx=528027','MBC · Andless + Baby Flower',[],/가요대제전|mbc gayo/i],
 ['taipei-2027','2027-01-31','19:00','2027 KOREA HOT TAIPEI','tour',taipei,'대만대학교 종합체육관 · 타이베이 현지 18:00 · 윤서연, 정혜린, 김유연, 곽연지, 니엔, 마유, 박시온, 설린',['S01','S02','S05','S12','S13','S16','S20','S22'],/korea hot|타이베이|taipei/i],
 ['love-pop-japan-stage','2027-02-11','16:00','tripleS 〈LOVE&POP〉 COMPLETE STAGE in JAPAN ～交差～','tour','https://www.sonymusic.co.jp/artist/tripleS/info/589025','파시피코 요코하마 국립대홀 · 15:00 입장, 16:00 공연',Array.from({length:24},(_,i)=>'S'+String(i+1).padStart(2,'0')),/complete stage|일본 오리지널 공연/i]
]
export function schedule121(input){
 let rows=input.map(x=>({...x}))
 for(const [id,date,time,title,type,source,detail,members,match] of additions){
  const same=x=>x.id===id||x.date===date&&match.test(x.title)
  const found=rows.filter(same)
  const override=found.find(x=>['cancelled','postponed'].includes(x.status)||x.id===id&&x.date!==date)
  const base=found.find(x=>x.id===id)||found[0]
  rows=rows.filter(x=>!same(x))
  rows.push(override||{...base,id,date,title,type,source,detail,members,status:base?.status||(date<'2026-12-26'?'confirmed':'announced'),...(members===aura?{dimension:'aura'}:{}),...(time?{time,localDate:false}:{})})
 }
 for (const event of rows) {
  if(['cancelled','postponed'].includes(event.status))continue
  if(event.id==='wa-2026-12-06-25'&&event.date==='2026-12-06'){
   event.status='confirmed'
   event.detail='가오슝 내셔널 스타디움 · AAA 넥스트 제너레이션 수상 · LALALA 메들리 + Baby Flower'
  }
  if(event.id==='kbs-festival'&&event.date==='2026-12-18'){
   event.status='confirmed'
   event.detail='KBS 2TV · 서울 KBS아레나 · 초월 (Chowall) + Baby Flower'
  }
  if(event.id==='mbc-gayo-2026'&&event.date==='2026-12-31')event.status='confirmed'
  if (event.id==='ena-27-aura' && event.date==='2026-12-29' && event.status==='announced') event.status='confirmed'
 }
 return calendar191(rows).sort((a,b)=>b.date.localeCompare(a.date)||(a.time||'99').localeCompare(b.time||'99'))
}
