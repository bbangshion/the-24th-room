import {expect,test} from '@playwright/test'

test('PC front print fills the right side and information text scales separately from mobile',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.addInitScript(()=>localStorage.setItem('24th.opened.4','1'))
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort())
  await page.goto('/#/home')
  await page.locator('.home-pulse-slot').scrollIntoViewIfNeeded()
  await expect(page.locator('.postcard212 .letterhead212 p')).toBeVisible()
  await expect(page.locator('.editionPulse207 .total207 h3')).toBeVisible()
  for (const width of [1920,1366,1024,390]){
    await page.setViewportSize({width,height:1080})
    await expect.poll(()=>page.evaluate(async expected=>{
      await document.fonts.ready
      const el=(s:string)=>document.querySelector<HTMLElement>(s)!
      const rect=(s:string)=>el(s).getBoundingClientRect()
      const size=(s:string)=>parseFloat(getComputedStyle(el(s)).fontSize)
      const front=rect('.front206'), image=rect('.mat206'), daily=rect('.letterSlot212')
      return innerWidth===expected && document.documentElement.scrollWidth<=innerWidth+1 &&
        Math.abs(front.left-daily.left)<1 && Math.abs(front.width-daily.width)<1 &&
        Math.abs(front.right-image.right)<1 && Math.abs(image.width/image.height-1536/1023)<.01 &&
        getComputedStyle(el('.group2061 img')).objectFit==='contain' &&
        (expected!==1920 || (front.width>=1830 && image.width>=1160 &&
          size('.postcard212 .letterhead212 p')===20 && size('.editionPulse207 .total207 h3')===20)) &&
        (expected!==390 || (front.width===358 && size('.postcard212 .letterhead212 p')===14 &&
          size('.editionPulse207 .total207 h3')===14))
    },width),{message:'Cover and text at '+width}).toBe(true)
  }
})

