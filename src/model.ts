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
export const example: Scenario = {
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
export const accrual = (amount: bigint, rate: bigint) =>
  (amount * rate + 6000000n) / 12000000n

export type Unit = 'years' | 'months'
export type Preset = keyof typeof presets
export const contributionFields = ['B1', 'B2', 'B3'] as const
export const numericFields = [
  'D',
  'r',
  'P',
  'C',
  'y',
  'B',
  'H',
  ...contributionFields,
] as const
export type NumericField = (typeof numericFields)[number]
export type Scenario = Record<
  Exclude<NumericField, (typeof contributionFields)[number]>,
  string
> &
  Record<(typeof contributionFields)[number], string | null> & {
    unit: Unit
    preset: Preset | 'custom'
    rules: string
  }
export type CalculatedInput = Record<Exclude<NumericField, 'H'>, bigint> & {
  H: number
}
export type Errors = Partial<
  Record<NumericField | 'rules' | 'unit' | 'term', string>
>
export const totalFields = [
  'I',
  'G',
  'M',
  'Mp',
  'Mg',
  'Eg',
  'Ep',
  'B',
  'Fc',
  'Fo',
  'Gc',
  'Go',
] as const
export type Totals = Record<
  (typeof totalFields)[number] | 'D' | 'C' | 'endD' | 'endC',
  bigint
>
export type MonthlyRow = Totals & { month: number; phase: 1 | 2 | 3 }

export interface PaymentOptions {
  term: string
  termUnit: Unit
  automatic: boolean
}

export const initialPayment: PaymentOptions = {
  term: '30',
  termUnit: 'years',
  automatic: true,
}
export const initialScenario: Scenario = {
  ...example,
  D: '3 500 000',
  r: '12',
  P: '36 001,45',
  C: '0',
  B: '10 000',
  H: '30',
  y: '8',
  preset: 'income_prepay',
  rules: 'pppcc',
}
