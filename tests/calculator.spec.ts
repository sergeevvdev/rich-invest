import { expect, test, type Page } from '@playwright/test'

const customize = (page: Page) =>
  page.getByRole('button', { name: 'Настроить под себя' }).click()
const amount = (page: Page) =>
  page.locator('#result .result-value .rubles-exact')
const baseline = (page: Page) => page.locator('#result .reference strong')

for (const width of [1440, 360]) {
  test.describe(`calculator at ${width}px`, () => {
    test.use({ viewport: { width, height: 900 }, reducedMotion: 'reduce' })

    test('calculates, edits a strategy, opens details, and restores state', async ({
      page,
    }) => {
      const errors: string[] = []
      page.on('pageerror', (error) => errors.push(error.message))
      const chartRequests: string[] = []
      page.on('request', (request) => {
        if (/\/Charts\..+\.js$/.test(request.url()))
          chartRequests.push(request.url())
      })
      await page.goto('/')
      await expect(amount(page)).toHaveText('2 009 863 ₽')
      await expect(baseline(page)).toHaveText('30 лет')
      await expect(page.locator('#result .milestone')).toContainText(
        'Ипотека закрывается раньше',
      )

      const payment = page.getByLabel('Платёж по ипотеке')
      await expect(payment).toHaveValue(/^36\s001,45$/)
      await payment.fill('50000')
      await expect(baseline(page)).not.toHaveText('30 лет')
      await page.getByRole('button', { name: 'Рассчитать снова' }).click()
      await expect(baseline(page)).toHaveText('30 лет')
      await page.getByLabel('Уже накоплено').fill('5000000')
      await expect(page.locator('#result .milestone')).toContainText(
        'Через 3 года 5 мес.',
      )
      await page.getByLabel('Уже накоплено').fill('5500000')
      await expect(page.locator('#result .milestone')).toContainText(
        'С первого месяца',
      )
      await page.getByLabel('Уже накоплено').fill('0')
      await expect(page.getByRole('button', { name: '3 000 ₽' })).toHaveCount(0)
      await page.getByLabel('Могу откладывать в месяц').fill('3 000')
      await expect(amount(page)).not.toHaveText('2 009 863 ₽')
      await expect(baseline(page)).toHaveText('30 лет')
      await page.getByLabel('Осталось платить').fill('25')
      await expect(baseline(page)).toHaveText('25 лет')

      await expect(
        page.getByRole('combobox', { name: 'Готовый вариант' }),
      ).toBeVisible()
      await expect(page.getByLabel('Могу откладывать в месяц')).toHaveValue(
        '3 000',
      )
      await customize(page)
      const phaseOne = page
        .locator('#phase-1')
        .getByLabel('Откладывать в месяц')
      await expect(phaseOne).toHaveValue('3 000')
      await phaseOne.fill('0')
      await expect(phaseOne).toHaveValue('0')
      await phaseOne.fill('')
      await phaseOne.press('Tab')
      await expect(phaseOne).toHaveValue('3 000')
      await phaseOne.fill('4500')
      await page
        .getByRole('button', { name: 'Доход покрывает платёж', exact: true })
        .click()
      await expect(
        page.locator('#phase-2').getByLabel('Откладывать в месяц'),
      ).toHaveValue('3 000')
      const phaseRows = await page
        .locator('#phase-2')
        .evaluate((phase) =>
          Array.from(
            phase.querySelectorAll('input:not([type=hidden])'),
            (input) => input.getBoundingClientRect().top,
          ),
        )
      if (width === 1440)
        expect(Math.max(...phaseRows) - Math.min(...phaseRows)).toBeLessThan(1)
      await page
        .getByRole('button', { name: 'Пока платите сами', exact: true })
        .click()
      await expect(phaseOne).toHaveValue('4500')

      await page
        .getByRole('button', { name: 'Свернуть настройки', exact: true })
        .click()
      expect(chartRequests).toEqual([])
      await page.getByRole('button', { name: 'Графики и итоги' }).click()
      await expect(
        page.getByRole('tab', { name: 'Долг и сбережения' }),
      ).toBeVisible()
      await expect(page.locator('.recharts-surface').first()).toBeVisible()
      expect(chartRequests.length).toBeGreaterThan(0)
      await expect(page.getByText(/^Ипотека закрыта через/)).toBeVisible()
      await page.getByRole('tab', { name: 'Состав сбережений' }).click()
      await expect(
        page.getByText('Сбережения на конец расчёта', { exact: true }),
      ).toBeVisible()
      const composition = page.getByRole('tabpanel', {
        name: 'Состав сбережений',
      })
      await expect(composition.locator('dd')).toHaveCount(9)
      await expect(
        composition.getByText('Весь доход от сбережений'),
      ).toBeVisible()
      await expect(
        composition.getByText('Из дохода ушло на ипотеку'),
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
      await expect(baseline(page)).toHaveText('25 лет')
      await customize(page)
      await expect(phaseOne).toHaveValue('4500')
      await page.getByRole('button', { name: 'Сбросить настройки' }).click()
      await page.getByRole('button', { name: 'Сбросить', exact: true }).click()
      await expect(baseline(page)).toHaveText('30 лет')
      expect(errors).toEqual([])
    })
  })
}

test('the example and explanatory content are available without JavaScript', async ({
  browser,
}) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    viewport: { width: 360, height: 900 },
  })
  const page = await context.newPage()
  await page.goto('/')
  await expect(
    page.getByRole('heading', {
      name: 'Как накопления помогают закрыть ипотеку',
    }),
  ).toBeVisible()
  await expect(amount(page)).toHaveText('2 009 863 ₽')
  await expect(page.locator('#result')).toBeVisible()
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
  await expect(baseline(page)).toHaveText('27 лет 10 мес.')
  await expect(payment).toHaveValue(automaticPayment)

  await payment.fill('40000')
  await selectUnit('Единицы оставшегося срока', 'Месяцев')
  await expect(term).toHaveValue('334')
  await expect(payment).toHaveValue('40000')

  const savings = await amount(page).textContent()
  await selectUnit('Единицы периода расчёта', 'Месяцев')
  await expect(horizon).toHaveValue('360')
  expect(await amount(page).textContent()).toBe(savings)
  await horizon.fill('334')
  await selectUnit('Единицы периода расчёта', 'Лет')
  await expect(horizon).toHaveValue('27 лет 10 мес.')
  await page.reload()
  await expect(payment).toHaveValue('40000')
  await expect(horizon).toHaveValue('27 лет 10 мес.')
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(360)
})

test('animates the amount, keeps the mobile comparison in sync, and remembers theme', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.setViewportSize({ width: 360, height: 900 })
  await page.emulateMedia({
    reducedMotion: 'no-preference',
    colorScheme: 'dark',
  })
  await page.goto('/')
  const root = page.locator('html')
  await expect(root).toHaveAttribute('data-mantine-color-scheme', 'light')
  await expect(page.locator('#result number-flow-react')).toHaveCount(1)
  await expect(page.locator('#result .result-value .rubles')).toHaveAttribute(
    'data-live',
    'true',
  )
  await page.getByLabel('Могу откладывать в месяц').fill('5 000')
  const result = page.locator('#result')
  const compact = page.locator('#compact-result')
  await expect(amount(page)).toHaveText('1 237 091 ₽')
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
  await expect(compact).toHaveAttribute('data-visible', 'false')
  const fullHeight = await result.evaluate((card) => card.offsetHeight)
  await result.evaluate((card) => {
    window.scrollBy({
      top: card.getBoundingClientRect().bottom + 8,
      behavior: 'instant',
    })
  })
  await expect(compact).toHaveAttribute('data-visible', 'true')
  await expect(compact).toBeInViewport()
  await expect(compact.locator('number-flow-react')).toHaveCount(1)
  await expect(compact.locator('.rubles')).toHaveAttribute('data-live', 'true')
  await expect(compact.locator('.rubles-exact')).toHaveText('1 237 091 ₽')
  await expect(
    compact.getByText('Останется после закрытия ипотеки'),
  ).toBeVisible()
  await expect(compact.getByText('С вашей стратегией')).toBeVisible()
  await expect(compact.getByText('Только платёж по графику')).toBeVisible()
  await expect(compact.locator('.milestone')).toHaveText(
    'Ипотека закрывается раньше, чем доход сможет покрыть весь платёж.',
  )
  expect(await compact.evaluate((card) => card.offsetHeight)).toBeLessThan(
    fullHeight,
  )
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
  await expect(compact).toBeHidden()

  await customize(page)
  const phase = page.locator('#phase-1')
  await phase.getByLabel('Откладывать в месяц').fill('10000')
  await expect(amount(page)).toHaveText('2 009 863 ₽')
  await phase.getByLabel('Доход от сбережений').click()
  await page.getByRole('option', { name: 'Пополнить сбережения' }).click()
  await expect(amount(page)).toHaveText('5 662 533 ₽')
  await page.getByRole('button', { name: 'Вернуть правила стратегии' }).click()
  await expect(amount(page)).toHaveText('2 009 863 ₽')
  await page.getByRole('button', { name: 'Включить тёмную тему' }).click()
  await expect(root).toHaveAttribute('data-mantine-color-scheme', 'dark')
  await page.reload()
  await expect(root).toHaveAttribute('data-mantine-color-scheme', 'dark')
  await page.getByRole('button', { name: 'Включить светлую тему' }).click()
  await expect(root).toHaveAttribute('data-mantine-color-scheme', 'light')
  expect(errors).toEqual([])
})

test('shows the compact result when the duration tracks approach the top', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  const full = page.locator('#result')
  const compact = page.locator('#compact-result')
  await expect(page.locator('.iris-canvas')).toHaveCount(0)
  await expect(compact).toBeHidden()
  await page
    .getByRole('button', { name: 'Подробный расчёт по месяцам' })
    .click()
  const tracks = full.locator('.result-comparison')
  const edge = await tracks.evaluate(
    (card) => card.getBoundingClientRect().bottom + scrollY,
  )
  const scroll = (top: number) =>
    page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), top)
  await scroll(edge - 124)
  await expect(tracks).toBeInViewport()
  await expect(compact).toBeHidden()
  await scroll(edge - 116)
  await expect(tracks).toBeInViewport()
  await expect(full).toBeInViewport()
  await expect(compact).toBeInViewport()
  await scroll(edge - 124)
  await expect(compact).toBeHidden()
  await expect(tracks).toBeInViewport()
})
