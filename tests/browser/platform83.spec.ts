import {expect,test,type Page} from '@playwright/test'

const packs=/\/assets\/(en|ja)-[\w-]+\.json$/
const description={ko:'한 명의 WAV가 오래 보고 싶은 트리플에스의 순간을 모았어요',
en:'A collection of tripleS memories, kept by one WAV',
ja:'ひとりのWAVが少しずつ集めた、tripleSの記録です'}
const ko='한 명씩 처음 만났던 그날부터 스물넷이 함께하는 지금까지'
const en='From each first hello to all twenty-four together'
const ja='ひとりずつ出会ったあの日から 24人が揃った今まで'
async function selectLanguage(page:Page,lang:'ko'|'en'|'ja'){
  await page.locator('.language-switch button').filter({hasText:lang.toUpperCase()}).click()
  await expect(page.locator('html')).toHaveAttribute('lang',lang)
}
test.beforeEach(async({page})=>{
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/,route=>route.abort())
})

test('platform branding, on-demand locale data and responsive language controls',async({page})=>{
  const loaded:string[]=[]
  page.on('request',r=>{const m=packs.exec(r.url());if(m)loaded.push(m[1])})
  await page.goto('/#/home')
  await expect(page).toHaveTitle('THE 24TH PLATFORM')
  await expect(page.locator('.hero-copy p')).toHaveText(ko)
  expect(loaded).toEqual([])
  for(const [lang,caption] of [['en',en],['ja',ja],['ko',ko]] as const){
    await selectLanguage(page,lang)
    await expect(page.locator('.hero-copy p')).toHaveText(caption)
    for(const selector of ['[name="description"]','[property="og:description"]','[name="twitter:description"]'])
      await expect(page.locator('meta'+selector)).toHaveAttribute('content',description[lang])
    for(const width of [320,960,1024,1220]){
      await page.setViewportSize({width,height:800})
      await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1)
    }
  }
  expect(loaded).toEqual(['en','ja'])
})

test('blog can be searched in translation or Korean and keeps its original title',async({page})=>{
  const original='[tripleS] tripleS 서아 <운명의 미소녀> 포토 비하인드'
  await page.route('**/data/blog.json',async r=>{
    const data=await (await r.fetch()).json()
    await r.fulfill({json:{...data,posts:[{...data.posts[0],title:original}]}})
  })
  await page.goto('/#/home/blog')
  const input=page.locator('.blog-filters input')
  const title=page.locator('.blog-card h2')
  await expect(title).toContainText('서아')
  await selectLanguage(page,'en')
  await input.fill('My Destiny SonYo')
  await expect(title).toContainText('SeoAh')
  await input.fill('운명의 미소녀')
  await selectLanguage(page,'ja')
  await expect(title).toHaveText('ソア「運命の美少女」の舞台裏')
  await input.fill('ソア')
  await title.click()
  const modal=page.getByRole('dialog')
  await expect(modal.locator('h2')).toHaveText('ソア「運命の美少女」の舞台裏')
  await modal.locator('.source-text summary').click()
  await expect(modal.locator('.source-text p')).toHaveText(original)
})

test('media and the search worker find the same translated video',async({context,page})=>{
  const video={id:'QVr0i-CnavA',title:'애기야 크리스마스 때 뭐해?',date:'2026-12-18',members:[],kind:'official',official:true,channel:'tripleS official',rss:true}
  await context.route(/\/data\/videos\.json(\.gz)?$/,route=>route.fulfill({json:{schema:1,items:[video]}}))
  await page.goto('/?lang=en#/media')
  const title=page.locator('[data-video-id=QVr0i-CnavA] h3 button')
  await expect(title).toHaveText('Baby, what are you doing for Christmas?')
  await page.locator('.media-page .filters input').first().fill('Christmas')
  await title.click()
  await page.locator('.video-modal .source-text summary').click()
  await expect(page.locator('.video-modal .source-text p')).toHaveText(video.title)
  await page.keyboard.press('Escape')
  await page.getByRole('button',{name:'Open archive search'}).click()
  await page.locator('.command-field input').fill('Christmas')
  await expect(page.locator('.command-results')).toContainText('Baby, what are you doing for Christmas?',{timeout:12000})
  await page.keyboard.press('Escape')
  await page.locator('.media-page .filters input').first().fill('크리스마스')
  await selectLanguage(page,'ja')
  await expect(title).toHaveText('ねえ、クリスマスは何してる？')
  await selectLanguage(page,'ko')
  await expect(title).toHaveText(video.title)
  expect(new URL(page.url()).searchParams.has('lang')).toBe(false)
})

test('language download can recover without leaving the page',async({page})=>{
  let first=true
  await page.route(packs,r=>{
    if(!first)return r.continue()
    first=false
    return r.fulfill({status:503,body:''})
  })
  await page.goto('/#/home')
  await selectLanguage(page,'en')
  const warning=page.locator('.persist-note').filter({hasText:'Some translations could not be loaded'})
  await expect(warning).toBeVisible()
  await warning.getByRole('button').click()
  await expect(warning).toHaveCount(0)
  await expect(page.locator('.hero-copy p')).toHaveText(en)
})

test('Instagram captions, search, and original text follow the language switch',async({page})=>{
  const caption='나랑 학교 가자\n#tripleS #트리플에스'
  const item={id:'ArchiveTest1',kind:'image',source:'meta',day:'2026-12-07',timestamp:'2026-12-07T08:00:00.000Z',
    permalink:'https://www.instagram.com/p/ArchiveTest1/',caption,assets:[{kind:'image',preview:'https://scontent.cdninstagram.com/v/preview.webp'}]}
  await page.route('**/data/instagram.json',route=>route.fulfill({json:{schema:1,account:'triplescosmos',syncedAt:item.timestamp,items:[item]}}))
  await page.goto('/#/media/instagram')
  const title=page.locator('.instagram-card h3 button').first()
  await expect(title).toHaveText('나랑 학교 가자')
  await selectLanguage(page,'en')
  await page.locator('.instagram-controls input').fill('school')
  await expect(title).toHaveText('Let’s go to school together')
  await page.locator('.instagram-controls input').fill('학교')
  await selectLanguage(page,'ja')
  await expect(title).toHaveText('一緒に学校へ行こう')
  await title.click()
  await page.locator('.instagram-dialog .source-text summary').click()
  await expect(page.locator('.instagram-dialog .source-text p')).toHaveText(caption)
})

test('a late pack cannot override a newer language choice',async({page})=>{
  let finish!:()=>void
  const gate=new Promise<void>(resolve=>{finish=resolve})
  const english=/\/assets\/en-[\w-]+\.json$/
  await page.route(english,async r=>{await gate;await r.continue()})
  await page.goto('/#/home')
  const pending=page.waitForRequest(english)
  await page.getByRole('button',{name:'English',exact:true}).click()
  await pending
  const finished=page.waitForResponse(english)
  try{await selectLanguage(page,'ja')}finally{finish()}
  await (await finished).finished()
  await expect(page.locator('.hero-copy p')).toHaveText(ja)
  await page.reload()
  await expect(page.locator('.hero-copy p')).toHaveText(ja)
})

test('18.7 journal finds real mentions, saves individual photos and restores the HAUS frame',async({page})=>{
  await page.route('https://cdn.publishingkit.net/**',route=>route.fulfill({
    path:'public/media/haus/lit-pop.webp',contentType:'image/webp',headers:{'Access-Control-Allow-Origin':'*'}
  }))
  const requests:string[]=[]
  page.on('request',r=>requests.push(new URL(r.url()).pathname))
  await page.goto('/#/home/blog')
  const search=page.locator('.blog-filters input')
  await expect(search).toBeVisible()
  expect(requests.some(s=>s.includes('/blog.find-'))).toBe(false)
  await search.fill('S20')
  await expect(page.locator('.evidence187').filter({hasText:'본문'}).first()).toBeVisible()
  const text=await page.locator('.blog-summary strong').innerText()
  await search.fill('ShiOn')
  await expect(page.locator('.blog-summary strong')).toHaveText(text)
  await page.locator('.blog-summary .subset187').click()
  await expect(page.locator('.blog-card').first()).toBeVisible()
  await expect(page.locator('.evidence187[data-tagged="false"]')).toHaveCount(0)
  await page.locator('.blog-card a').first().click()
  const modal=page.locator('dialog.blog-reader')
  await expect(modal.locator('.proof187')).toContainText('S20')
  await page.keyboard.press('Escape')
  await page.goto('/#/home/blog/785419?i=1')
  await expect(modal.locator('.related187 a[href*="EQIlSl7oXB0"]')).toHaveText('본편')
  await expect(modal.locator('.related187 a[href*="yUdr0VLn3bg"]')).toHaveCount(0)
  await modal.locator('.switch187').click()
  await expect(modal.locator('.sheet187 button')).toHaveCount(6)
  await modal.locator('.sheet187 button').nth(3).click()
  await expect(modal.locator('.blog-controls select')).toHaveValue('4')
  await modal.locator('.zoom187 button').nth(2).click()
  await expect(modal.locator('.reset187')).toContainText('150%')
  await modal.locator('.zoom187 button').last().click()
  await expect(modal).toHaveClass(/full187/)
  await modal.locator('.zoom187 button').last().click()
  const buttons=modal.locator('.actions187 button')
  for(let i=0;i<3;i++){
    await buttons.nth(i).click()
    await expect(buttons.nth(i)).toHaveAttribute('aria-pressed','true')
  }
  await page.keyboard.press('Escape')
  await page.reload()
  await page.locator('.resume187').click()
  await expect(modal.locator('.blog-controls select')).toHaveValue('4')
  await expect(modal.locator('.actions187 [aria-pressed="true"]')).toHaveCount(3)
  await modal.locator('.proof187 a[href*="/haus/"]').click()
  await expect(page.locator('.hsBlog187')).toContainText('#4')
  await page.locator('.hsBlog187 button').click()
  await expect(page.locator('.hsBlog187')).toHaveCount(0)
  await page.goto('/#/home/blog?saved=1')
  await page.locator('.pick187 a').click()
  await expect(modal.locator('.blog-controls select')).toHaveValue('4')
  await expect(buttons.nth(2)).toHaveAttribute('aria-pressed','false')
  await modal.locator('.proof187 a[href*="/photos?"]').click()
  await expect(page.locator('.rollGrid>*').first()).toBeVisible()
  expect(requests.filter(s=>s.includes('/blog.find-'))).toHaveLength(1)
})
