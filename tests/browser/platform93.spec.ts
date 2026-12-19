import {test,expect} from '@playwright/test'
test.beforeEach(async({page})=>{await page.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort())})
test('WAV OS shared records and unwatched list lead into the guide',async({page})=>{
 await page.setViewportSize({width:360,height:790})
 await page.goto('/#/home/os/desk?member=S21')
 const pairs=page.locator('.chemi93 a')
 await expect(pairs).toHaveCount(23)
 await expect(pairs.first()).toHaveAttribute('href',/unseen=1/)
 await pairs.first().click()
 await expect(page.locator('.os input[type="checkbox"]').first()).toBeChecked()
 await page.locator('.wavAir summary').click()
 await expect(page.locator('.wavAir details a')).toHaveCount(10)
 await expect(page.locator('.wavAir iframe')).toHaveCount(0)
 await page.locator('.wavAir button').click()
 await expect(page.locator('.wavAir iframe')).toHaveAttribute('src',/^https:\/\/www.youtube-nocookie.com\/embed\//)
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1)
})
test('Live chain is opt in and groups transfer events by block',async({page})=>{
 let count=0
 await page.route('https://base-rpc.publicnode.com/**',r=>{
  const {method,params}=r.request().postDataJSON()
  count++
  const result=method==='eth_getBlockByNumber'?{number:'0x20',timestamp:'0x'+Math.floor(Date.now()/1000).toString(16),hash:'sample'}:[{blockNumber:'0x20',address:params[0].address,blockHash:'sample',logIndex:'0x1',topics:[params[0].topics[0],...['0','1','2'].map(s=>'0x'+s.repeat(64))]}]
  return r.fulfill({json:{id:1,result},headers:{'access-control-allow-origin':'*'}})
 })
 await page.goto('/#/home/os/chain')
 const button=page.locator('.tape button')
 await expect(button).toBeVisible()
 expect(count).toBe(0)
 await button.click()
 await expect(page.locator('.tape')).toContainText('#32')
 await expect(page.locator('.tape b').first()).toContainText('1')
 await button.click()
 await expect(page.locator('.tape h2')).toHaveCount(0)
})
