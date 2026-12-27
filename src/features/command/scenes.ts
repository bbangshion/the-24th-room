import type { Member, MemberId } from '../../data/model'
import { searchText } from '../../data/search'
import looks from './looks.json'

const sceneNames:Record<string,string>={
  pinkHair:'pink hair|pink-haired|핑크 머리|핑크머리|분홍 머리|분홍머리|ピンク髪|ピンクの髪',blackHair:'black hair|검은 머리|흑발|黒髪',
  black:'black|블랙|검은색|검정색|검정|검은|黒い|黒',white:'white|화이트|흰색|하얀|흰|白い|白',
  pink:'pink|핑크|분홍색|분홍|ピンク',blue:'blue|블루|파란색|파란|青い|青',red:'red|레드|빨간색|빨간|赤い|赤',
  cap:'cap|hat|beanie|모자|비니|帽子',plaid:'checkered|plaid|체크무늬|체크|チェック',tie:'necktie|tie|넥타이|ネクタイ',
  jacket:'jacket|자켓|재킷|ジャケット',denim:'denim|jeans|데님|청바지|デニム',striped:'striped|stripes|줄무늬|ストライプ',
  skirt:'skirt|치마|스커트|スカート',dress:'dress|원피스|드레스|ワンピース',sport:'sporty|sportswear|스포티|スポーティー',
  uniform:'school uniform|uniform|교복|制服',concept:'concept photos|concept photo|concept|콘셉트 포토|컨셉 포토|콘셉트|컨셉|コンセプト',
  behind:'behind the scenes|behind|backstage|비하인드|무대 뒤|舞台裏|ビハインド',
  polaroid:'polaroid|폴라로이드|폴라|ポラロイド',fanFocus:'팬 촬영 직캠|팬직캠|팬직켐|팬 직캠|팬 직켐|팬 촬영|fan filmed|fan shot|ファン撮影',fancam:'fan cam|fancams|fancam|직캠|직켐|직켐|チッケム|ファンカム',
  broadcast:'music show|broadcast|음악방송|음방|音楽番組',photo:'photos|photo|사진|写真',video:'videos|video|영상|動画',
  profile:'profile|프로필|プロフィール',signal:'signal|시그널|シグナル'
}
const labels:Record<string,string>={
  'assemble24':'assemble24|assemble 24|어셈블24|어셈블 24|アセンブル24',
  'assemble25':'assemble25|assemble 25|어셈블25|어셈블 25|アセンブル25',
  'assemble26':'assemble26|assemble 26|어셈블26|어셈블 26|アセンブル26',
  'visionary vision':'visionary vision|비저너리 비전|vv|ビジョナリービジョン',
  'lovelution':'lovelution|러블루션|ラブルーション',evolution:'evolution|에볼루션|エボリューション',
  'zenith':'zenith|제니스|ゼニス','moon':'moon|문|ムーン','sun':'sun|썬|선|サン',
  'neptune':'neptune|넵튠|ネプチューン','msnz':'msnz|엠에스엔지','aura':'aura|아우라|オーラ',
  'aaa':'aaa|acid angel from asia|애시드 엔젤 프롬 아시아','kre':'kre|크리스탈 아이즈|kr ystal eyes|クリスタルアイズ',
  'acid eyes':'acid eyes|애시드 아이즈|アシッドアイズ','hatchi':'hatchi|핫찌|핫치|ハッチ','nxt':'nxt|넥스트|ネクスト',
  'glow':'glow|글로우|グロウ','alphie':'alphie|알피|アルフィー','aria':'aria|아리아|アリア',
  'andless':'andless|앤들리스|アンドレス','baby flower':'baby flower|베이비 플라워|ベイビーフラワー',
  'dream drip':'dream drip|드림 드립|ドリームドリップ','girls never die':'girls never die|걸스 네버 다이|걸네다|gnd',
  'music core':'music core|음악중심|음중|音楽中心','m countdown':'m countdown|mcountdown|엠카운트다운|엠카',
  'music bank':'music bank|뮤직뱅크|뮤뱅|ミュージックバンク','inkigayo':'inkigayo|인기가요|인가|人気歌謡',
}
const outfitMap:Record<string,string[]>=looks
export const outfit=(id:string)=>outfitMap[id]??[]
const rules=(values:Record<string,string>)=>Object.entries(values).map(([id,pattern])=>
  [id,new RegExp('(?<![a-z0-9가-힣])(?:'+pattern+')'+(['moon','sun','inkigayo'].includes(id)?'(?![a-z0-9가-힣])':'(?![a-z0-9])'),'gu')] as const)
const sceneRules=rules(sceneNames),labelRules=rules(labels)
const timeRE=/(20\d\d)\s*(?:[-./年년])\s*(\d{1,2})\s*(?:[-./月월])\s*(\d{1,2})(?!\d)\s*[일日]?/
export function facets(input:string,people:Member[]){
  let text=input.normalize('NFKC').toLowerCase().slice(0,160)
  let date:number|undefined,days=0,invalid=false
  const near=/(?:near|around|within|근처|전후|무렵|쯤|頃|前後|付近|±)/iu
  const span=text.match(/(?:±|전후|반경|within|plus minus|前後)\s*(\d{1,2})\s*(?:days?|일|日)?/iu)
  const match=text.match(timeRE)
  if(match){
    const iso=match[1]+'-'+match[2].padStart(2,'0')+'-'+match[3].padStart(2,'0')
    date=Date.parse(iso)
    invalid=!Number.isFinite(date)||new Date(date).toISOString().slice(0,10)!==iso
    days=span?Math.min(31,Number(span[1])):near.test(text)?3:0
    text=text.replace(timeRE,' ').replace(span?.[0]??'',' ').replace(near,' ')
  }
  text=searchText(text)
  const twoTags=/(?:^|\s)(?:두\s*명만(?:\s*태그)?|2\s*명만(?:\s*태그)?|둘만\s*태그|(?:two|2)\s+tags?\s+only|only\s+(?:two|2)\s+tags?|2人(?:だけ|のみ)(?:の)?(?:タグ)?|2人タグのみ)(?=\s|$)/u
  const onlyPair=twoTags.test(text)
  if(onlyPair)text=text.replace(twoTags,' ')
  const ids=new Set<MemberId>()
  text=text.replace(/(?<![a-z0-9])s\s*0?(\d{1,2})(?![0-9a-z])/g,(_,n:string)=>{
    const id=people[Number(n)-1]?.id
    if(id)ids.add(id);else invalid=true
    return ' '
  })
  // A short name such as リン must not consume the end of ソルリン.
  text=text.replace(/(?<=[ァ-ヿー])と(?=[ァ-ヿー])/gu,' ')
  for(const m of people){
    const aliases=[m.fullName,m.fullNameEn,m.ko,m.en,m.ja,m.ja.split('・').at(-1)??'',m.ko.length===3?m.ko.slice(-2):'']
    for(const alias of aliases.map(searchText).filter(Boolean).sort((a,b)=>b.length-a.length)){
      const exp=new RegExp('(?<![a-z0-9가-힣ァ-ヿー])'+alias+'(?:이의|이가|의|이|가|은|는|와|과|の|を|が)?(?=$|[\\sのをがと])','u')
      if(exp.test(text)){ids.add(m.id);text=text.replace(exp,' ');break}
    }
  }
  const tags:string[]=[],terms:string[]=[]
  // Keep song titles intact even when a word also names an outfit.
  text=text.replace(/black soul dress|white soul sneakers|pink power|dream dress/g,term=>{terms.push(term);return ' '})
  for(const [key,rx] of labelRules)text=text.replace(rx,()=>{terms.push(key);return ' '})
  for(const [key,rx] of sceneRules)text=text.replace(rx,()=>{tags.push(key);return ' '})
  text=text.replace(/(?:^|\s)(?:때|때의|당시|즈음|근방|나온|나왔던|입었던|멤버|에서|에|좀|해줘|목록|頃|ごろ)(?=\s|$)/gu,' ')
  text=text.replace(/\b(?:wearing|outfits?|look|era|during|featuring|concepts?|from|with|on|and|at|tag|tags)\b|착장|의상|입은|입고|활동기|시절|옷|방송일|衣装|時代|着用|の|を|と/gu,' ')
  return {ids:[...ids],tags,terms,date,days,invalid,onlyPair,text:searchText(text)}
}
export function sceneKey(text:string) {
  return ' '+searchText(text)
    .replace(/acid angel from asia/g,'aaa').replace(/kr ystal eyes/g,'kre')
    .replace(/mcountdown/g,'m countdown')
    .replace(/엠카운트다운/g,'m countdown').replace(/뮤직뱅크/g,'music bank')
    .replace(/인기가요/g,'inkigayo').replace(/음악중심/g,'music core')
    .replace(/assemble (2[456])/g,'assemble$1')+' '
}

