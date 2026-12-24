const fmt = new Intl.NumberFormat('ru-RU')
export function money(n) {
  return n == null
    ? '—'
    : fmt.format(n / 100n) + ',' + String(n % 100n).padStart(2, '0') + ' ₽'
}
export function duration(m) {
  const years = Math.floor(m / 12)
  const suffix = new Intl.PluralRules('ru').select(years)
  return [
    years && years + ' ' + { one: 'год', few: 'года', many: 'лет' }[suffix],
    (m % 12 || !years) && (m % 12) + ' мес.',
  ]
    .filter(Boolean)
    .join(' ')
}
