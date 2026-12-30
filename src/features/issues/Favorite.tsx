import { symbolFor } from './model'
export { symbolFor } from './model'
import type { CSSProperties } from 'react'
import type { MemberId } from '../../data/model'
import { L } from '../os/common'

// Colour keys use the tripleS
// member strip on https://namu.moe/w/byteS(tripleS). Each comment is the
// corresponding NamuWiki profile slug on https://namu.moe/w/ (취향 or 취미).
// Names are localised on render so switching language does not require a reload.
type Profile = {
  color: string
  title: string
  favorite: [ko: string, en: string, ja: string]
  caption: [ko: string, en: string, ja: string]
}
const profiles: Record<MemberId, Profile> = {
  S01: { // 윤서연
    color: '#22AEFF', title: 'Blue Hour', favorite: ['아이스크림', 'Ice cream', 'アイスクリーム'],
    caption: [
      '검은 머리칼 사이로 빛나는 서연이의 눈빛',
      'SeoYeon’s gaze, framed in dark hair',
      '黒髪の間から光るソヨンのまなざし',
    ],
  },
  S02: { // 정혜린
    color: '#9200FF', title: 'Silver Loop', favorite: ['치즈', 'Cheese', 'チーズ'],
    caption: [
      '고개를 살짝 기울이면 반짝이는 은빛 링',
      'A tilt of HyeRin’s head catches the silver light',
      'ヘリンが首を傾けると光る銀のフープ',
    ],
  },
  S03: { // 이지우(tripleS)
    color: '#FFF800', title: 'One Wink', favorite: ['피자', 'Pizza', 'ピザ'],
    caption: [
      '눈이 마주친 순간, 지우의 윙크',
      'JiWoo winks just as our eyes meet',
      '目が合った瞬間にジウのウィンク',
    ],
  },
  S04: { // 김채연(tripleS)
    color: '#98F21D', title: 'Soft Waves', favorite: ['붕어빵', 'Fish-shaped pastry', 'たい焼き'],
    caption: [
      '채연이의 긴 웨이브 사이로 보이는 링 귀걸이',
      'A silver hoop peeks through ChaeYeon’s waves',
      'チェヨンのウェーブからのぞくフープピアス',
    ],
  },
  S05: { // 김유연
    color: '#DB0C74', title: 'In White', favorite: ['딸기 라테', 'Strawberry latte', 'いちごラテ'],
    caption: [
      '새하얀 옷 위로 곧게 내린 유연이의 긴 머리',
      'YooYeon’s long dark hair against white',
      '白い衣装に映えるユヨンの長い黒髪',
    ],
  },
  S06: { // 김수민(tripleS)
    color: '#FC83A4', title: 'Crosswind', favorite: ['감자튀김', 'French fries', 'フライドポテト'],
    caption: [
      '수민이의 볼을 스치는 머리카락 한 올',
      'A strand of hair brushes SooMin’s cheek',
      'スミンの頬をかすめる一筋の髪',
    ],
  },
  S07: { // 김나경
    color: '#6799A0', title: 'Auburn', favorite: ['라면', 'Ramyeon', 'ラーメン'],
    caption: [
      '나경이의 붉은 머리와 새하얀 옷깃',
      'NaKyoung’s auburn hair and crisp white collar',
      'ナギョンの赤い髪と真っ白な襟',
    ],
  },
  S08: { // 공유빈
    color: '#FFE3E2', title: 'Silver Lining', favorite: ['마카롱', 'Macaron', 'マカロン'],
    caption: [
      '유빈이의 손끝에 걸린 은빛 체인',
      'A silver chain at YuBin’s fingertips',
      'ユビンの指先にかかる銀のチェーン',
    ],
  },
  S09: { // 카에데(tripleS)
    color: '#FFC935', title: 'Double Take', favorite: ['아보카도', 'Avocado', 'アボカド'],
    caption: [
      '유리 너머로 한 번 더 만난 카에데',
      'Kaede and her reflection on the stairs',
      '階段のガラスにもう一人のカエデ',
    ],
  },
  S10: { // 서다현
    color: '#FF9AD6', title: 'Summer Tide', favorite: ['여름', 'Summer', '夏'],
    caption: [
      '하얀 벽에 기대 선 다현이와 바람 한 줄기',
      'A breeze lifts DaHyun’s hair by the white wall',
      '白い壁にもたれるダヒョンの髪にひと吹きの風',
    ],
  },
  S11: { // 코토네(tripleS)
    color: '#FFDE00', title: 'Pale Gold', favorite: ['볼링', 'Bowling', 'ボウリング'],
    caption: [
      '코토네의 옆머리에 살짝 얹힌 금빛',
      'A trace of gold in Kotone’s hair',
      'コトネの髪に差す淡い金色',
    ],
  },
  S12: { // 곽연지
    color: '#5974FF', title: 'A Fine Line', favorite: ['사진 찍기', 'Photography', '写真撮影'],
    caption: [
      '앞머리 아래로 시선이 닿던 순간',
      'A look beneath YeonJi’s fringe',
      'ヨンジの前髪の下のまなざし',
    ],
  },
  S13: { // 니엔
    color: '#FF953F', title: 'Half Light', favorite: ['브로콜리', 'Broccoli', 'ブロッコリー'],
    caption: [
      '빛과 그림자의 경계에 선 니엔',
      'Nien stands where light meets shadow',
      '光と影の境目に立つニエン',
    ],
  },
  S14: { // 박소현(tripleS)
    color: '#1222B5', title: 'In Ink', favorite: ['독서', 'Reading', '読書'],
    caption: [
      '소현이의 검은 네일과 또렷한 눈매',
      'SoHyun’s black nails and steady gaze',
      'ソヒョンの黒いネイルと凛とした目元',
    ],
  },
  S15: { // 신위
    color: '#D51313', title: 'Still Air', favorite: ['케이크', 'Cake', 'ケーキ'],
    caption: [
      '한 손에 턱을 괴고 카메라를 보는 신위',
      'Xinyu rests her chin in one hand',
      '片手で頬杖をついてこちらを見るシンウィー',
    ],
  },
  S16: { // 마유(tripleS)
    color: '#FE8E76', title: 'Silver Rings', favorite: ['밀크티', 'Milk tea', 'ミルクティー'],
    caption: [
      '마유의 손끝과 귓가에 맺힌 은빛',
      'Silver at Mayu’s fingertips and ears',
      'マユの指先と耳元に光るシルバー',
    ],
  },
  S17: { // 린(tripleS)
    color: '#AC62B7', title: 'Velvet Bob', favorite: ['연어 초밥', 'Salmon sushi', 'サーモン寿司'],
    caption: [
      '두 손에 살포시 감싸인 린의 단발',
      'Lynn frames her bob with both hands',
      '両手でそっと包むリンのボブヘア',
    ],
  },
  S18: { // 주빈
    color: '#B7F54C', title: 'Side Light', favorite: ['계란', 'Eggs', '卵'],
    caption: [
      '콘크리트 벽에 기대 선 주빈이의 옆모습',
      'JooBin leans against a concrete wall',
      'コンクリートの壁にもたれるジュビン',
    ],
  },
  S19: { // 정하연
    color: '#52D9BB', title: 'In Bloom', favorite: ['공포 영화', 'Horror films', 'ホラー映画'],
    caption: [
      '장미와 무대 사이에 남은 하연이의 금빛',
      'HaYeon in gold, from roses to the stage',
      'バラとステージを彩るハヨンのブロンド',
    ],
  },
  S20: { // 박시온
    color: '#FF428A', title: 'Red Light', favorite: ['빵', 'Bread', 'パン'],
    caption: [
      '계단에 내려앉은 햇빛과 시온이의 붉은 머리',
      'ShiOn in red on sunlit steps',
      '階段の光とシオンの赤い髪',
    ],
  },
  S21: { // 김채원(tripleS)
    color: '#C7A3E0', title: 'Sunlit Pink', favorite: ['딸기', 'Strawberry', 'いちご'],
    caption: [
      '햇살 아래 핑크빛으로 물든 채원이',
      'ChaeWon in the pink glow of sunlight',
      '日差しに染まるチェウォンのピンク',
    ],
  },
  S22: { // 설린
    color: '#7BBA8D', title: 'Mint Haze', favorite: ['민트초코', 'Mint chocolate', 'ミントチョコ'],
    caption: [
      '머리를 넘긴 설린이의 손목에 반짝이는 체인',
      'A glint of silver on Sullin’s wrist',
      '髪をかき上げるソルリンの手首に光るチェーン',
    ],
  },
  S23: { // 서아
    color: '#CFF3FF', title: 'Soft Focus', favorite: ['망고', 'Mango', 'マンゴー'],
    caption: [
      '살짝 올려다보는 서아의 반짝이는 눈',
      'SeoAh looks up, eyes catching the light',
      '少し見上げたソアの瞳に映る光',
    ],
  },
  S24: { // 지연(tripleS)
    color: '#FFAB62', title: 'Twin Tails', favorite: ['치즈케이크', 'Cheesecake', 'チーズケーキ'],
    caption: [
      '양갈래 머리 사이로 마주친 지연이의 눈빛',
      'JiYeon meets the lens in twin tails',
      'ツインテールのジヨンと目が合う瞬間',
    ],
  },
}

export const favoriteName = (id: MemberId) => L(...profiles[id].favorite)
export function copyFor(id: MemberId) {
  const { title, caption } = profiles[id]
  return [title, L(...caption)] as const
}
export const colorOf = (id: MemberId) => profiles[id].color
export const memberInk = (id: MemberId) => ({ '--we-tint': colorOf(id) }) as CSSProperties

export function Favorite({ id, decorative = false }: { id: MemberId; decorative?: boolean }) {
  return (
    <span className="weFavorite" role={decorative ? undefined : 'img'}
      aria-hidden={decorative || undefined} aria-label={decorative ? undefined : favoriteName(id)}>
      {symbolFor(id)}
    </span>
  )
}
