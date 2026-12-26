import {test,expect} from '@playwright/test'
import {readFileSync} from 'node:fs'
import type {BlogPost} from '../../src/data/officialBlog'
import {briefTitle,postDay,postLink} from '../../src/data/officialBlog'
const posts:BlogPost[]=JSON.parse(readFileSync('content/official-blog.json','utf8')).posts
const post=posts.find(p=>p.photos.length>3)!
test.beforeEach(async({page})=>{
  await page.route(/^https:\/\//,r=>r.abort())
})
test('Home tab loads albums on demand and keeps search while moving through the lightbox',async({page})=>{
  const loaded:string[]=[]
  page.on('request',r=>loaded.push(new URL(r.url()).pathname))
  await page.goto('/#/home')
  await expect(page.locator('.hero')).toBeVisible()
  expect(loaded.some(path=>path.includes('/data/blog'))).toBe(false)
  await page.locator(".inside24 summary").first().click()
  await page.locator('.home-sections a[href="#/home/blog"]').click()
  const cards=page.locator('.blog-card')
  await expect(cards).toHaveCount(Math.min(12,posts.length))
  expect(loaded.includes('/data/blog.json')).toBe(true)
  expect(loaded.some(path=>path.includes('/data/blog/'))).toBe(false)
  await expect(page.locator('.blog-summary')).toContainText(posts.reduce((s,x)=>s+x.photos.length,0).toLocaleString('ko-KR'))
  const date=postDay(post)
  await page.getByLabel('월 선택').selectOption(date.slice(0,7))
  await page.getByLabel('날짜 선택').selectOption(date)
  await page.getByLabel('글 정렬').selectOption('title')
  const q=page.locator('.blog-filters input')
  await q.fill(briefTitle(post.title).slice(0,100))
  const item=page.locator('.blog-card a[href*="/'+post.id+'?"]')
  await expect(item).toBeVisible()
  await item.click()
  const modal=page.getByRole('dialog')
  await expect(modal).toBeVisible()
  await expect(modal.locator('h2')).toHaveText(post.title)
  await expect(modal.getByText('공식 글 보기')).toHaveAttribute('href',postLink(post))
  await expect(modal.getByText('사진 원본')).toHaveAttribute('href',post.photos[0])
  await modal.getByRole('button',{name:'다음 사진 보기'}).click()
  await expect(modal.getByText('사진 원본')).toHaveAttribute('href',post.photos[1])
  await page.keyboard.press('ArrowRight')
  await expect(modal.getByText('사진 원본')).toHaveAttribute('href',post.photos[2])
  expect(loaded.filter(path=>path.includes('/data/blog/'))).toHaveLength(1)
  await page.reload()
  await expect(modal.getByText('사진 원본')).toHaveAttribute('href',post.photos[2])
  await modal.getByLabel('사진 번호').selectOption('1')
  await expect(modal.getByRole('button',{name:'앞 사진'})).toBeDisabled()
  await expect(modal).toContainText('공식 글에서 사진을 확인해 주세요')
  await page.keyboard.press('Escape')
  await expect(modal).toHaveCount(0)
  await expect(q).toHaveValue(briefTitle(post.title).slice(0,100))
  await q.fill('no-content-2099-unknown')
  await expect(page.locator('.blog .empty')).toBeVisible()
  await page.getByRole('button',{name:'조건 지우기'}).click()
  await expect(cards).toHaveCount(Math.min(12,posts.length))
  if(posts.length>12){
    await page.locator('.blog .pagination button').last().click()
    await expect(page).toHaveURL(/p=2/)
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true)
})
test('A broken index can recover, and small screens fit in all languages',async({page})=>{
  let first=true
  await page.route('**/data/blog.json',r=>{
    if(!first)return r.continue()
    first=false
    return r.fulfill({status:200,json:{schema:1,posts:[]}})
  })
  await page.goto('/#/home/blog')
  await page.locator('.blog .empty button').click()
  await expect(page.locator('.blog-card').first()).toBeVisible()
  await page.setViewportSize({width:320,height:680})
  for(const [language,title] of [['English','Official blog'],['日本語','公式ブログ'],['한국어','공식 블로그']]){
    await page.getByRole('button',{name:language,exact:true}).first().click()
    await expect(page.locator('#blog-title')).toHaveText(title)
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true)
  }
})

