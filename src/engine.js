import { validate } from './validate.js'
import { accrual } from './model.js'
import { summarize } from './summary.js'
const min = (a, b) => (a < b ? a : b)

export function simulate(data) {
  const { values: input, errors } = validate(data)
  if (Object.keys(errors).length) return { errors }
  const { P, r, y, H } = input
  let { D, C } = input
  const [income, surplus, budget, afterIncome, afterBudget] = data.rules
  const rows = []
  for (let month = 1; month <= H; month++) {
    const I = accrual(D, r),
      G = accrual(C, y)
    const phase = !D ? 3 : G >= P ? 2 : 1
    const B = input['B' + phase]
    const M = min(P, D + I),
      Mp = phase === 1 ? M : 0n,
      Mg = M - Mp
    const incomeRule = phase === 1 ? income : surplus
    const Eg = incomeRule === 'p' ? min(D + I - M, G - Mg) : 0n
    const Ep = phase === 2 && budget === 'p' ? min(D + I - M - Eg, P - Mp) : 0n
    const endD = D + I - M - Eg - Ep
    // Only the two residual streams switch rules inside the closing month.
    const S = G - Mg - Eg,
      F = P - Mp - Ep
    const Gc = (endD ? incomeRule : afterIncome) === 'c' ? S : 0n
    const Fc = (endD ? budget : afterBudget) === 'c' ? F : 0n
    const Go = S - Gc,
      Fo = F - Fc,
      endC = C + B + Gc + Fc
    if (endC >= 10n ** 96n)
      return {
        errors: {
          y: 'Результат превышает точность отображения (96 цифр в копейках). Уменьшите доходность или горизонт.',
        },
      }
    rows.push({
      month,
      phase,
      D,
      C,
      I,
      G,
      B,
      M,
      Mp,
      Mg,
      Eg,
      Ep,
      Gc,
      Go,
      Fc,
      Fo,
      endD,
      endC,
    })
    D = endD
    C = endC
  }
  return { rows, input, ...summarize(rows, input) }
}
