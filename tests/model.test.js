import { test } from 'vitest'
import assert from 'node:assert/strict'
import { simulate } from '../src/domain/mortgage/engine'
import { example, presets } from '../src/domain/mortgage/model'

const run = (args = {}) =>
  simulate({
    ...example,
    D: '100000',
    C: '100000',
    P: '10000',
    y: '12',
    B: '5000',
    H: '1',
    unit: 'months',
    ...args,
  })
function check(row, expected) {
  for (const [key, value] of Object.entries(expected))
    assert.equal(row[key], key === 'phase' ? value : BigInt(value) * 100n, key)
}
test('T01–02', () => {
  const base = { phase: 1, I: 500, G: 1000, Mp: 10000, Mg: 0 }
  check(run().last, { ...base, Eg: 0, endD: 90500, endC: 106000 })
  check(run({ rules: 'pppcc' }).last, {
    ...base,
    Eg: 1000,
    endD: 89500,
    endC: 105000,
  })
})
test('T03', () => {
  const result = run({ C: '1000000', rules: 'cpccc' })
  assert.equal(result.first.month, 1)
  check(result.last, {
    phase: 2,
    G: 10000,
    I: 500,
    Mg: 10000,
    Mp: 0,
    Eg: 0,
    Ep: 0,
    Fc: 10000,
    Gc: 0,
    endD: 90500,
    endC: 1015000,
  })
})
const closing = {
  C: '1500000',
  r: '0',
  B1: '1000',
  B2: '2000',
  B3: '3000',
  H: '2',
  rules: 'cppoc',
}
test('T04–05', () => {
  for (const small of [true, false]) {
    const a = run({ ...closing, D: small ? '11000' : '18000' })
    assert.equal(a.close.month, 1)
    check(a.close, {
      phase: 2,
      G: 15000,
      Mg: 10000,
      Eg: small ? 1000 : 5000,
      Ep: small ? 0 : 3000,
      Go: small ? 4000 : 0,
      Fc: small ? 10000 : 7000,
      B: 2000,
      endD: 0,
      endC: small ? 1512000 : 1509000,
    })
    check(a.last, {
      phase: 3,
      M: 0,
      Eg: 0,
      Ep: 0,
      I: 0,
      Go: small ? 15120 : 15090,
      Fc: 10000,
      B: 3000,
      endC: small ? 1525000 : 1522000,
    })
    if (!small) check(a, { bank: 18000, income: 15000, own: 3000 })
  }
})
test('T06', () => {
  const a = run({
    D: '3000',
    r: '0',
    H: '2',
    B1: '2000',
    B2: '3000',
    B3: '4000',
    rules: 'pppoc',
  })
  assert.ok(!a.first)
  check(a.close, {
    phase: 1,
    Mp: 3000,
    Go: 1000,
    Fc: 7000,
    Eg: 0,
    Ep: 0,
    endC: 109000,
  })
  check(a.last, { phase: 3, Go: 1090, Fc: 10000, B: 4000, endC: 123000 })
})
test('T07', () => {
  for (const [rules, B, start, end, atEnd, capital, interest] of [
    ['pppcc', '55000', 102, 142, 786649523n, 11000240729n, 353652677n],
    ['cppcc', '55000', 75, 150, 988102583n, 11366572023n, 412077941n],
    ['cppcc', '110000', 44, 113, 1351196935n, 23173972995n, 302996853n],
  ]) {
    const a = simulate({ ...example, rules, B })
    assert.deepEqual(
      [a.first.month, a.close.month, a.close.endC, a.last.endC, a.totals.I],
      [start, end, atEnd, capital, interest],
    )
  }
})
const zero = { D: '0', P: '0', C: '0', B: '0', y: '0', r: '0' }
test('T08–09', () => {
  const a = run({ ...zero, B3: '100', H: '2' })
  assert.ok(a.rows.every((x) => x.phase === 3 && !x.M))
  check(a.last, { endC: 200 })
  const b = run({ ...zero, D: '1000', P: '100', H: '3' })
  check(b.totals, { endD: 700, endC: 0, I: 0 })
  assert.ok(!b.first && !b.close)
})
test('T10–12', () => {
  for (const P of ['500', '499,99', '0'])
    assert.match(run({ P }).errors.P, /500,00/)
  for (const rules of Object.values(presets)) {
    for (const C of ['0', '200000']) {
      const a = run({ C, y: '0', B: '0', r: '0', H: '10', rules })
      assert.equal(a.saved, 0)
      assert.equal(a.close.month, 10)
      assert.deepEqual(
        a.rows.map((x) => x.endD),
        Array.from({ length: 10 }, (_, i) => BigInt(9 - i) * 1000000n),
      )
      assert.ok(a.rows.every((x) => x.C === x.endC && !x.G && !x.Ep && !x.Eg))
    }
  }
})
test('T13–14', () => {
  assert.equal(run({ C: '1', y: '6' }).last.G, 1n)
  assert.deepEqual(
    simulate(example),
    simulate({
      ...example,
      preset: 'custom',
      rules: 'cppcc',
      unit: 'months',
      H: '360',
    }),
  )
})
test('T15', () => {
  for (const [key, bad] of Object.entries({
    B: ['-1', '', 'NaN', 'Infinity', '1.001', '1'.repeat(65)],
    B2: [''],
    r: ['1,12345'],
    H: ['1.5', '0', '1201'],
    unit: ['days'],
    rules: ['ooooo'],
  }))
    for (const value of bad) assert.ok(run({ [key]: value }).errors[key])
  assert.equal(run({ C: '1 234,56' }).last.C, 123456n)
  assert.ok(run({ H: '1200', y: '99999' }).errors.y)
  assert.equal(run({ ...zero, D: '1201', P: '1' }).term, null)
})
test('T17', () => {
  let seed = 4
  const rand = (n) => (seed = (seed * 16807) % 2147483647) % n
  for (let i = 0; i < 500; i++) {
    const rules = ['cp', 'cp', 'cpo', 'co', 'co']
      .map((s) => s[rand(s.length)])
      .join('')
    const a = run({
      rules,
      D: String(rand(500000)),
      C: String(rand(2000000)),
      r: String(rand(20)),
      y: String(rand(30)),
      B: String(rand(20000)),
      H: String(rand(200) + 1),
    })
    const { P, D, C } = a.input
    let phase = 1
    for (const row of a.rows) {
      const { M, Mp, Mg, Ep, Eg, Fc, Fo, Gc, Go, I, G, B, endD, endC } = row
      assert.ok(
        Object.values(row).every((v) => v >= 0) &&
          row.phase >= phase &&
          endC >= row.C,
      )
      phase = row.phase
      assert.equal(Mp + Mg, M)
      assert.equal(Mp + Fc + Ep + Fo, P)
      assert.equal(Mg + Eg + Gc + Go, G)
      assert.equal(P + B + G, M + Eg + Ep + endC - row.C + Go + Fo)
      assert.equal(endD, row.D - M + I - Eg - Ep)
      assert.equal(endC, row.C + B + Fc + Gc)
      assert.equal(phase === 1 ? Mg : Mp, 0n)
      if (!row.D) assert.equal(I + M + Eg + Ep, 0n)
    }
    assert.equal(a.bank, D - a.last.endD + a.totals.I)
    assert.equal(a.last.endC, C + a.contributions + a.totals.Gc)
  }
})
test('Обычный график с процентами и уменьшенным последним платежом', () => {
  const a = run({ C: '0', y: '0', B: '0', H: '11' })
  assert.equal(a.saved, 0)
  assert.equal(a.close.month, 11)
  let debt = 10000000n
  for (const row of a.rows) {
    const due = debt + (debt + 100n) / 200n
    const paid = due > 1000000n ? 1000000n : due
    debt = due - paid
    assert.deepEqual([row.Mp, row.endD, row.Fc], [paid, debt, 1000000n - paid])
  }
})
