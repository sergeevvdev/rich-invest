import { accrual } from './model.js'
import { money } from './format.js'

export function validate(data) {
  const errors = {},
    values = {}
  for (const key of ['D', 'r', 'P', 'C', 'y', 'B', 'H', 'B1', 'B2', 'B3']) {
    const raw = data[key]
    if (key.length === 2 && raw === null) {
      values[key] = values.B
      continue
    }
    const digits = key === 'H' ? 0 : ['r', 'y'].includes(key) ? 4 : 2
    if (typeof raw !== 'string' || raw.length > 64) {
      errors[key] = 'Введите число длиной до 64 символов'
      continue
    }
    const match = raw
      .trim()
      .match(/^(\d+|\d{1,3}(?:[ \u00a0\u202f]\d{3})+)(?:[,.](\d+))?$/)
    if (!match || (match[2]?.length ?? 0) > digits) {
      errors[key] = digits
        ? 'Введите неотрицательное число, до ' +
          digits +
          ' знаков после запятой'
        : 'Введите целое число'
      continue
    }
    values[key] = BigInt(
      match[1].replace(/\s/g, '') + (match[2] || '').padEnd(digits, '0'),
    )
  }
  if (!['months', 'years'].includes(data.unit))
    errors.unit = 'Выберите годы или месяцы'
  if (!errors.H) {
    values.H = Number(values.H) * (data.unit === 'years' ? 12 : 1)
    if (values.H < 1 || values.H > 1200)
      errors.H = 'Допустимо от 1 месяца до 100 лет'
  }
  if (
    typeof data.rules !== 'string' ||
    !/^[cp][cp][cpo][co][co]$/.test(data.rules)
  )
    errors.rules = 'Проверьте правила фаз'
  const { D, r, P } = values
  if (D && r != null && P != null && P <= accrual(D, r))
    errors.P =
      'При введённых остатке долга и ставке проценты за первый месяц составят ' +
      money(accrual(D, r)) +
      '. Платёж должен превышать эту сумму, чтобы основной долг уменьшался.'
  return { values, errors }
}
