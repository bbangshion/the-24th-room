import {expect,test,type Locator,type Page} from '@playwright/test'

test.beforeEach(async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.clock.setFixedTime(new Date('2027-01-02T03:00:00Z'))
  await page.addInitScript(()=>localStorage.setItem('24th.opened.4','1'))
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort())
})

async function openCover(page:Page,portraits=false){
  await page.goto('/?lang=ko#/home')
  const front=page.locator('.front206')
  if(portraits)await front.getByRole('button',{name:'한 명씩'}).click()
  const story=front.getByRole('link',{name:'표지 이야기',exact:true})
  await expect(story).toHaveAttribute('href',portraits?'#/home/story?view=members':'#/home/story')
  await expect(front.locator('.doors24 a[href="#/exhibition"]')).toHaveCount(1)
  await story.click()
  await expect(page.locator('.plate208')).toHaveAttribute('data-member',portraits?'S01':'group')
}

async function checkPlayer(page:Page,button:Locator,id:string){
  await expect(button).toHaveAttribute('data-film',id)
  await button.click()
  // Only the iframe destination is checked. All external requests are blocked.
  const video=page.locator('.video-modal iframe.video-embed')
  await expect(video).toHaveAttribute('src',new RegExp('/embed/'+id+'[?]'))
  await page.keyboard.press('Escape')
  await expect(video).toHaveCount(0)
}

// Independent editorial order for S15 and S20. The MBC 06/13 performance
// now has verified credits. The uncredited KBS 06/12 stage stays group-only,
// and the two Show Champion uploads still represent a single performance.
const creditedStages = [
  'aMm2DzS-mMM', 'DFx9isenQx8', 'jabNTDOwpuc', '-a1I31v4tcg', 'dNOghipqkqE',
  'm9IF8GQUVpM', 'DFsbbVbB6Cs', 'R7MIW2qXtT8', 'aZ2g95xuIQw', '76JOTa9UsDM',
]

async function checkMemberStages(page:Page,member:'S15'|'S20'){
  await expect(page.locator('.plate208')).toHaveAttribute('data-member',member)
  const tabs=page.locator('.cuts208 button')
  await expect(tabs.locator('span')).toHaveText(['4','2',member==='S20'?'5':'6',String(creditedStages.length)])
  await tabs.last().click()
  await expect(tabs.last()).toHaveAttribute('aria-pressed','true')
  await expect(page.locator('.cut208')).toHaveCount(5)
  await page.locator('.more208').click()
  const rows=page.locator('.cut208')
  await expect(rows).toHaveCount(creditedStages.length)
  const ids=await rows.evaluateAll(nodes=>nodes.map(node=>node.getAttribute('data-film')))
  expect(ids).toEqual(creditedStages)
  await tabs.first().click()
  await expect(tabs.first()).toHaveAttribute('aria-pressed','true')
}

test('group cover opens the matching photo, records, original MVs and broadcast cuts',async({page})=>{
  await openCover(page)
  await expect(page.locator('.print208 img')).toHaveAttribute('src',/hero-1536\.webp$/)
  await expect(page.locator('.sheet208 a')).toHaveCount(24)
  await checkPlayer(page,page.locator('.actions208 [data-film]'),'KUbtFCuYOBw')

  const records=page.locator('.records208')
  const sleeve=records.locator('.sleeves208 [aria-pressed=true] img')
  await expect(sleeve).toHaveAttribute('src',/albums\/andless\.webp$/)
  await expect(records.locator('li')).toHaveCount(1)
  await checkPlayer(page,records.locator('li [data-film]'),'uqJ6GDJSyfY')
  await records.getByRole('button',{name:'LOVE&POP pt.1'}).click()
  await expect(sleeve).toHaveAttribute('src',/albums\/love-pop-pt1\.webp$/)
  await expect(records.locator('li')).toHaveCount(7)
  await checkPlayer(page,records.locator('li').filter({hasText:'Baby Flower'}).locator('[data-film]'),'6q8UMVXhXsE')

  const tabs=page.locator('.cuts208 button')
  const rows=page.locator('.cut208')
  await expect(tabs.locator('span')).toHaveText(['8','2','6','11'])
  await expect(rows).toHaveCount(5)
  await page.locator('.more208').click()
  await expect(rows).toHaveCount(8)
  await tabs.filter({hasText:'음악방송'}).click()
  await expect(rows).toHaveCount(5)
  await expect(rows.first()).toHaveAttribute('data-film','aMm2DzS-mMM')
  await page.locator('.more208').click()
  await expect(rows).toHaveCount(11)
  await checkPlayer(page,rows.nth(1),'DFx9isenQx8')
  await tabs.filter({hasText:'비하인드'}).click()
  await expect(rows.first()).toHaveAttribute('data-film','KUbtFCuYOBw')
  await page.locator('.story208 footer a').first().click()
  await expect(page.locator('.front206')).toHaveAttribute('data-view','group')
})

test('portrait entry follows the chosen member, frame and credits and returns to the portrait grid',async({page})=>{
  await openCover(page,true)
  await page.locator('.sheet208 a[aria-label^="S20 "]').click()
  await expect(page.locator('.plate208')).toHaveAttribute('data-member','S20')
  await expect(page.locator('.actions208 a')).toHaveAttribute('href','#/members/S20')
  const frame=page.locator('.frames208 button')
  await expect(frame).toHaveCount(3)
  for(const i of [2,3,1]){
    await frame.nth(i-1).click()
    await expect(frame.nth(i-1)).toHaveAttribute('aria-pressed','true')
    await expect(page.locator('.print208 img')).toHaveAttribute('src',new RegExp('andless-s20-'+i+'-hd[.]webp$'))
  }
  await page.locator('.print208').click()
  await expect(page.locator('.loupe208 img')).toHaveAttribute('src',/andless-s20-1-hd\.webp$/)
  await page.keyboard.press('Escape')
  await expect(page.locator('.loupe208')).toHaveCount(0)
  await checkMemberStages(page,'S20')
  await expect(page.locator('.cut208').first()).toHaveAttribute('data-film','4nqvTKZdKlY')
  await expect(page.locator('.releaseCards208')).toHaveAttribute('data-member','S20')
  await expect(page.locator('.releaseCard208')).toHaveCount(3)
  await page.locator('.book208 .folio208').getByRole('link',{name:'완전체'}).click()
  await expect(page.locator('.plate208')).toHaveAttribute('data-member','group')
  await page.locator('.mast208 a').click()
  await expect(page.locator('.front206')).toHaveAttribute('data-view','members')
  await expect(page.locator('.proof206 a')).toHaveCount(24)
})

test('release day shows two Xinyu cards and three ShiOn cards, each opening its own Objekt',async({page})=>{
  await openCover(page)
  const picker=page.locator('.releaseChoice208 select')
  const cards=page.locator('.releaseCard208')
  await expect(picker.locator('option')).toHaveCount(24)
  await expect(page.locator('.releaseInfo208 time')).toHaveAttribute('datetime','2026-10-16')
  for(const [member,slug,serials] of [
    ['S15','xinyu',['363Z','364Z']],['S20','shion',['347Z','363Z','364Z']],
  ] as const){
    await picker.selectOption(member)
    await expect(cards.locator('strong')).toHaveText([...serials])
    const first='cream02-'+slug+'-'+serials[0].toLowerCase()
    await expect(cards.first()).toHaveAttribute('data-id',first)
    await cards.first().click()
    const modal=page.locator('.objekt-modal')
    await expect(modal.locator('.photo-caption')).toContainText(serials[0])
    await expect(modal.locator('a[href*="panel=frames&objekt="]')).toHaveAttribute('href','#/home/haus/mine?panel=frames&objekt='+first)
    await page.keyboard.press('Escape')
    await expect(modal).toHaveCount(0)
  }
})

test('compact cover and member story fit in all three languages',async({page})=>{
  await page.setViewportSize({width:360,height:800})
  for(const [lang,entry,back] of [['ko','표지 이야기','홈 표지'],['en','Cover story','Home cover'],['ja','表紙の物語','ホームの表紙']]){
    await page.goto('/?lang='+lang+'#/home')
    await page.locator('.links206').getByRole('link',{name:entry,exact:true}).click()
    await expect(page.locator('.mast208 a')).toHaveText(back)
    await page.locator('.sheet208 a[aria-label^="S15 "]').click()
    await expect(page.locator('.releaseCard208')).toHaveCount(2)
    await checkMemberStages(page,'S15')
    await page.evaluate(()=>document.fonts.ready)
    await expect.poll(()=>page.locator('.story208').evaluate(e=>
      e.scrollWidth<=e.clientWidth+1&&document.documentElement.scrollWidth<=innerWidth+1)).toBe(true)
  }
})

test('desktop display keeps the selected print and its companion in the same set',async({page})=>{
  await page.setViewportSize({width:1440,height:960})
  await page.goto('/?lang=ko#/home/story?member=S20')
  const other=page.locator('.adjacent208 button')
  await expect(other).toHaveCount(1)
  await other.click()
  await expect(page.locator('.loupe208 img')).toHaveAttribute('src',/andless-s20-2-hd[.]webp$/)
  await page.keyboard.press('Escape')
  await page.locator('.sheet208 a[aria-label^="S23 "]').click()
  await expect(other).toHaveCount(2)
  await expect(other.last().locator('img')).toHaveAttribute('src',/andless-s23-3-hd[.]webp$/)
  await page.setViewportSize({width:390,height:860})
  await expect(other.first()).toBeHidden()
  await expect(page.locator('.print208 img')).toBeVisible()
})

test('failed film list stays usable and can refresh in place',async({page})=>{
  await page.route('**/data/videos.json*',r=>r.abort())
  await page.goto('/?lang=ko#/home/story')
  const retry=page.locator('.feed208 button')
  await expect(retry).toBeVisible()
  await page.unroute('**/data/videos.json*')
  await retry.click()
  await expect(page.locator('.cuts208 button span')).toHaveText(['8','2','6','11'])
  await expect(page.locator('.feed208')).toHaveCount(0)
})
