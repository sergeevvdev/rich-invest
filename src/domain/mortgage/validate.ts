import {
  accrual,
  numericFields,
  type Scenario,
  type Errors,
  type CalculatedInput,
  type Unit,
} from './model'
import { duration, money } from '../../format'

export function parseFixed(raw: string | null, digits: number): bigint | null {
  if (typeof raw !== 'string' || raw.length > 64) return null
  const match = raw
    .trim()
    .match(/^(\d+|\d{1,3}(?:[ \u00a0\u202f]\d{3})+)(?:[,.](\d+))?$/)
  if (!match || (match[2]?.length ?? 0) > digits) return null
  return BigInt(
    match[1].replace(/\s/g, '') + (match[2] || '').padEnd(digits, '0'),
  )
}

export function toMonths(value: string, unit: Unit): number | null {
  const count = parseFixed(value, 0)
  let months = Number(count ?? 0) * (unit === 'years' ? 12 : 1)
  if (
    count === null &&
    unit === 'years' &&
    typeof value === 'string' &&
    value.length <= 64
  ) {
    const mixed = value
      .trim()
      .match(/^(?:(\d+)\s+(?:год|года|лет)\s+)?(\d{1,2})\s+мес\.?$/)
    if (mixed && Number(mixed[2]) < 12)
      months = Number(mixed[1] ?? 0) * 12 + Number(mixed[2])
  }
  return months >= 1 && months <= 1200 ? months : null
}

export function convertDuration(value: string, from: Unit, to: Unit): string {
  const months = toMonths(value, from)
  if (from === to || months === null) return value
  if (to === 'months') return String(months)
  return months % 12 === 0 ? String(months / 12) : duration(months)
}

type Validation =
  { input: CalculatedInput; errors?: never } | { errors: Errors; input?: never }

export function validate(data: Scenario): Validation {
  const errors: Errors = {}
  const values: Partial<Omit<CalculatedInput, 'H'>> = {}
  for (const key of numericFields) {
    if (key === 'H') continue
    const raw = data[key]
    if (key.startsWith('B') && raw === null) {
      values[key] = values.B
      continue
    }
    const digits = key === 'r' || key === 'y' ? 4 : 2
    const parsed = parseFixed(raw, digits)
    if (parsed === null) {
      errors[key] =
        typeof raw !== 'string' || raw.length > 64
          ? 'Введите число до 64 символов'
          : 'Введите 0 или число больше 0. До ' +
            digits +
            ' знаков после запятой.'
    } else {
      values[key] = parsed
    }
  }
  if (!['months', 'years'].includes(data.unit))
    errors.unit = 'Выберите годы или месяцы'
  const H = toMonths(data.H, data.unit)
  if (H === null) errors.H = 'Допустимо от 1 месяца до 100 лет'
  if (
    typeof data.rules !== 'string' ||
    !/^[cp][cp][cpo][co][co]$/.test(data.rules)
  )
    errors.rules = 'Проверьте настройки этапов'
  const { D, r, P } = values
  if (D && r != null && P != null && P <= accrual(D, r))
    errors.P =
      'Укажите платёж больше процентов за первый месяц (' +
      money(accrual(D, r)) +
      ').'
  return Object.keys(errors).length
    ? { errors }
    : { input: { ...values, H } as CalculatedInput }
}
