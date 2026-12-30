import { test, expect } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('24th.opened.4', '1'))
  await page.emulateMedia({ reducedMotion: 'reduce' })
})

test('Weekly ink survives image load, the KST roll-over and all 24 portrait links', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-30T12:00:00+09:00'))
  await page.goto('/#/home')
  const front = page.getByTestId('wav-weekly').locator('.weFront')
  await front.scrollIntoViewIfNeeded()
  await expect(front).toHaveAttribute('href', '#/home/editions?member=S21')
  await expect.poll(() => front.locator('.weVisual img').evaluate((e: HTMLImageElement) => e.naturalWidth)).toBeGreaterThan(0)
  await expect(front.locator('strong')).toContainText('김채원')
  await expect(front.locator('strong .weFavorite')).toHaveAccessibleName('딸기')
  await expect(front.locator('.weFavorite')).toHaveText('🍓')
  await expect(front.locator('svg')).toHaveCount(0)
  await expect(front).not.toContainText('S21')
  await expect(front).toHaveCSS('--we-tint', '#C7A3E0')
  await expect(front.locator('.weLabel b')).toHaveText('Sunlit Pink')
  await front.click()
  const index = page.locator('.weEdition .weIndex a')
  await expect(index).toHaveCount(24)
  const data = await index.evaluateAll((links) => links.map(a => ({
    id: a.getAttribute('href')!.split('member=')[1],
    ink: (a as HTMLElement).style.getPropertyValue('--we-tint').trim(),
    mark: a.querySelector('.weFavorite')!.textContent,
    label: a.querySelector('.weFavorite')!.getAttribute('aria-label'),
    name: a.querySelector('.weByline')!.lastChild!.textContent!.trim(),
  })))
  for (const field of ['id','ink','mark','label','name'] as const) {
    expect(new Set(data.map(x => x[field]).filter(Boolean)).size).toBe(24)
  }
  const chooser = page.locator('.weChooser select')
  const titles = new Set<string>()
  const captions = new Set<string>()
  for (const {id, ink, mark, label, name} of data) {
    await chooser.selectOption(id)
    await expect(page.locator('.weEdition')).toHaveCSS('--we-tint', ink)
    await expect(page.locator('.weHero .weTaste .weFavorite')).toHaveAccessibleName(label!)
    await expect(page.locator('.weHero h2')).toContainText(name)
    await expect(page.locator('.weHero .weFavorite').first()).toHaveText(mark!)
    await expect(page.locator('.weIndex a[aria-current=page]')).toHaveAttribute('href', '#/home/editions?member=' + id)
    await expect(page.locator('.weHero header')).not.toContainText(id)
    titles.add(await page.locator('.weHero h1').innerText())
    captions.add(await page.locator('.weHero p').innerText())
  }
  expect(titles.size).toBe(24)
  expect(captions.size).toBe(24)
  await page.clock.setFixedTime(new Date('2027-01-04T00:01:00+09:00'))
  await page.goto('/#/home')
  await expect(front).toHaveAttribute('href', '#/home/editions?member=S19')
  await expect(front.locator('strong .weFavorite')).toHaveAccessibleName('공포 영화')
  await expect(front).toHaveCSS('--we-tint', '#52D9BB')
})

test('The portrait page keeps date, heading and actions apart on narrow and wide screens', async ({ page, isMobile }) => {
  await page.goto('/?lang=en#/home/editions?issue=0')
  await expect(page.locator('.weHero .weTaste .weFavorite')).toHaveAccessibleName('Strawberry')
  await page.evaluate(() => document.fonts.ready)
  for (const width of (isMobile ? [320, 390, 430] : [680, 1024, 1440])) {
    await page.setViewportSize({ width, height: 900 })
    const result = await page.locator('.weEdition').evaluate(root => {
      const box = (sel: string) => root.querySelector(sel)!.getBoundingClientRect()
      const art = box('.weArt'), head = box('.weHero header'), date = box('.weDateline')
      const title = box('.weHero h1'), name = box('.weHero h2'), links = box('.weMiniLinks')
      return {
        fits: root.scrollWidth <= root.clientWidth + 1,
        stacked: head.top >= art.bottom - 1,
        spaced: title.top - date.bottom >= 10 && name.top - title.bottom >= 18 &&
          links.top - box('.weHero p').bottom >= 16 && box('.weSection').top - box('.weHero').bottom >= 40,
      }
    })
    expect(result).toEqual({ fits: true, stacked: width <= 630, spaced: true })
  }
})
