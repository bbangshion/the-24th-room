import { describe, expect, it, vi } from 'vitest'
import { members } from '../../src/data/core.json'
import { dailyClip207 } from '../../src/features/home/dailyClips207'

const state = vi.hoisted(() => ({ lang:'ko' }))
vi.mock('../../src/i18n/locale', () => ({getLocale:() => state.lang}))

describe('Daily Edition clip selection', () => {
  it('keeps distinct day, evening, introduction and birthday videos for all members', () => {
    const ids = new Set<string>()
    for (const member of members) {
      for (const slot of ['day','night','intro','birthday'] as const) {
        const clip = dailyClip207(member.id,slot)!
        expect(clip.id).toMatch(/^[a-zA-Z0-9_-]{11}$/)
        expect(ids.has(clip.id)).toBe(false)
        ids.add(clip.id)
        if (slot === 'intro') expect(member.revealVideo).toContain(clip.id)
      }
    }
    expect(ids.size).toBe(96)
    expect(dailyClip207('S25','day')).toBeUndefined()
    expect(dailyClip207('__proto__','day')).toBeUndefined()
  })

  it('updates titles and headings in place without changing the selected video', () => {
    const ko = dailyClip207('S20','night')
    expect(ko).toEqual({id:'WVsPEeISqao', title:'숀이랑 밤 산책', line:'오늘 밤은 시온이랑 걸을까?'})
    expect(dailyClip207('S11','intro')?.id).toBe('sgofk7_3Auc')
    try {
      for(const lang of ['ko','en','ja']) {
        state.lang=lang
        for(const member of members) {
          for(const slot of ['day','night','intro','birthday'] as const) {
            const {title,line} = dailyClip207(member.id,slot)!
            expect(title.length).toBeGreaterThan(0)
            expect(line.length).toBeGreaterThan(0)
            for (const text of [title,line]) {
              expect(text).not.toMatch(/[·・•○→]|[.。]$/u)
              if (lang !== 'ko') expect(text).not.toMatch(/[가-힣]/u)
            }
          }
        }
        expect(dailyClip207('S20','night')?.id).toBe(ko?.id)
      }
    } finally {
      state.lang='ko'
    }
  })
})
