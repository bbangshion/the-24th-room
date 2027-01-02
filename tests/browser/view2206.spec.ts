import {expect,test} from '@playwright/test'

test('a requested desktop site has full desktop tools and menu, and switching back keeps the route',async({page,isMobile,baseURL,browser})=>{
  // On a real mobile viewport exercise the manual control. Simulate locked desktop
  // mode separately, where the browser ignores width in the viewport meta tag.
  const frozen=isMobile?null:await browser.newContext({
    baseURL,hasTouch:true,isMobile:false,viewport:{width:980,height:1640},serviceWorkers:'block',
    userAgent:'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36'
  })
  try{
    const p=frozen?await frozen.newPage():page
    await p.emulateMedia({reducedMotion:'reduce'})
    await p.context().addInitScript(()=>localStorage.setItem('24th.opened.4','1'))
    await p.context().route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort())
    await p.goto('/#/home')
    if(isMobile){
      await expect(p.locator('.mobile-dock')).toBeVisible()
      await p.locator('.menu-toggle').click()
      await p.locator('.view2206').click()
      await expect(p).toHaveURL(/layout=pc/)
    }
    const pc=isMobile?p:p.frameLocator('#wav-desktop-2206')
    await expect(pc.locator('.bar17')).toBeVisible()
    await expect(pc.locator('.header-nav')).toBeVisible()
    await expect(pc.locator('.mobile-dock')).toBeHidden()
    await expect(pc.locator('.front206')).toBeVisible()
    expect(await pc.locator('.front206').evaluate(n=>[innerWidth,n.clientWidth])).toEqual([1440,1376])
    await pc.locator('.inside24 summary').click()
    await expect(pc.locator('.hub91')).toBeVisible()
    const two=await pc.locator('.directory2204').evaluate(node=>{
      const rect=(s:string)=>node.querySelector(s)!.getBoundingClientRect()
      const a=rect('.home-sections'),b=rect('.hub91')
      return a.right<=b.left&&Math.abs(a.top-b.top)<2
    })
    expect(two).toBe(true)
    await pc.locator('.archive-shortcuts a[href="#/archive/era"]').click()
    await expect(pc.locator('.era-head')).toBeVisible()
    await expect(p).toHaveURL(/#\/archive\/era/)
    if(frozen){
      await p.goBack()
      await expect(p).toHaveURL(/#\/home/)
      await expect(pc.locator('.front206')).toBeVisible()
      await p.goForward()
      await expect(pc.locator('.era-head')).toBeVisible()
    }
    await pc.locator('.menu-toggle').click()
    await pc.locator('.view2206').click()
    await expect(p).toHaveURL(/layout=default#\/archive\/era/)
    await expect(p.locator('.era-head')).toBeVisible()
    await expect(p.locator('#wav-desktop-2206')).toHaveCount(0)
    if(isMobile)await expect(p.locator('.mobile-dock')).toBeVisible()
  }finally{await frozen?.close()}
})
