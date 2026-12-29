import { describe, expect, it } from 'vitest'
import { wording } from '../../src/i18n/wording.js'
import { translate, uiCopy } from '../../src/i18n/locale'
import { seats } from '../../src/features/haus/arenaSeats'
import { validSpot, momentId } from '../../src/features/haus/moments'

describe('WAV display copy', () => {
  it('separates adjacent labels and complete sentences without joining words', () => {
    expect(wording('최애·시청 기록 · 찜한 무대')).toBe('최애 시청 기록 찜한 무대')
    expect(wording('내 방에 남겼어요. 다시 만나러 와요.')).toBe('내 방에 남겼어요 다시 만나러 와요')
    expect(wording('한 장만 골라볼까요?')).toBe('한 장만 골라볼까요?')
    expect(wording('첫 줄.\n둘째 줄.')).toBe('첫 줄\n둘째 줄')
    expect(wording('Next. Watch again.')).toBe('Next Watch again')
    expect(wording('最初の部屋。次の部屋。')).toBe('最初の部屋 次の部屋')
    expect(translate('ko','{0} · {1}', 0, '25.5%')).toBe('0 25.5%')
    expect(translate('ko',' · {0}개', 12)).toBe(' 12개')
  })
  it('keeps decimal points, dates, tags, file paths, contact and release names', () => {
    for (const label of [
      'LOVE&POP pt.3','LOVE&POP pt. 3','S.S.S.', 'V.V','Vol. 2', 'B2 171',
      '2026.12.29 21:21 KST','+1,393.5', 'v15.3', '1.25%', '12.15',
      'https://bbangshion.github.io/the-24th-room/', 'wav@example.com', 'archive.ics',
    ]) {
      expect(wording(label)).toBe(label)
      expect(uiCopy(label)).toBe(label)
    }
  })
  it('keeps the seat key and saved moments from earlier versions', () => {
    const spot = { video: 'saved', seconds: 24, seat: 'B2 · 171' }
    expect(seats[0].name).toBe(spot.seat)
    expect(validSpot(spot)).toBe(true)
    expect(wording(spot.seat)).toBe('B2 171')
    expect(momentId({ ...spot, list:'1', date:'', title:'' })).toBe('1/saved/24/B2 · 171')
  })
})
