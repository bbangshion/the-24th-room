import {test,expect} from '@playwright/test'

test.beforeEach(async({page})=>{
  await page.route(/^https:\/\//,r=>r.abort())
})
test('Member albums request a single shard and expose real sources',async({page})=>{
  const paths:string[]=[]
  page.on('request',r=>paths.push(new URL(r.url()).pathname))
  await page.goto('/#/members/S22/gallery')
  const album=page.locator('.member-portraits')
  await expect(album.locator('.photo-card')).toHaveCount(18)
  expect(paths.some(v=>v.endsWith('/member-photos/S22.json'))).toBeTruthy()
  expect(paths.some(v=>v.endsWith('/data/archive.json'))).toBeFalsy()
  await album.getByRole('button',{name:/팬 아카이브/}).click()
  await expect(album.locator('.photo-card').first()).toBeVisible()
  await album.locator('.media-hit').first().click()
  await expect(page.locator('dialog .photo-references a').last()).toHaveAttribute('href',/^https:\/\/www.flickr.com\/photos\//)
  await page.keyboard.press('Escape')
  await album.locator('summary').click()
  await expect(album.locator('details a').first()).toHaveAttribute('href',/^https:\/\/x\.com\/.+\/media$/)
  await page.goto('/#/members/S01/gallery')
  await expect(album.locator('.photo-card')).toHaveCount(18)
  await album.getByRole('button',{name:/X 원문/}).click()
  await album.locator('.media-hit').first().click()
  await expect(page.locator('dialog a[href^="https://x.com/"]').first()).toHaveAttribute('href',/\/status\/\d+$/)
  await page.keyboard.press('Escape')
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true)
})
test('A mismatched or empty shard falls back to the validated catalogue',async({page})=>{
  await page.route('**/data/member-photos/S15.json',r=>r.fulfill({json:{schema:1,photos:[],objekts:[]}}))
  await page.goto('/#/members/S15/gallery')
  await expect(page.locator('.member-portraits .photo-card')).toHaveCount(18,{timeout:15000})
})
