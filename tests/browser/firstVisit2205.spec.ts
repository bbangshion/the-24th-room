import {readFileSync} from 'node:fs'
import {expect,test} from '@playwright/test'
import type {Member} from '../../src/data/model'

const guide='#/archive/era?view=guide'
const members:Member[]=JSON.parse(readFileSync('src/data/core.json','utf8')).members
// Independently pin dailyClip207's intro, day and night order so a swapped portrait or film fails.
const picks:Record<string,string[]>={
  S01: ['jn2hiI7rqTA', 'hKV0wPCo4oE', 'W-GKDijF8nE'],
  S02: ['s8gVSZGj0eg', 'hYza6Y03O9c', 'vlzFI91PNyo'],
  S03: ['p4De1B1_fgg', 'hu8EITiVn0c', 'mDiDybA89IY'],
  S04: ['SHEG7dGmQNs', 'HaCEltB5BbI', 'IM2PdiKRitQ'],
  S05: ['9MmAfgGp5kY', 'tIewFwQO9zw', 'K_vMG9jOx0o'],
  S06: ['06wTMW8Dmmg', '9kOmnnF9HT4', 'PB8ZGB9_g3I'],
  S07: ['MdU7A0ZY0e0', 'oAA1PIM9Zco', 'NtBSEMKZnx4'],
  S08: ['y17ziu1sN9M', 'xkJlhb7Cmj4', '6hiDNm6UMPw'],
  S09: ['u8ppSyqVifM', 'LBcTYqyDHuM', 'e1NpfW7TqVw'],
  S10: ['tuGbExoxJEk', 'MOYRwww284E', 'M9ZN_Q0SJNA'],
  S11: ['sgofk7_3Auc', 'BG3ZbrmQmSo', 'Dplov6xPISk'],
  S12: ['zm0RcfeLn5E', 'mKyQA4p6JGc', 'tsbj8liVPHc'],
  S13: ['wEYqWLA9E1o', 'JaDlyTxT9qs', 'k0oi_M5aB_E'],
  S14: ['cw2MwQ4p9FA', 'k86L875oXjY', 'FcupUBbiSws'],
  S15: ['-YNkqDlBkMY', 'whYdlaTtVMU', '0UCizBjFMjE'],
  S16: ['tsuyF4z7Kns', 'RSKoVyBa_-c', '_cdu6m_jvuE'],
  S17: ['S33GV97KXGk', 'yXbQTyJ-NKU', '9qMrDOxcHNI'],
  S18: ['Tig5Lt8N12Y', 'mbvcNko4Yfs', 'Z7uy2ENv8Tw'],
  S19: ['bpVG7JttVVM', 'kU7NZqQjYG4', 'A_SSyMjme4c'],
  S20: ['_OTK4AZ0uHc', 'DvHr1Qz5olg', 'WVsPEeISqao'],
  S21: ['BqtKrYKOPd4', 'uPIKTjlVtgM', 'aViB4XcvcO4'],
  S22: ['FhgCueX2QSc', 't-QhxaHy4hw', 'b8i_alr56OY'],
  S23: ['i6ZBVTYatSk', 'AsCtIoJH1j4', 'dxx-1KUD7wQ'],
  S24: ['e2i1kBtTspg', 'Z1wILC_cXR8', 'UuqRatQHYtU'],
}

test.beforeEach(async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.addInitScript(()=>localStorage.setItem('24th.opened.4','1'))
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort())
})

test('First Visit matches the 24 portraits to their reveal dates, films and member destinations',async({page})=>{
  await page.goto('/'+guide)
  const grid=page.locator('.fgGrid')
  const panel=page.locator('.fgSelected')
  await expect(page.locator('.fgLetter .fgPostscript a')).toHaveAttribute('href','#/media/signal?video=YKKxeYi9V5U')
  await expect(grid.locator('button')).toHaveCount(24)
  await expect.poll(()=>grid.locator('img').evaluateAll(images=>images.filter(i=>(i as HTMLImageElement).naturalWidth>0).length)).toBe(24)
  for(const m of members){
    const id=m.id
    const tile=grid.locator('[data-member="'+id+'"]')
    await tile.click()
    await expect(tile).toHaveAttribute('aria-pressed','true')
    await expect(panel.locator('.fgByline h2')).toHaveText(m.en)
    await expect(panel.locator('.fgReveal time')).toHaveAttribute('datetime',m.reveal)
    await expect(panel.locator('.fgPortrait img')).toHaveJSProperty('complete',true)
    expect(await panel.locator('.fgPortrait img').evaluate(i=>(i as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
    const films=panel.locator('.fgClips [data-film]')
    await expect(films).toHaveCount(3)
    expect(await films.evaluateAll(nodes=>nodes.map(n=>n.getAttribute('data-film')))).toEqual(picks[id])
    expect(await panel.locator('.fgLinks a').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('href'))))
      .toEqual(['#/members/'+id,'#/exhibition/'+id,'#/media/fancam?member='+id])
    if(id==='S20'){
      await films.first().click()
      const modal=page.locator('dialog.video-modal')
      await expect(modal.locator('.video-preview')).toBeVisible()
      await expect(modal.locator('iframe')).toHaveCount(0)
      await modal.getByRole('button',{name:'닫기',exact:true}).click()
      await expect(modal).toHaveCount(0)
      await expect(tile).toHaveAttribute('aria-pressed','true')
    }
  }
  await page.reload()
  await expect(grid.locator('[data-member="S24"]')).toHaveAttribute('aria-pressed','true')
  await panel.locator('.fgReturn button').click()
  await page.reload()
  await expect(page.locator('.fgLetter')).toBeVisible()
})

test('First Visit uses the portrait backup, handles unknown members and fits all three languages',async({page})=>{
  await page.route('**/portraits/dec26/andless-s20-*-m.webp',r=>r.abort())
  await page.goto('/'+guide+'&member=S99')
  await expect(page.locator('.fgLetter')).toBeVisible()
  await expect(page.locator('.fgGrid [aria-pressed=true]')).toHaveCount(0)
  const backup=page.locator('.fgGrid [data-member="S20"] img')
  await expect(backup).toHaveAttribute('src',/portraits\/s20-320\.webp$/)
  await expect.poll(()=>backup.evaluate(i=>(i as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
  for(const lang of ['ko','en','ja']){
    await page.goto('/?lang='+lang+guide+'&member=S20')
    await expect(page.locator('.fg2205')).toHaveAttribute('lang',lang)
    await expect(page.locator('.fgGrid [data-member="S20"]')).toHaveAttribute('aria-pressed','true')
    await expect(page.locator('.fgClips [data-film]')).toHaveCount(3)
    for(const width of [390,1024,1440,1920]){
      await page.setViewportSize({width,height:900})
      await expect.poll(()=>page.evaluate(async w=>{
        await document.fonts.ready
        const guide=document.querySelector<HTMLElement>('.fg2205')!
        return innerWidth===w && document.documentElement.scrollWidth<=w+1 && guide.scrollWidth<=guide.clientWidth+1
      },width),{message:lang+' guide at '+width}).toBe(true)
    }
  }
})

test('the records connect all three lineups to the right profiles, story, and glossary',async({page})=>{
  await page.goto('/'+guide)
  await expect(page.locator('.archive-page>.tabs a[aria-current]')).toHaveAttribute('href',guide)
  const entries=page.locator('.fgRecords article')
  for(const [i,id,n] of [[0,'0cZ7o0Wn_dc',4],[1,'3TQd2ahq6oU',10],[2,'2tda_TCjz8w',24]] as const){
    const entry=entries.nth(i)
    await expect(entry.locator('.fgSleeve')).toHaveAttribute('href','#/media/mv?video='+id)
    await expect(entry.locator('.fgLinks a').last()).toHaveAttribute('href','#/media/parts?video='+id)
    await entry.locator('button').click()
    const cast=page.locator('#fg-roster [data-cast]')
    await expect(cast).toHaveCount(n)
    if(i===0)expect(await cast.evaluateAll(nodes=>nodes.map(node=>node.getAttribute('data-cast')))).toEqual(['S02','S05','S07','S08'])
    if(i<2){
      await page.locator('#fg-roster .fgReturn button').click()
      await expect(page.locator('#fg-roster')).toBeHidden()
    }
  }
  await page.locator('#fg-roster [data-cast=S23]').click()
  await expect(page.locator('.fgByline h2')).toHaveText('SeoAh')
  await expect(page.locator('.fgGrid [data-member=S23]')).toHaveAttribute('aria-pressed','true')
  await page.locator('.fgMast nav button').last().click()
  const words=page.locator('.fgLexicon details')
  await expect(words).toHaveCount(8)
  await words.last().locator('summary').click()
  await expect(words.last().locator('a')).toHaveAttribute('href','#/archive/gravity/cosmo-49')
  await page.locator('.fgStory ol a').nth(1).click()
  await expect(page.getByRole('heading',{name:'ASSEMBLE24 타이틀곡 결선'})).toBeVisible()
})

test('the guide hides films with an unconfirmed or unavailable credit and refreshes in place',async({page})=>{
  let held=true
  await page.route('**/data/videos.json*',route=>route.fulfill({json:{schema:1,items:picks.S20.map((id,i)=>({
    id,title:'Clip '+i,kind:'official',date:'2024-03-01',official:true,members:[i===1&&held?'S12':'S20'],unavailable:i===2&&held
  }))}}))
  await page.goto('/'+guide+'&member=S20')
  const films=page.locator('.fgClips [data-film]')
  await expect(films).toHaveCount(1)
  await expect(films).toHaveAttribute('data-film',picks.S20[0])
  held=false
  await page.locator('.fgClips p button').click()
  await expect(films).toHaveCount(3)
})
