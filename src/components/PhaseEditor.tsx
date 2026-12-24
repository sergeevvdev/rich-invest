import { Select, TextInput } from '@mantine/core'
import type { Errors, Scenario } from '../model'

export const strategyNames = {
  income_prepay: 'Доход от сбережений — в ипотеку',
  accumulate_prepay: 'Сначала копить, затем гасить',
  capital_growth: 'Наращивать сбережения',
  budget_relief: 'Освободить деньги для семьи',
  custom: 'Моя стратегия',
}
export const strategyNotes = {
  income_prepay:
    'Вы откладываете каждый месяц. Доход от этих денег идёт на досрочные платежи.',
  accumulate_prepay:
    'Пока доход меньше платежа, он пополняет сбережения. Затем излишек дохода и свободный платёж идут на ипотеку.',
  capital_growth: 'Излишек дохода и свободный платёж пополняют сбережения.',
  budget_relief:
    'Когда доход покрывает платёж, свои деньги можно оставить в бюджете. После закрытия ипотеки доход можно забирать.',
  custom: 'Расчёт использует ваши настройки по этапам.',
}

const keep = { value: 'c', label: 'Оставить в сбережениях' }
const debt = { value: 'p', label: 'Внести досрочно' }
const spend = { value: 'o', label: 'Оставить в своём бюджете' }
const phases = [
  {
    phase: 1,
    title: 'Пока платите сами',
    hint: 'Досрочный взнос уменьшает долг и будущие проценты. Доход, оставленный в сбережениях, помогает им расти.',
    fields: [[0, 'Куда направлять доход?', [keep, debt]]],
  },
  {
    phase: 2,
    title: 'Когда доход покрывает платёж',
    hint: 'Хотите увеличить сбережения — продолжайте откладывать. Чтобы быстрее закрыть долг, внесите свободный платёж досрочно. Можно оставить его и на текущие расходы.',
    fields: [
      [1, 'Куда направлять излишек дохода?', [keep, debt]],
      [2, 'Что делать с освободившимся платежом?', [keep, debt, spend]],
    ],
  },
  {
    phase: 3,
    title: 'После погашения',
    hint: 'Платежей банку больше нет. Выберите, сколько продолжать откладывать и сколько оставлять на текущие расходы.',
    fields: [
      [3, 'Куда направлять доход?', [keep, spend]],
      [4, 'Что делать с прежним платежом?', [keep, spend]],
    ],
  },
] as const

export function PhaseEditor({
  scenario,
  errors,
  focused,
  onFocus,
  onRule,
  onContribution,
}: {
  scenario: Scenario
  errors?: Errors
  focused?: string
  onFocus: (field?: string) => void
  onRule: (index: number, value: string) => void
  onContribution: (phase: number, value: string) => void
}) {
  return (
    <div className="phase-grid">
      {phases.map(({ phase, title, hint, fields }) => {
        const field = `B${phase}` as const
        const value = scenario[field]
        return (
          <section className="phase" key={phase}>
            <h3>{title}</h3>
            <p>{hint}</p>
            {fields.map(([index, label, options]) => (
              <Select
                key={index}
                label={label}
                allowDeselect={false}
                data={[...options]}
                value={scenario.rules[index]}
                onChange={(value) => value && onRule(index, value)}
              />
            ))}
            <TextInput
              label="Могу откладывать в месяц"
              rightSection="₽"
              rightSectionPointerEvents="none"
              description={
                value === null
                  ? 'Из основных данных. Можно указать свою сумму.'
                  : 'Очистите поле, чтобы вернуть общую сумму.'
              }
              inputMode="decimal"
              placeholder={scenario.B}
              error={errors?.[field]}
              value={value ?? (focused === field ? '' : scenario.B)}
              onBlur={() => onFocus()}
              onChange={(event) => {
                const value = event.currentTarget.value
                onFocus(value.trim() ? undefined : field)
                onContribution(phase, value)
              }}
            />
          </section>
        )
      })}
    </div>
  )
}
