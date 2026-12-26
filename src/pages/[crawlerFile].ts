import { site } from 'astro:config/server'
import type { APIRoute, GetStaticPaths } from 'astro'
import { calculatorName, description, guide } from '../content/calculator'

const homepage = site && new URL('/', site).href

type Document = {
  body: string
  contentType?: string
}

type CrawlerRoute = { params: { crawlerFile: string }; props: Document }

export const getStaticPaths: GetStaticPaths = () => {
  const robots = ['User-agent: *', 'Allow: /']
  const routes: CrawlerRoute[] = []

  if (homepage) {
    robots.push('Sitemap: ' + new URL('sitemap.xml', homepage))
    routes.push({
      params: { crawlerFile: 'sitemap.xml' },
      props: {
        contentType: 'application/xml',
        body:
          '<?xml version="1.0" encoding="UTF-8"?>\n' +
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
          '<url><loc>' +
          homepage +
          '</loc></url></urlset>\n',
      },
    })
  }

  routes.push(
    {
      params: { crawlerFile: 'robots.txt' },
      props: { body: robots.join('\n') + '\n' },
    },
    {
      params: { crawlerFile: 'llms.txt' },
      props: {
        body:
          [
            '# ' + calculatorName,
            '> ' + description,
            '## Калькулятор',
            '- [Калькулятор и описание расчёта](' + (homepage ?? '/') + ')',
            guide.method,
            guide.limits,
          ].join('\n\n') + '\n',
      },
    },
  )
  return routes
}

export const GET: APIRoute<Document> = ({ props }) =>
  new Response(props.body, {
    headers: {
      'Content-Type': (props.contentType ?? 'text/plain') + '; charset=utf-8',
    },
  })
