export const presets = {
  income_prepay: [
    'Погашение доходом капитала',
    'Направляйте доход капитала на досрочное погашение с самого начала',
    'pppcc',
  ],
  accumulate_prepay: [
    'Накопить и погасить быстрее',
    'Сначала копите. Когда доход покроет платёж, направьте излишек и свободный бюджет на досрочку',
    'cppcc',
  ],
  capital_growth: [
    'Рост капитала',
    'Когда доход покроет платёж, вложите излишек и свободный бюджет в капитал',
    'ccccc',
  ],
  budget_relief: [
    'Снижение личной нагрузки',
    'Когда доход покроет платёж, освободите бюджет для себя. После ипотеки получайте пассивный доход',
    'cpooo',
  ],
}
// Rules in order: income 1, surplus 2, budget 2, income 3, budget 3.
// c = capital, p = prepay, o = personal outflow.
export const example = {
  D: '7 550 783',
  r: '6',
  P: '46 165',
  C: '0',
  y: '10',
  B: '55 000',
  H: '30',
  unit: 'years',
  B1: null,
  B2: null,
  B3: null,
  preset: 'accumulate_prepay',
  rules: 'cppcc',
}
export const accrual = (amount, rate) => (amount * rate + 6000000n) / 12000000n
