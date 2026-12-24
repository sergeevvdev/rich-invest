import { cpSync, readdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
for (const file of readdirSync('src').filter((x) => x.endsWith('.js')))
  execFileSync(process.execPath, ['--check', 'src/' + file])
cpSync('src', 'dist', { recursive: true })
