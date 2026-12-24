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
      await expect(page.locator('.result-value .rubles-exact')).toHaveText(
        '2 009 863 ₽',
      )
      await expect(page.locator('.comparison .baseline strong')).toHaveText(
        '30 лет',
      )
      await expect(page.locator('.coverage strong')).toContainText(
        'Ипотека закрывается раньше',
      )
      await page.getByLabel('Уже накоплено').fill('5000000')
      await expect(page.locator('.coverage strong')).toContainText(
        'Через 3 года 5 мес.',
      )
      await page.getByLabel('Уже накоплено').fill('5500000')
      await expect(page.locator('.coverage strong')).toContainText(
        'С первого месяца',
      )
      await page.getByLabel('Уже накоплено').fill('0')
      await expect(page.getByLabel('Платёж по ипотеке')).toHaveValue(
        /^36\s001,45$/,
      )
      await page.getByRole('button', { name: '3 000 ₽' }).click()
      await expect(page.locator('.result-value .rubles-exact')).not.toHaveText(
        '2 009 863 ₽',
      )
      await expect(page.locator('.comparison .baseline strong')).toHaveText(
        '30 лет',
      )

      await page.getByLabel('Платёж по ипотеке').fill('50000')
      await expect(page.locator('.comparison .baseline strong')).not.toHaveText(
        '30 лет',
      )
      await page.getByRole('button', { name: 'Рассчитать снова' }).click()
      await expect(page.locator('.comparison .baseline strong')).toHaveText(
        '30 лет',
      )
      await page.getByLabel('Осталось платить').fill('25')
      await expect(page.locator('.comparison .baseline strong')).toHaveText(
        '25 лет',
      )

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
      await expect(page.locator('.comparison .baseline strong')).toHaveText(
        '25 лет',
      )
      await page
        .getByRole('link', { name: 'Настроить стратегию под себя' })
        .click()
      await expect(phaseOne).toHaveValue('4500')
      await page.getByRole('button', { name: 'Сбросить настройки' }).click()
      await page.getByRole('button', { name: 'Сбросить', exact: true }).click()
      await expect(page.locator('.comparison .baseline strong')).toHaveText(
        '30 лет',
      )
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
  await expect(page.locator('.result-value .rubles-exact')).toHaveText(
    '2 009 863 ₽',
  )
  await context.close()
})

test('switches both duration fields without changing the scenario', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 900 })
  await page.goto('/')
  const term = page.getByLabel('Осталось платить')
  const horizon = page.getByLabel('Период расчёта', { exact: true })
  const payment = page.getByLabel('Платёж по ипотеке')
  const normalTerm = page.locator('.comparison .baseline strong')
  const result = page.locator('.result-value .rubles-exact')
  const selectUnit = async (label: string, value: 'Лет' | 'Месяцев') => {
    await page.getByRole('combobox', { name: label }).click()
    await page.getByRole('option', { name: value, exact: true }).click()
  }

  await selectUnit('Единицы оставшегося срока', 'Месяцев')
  await expect(term).toHaveValue('360')
  await expect(payment).toHaveValue(/^36\s001,45$/)
  await term.fill('334')
  const automaticPayment = await payment.inputValue()
  await selectUnit('Единицы оставшегося срока', 'Лет')
  await expect(term).toHaveValue('27 лет 10 мес.')
  await expect(normalTerm).toHaveText('27 лет 10 мес.')
  await expect(payment).toHaveValue(automaticPayment)

  await payment.fill('40000')
  await selectUnit('Единицы оставшегося срока', 'Месяцев')
  await expect(term).toHaveValue('334')
  await expect(payment).toHaveValue('40000')

  const savings = await result.innerText()
  await selectUnit('Единицы периода расчёта', 'Месяцев')
  await expect(horizon).toHaveValue('360')
  await expect(result).toHaveText(savings)
  await horizon.fill('334')
  await selectUnit('Единицы периода расчёта', 'Лет')
  await expect(horizon).toHaveValue('27 лет 10 мес.')
  await page.reload()
  await expect(horizon).toHaveValue('27 лет 10 мес.')
  await expect(payment).toHaveValue('40000')
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(360)
})

test('animates the amount, keeps the sticky comparison in sync, and remembers theme', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 900 })
  await page.emulateMedia({
    reducedMotion: 'no-preference',
    colorScheme: 'dark',
  })
  await page.goto('/')
  const root = page.locator('html')
  await expect(root).toHaveAttribute('data-mantine-color-scheme', 'light')
  await expect(page.locator('.results-grid number-flow-react')).toHaveCount(1)
  await expect(page.locator('.result-value .rubles')).toHaveAttribute(
    'data-live',
    'true',
  )
  await page.getByRole('button', { name: '5 000 ₽' }).click()
  await expect(page.locator('.result-value .rubles-exact')).toHaveText(
    '1 237 091 ₽',
  )
  await page.getByRole('link', { name: 'Настроить стратегию под себя' }).click()
  const dock = page.getByRole('complementary', { name: 'Текущий результат' })
  await expect(dock).toHaveAttribute('data-visible', 'true')
  await expect(dock.locator('.rubles-exact')).toHaveText('1 237 091 ₽')
  await expect(dock.locator('.baseline strong')).toHaveText('30 лет')
  const phase = page
    .locator('.phase')
    .first()
    .getByLabel('Могу откладывать в месяц')
  await phase.fill('10000')
  await expect(dock.locator('.rubles-exact')).toHaveText('2 009 863 ₽')
  await dock.getByRole('link', { name: 'К расчёту' }).click()
  await expect(dock).toHaveAttribute('data-visible', 'false')
  await page.getByRole('button', { name: 'Включить тёмную тему' }).click()
  await expect(root).toHaveAttribute('data-mantine-color-scheme', 'dark')
  await page.reload()
  await expect(root).toHaveAttribute('data-mantine-color-scheme', 'dark')
})
