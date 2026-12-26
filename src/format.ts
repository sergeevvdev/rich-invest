const fmt = new Intl.NumberFormat('ru-RU')
const plural = new Intl.PluralRules('ru')
export function money(n: bigint | null | undefined) {
  return n == null
    ? '—'
    : fmt.format(n / 100n) + ',' + String(n % 100n).padStart(2, '0') + ' ₽'
}
export function duration(m: number) {
  const years = Math.floor(m / 12)
  const suffix = plural.select(years)
  return [
    years &&
      years +
        ' ' +
        ({ one: 'год', few: 'года' }[suffix as 'one' | 'few'] ?? 'лет'),
    (m % 12 || !years) && (m % 12) + ' мес.',
  ]
    .filter(Boolean)
    .join(' ')
}

export function amount(n: bigint) {
  return (
    fmt.format(n / 100n) +
    (n % 100n ? ',' + String(n % 100n).padStart(2, '0') : '')
  )
}
export function roundedMoney(n: bigint) {
  return fmt.format((n + 50n) / 100n) + ' ₽'
}
