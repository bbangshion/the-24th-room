import type { CSSProperties } from 'react'
import type { MemberId } from '../../data/model'
import { L } from '../os/common'

// Editorial illustrations, not official member logos. Colour keys use the tripleS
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
export const memberInk = (id: MemberId) => ({ '--we-tint': profiles[id].color }) as CSSProperties

// One 96-unit drawing per member. Wash, outline and fine pen work scale
// together. No external fonts, sprite downloads or duplicated SVG IDs.
type Drawing = [outline: string, detail: string, ink?: string]
const drawings: Record<MemberId, Drawing> = {
  S01: [ // Ice cream
    'M26 49C9 50 16 35 22 33C22 4 72 0 74 33C85 41 80 52 70 49L51 87Q48 92 45 87Z',
    'M26 49Q34 52 37 45Q47 57 57 45Q67 52 70 49M30 28Q32 19 42 17M34 55L54 79M46 55L60 68M61 55L42 79M50 55L37 68',
    'M42 28l4 -3M58 28l3 3M30 37l3 1M48 39l2 -3',
  ],
  S02: [ // Cheese
    'M10 46L64 12Q82 20 86 42L86 52C73 54 74 68 86 69L86 77L10 82Z',
    'M10 46L86 42M57 27a7 4 0 1 0 .1 0M27 58a6 6 0 1 0 .1 0M57 49a9 9 0 1 0 .1 0M45 71a2 2 0 1 0 .1 0',
    'M39 36h4M68 70h.2',
  ],
  S03: [ // Pizza
    'M11 25Q48 -4 85 25Q89 34 80 36L62 66V76Q58 81 55 76L49 87Q48 89 46 87L16 36Q8 34 11 25Z',
    'M16 36Q48 10 80 36M35 35a6 6 0 1 0 .1 0M59 32a7 7 0 1 0 .1 0M48 55a6 6 0 1 0 .1 0',
    'M22 25L28 21M37 18L41 17M69 24l4 2M64 49l-2 2M45 34l3 3',
  ],
  S04: [ // Bungeoppang
    'M8 48Q18 18 44 24Q62 24 70 41Q76 32 89 33L84 48L89 63Q77 64 70 56Q58 76 34 71Q16 67 8 48Z',
    'M32 26Q48 46 32 70M45 31L63 53M41 42L57 62M41 56L48 65M56 32L42 49M63 41L43 63M63 53L55 63M73 48L82 42M73 51L81 56M9 50Q16 54 20 50',
    'M24 41h.6',
  ],
  S05: [ // Strawberry milk
    'M21 28H75L68 84Q48 90 28 84ZM26 28Q26 16 39 16Q49 0 57 17Q70 16 70 28Z',
    'M27 41Q36 36 48 41T73 41M23 34H73M60 28L70 9H83M36 58C34 49 44 50 48 53C53 49 62 50 60 58Q57 69 48 74Q39 69 36 58ZM42 47L48 53L53 47',
    'M43 59h.1M52 59h.1M48 65h.1',
  ],
  S06: [ // Fries
    'M15 39L9 21L19 17L27 38L24 14L35 12L39 37L41 8H52L53 36L61 13L72 16L63 39L77 20L87 25L77 43L70 85H25Z',
    'M15 39Q48 56 77 43M22 49Q47 61 73 51M27 38L29 44M39 37L40 46M53 36V46M63 39L61 46M39 68C36 61 43 59 48 64C53 59 61 62 57 68L48 76Z',
  ],
  S07: [ // Ramyeon
    'M8 46H88Q84 70 61 76L60 82H36L35 76Q12 70 8 46ZM15 46Q19 33 31 39Q40 28 54 42Q72 32 81 46Z',
    'M10 54H86M35 76H61M26 63Q32 69 41 69M45 43L79 10M51 44L88 17M23 28C32 23 15 20 24 13M36 27C45 20 30 19 38 10',
    'M45 60h1M52 60h1M59 60h1',
  ],
  S08: [ // Macaron
    'M12 42C7 6 87 6 84 42Q90 47 84 53C86 87 10 87 12 53Q6 48 12 42Z',
    'M12 42Q49 50 84 42M12 53Q49 61 84 53M23 32Q29 23 43 23M20 59Q47 66 76 60',
    'M21 38l1 .3M30 40h1M38 40h1M53 41h1M66 40h.7M74 39h.8',
  ],
  S09: [ // Avocado
    'M38 12C56 1 70 16 73 34C75 47 86 61 72 76C57 93 25 90 16 69C11 57 20 45 25 37Q32 17 38 12Z',
    'M43 16Q53 11 61 23Q67 35 70 50C84 85 23 93 21 61C20 51 29 42 33 32Q37 21 43 16ZM47 42a16 17 0 1 0 .2 0M37 57Q38 50 44 49',
  ],
  S10: [ // A summer horizon
    'M24 58A24 24 0 0 1 72 58Q63 66 54 58Q48 53 42 58Q33 66 24 58Z',
    'M10 58Q17 52 24 58M72 58Q79 52 86 58M12 70Q21 63 30 70T48 70T66 70T84 70M25 80Q33 74 41 80T57 80T73 80M48 10V23M27 16L33 26M10 32L21 38M69 16L63 26M86 32L75 38',
  ],
  S11: [ // Bowling
    'M43 82H19Q10 66 20 49Q28 33 23 22C17 3 44 3 39 22Q34 35 43 49M65 40a22 22 0 1 0 .2 0',
    'M25 28H37M25 36H37M21 58L19 65M54 48Q48 52 48 60',
    'M62 51h1M72 54h1M64 61h1',
  ],
  S12: [ // Rangefinder
    'M8 35Q8 27 16 27H29L35 16H59L65 27H80Q88 27 88 35V69Q88 77 80 77H16Q8 77 8 69ZM15 27V21H24V27Z',
    'M49 31a20 20 0 1 0 .1 0M49 38a13 13 0 1 0 .1 0M41 51Q42 45 47 44M8 40H25M73 40H88M8 65H26M72 65H88M42 22H53',
    'M75 34h3',
  ],
  S13: [ // Broccoli
    'M19 54C2 53 4 30 18 30C14 17 28 13 34 17C40 4 59 5 64 18C77 14 86 24 82 33C96 40 85 57 74 54Q63 63 59 84H38Q35 63 19 54Z',
    'M19 54Q29 57 33 48Q43 54 49 47Q61 55 67 48Q69 53 74 54M32 50L44 63V52M63 51L53 63V52M39 28Q40 21 48 20M18 40Q22 36 26 38M64 32Q71 30 72 37M48 70V82',
  ],
  S14: [ // Open book
    'M8 22Q30 12 48 24Q66 12 88 22V77Q66 69 48 81Q30 69 8 77Z',
    'M48 24V81M15 21V68Q36 64 48 75M81 21V68Q60 64 48 75M22 32Q31 29 41 35M22 43Q31 40 41 46M22 54Q31 51 36 54M55 44Q64 39 71 41M55 55Q64 50 74 52M59 19V34L65 29L70 32V17',
  ],
  S15: [ // Cake
    'M13 43Q48 29 83 43V76Q48 89 13 76ZM44 36V21H52V36ZM48 17C39 14 46 7 49 4Q59 16 48 17Z',
    'M13 43Q48 57 83 43M13 52Q22 67 30 56Q37 70 48 58Q59 70 66 56Q76 67 83 52M13 70Q48 82 83 70M26 24l-4 -6M69 24l5 -6',
  ],
  S16: [ // Milk tea
    'M18 29H78L71 84Q48 90 25 84ZM15 22Q16 18 20 18H76Q80 18 81 22V29H15ZM58 18L64 6H74L68 18Z',
    'M20 45C37 54 57 35 76 44M28 36L31 55M37 65a3 3 0 1 0 .1 0M55 60a3 3 0 1 0 .1 0M62 72a3 3 0 1 0 .1 0M46 74a3 3 0 1 0 .1 0',
  ],
  S17: [ // Salmon nigiri
    'M8 48C4 30 33 16 64 23Q91 29 88 50Q84 56 76 53Q86 75 57 75H35Q8 74 15 54Q9 55 8 48Z',
    'M15 54Q45 40 76 53M34 25Q17 35 20 51M48 23Q32 34 34 47M62 23Q47 35 49 47M75 28Q63 36 63 49M82 36Q75 40 76 52',
    'M24 62h1M34 66h1M45 59h1M59 64h1M69 58h1',
  ],
  S18: [ // Egg
    'M13 30C22 9 53 5 65 20C75 31 69 35 82 44C100 63 74 89 50 81C37 77 30 91 15 74Q2 62 10 47Z',
    'M47 29a19 19 0 1 0 .2 0M34 47Q36 37 45 36M20 39Q19 26 32 23M65 74Q76 72 79 63',
  ],
  S19: [ // A little ghost for horror films
    'M16 83V40C16 1 78 0 78 40Q77 65 87 75C79 83 74 85 68 77Q62 68 55 78T41 77Q34 68 28 77Q22 84 16 83Z',
    'M25 38Q27 23 41 21M27 54Q33 49 39 58M57 58Q62 49 69 54M44 49Q48 54 52 49',
    'M36 38v4M60 38v4',
  ],
  S20: [ // Fresh bread
    'M9 58C9 29 37 12 60 19Q89 24 88 57Q90 79 50 79Q9 79 9 58Z',
    'M19 60Q23 67 49 68T79 60M22 31Q38 31 39 50Q32 38 18 36M38 22Q53 25 55 44Q46 31 30 26M55 19Q71 24 71 41Q61 26 46 20',
    'M24 49l2 2M49 54l2 1M73 50l1 1',
  ],
  S21: [ // Strawberry
    'M39 29C21 22 10 36 15 52C19 65 32 82 44 87Q48 89 52 87C65 81 80 61 82 47C84 33 73 23 57 29L66 16Q54 16 47 25Q42 15 29 14Z',
    'M47 26Q44 14 51 6M39 28Q26 24 20 33Q33 38 42 32Q39 38 41 45Q49 42 51 32Q56 39 66 39Q63 33 58 30Q68 33 75 28Q70 23 60 24M22 43Q20 49 26 57',
    'M32 41l1 3M55 45l1 3M71 44l-1 3M38 53l1 3M48 50v3M62 56l-1 3M30 62l2 2M49 63v3M40 70l2 2M56 72l-2 2M48 79v1',
  ],
  S22: [ // Mint chocolate
    'M15 24H43L72 52V87H15ZM45 40Q32 18 54 8Q67 24 45 40ZM46 40Q60 12 86 24Q81 48 46 40Z',
    'M45 40L52 17M45 40L75 28M59 34L64 24M59 34L71 37M22 32H35L38 46H22ZM22 54H39V62H22ZM22 69H39V80H22ZM46 69H65V80H46ZM46 54H65V62H46Z',
  ],
  S23: [ // Mango
    'M59 24C84 28 89 62 70 78Q53 92 23 82C12 79 8 68 18 57C33 42 28 24 59 24ZM55 23Q35 -1 12 16Q33 30 55 23Z',
    'M54 24Q60 15 71 9M54 23L26 15M43 37Q47 31 59 32M37 44l-3 6M72 61Q68 75 51 77',
    'M26 70h1M30 64h.5M33 73h1',
  ],
  S24: [ // Cheesecake
    'M10 48L64 27Q84 33 85 48V78H10ZM39 36C28 16 58 12 55 31Z',
    'M10 48H85M10 70H85M38 31Q39 25 43 25M46 20Q44 10 55 7M68 33Q77 36 79 42M19 56h16',
    'M60 57h1M70 62h1M49 63h1',
  ],
}

export function Favorite({ id, decorative = false }: { id: MemberId; decorative?: boolean }) {
  const [outline, detail, ink] = drawings[id]
  const title = favoriteName(id)
  return (
    <svg
      className="weFavorite" viewBox="0 0 96 96"
      role={decorative ? undefined : 'img'} aria-hidden={decorative || undefined}
      aria-label={decorative ? undefined : title} focusable="false"
      fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round"
    >
      {!decorative && <title>{title}</title>}
      <path d={outline} fill="currentColor" fillOpacity=".14" />
      <path d={detail} className="wePen" />
      {ink && <path d={ink} className="weDots" />}
    </svg>
  )
}

export function Engraving({ id }: { id: MemberId }) {
  return (
    <span className="weStamp" aria-hidden="true">
      <svg className="weOrbit" viewBox="0 0 160 160" fill="none" focusable="false">
        <g stroke="currentColor" strokeWidth=".75">
          <ellipse cx="80" cy="80" rx="55" ry="75" transform="rotate(34 80 80)" />
          <path d="M20 100C24 53 72 6 111 13M140 60C135 105 88 153 49 147" />
        </g>
        <path fill="currentColor" d="M130 26q1 12 11 13q-10 1-11 13q-1-12-11-13q10-1 11-13M25 110q1 10 8 11q-7 1-8 11q-1-10-8-11q7-1 8-11M143 55l2 4l-2 4l-2-4zM16 103l2 4l-2 4l-2-4z"/>
      </svg>
      <Favorite id={id} decorative />
    </span>
  )
}
