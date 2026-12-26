import { expect, test } from 'vitest'
import { convertDuration, toMonths } from '../src/domain/mortgage/validate'

test('converts whole years and retains leftover months in the years field', () => {
  expect(convertDuration('30', 'years', 'months')).toBe('360')
  expect(convertDuration('360', 'months', 'years')).toBe('30')
  expect(convertDuration('334', 'months', 'years')).toBe('27 лет 10 мес.')
  expect(convertDuration('334', 'months', 'months')).toBe('334')
  expect(convertDuration('9', 'months', 'years')).toBe('9 мес.')
})

test('round-trips every supported term in months without loss', () => {
  for (let month = 1; month <= 1200; month++) {
    const years = convertDuration(String(month), 'months', 'years')
    expect(toMonths(years, 'years')).toBe(month)
    expect(convertDuration(years, 'years', 'months')).toBe(String(month))
  }
})

test('retains incomplete input and rejects terms outside the supported range', () => {
  expect(convertDuration('', 'years', 'months')).toBe('')
  expect(toMonths('1 год 12 мес.', 'years')).toBeNull()
  expect(toMonths('100 лет 1 мес.', 'years')).toBeNull()
  expect(toMonths('27 лет 10 мес.', 'months')).toBeNull()
})
