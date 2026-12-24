import { accrual } from './model.js'

function originalTerm({ D, r, P }) {
  for (let m = 1; D && m <= 1200; m++) {
    D += accrual(D, r)
    if (D <= P) return m
    D -= P
  }
  return null
}

export function summarize(rows, input) {
  const first = rows.find((row) => row.phase === 2)
  const close = rows.find((row) => row.D && !row.endD)
  const last = rows.at(-1)
  const totals = { D: input.D, C: input.C, endD: last.endD, endC: last.endC }
  for (const key of 'I G M Mp Mg Eg Ep B Fc Fo Gc Go'.split(' '))
    totals[key] = rows.reduce((sum, row) => sum + row[key], 0n)
  const { Mp, Mg, Ep, Eg, Fc, Fo, B } = totals
  const term = originalTerm(input)
  return {
    first,
    close,
    last,
    totals,
    term,
    saved: term && close ? term - close.month : null,
    potential: accrual(last.endC, input.y),
    own: Mp + Ep,
    income: Mg + Eg,
    bank: Mp + Ep + Mg + Eg,
    early: Eg + Ep,
    freed: Fc + Fo + Ep,
    contributions: B + Fc,
  }
}
