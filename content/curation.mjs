export const baseline = '2026-12-06'
export const officialProfile = 'https://www.triples-official.jp/profile/'
export const colorSource = 'https://kprofiles.com/triples-members-profile-and-facts/'
export const channel = 'UCJnL-TBcsYrF2SLs7tmiC8Q'
export const ytRss = `https://www.youtube.com/feeds/videos.xml?channel_id=${channel}`
export const objektApi = 'https://objekt.top/api/v1/collections?artist=triples'
export const dreamSource = 'https://x.com/triplescosmos/status/2128504541385515336'
export const dreamCorroboration = 'https://world.kbs.co.kr/service/contents_view.htm?board_seq=473236&lang=e&menu_cate=enternews'
export const sonyPart3 = 'https://www.sonymusic.co.jp/artist/tripleS/info/588155'
export const sonyJapanStage = 'https://www.sonymusic.co.jp/artist/tripleS/info/589025'
export const coverSource = 'https://www.triples-official.jp/'
export const mainReleaseSource = 'https://linktr.ee/triplescosmos_official'
export const initialPhotoNotices = [
  { id: 588157, date: '2026-11-01', era: 'See You', dimension: 'zenith' },
  { id: 587252, date: '2026-10-01', era: 'Welcome to Heaven', dimension: 'neptune' },
  { id: 586362, date: '2026-09-01', era: 'DNA', dimension: 'sun' },
  { id: 589009, date: '2026-11-30', era: 'ANDLESS 북미', dimension: 'assemble26', type: 'tour-photo' },
  { id: 589025, date: '2026-12-01', era: 'LOVE&POP 일본 공연', dimension: 'assemble26', type: 'poster' },
]

const seoul = 'https://www.ticketlink.co.kr/help/notice/65655'
const northAmerica = 'https://hellolive.tv/detail/1490'
const tourRows = [
  ['2026-10-10','서울 DAY 1',seoul,'장충체육관'], ['2026-10-11','서울 DAY 2',seoul,'장충체육관'],
  ['2026-10-18','타이베이','https://www.youtube.com/watch?v=JfHG8z4-if8','Taipei International Convention Center'],
  ['2026-10-24','마카오','https://www.youtube.com/watch?v=JfHG8z4-if8','Broadway Theatre'],
  ['2026-10-31','도쿄','https://www.sonymusic.co.jp/artist/tripleS/info/585588','일본'],
  ['2026-11-11','토론토',northAmerica,'캐나다'], ['2026-11-15','뉴욕',northAmerica,'미국'],
  ['2026-11-18','시카고',northAmerica,'미국'], ['2026-11-21','포트워스',northAmerica,'미국'],
  ['2026-11-24','로스앤젤레스',northAmerica,'미국'], ['2026-11-26','밴쿠버',northAmerica,'캐나다'],
]
export const editorialEvents = [
  ...tourRows.map(([date,city,source,detail],index) => ({ id:`andless-tour-${index+1}`, date, title:`ANDLESS 월드투어 · ${city}`, detail, source, type:'tour', dimension:'assemble26', status:'announced', featured:index===0||index===9 })),
  {id:'aura-lineup', date:'2026-08-23', title:'Aura 라인업 확정', detail:'두 번째 발라드 디멘션 · 윤서연, 주빈, 박시온, 서아', source:'https://sports.khan.co.kr/article/202608242059003', type:'milestone', dimension:'aura', status:'confirmed', featured:true},
  {id:'aura-seoul-stage', date:'2026-10-10', title:'Aura · Dream Drip 첫 무대', detail:'ANDLESS 서울에서 먼저 선보인 곡', source:dreamCorroboration, type:'tour', dimension:'aura', status:'confirmed'},
  {id:'divine02', date:'2026-11-26', title:'Divine02 시즌 시작', detail:'Cream02에서 Divine02로', source:'https://www.sina.cn/news/detail/5370881107038386.html', type:'objekt', status:'confirmed', featured:true},
  {id:'aura-dream-release', date:'2026-12-11', time:'18:00', title:'Aura · Dream Drip', detail:'두 번째 발라드 디멘션의 첫 디지털 싱글', source:dreamSource, type:'release', dimension:'aura', status:'confirmed', countdown:true, featured:true},
  {id:'andless-north-america-report',date:'2026-11-30',title:'ANDLESS 북미 투어를 마치며',detail:'Sony Music Japan이 공개한 투어 기록',source:'https://www.sonymusic.co.jp/artist/tripleS/info/589009',type:'notice',dimension:'assemble26',status:'confirmed',featured:true},
  {id:'love-pop-japan-poster',date:'2026-12-01',title:'LOVE&POP 일본 공연 공식 포스터 공개',source:sonyJapanStage,type:'photo',dimension:'assemble26',status:'confirmed',featured:true},
  {id:'kbs-festival', date:'2026-12-18', time:'19:00', title:'2026 KBS 가요대축제 글로벌 페스티벌', detail:'KBS 2TV · 서울 KBS아레나', source:'https://program.kbs.co.kr/2tv/enter/globalfestival2026/pc/index.html', type:'broadcast', status:'announced'},
  {id:'love-pop-pt3-release', date:'2027-01-27', title:'LOVE&POP pt.3', detail:'일본 첫 정규 앨범', source:sonyPart3, type:'release', dimension:'assemble26', status:'announced', countdown:true, featured:true},
  {id:'love-pop-japan-stage', date:'2027-02-11', title:'LOVE&POP COMPLETE STAGE in JAPAN', detail:'24인 일본 단독 공연 · 파시피코 요코하마', source:sonyJapanStage, type:'tour', dimension:'assemble26', status:'announced'},
]

const gravitySource = 'https://triplesfans.com/gravity'
export const gravity = [
  ['first-grand','2022-09','grand','첫 Grand Gravity','S01–S08 디멘션 배정',['Acid Angel from Asia','+(KR)ystal Eyes'],'AAA와 +(KR)ystal Eyes 라인업 확정','https://kprofiles.com/triples-atom-01-season-information-facts/'],
  ['rising','2022-12','event','ASSEMBLE 타이틀곡','S01–S10 첫 앨범 타이틀곡 선정',[],'Rising',gravitySource],
  ['two-wavs','2023-04','grand','Two Big WAVes','두 디멘션 팀 편성 및 활동 순서',['LOVElution','EVOLution'],'LOVElution 선공개, EVOLution 후속 활동',gravitySource],
  ['aria-name','2023-11','event','발라드 디멘션 이름','첫 발라드 디멘션 이름 투표',['Aria','Snow Angel','Sound of S'],'Aria',gravitySource],
  ['gnd','2024-02','grand','ASSEMBLE24 타이틀곡','24인 완전체 타이틀곡 투표',['Girls Never Die','Midnight Flower'],'Girls Never Die',gravitySource],
  ['visionary-vision','2024-06','grand','Visionary Vision','댄스 디멘션 멤버 선정',[],'Visionary Vision 12인 구성','https://www.melon.com/album/detail.htm?albumId=11621908'],
  ['hatchi','2024-08','grand','Japan Dimension','일본 디멘션 멤버 선발',[],'마유·시온 사전 선발, 나머지 6인 투표로 확정',gravitySource],
  ['perform-24','2024','event','ASSEMBLE24 퍼포먼스 영상','수록곡 퍼포먼스 영상의 곡 선정',['24','Midnight Flower','White Soul Sneakers'],'24',gravitySource],
  ['alive','2025-01','grand','ASSEMBLE25 타이틀곡','24인 정규 2집 타이틀곡 선정',[],'깨어 (Are You Alive)',gravitySource],
  ['touch','2025-05','event','+(KR)ystal Eyes 2주년','Touch 퍼포먼스 영상 참여',[ '서다현','마유','박시온' ],'원본 결과 기록에서 확인',gravitySource],
  ['msnz','2025-09','grand','msnz 4 Columns','네 디멘션 멤버 구성',['moon','sun','neptune','zenith'],'각 6인 라인업 확정','https://www.etnews.com/20250910000179'],
  ['tour-unit','2026-07','event','ANDLESS 유닛 무대','유닛 무대 곡 투표',['Girls’ Capitalism','Door','Generation'],'Girls’ Capitalism',gravitySource],
  ['aura','2026-08','grand','두 번째 발라드 디멘션','주빈 사전 선발 후 나머지 멤버 투표',['윤서연','마유','박시온','서아','이지우'],'윤서연 · 주빈 · 박시온 · 서아','https://sports.khan.co.kr/article/202608242059003'],
  ['andless-style','2026-09','event','ANDLESS 오프닝 의상','서울 오프닝 의상 콘셉트',['Battle Royale'],'Battle Royale','https://www.youtube.com/watch?v=y4Tq5gU44zc'],
  ['winter-unit','2026-09','event','겨울 커버 디멘션','겨울 커버 유닛 선택',[],'Team Blue C · sun + neptune',gravitySource],
  ['winter-song','2026-09','event','겨울 커버 곡','Team Blue C의 커버곡 선택',[],'Merry & Happy',gravitySource],
].map(([id,date,type,title,topic,candidates,result,source])=>({id,date,type,title,topic,candidates,result,source}))

export const featuredArchives = {
  S12: { slug:'yeonji', label:'YEONJI ARCHIVE' },
  S19: { slug:'hayeon', label:'HAYEON ARCHIVE' },
  S20: { slug:'shion', label:'SHION ARCHIVE' },
  S21: { slug:'chaewon', label:'CHAEWON ARCHIVE' },
}

export const featuredVideos = [
  // Publication times from the official channel feed, retained if the short RSS window rolls over.
  {id:'qyDSwAdCwDY',date:'2026-12-31',published:'2026-12-31T09:00:01.000Z',title:'OOTD 찍으려는데 내가 너무 내향인일 때',kind:'official'},
  {id:'0TKB15o_LDs',date:'2026-12-31',published:'2026-12-31T08:00:35.000Z',title:'새해에도 바라는 건 WAV 말고 없어요',kind:'official'},
  { id:'y4Tq5gU44zc', date:'2026-09-24', title:'ANDLESS 서울 오프닝 의상 콘셉트 투표', dimension:'assemble26', era:'ANDLESS', kind:'official' },
  { id:'swRnA365whY', date:'2026-10-23', title:'Andless · Official Performance Stage @ ANDLESS in Seoul', dimension:'assemble26', era:'ANDLESS', kind:'stage' },
  { id:'hR_p621QYcw', date:'2026-10-20', title:'Andless · Official Dance Ver', dimension:'assemble26', era:'Andless', kind:'stage' },
]
