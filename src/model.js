export const presets = {
  income_prepay: [
    'Погашение доходом капитала',
    'Сохраняйте капитал, используя его доход для досрочного погашения',
    'pppcc',
  ],
  accumulate_prepay: [
    'Накопить и погасить быстрее',
    'Сначала реинвестируйте доход, затем направляйте излишек и освободившийся платёж на досрочное погашение',
    'cppcc',
  ],
  capital_growth: [
    'Рост капитала',
    'После самообеспечения реинвестируйте излишек и освободившийся платёж',
    'ccccc',
  ],
  budget_relief: [
    'Снижение личной нагрузки',
    'После самообеспечения освободите деньги для личных расходов, а после ипотеки получайте пассивный доход',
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
