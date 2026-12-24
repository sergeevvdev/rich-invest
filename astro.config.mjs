import { env } from 'node:process'
import { defineConfig } from 'astro/config'
import react from '@astrojs/react'

export default defineConfig({
  integrations: [react()],
  output: 'static',
  site: env.RICH_INVEST_SITE,
})
