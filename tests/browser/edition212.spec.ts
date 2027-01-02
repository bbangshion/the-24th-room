import {test,expect} from '@playwright/test'

test.beforeEach(async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce',colorScheme:'dark'})
 await page.addInitScript(()=>{if(self===top)localStorage.setItem('24th.opened.4','1')})
})

test('21.2 seeds, loads arrivals, and keeps acknowledged clips out of unread on reload',async({page})=>{
 const common={date:'2025-01-01',at:0,ids:['S20']}
 const rows=[{...common,kind:'photo',id:'cover',title:'Photo'},{...common,kind:'video',id:'abcdefghijk',title:'Film'},
  {...common,kind:'objekt',id:'card',title:'Card'}]
 await page.route('**/data/brief212.json*',route=>route.fulfill({json:{schema:1,rows}}))
 await page.goto('/?lang=ko#/my/brief')
 await page.waitForFunction(()=>JSON.parse(localStorage.getItem('wav212.inbox')||'{}').ready?.includes('video'))
 const clips=page.locator('.sections212 button').filter({hasText:/^영상/})
 const arrivals=page.locator('.news212 li[data-new=true]')
 await clips.click()
 await expect(arrivals).toHaveCount(0)
 rows.push({...common,kind:'video',id:'12345678901',title:'Added film'})
 await page.reload()
 await page.waitForFunction(()=>JSON.parse(localStorage.getItem('wav212.inbox')||'{}').rows?.some((r:{id:string})=>r.id==='12345678901'))
 const unread=page.locator('.edition212 button').first()
 await unread.click()
 await clips.click()
 await expect(arrivals).toHaveCount(1)
 await expect(arrivals.locator('a')).toHaveAttribute('href',/12345678901/)
 await arrivals.locator('button').click()
 await expect(page.locator('.silence212')).toBeVisible()
 await page.reload()
 await unread.click()
 await clips.click()
 await expect(page.locator('.silence212')).toBeVisible()
 await page.locator('.edition212 button').nth(1).click()
 await expect(page.locator('.news212 li')).toHaveCount(2)
})
test('21.2 member selection persists across the home, chemistry and journal pages',async({page})=>{
 await page.goto('/?lang=ko#/my/four')
 await expect(page.locator('.fourCovers212 > *')).toHaveCount(4)
 await expect(page.locator('.fourClip212').first()).toBeVisible()
 await page.locator('.fourThreshold212 button[data-count="4"]').click()
 await expect(page.locator('.fourThreshold212 button[data-count="4"]')).toHaveAttribute('aria-pressed','true')
 await page.locator('.picked212 button').click()
 const cells=page.locator('.pickerGrid212 button')
 await expect(cells).toHaveCount(24)
 await expect(page.locator('.pickerGrid212 button[aria-pressed=true]')).toHaveCount(4)
 await cells.nth(22).click()
 const save=page.locator('.picker212 footer button').last()
 await expect(save).toBeDisabled()
 await cells.first().click()
 await save.click()
 await expect(page.locator('.picked212')).toContainText('윤서연')
 await page.goto('/?lang=ko#/my/journal')
 await expect(page.locator('.journal212')).toBeVisible()
 await page.reload()
 await expect(page.locator('.picked212')).toContainText('윤서연')
 await page.goto('/?lang=ko#/my/health')
 await expect(page.locator('.healthPosters212 a')).toHaveCount(20)
 await page.goto('/?lang=ko#/home')
 await expect(page.locator('.postcard212').first()).toContainText('윤서연')
})
test('21.2 phones keep the full fancam navigation within reach in all languages',async({page,isMobile})=>{
 test.skip(!isMobile,'Phone layout')
 for(const lang of ['ko','en','ja']){
  await page.goto('/?lang='+lang+'#/media/fancam')
  const tabs=page.locator('.media-page .route-tabs > a')
  await expect(tabs.first()).toBeVisible()
  for(const width of [320,390,430]){
   await page.setViewportSize({width,height:844})
   const clipped=await tabs.evaluateAll(async els=>{
    await document.fonts.ready
    return els.filter(el=>{
     const rect=el.getBoundingClientRect()
     return rect.left< -1||rect.right>innerWidth+1||el.scrollWidth>el.clientWidth+2||el.scrollHeight>el.clientHeight+2
    }).map(el=>el.textContent)
   })
   expect(clipped,lang+' at '+width).toEqual([])
  }
 }
})
