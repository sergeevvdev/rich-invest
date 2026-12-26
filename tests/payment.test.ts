import { expect, test } from 'vitest'
import { estimatePayment } from '../src/domain/mortgage/payment'
import { initialPayment, initialScenario } from '../src/domain/mortgage/model'
import { originalTerm } from '../src/domain/mortgage/summary'
import { parseFixed } from '../src/domain/mortgage/validate'

test('the example payment amortizes in 360 months with the model rounding', () => {
  const payment = estimatePayment(initialScenario, initialPayment)
  expect(payment.replace(/\s/g, '')).toBe('36001,45')
  const input = { D: 350000000n, r: 120000n, P: parseFixed(payment, 2)! }
  expect(originalTerm(input)).toBe(360)
  expect(originalTerm({ ...input, P: input.P - 1n })).toBe(361)
})
test('handles zero interest, months and missing debt data', () => {
  expect(
    estimatePayment(
      { D: '100', r: '0' },
      { ...initialPayment, term: '3', termUnit: 'months' },
    ),
  ).toBe('33,34')
  expect(estimatePayment({ D: '0', r: '12' }, initialPayment)).toBe('0')
  expect(estimatePayment({ D: '', r: '12' }, initialPayment)).toBe('')
  expect(
    estimatePayment({ D: '100', r: '12' }, { ...initialPayment, term: '0' }),
  ).toBe('')
})
