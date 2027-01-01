import {test,expect} from '@playwright/test'

test.beforeEach(async({page})=>{
 await page.addInitScript(()=>localStorage.setItem('24th.opened.4','1'))
 await page.route(/^https:\/\//,r=>r.abort())
})
test('Social 19.2 keeps group and member credits separate and pages a post in place',async({page})=>{
 const requests:string[]=[]
 page.on('request',r=>requests.push(new URL(r.url()).pathname))
 await page.goto('/#/archive/social?source=x&member=S20')
 const tab=page.locator('.social192')
 await expect(tab.locator('select')).toHaveValue('S20')
 const first=tab.locator('article[data-channel=x]').first()
 await expect(first.locator('strong')).toContainText('시온')
 await expect(first.locator('a')).toHaveAttribute('href',/^https:\/\/x.com\/triplescosmos\/status\/\d{19}$/)
 await tab.locator('article[data-channel=x]').filter({hasText:/사진 [2-9]/}).first().locator('button').click()
 const modal=page.locator('dialog.photo-modal[open]')
 await expect(modal).toBeVisible()
 await modal.getByRole('button',{name:'다음 사진'}).click()
 await expect(modal.locator('.rollBar [aria-live]')).toContainText('2 /')
 await page.keyboard.press('Escape')
 await tab.locator('select').selectOption('S09')
 await tab.getByRole('button',{name:'COSMO Room',exact:true}).click()
 const video=tab.locator('[data-post="2138158419995680802"]')
 await expect(video).toContainText('팬 공유')
 await expect(video.locator('.s192-film')).toHaveAttribute('href','https://x.com/gapyeonghaus/status/2138158419995680802')
 await expect(video).toContainText('영상 6')
 await expect(tab.locator('article[data-channel=x]')).toHaveCount(0)
 expect(requests.some(u=>u.endsWith('/archive.json')||u.includes('/member-reels/')||u.includes('/instagram-history/'))).toBe(false)
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true)
})
test('Member reels load only on demand and keep the official link',async({page})=>{
 const requests:string[]=[]
 page.on('request',r=>requests.push(new URL(r.url()).pathname))
 await page.goto('/#/members/S20/gallery?source=instagram')
 const post=page.locator('.member-post').first()
 await expect(post.getByRole('link')).toHaveAttribute('href',/^https:\/\/www.instagram.com\/p\//)
 expect(requests.some(u=>u.includes('/member-reels/'))).toBe(false)
 await page.getByRole('group',{name:'인스타그램 유형'}).getByRole('button',{name:'릴스'}).click()
 await expect(post.getByRole('link')).toHaveAttribute('href',/^https:\/\/www.instagram.com\/reel\//)
 await expect.poll(()=>requests.some(u=>u.endsWith('/member-reels/S20.json'))).toBe(true)
 await post.locator('.instagram-card button').first().click()
 await expect(page.locator('dialog[open]')).toBeVisible()
 await page.keyboard.press('Escape')
 await expect(page.locator('dialog[open]')).toHaveCount(0)
 expect(requests.some(u=>u.includes('/instagram-history/')||u.endsWith('/archive.json'))).toBe(false)
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true)
})

test('A latest-only month and member reel appear before the next history archive',async({page})=>{
 const reads:string[]=[]
 page.on('request',r=>reads.push(new URL(r.url()).pathname))
 const now='2027-01-01T02:15:00.000Z'
 await page.clock.setFixedTime(new Date(now))
 const fresh={id:'NewMonth192',day:'2027-01-01',timestamp:now,caption:'#ShiOn #시온',kind:'video',source:'meta',permalink:'https://www.instagram.com/reel/NewMonth192/',assets:[]}
 const snapshot={schema:1,account:'triplescosmos',syncedAt:now,items:[fresh]}
 await page.route('**/data/instagram.json',r=>r.fulfill({json:snapshot}))
 await page.route('**/data/instagram-history/index.json',r=>r.fulfill({json:{schema:1,account:'triplescosmos',completedAt:null,months:[{month:'2026-12',count:1}]}}))
 await page.goto('/#/media/instagram')
 const months=page.getByRole('combobox',{name:'게시 월'})
 await expect(months.locator('option[value="2027-01"]')).toHaveCount(1)
 await months.selectOption('2027-01')
 await expect(page.locator('.instagram-card')).toHaveCount(1)
 await expect(page.locator('.instagram-card')).toContainText('시온')
 expect(reads.some(p=>p.endsWith('/instagram-history/2027-01.json'))).toBe(false)
 await page.goto('/#/archive/social?member=S20&source=ig')
 const group=page.locator('.social192')
 await expect(group.locator('article[data-channel=ig]')).toHaveCount(1)
 await expect(group.locator('article .s192-foot a')).toHaveAttribute('href',fresh.permalink)
 await group.locator('select').selectOption('S21')
 await expect(group.locator('article')).toHaveCount(0)
 await page.goto('/#/members/S20/gallery?source=instagram')
 await page.getByRole('group',{name:'인스타그램 유형'}).getByRole('button',{name:'릴스'}).click()
 await expect(page.locator('.member-post a[href*="NewMonth192"]')).toHaveCount(1)
})

test('A failed X index still leaves recent Instagram and full archive links available',async({page})=>{
 await page.route('**/data/social192.json',r=>r.fulfill({json:{schema:1,posts:[{post:'bad'}]}}))
 await page.goto('/#/archive/social')
 const group=page.locator('.social192')
 await expect(group).toContainText('X와 Room 게시물을 불러오지 못했어요')
 await expect(group.locator('[data-channel=ig]').first()).toBeVisible()
 await expect(group.locator('.s192-meta a')).toHaveAttribute('href','#/media/instagram')
 await expect(group.locator('[data-channel=x],[data-channel=room]')).toHaveCount(0)
})

test('Social channel names, post credits and member links follow the current language',async({page})=>{
 await page.goto('/#/archive/social?source=x&member=S20')
 const section=page.locator('.social192')
 await expect(section.locator('article').first()).toBeVisible()
 for(const [lang,channel,member,profile] of [['English','Official X','ShiOn','Member photos and reels'],['日本語','公式X','シオン','メンバー写真とリール']]){
   await page.getByRole('button',{name:lang,exact:true}).first().click()
   await expect(section.locator('.s192-credit').first()).toHaveText(channel)
   await expect(section.locator('strong').first()).toContainText(member)
   await expect(section.getByRole('link',{name:profile})).toHaveAttribute('href','#/members/S20/gallery?source=instagram')
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true)
 }
})
