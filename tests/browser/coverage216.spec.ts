import {test,expect} from '@playwright/test'
test('21.6 distinguishes stored counts from a current sync and opens public Room only',async({page})=>{
 await page.addInitScript(()=>{if(self===top&&location.protocol==='http:')localStorage.setItem('24th.opened.4','1')})
 const row={state:'ok',via:'rss',successAt:'2025-01-01T00:00:00Z',checkedAt:'2025-01-01T00:00:00Z',latest:'2024-12-31',count:6,posts:3}
 const doc={schema:1,generated:row.successAt,albums:2,reels:1,totals:{photos:0,videos:0},
  gaps:{undatedPhotos:1,undatedVideos:1,notTagged:2,unavailable:3},
  rows:{ig:row,blog:row,youtube:row,one:row,x:{...row,count:677,state:'off'},room:{...row,count:707,state:'off'}}}
 await page.route('**/data/coverage216.json*',r=>r.fulfill({json:doc}))
 await page.goto('/?lang=ko#/my/health')
 const box=page.locator('.coverage216')
 await expect(box.locator('a')).toHaveCount(6)
 await expect(box.locator('[data-provider=x]')).toContainText('677장')
 await expect(box.locator('[data-provider=room]')).toContainText('707장')
 await box.locator('summary').click()
 await expect(box).toContainText('날짜 미확인 영상')
 await expect(box.locator('a b').filter({hasText:'수집 확인'})).toHaveCount(0)
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1)
 await box.locator('[data-provider=room]').click()
 await expect(page).toHaveURL(/archive\/social.*source=room/)
 await expect(page.locator('.social192')).toBeVisible()
})
