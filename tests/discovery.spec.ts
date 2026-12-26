import { expect, test } from '@playwright/test'

test('publishes the calculator and methodology in HTML for crawlers', async ({
  page,
  request,
}) => {
  const crawler = await request.get('/', {
    headers: { 'User-Agent': 'OAI-SearchBot' },
  })
  expect(crawler.ok()).toBe(true)
  expect(await crawler.text()).toContain('Как считается результат')

  await page.goto('/')
  const schema = JSON.parse(
    (await page.locator('script[type="application/ld+json"]').textContent()) ??
      '{}',
  )
  expect(schema).toMatchObject({
    '@type': 'WebApplication',
    inLanguage: 'ru',
    offers: { price: 0 },
  })

  const robots = await request.get('/robots.txt')
  expect(robots.ok()).toBe(true)
  const directives = await robots.text()
  expect(directives).toContain('User-agent: *\nAllow: /')

  const guide = await request.get('/llms.txt')
  expect(guide.ok()).toBe(true)
  expect(await guide.text()).toContain('Годовые ставки делятся на 12')

  const canonical = page.locator('link[rel="canonical"]')
  if (await canonical.count()) {
    const url = await canonical.getAttribute('href')
    const sitemap = await request.get('/sitemap.xml')
    expect(sitemap.ok()).toBe(true)
    expect(await sitemap.text()).toContain('<loc>' + url + '</loc>')
    expect(directives).toContain('Sitemap: ' + new URL('sitemap.xml', url!))
    expect(schema.url).toBe(url)
  } else {
    expect(directives).not.toContain('Sitemap:')
    expect(schema.url).toBeUndefined()
  }
})
