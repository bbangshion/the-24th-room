import { test, expect } from '@playwright/test'
test('private signed pair persists separately and an invalid replacement preserves both prints', async ({
  page,
}) => {
  await page.addInitScript(() => localStorage.setItem('24th.opened.4', '1'))
  await page.goto('/#/home/haus/mine?panel=signed')
  const panel = page.locator('.hsSigned')
  const jpeg = await page.evaluate(
    () => document.createElement('canvas').toDataURL('image/jpeg').split(',')[1],
  )
  const image = (memberId: string) => ({ memberId, jpeg, quad: [0, 0, 1, 0, 1, 1, 0, 1] })
  const bundle = (prints: unknown[]) => ({
    name: 'pair.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ format: 'haus-pair-1', prints })),
  })
  const input = panel.getByLabel('사인 폴라 묶음')
  await input.setInputFiles(bundle([image('S01'), image('S02')]))
  await expect(panel.locator('img')).toHaveCount(2)
  await page.reload()
  await expect(panel.locator('img').last()).toHaveAttribute('src', /^blob:/)
  await panel.locator('img').first().click()
  await expect(panel.locator('img')).toHaveCount(1)
  await panel.getByText('나란히 보기').click()
  page.on('dialog', (dialog) => dialog.accept())
  await input.setInputFiles(bundle([image('S03'), { ...image('S04'), jpeg: 'https://example.com' }]))
  await expect(panel.getByRole('status')).toContainText('불러오지 못했어요')
  const home = await page.evaluate(() => JSON.parse(localStorage.getItem('wav15.haus.v1.device')!))
  expect(home.wall.slots).toHaveLength(0)
  expect(home.signed.map((s: { memberId: string }) => s.memberId)).toEqual(['S01', 'S02'])
  await panel.getByText('내리기').click()
  await expect(panel.locator('img')).toHaveCount(1)
})
