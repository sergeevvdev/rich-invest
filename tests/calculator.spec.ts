import { expect, test } from '@playwright/test'

for (const width of [1440, 360]) {
  test.describe(`calculator at ${width}px`, () => {
    test.use({ viewport: { width, height: 900 } })

    test('calculates, edits a strategy, opens details, and restores state', async ({
      page,
    }) => {
      const errors: string[] = []
      page.on('pageerror', (error) => errors.push(error.message))
      await page.goto('/')
      await expect(page.locator('.result-value')).toHaveText('2 009 863 ₽')
      await expect(page.locator('.baseline strong')).toHaveText('30 лет')
      await expect(page.locator('.coverage strong')).toHaveText(
        'Ипотека закрывается раньше',
      )
      await page.getByLabel('Уже накоплено').fill('5000000')
      await expect(page.locator('.coverage strong')).toHaveText(
        'Через 3 года 5 мес.',
      )
      await page.getByLabel('Уже накоплено').fill('5500000')
      await expect(page.locator('.coverage strong')).toHaveText(
        'С первого месяца',
      )
      await page.getByLabel('Уже накоплено').fill('0')
      await expect(page.getByLabel('Платёж по ипотеке')).toHaveValue(
        /^36\s001,45$/,
      )
      await page.getByRole('button', { name: '3 000 ₽' }).click()
      await expect(page.locator('.result-value')).not.toHaveText('2 009 863 ₽')
      await expect(page.locator('.baseline strong')).toHaveText('30 лет')

      await page.getByLabel('Платёж по ипотеке').fill('50000')
      await expect(page.locator('.baseline strong')).not.toHaveText('30 лет')
      await page.getByRole('button', { name: 'Рассчитать снова' }).click()
      await expect(page.locator('.baseline strong')).toHaveText('30 лет')
      await page.getByLabel('Осталось платить').fill('25')
      await expect(page.locator('.baseline strong')).toHaveText('25 лет')

      await page
        .getByRole('link', { name: 'Настроить стратегию под себя' })
        .click()
      const phaseOne = page
        .locator('.phase')
        .first()
        .getByLabel('Могу откладывать в месяц')
      await expect(phaseOne).toHaveValue('3 000')
      await phaseOne.fill('0')
      await expect(phaseOne).toHaveValue('0')
      await phaseOne.fill('')
      await phaseOne.press('Tab')
      await expect(phaseOne).toHaveValue('3 000')
      await phaseOne.fill('4500')

      await page.getByRole('button', { name: 'Графики и итоги' }).click()
      await expect(
        page.getByRole('tab', { name: 'Долг и сбережения' }),
      ).toBeVisible()
      await expect(page.locator('.recharts-surface').first()).toBeVisible()
      await page.getByRole('tab', { name: 'Состав сбережений' }).click()
      await expect(
        page.getByText('Сбережения на конец расчёта', { exact: true }),
      ).toBeVisible()

      await page
        .getByRole('button', { name: 'Подробный расчёт по месяцам' })
        .click()
      await expect(page.locator('#monthly-table thead th')).toHaveCount(8)
      await expect(page.locator('#monthly-table tbody tr')).toHaveCount(360)
      await page.getByRole('button', { name: 'Показать все столбцы' }).click()
      await expect(page.locator('#monthly-table thead th')).toHaveCount(17)
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width)

      await page.reload()
      await expect(page.locator('.baseline strong')).toHaveText('25 лет')
      await page
        .getByRole('link', { name: 'Настроить стратегию под себя' })
        .click()
      await expect(phaseOne).toHaveValue('4500')
      await page.getByRole('button', { name: 'Сбросить настройки' }).click()
      await page.getByRole('button', { name: 'Сбросить', exact: true }).click()
      await expect(page.locator('.baseline strong')).toHaveText('30 лет')
      expect(errors).toEqual([])
    })
  })
}

test('the example and explanatory content are available without JavaScript', async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false })
  const page = await context.newPage()
  await page.goto('/')
  await expect(
    page.getByRole('heading', {
      name: 'Как накопления помогают закрыть ипотеку',
    }),
  ).toBeVisible()
  await expect(page.locator('.result-value')).toHaveText('2 009 863 ₽')
  await context.close()
})
