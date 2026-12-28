import type { MemberTheme } from './MemberSuite'

// Exhibition concepts, not descriptions of anyone's private residence.
type Station =
  | 'library'
  | 'barre'
  | 'projector'
  | 'paper'
  | 'typewriter'
  | 'printline'
  | 'flowers'
  | 'turntable'
  | 'moon'
  | 'mic'
  | 'mixer'
  | 'orrery'
  | 'keys'
  | 'stereo'
  | 'mobile'
  | 'easel'
  | 'prism'
  | 'travel'
  | 'ceramic'
  | 'musicbox'
  | 'negative'
  | 'potting'
  | 'proofs'
  | 'daybed'
export type Edition = {
  station: Station
  wood: string
  cloth: string
  wall: string
  inset: string
  stamp: string
}
function edition(
  station: Station,
  wood: string,
  cloth: string,
  wall: string,
  inset: string,
  stamp: string,
): Edition {
  return { station, wood, cloth, wall, inset, stamp }
}
export const editions: Record<MemberTheme['memberId'], Edition> = {
  S01: edition('library', '#54382a', '#b0966c', '#564032', '#b48450', 'FIRST LIGHT'),
  S02: edition('barre', '#835c47', '#c2a88e', '#5f726b', '#8c9b8f', 'REHEARSAL'),
  S03: edition('projector', '#332f2f', '#606568', '#283537', '#736b60', 'CUT ROOM'),
  S04: edition('paper', '#885c34', '#c59c6a', '#865d48', '#c9ad7c', 'PAPER'),
  S05: edition('typewriter', '#574739', '#bca585', '#394539', '#857553', 'LETTERS'),
  S06: edition('printline', '#3d3836', '#a99d90', '#39393b', '#857e78', 'SILVER PRINT'),
  S07: edition('flowers', '#79583b', '#c4ada8', '#6d5358', '#b18182', 'FLOWER PRESS'),
  S08: edition('turntable', '#664437', '#a88961', '#59382b', '#975d45', 'LISTENING'),
  S09: edition('moon', '#473c3a', '#878895', '#363c52', '#666b80', 'LUNA'),
  S10: edition('mic', '#63422d', '#aa7356', '#633531', '#955c47', 'VOCAL'),
  S11: edition('mixer', '#433a38', '#89958d', '#364749', '#738581', 'SOUND DESK'),
  S13: edition('orrery', '#524239', '#b69b6c', '#283d49', '#536d78', 'ORBIT'),
  S14: edition('keys', '#543d33', '#b49377', '#473736', '#8d604f', 'MELODY'),
  S15: edition('stereo', '#714c36', '#b19983', '#454c42', '#737761', 'STEREO'),
  S16: edition('mobile', '#83664e', '#a8aea2', '#546a68', '#90a49e', 'BREEZE'),
  S17: edition('easel', '#9a6d47', '#c1a682', '#885e47', '#c28665', 'STUDIO'),
  S18: edition('prism', '#604a3c', '#a29c96', '#414953', '#827888', 'REFRACTION'),
  S22: edition('travel', '#734c34', '#839596', '#435c65', '#738999', 'VOYAGE'),
  S23: edition('ceramic', '#88553c', '#b8987a', '#8c5343', '#b67251', 'CERAMICS'),
  S24: edition('musicbox', '#534234', '#b8a380', '#58403e', '#94605a', 'FINALE'),
  S12: edition('negative', '#413835', '#475767', '#1f303b', '#647880', 'BLUE HOUR'),
  S19: edition('potting', '#937351', '#b7ac82', '#435547', '#728065', 'BOTANICAL'),
  S20: edition('proofs', '#764932', '#ae7450', '#944e3e', '#d9b790', 'INSTANT'),
  S21: edition('daybed', '#805747', '#e6b9b3', '#8a535b', '#c9958c', 'ROSE PRINT'),
}
