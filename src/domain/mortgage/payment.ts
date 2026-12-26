import { accrual, type Scenario, type PaymentOptions } from './model'
import { parseFixed, toMonths } from './validate'
import { amount } from '../../format'

export function estimatePayment(
  data: Pick<Scenario, 'D' | 'r'>,
  options: PaymentOptions,
) {
  const balance = parseFixed(data.D, 2)
  const rate = parseFixed(data.r, 4)
  const months = toMonths(options.term, options.termUnit)
  if (balance == null || rate == null) return ''
  if (balance === 0n) return '0'
  if (months == null) return ''

  // The smallest fixed payment that pays off the debt within the requested
  // term using the same monthly rounding as the simulation.
  const firstInterest = accrual(balance, rate)
  let min = firstInterest + 1n
  let max = balance + firstInterest
  while (min < max) {
    const payment = (min + max) / 2n
    let debt = balance
    for (let month = 0; month < months && debt > 0n; month++)
      debt += accrual(debt, rate) - payment
    if (debt > 0n) min = payment + 1n
    else max = payment
  }
  return amount(min)
}
