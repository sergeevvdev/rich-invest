import { expect, test, type Page } from '@playwright/test'

const next = (page: Page) => page.getByRole('button', { name: /Далее/ }).click()
const finish = (page: Page) =>
  page.getByRole('button', { name: /Завершить/ }).click()
const edit = (page: Page, name: string) =>
  page
    .locator('.fold-triggers')
    .getByRole('button', { name: new RegExp(name) })
    .click()
const customize = (page: Page) =>
  page.getByRole('button', { name: 'Настроить под себя' }).click()
const amount = (page: Page) => page.locator('.result-value .rubles-exact')
const baseline = (page: Page) => page.locator('.reference strong')

for (const width of [1440, 360]) {
  test.describe(`calculator at ${width}px`, () => {
    test.use({ viewport: { width, height: 900 }, reducedMotion: 'reduce' })

    test('calculates, edits a strategy, opens details, and restores state', async ({
      page,
    }) => {
      const errors: string[] = []
      page.on('pageerror', (error) => errors.push(error.message))
      await page.goto('/')
      await expect(amount(page)).toHaveText('2 009 863 ₽')
      await expect(baseline(page)).toHaveText('30 лет')
      await expect(page.locator('.milestone')).toContainText(
        'Ипотека закрывается раньше',
      )

      const payment = page.getByLabel('Платёж по ипотеке')
      await expect(payment).toHaveValue(/^36\s001,45$/)
      await payment.fill('50000')
      await expect(baseline(page)).not.toHaveText('30 лет')
      await page.getByRole('button', { name: 'Рассчитать снова' }).click()
      await expect(baseline(page)).toHaveText('30 лет')
      await next(page)
      await page.getByLabel('Уже накоплено').fill('5000000')
      await expect(page.locator('.milestone')).toContainText(
        'Через 3 года 5 мес.',
      )
      await page.getByLabel('Уже накоплено').fill('5500000')
      await expect(page.locator('.milestone')).toContainText('С первого месяца')
      await page.getByLabel('Уже накоплено').fill('0')
      await page.getByRole('button', { name: '3 000 ₽' }).click()
      await expect(amount(page)).not.toHaveText('2 009 863 ₽')
      await expect(baseline(page)).toHaveText('30 лет')
      await page.getByRole('button', { name: /Назад/ }).click()
      await page.getByLabel('Осталось платить').fill('25')
      await expect(baseline(page)).toHaveText('25 лет')
      await next(page)
      await next(page)
      await finish(page)

      await expect(
        page.locator('.fold-triggers [aria-expanded=true]'),
      ).toHaveCount(0)
      await edit(page, 'Капитал')
      await expect(page.getByLabel('Могу откладывать в месяц')).toHaveValue(
        '3 000',
      )
      await edit(page, 'Стратегия')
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
      await page
        .getByRole('button', { name: 'Пока платите сами', exact: true })
        .click()
      await expect(phaseOne).toHaveValue('4500')

      await page.getByRole('button', { name: 'Свернуть', exact: true }).click()
      await expect(page.locator('#edit-2')).toBeFocused()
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
      await expect(baseline(page)).toHaveText('25 лет')
      await next(page)
      await next(page)
      await finish(page)
      await edit(page, 'Стратегия')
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

  await next(page)
  const savings = await amount(page).textContent()
  await selectUnit('Единицы периода расчёта', 'Месяцев')
  await expect(horizon).toHaveValue('360')
  expect(await amount(page).textContent()).toBe(savings)
  await horizon.fill('334')
  await selectUnit('Единицы периода расчёта', 'Лет')
  await expect(horizon).toHaveValue('27 лет 10 мес.')
  await page.reload()
  await expect(payment).toHaveValue('40000')
  await next(page)
  await expect(horizon).toHaveValue('27 лет 10 мес.')
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(360)
})

test('animates the amount, keeps the mobile comparison in sync, and remembers theme', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 900 })
  await page.emulateMedia({
    reducedMotion: 'no-preference',
    colorScheme: 'dark',
  })
  await page.goto('/')
  const root = page.locator('html')
  await expect(root).toHaveAttribute('data-mantine-color-scheme', 'dark')
  await expect(page.locator('#result number-flow-react')).toHaveCount(1)
  await expect(page.locator('.result-value .rubles')).toHaveAttribute(
    'data-live',
    'true',
  )
  await next(page)
  await page.getByRole('button', { name: '5 000 ₽' }).click()
  const result = page.getByRole('region', { name: 'Результат расчёта' })
  await expect(amount(page)).toHaveText('1 237 091 ₽')
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
  await expect(result).toHaveAttribute('data-compact', 'false')
  const fullHeight = await result.evaluate((card) => card.offsetHeight)
  await page.locator('.summary-slot').evaluate((slot) => {
    window.scrollBy({
      top: slot.getBoundingClientRect().bottom - 50,
      behavior: 'instant',
    })
  })
  await expect(result).toHaveAttribute('data-compact', 'true')
  await expect(
    result.getByText('Останется после закрытия ипотеки'),
  ).toBeVisible()
  await expect(result.getByText('С вашей стратегией')).toBeVisible()
  await expect(result.getByText('Только платёж по графику')).toBeVisible()
  await expect(result.getByText(/доход покроет весь платёж/)).toBeVisible()
  await expect(baseline(page)).toHaveText('30 лет')
  expect(await result.evaluate((card) => card.offsetHeight)).toBeLessThan(
    fullHeight,
  )
  await expect(page.locator('.result-dock')).toHaveCount(0)
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
  await expect(result).toHaveAttribute('data-compact', 'false')

  await next(page)
  await finish(page)
  await edit(page, 'Стратегия')
  await customize(page)
  const phase = page.locator('#phase-1')
  await phase.getByLabel('Откладывать в месяц').fill('10000')
  await expect(amount(page)).toHaveText('2 009 863 ₽')
  await phase.getByLabel('Куда направлять доход?').click()
  await page.getByRole('option', { name: 'Оставить в капитале' }).click()
  await expect(amount(page)).toHaveText('5 662 533 ₽')
  await page.getByRole('button', { name: 'Вернуть правила шаблона' }).click()
  await expect(amount(page)).toHaveText('2 009 863 ₽')
  await page.getByRole('button', { name: 'Включить светлую тему' }).click()
  await expect(root).toHaveAttribute('data-mantine-color-scheme', 'light')
  await page.reload()
  await expect(root).toHaveAttribute('data-mantine-color-scheme', 'light')
})

test('keeps scrolling independent of the steps and lets a sphere pulse finish', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.addInitScript(() => {
    const gradient = CanvasRenderingContext2D.prototype.createLinearGradient
    CanvasRenderingContext2D.prototype.createLinearGradient = function (
      ...points
    ) {
      if (this.canvas.classList.contains('iris-canvas')) {
        this.canvas.dataset.lastPulseFrame = String(performance.now())
      }
      return gradient.apply(this, points)
    }
  })
  await page.clock.install()
  await page.goto('/')
  const canvas = page.locator('.iris-canvas')
  await expect(page.locator('.result-value .rubles')).toHaveAttribute(
    'data-live',
    'true',
  )
  await expect(canvas).toHaveCSS('opacity', '0.6')
  await expect
    .poll(() =>
      canvas.evaluate((surface: HTMLCanvasElement) => {
        const pixels = surface
          .getContext('2d')!
          .getImageData(280, 400, 180, 160).data
        return pixels.some((channel, index) => index % 4 === 3 && channel >= 25)
      }),
    )
    .toBe(true)
  await expect(canvas).not.toHaveAttribute('data-last-pulse-frame')
  await page.evaluate(() =>
    window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }),
  )
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(0)
  await expect(page.locator('#result')).toHaveAttribute('data-compact', 'true')
  await expect(page.locator('#result .reference')).toBeVisible()
  await expect(page.locator('.stepper [aria-current=step]')).toHaveText(
    /Ипотека/,
  )
  await next(page)
  const contribution = page.getByLabel('Могу откладывать в месяц')
  await contribution.fill('5000')
  await expect(amount(page)).toHaveText('1 237 091 ₽')
  await page.clock.runFor(250)
  const firstFrame = Number(await canvas.getAttribute('data-last-pulse-frame'))
  expect(firstFrame).toBeGreaterThan(0)
  await contribution.fill('10000')
  await expect(amount(page)).toHaveText('2 009 863 ₽')
  await page.clock.runFor(1350)
  const lastFrame = await canvas.getAttribute('data-last-pulse-frame')
  expect(Number(lastFrame) - firstFrame).toBeLessThan(1120)
  await page.clock.runFor(400)
  await expect(canvas).toHaveAttribute('data-last-pulse-frame', lastFrame!)
  await contribution.fill('5000')
  await page.clock.runFor(220)
  expect(
    Number(await canvas.getAttribute('data-last-pulse-frame')),
  ).toBeGreaterThan(Number(lastFrame))
})
