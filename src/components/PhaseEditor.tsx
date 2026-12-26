import { Select, TextInput } from '@mantine/core'
import { useState } from 'react'
import type { Errors, Scenario } from '../model'

export const strategyNames = {
  income_prepay: 'Доход от сбережений — в ипотеку',
  accumulate_prepay: 'Сначала накопить больше',
  capital_growth: 'Продолжать копить',
  budget_relief: 'Оставлять деньги на расходы',
  custom: 'Моя стратегия',
}
export const strategyNotes = {
  income_prepay:
    'Вы откладываете деньги, а доход от них идёт на досрочные платежи.',
  accumulate_prepay:
    'Сначала доход пополняет сбережения. Когда его хватает на платёж, остаток дохода и деньги, которые вы раньше платили банку, идут на погашение долга.',
  capital_growth:
    'Когда доход покрывает платёж, остаток дохода и деньги, которые вы раньше платили банку, пополняют сбережения.',
  budget_relief:
    'Когда доход покрывает платёж, свои деньги можно тратить. После закрытия ипотеки доход тоже можно тратить.',
  custom: 'Деньги распределяются по вашим настройкам.',
}

const keep = { value: 'c', label: 'Пополнить сбережения' }
const debt = { value: 'p', label: 'Внести в ипотеку' }
const spend = { value: 'o', label: 'Оставить на расходы' }
const phases = [
  {
    phase: 1,
    title: 'Пока платите сами',
    hint: 'Доход можно добавить к сбережениям или внести сверх обычного платежа, чтобы уменьшить долг.',
    fields: [[0, 'Доход от сбережений', [keep, debt]]],
  },
  {
    phase: 2,
    title: 'Доход покрывает платёж',
    hint: 'Доход оплачивает ипотеку. Выберите, что делать с остатком дохода и деньгами, которые вы раньше платили банку.',
    fields: [
      [1, 'Остаток дохода', [keep, debt]],
      [2, 'Прежний платёж', [keep, debt, spend]],
    ],
  },
  {
    phase: 3,
    title: 'Ипотека закрыта',
    hint: 'Платежей банку больше нет. Выберите, что откладывать, а что оставить на расходы.',
    fields: [
      [3, 'Доход от сбережений', [keep, spend]],
      [4, 'Прежний платёж', [keep, spend]],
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
  const [active, setActive] = useState<number>(1)
  const invalidPhase = phases.find(({ phase }) => errors?.[`B${phase}`])
  return (
    <>
      <fieldset className="phase-switch" aria-label="Этапы стратегии">
        {phases.map(({ phase, title }) => (
          <button
            key={phase}
            type="button"
            id={'phase-tab-' + phase}
            aria-controls={'phase-' + phase}
            aria-pressed={active === phase}
            onClick={() => setActive(phase)}
          >
            <span aria-hidden="true">{phase}</span>
            {title}
          </button>
        ))}
      </fieldset>
      {invalidPhase && invalidPhase.phase !== active && (
        <output className="notice">
          Проверьте взнос на этапе «{invalidPhase.title}».
        </output>
      )}
      {phases.map(({ phase, hint, fields }) => {
        const field = `B${phase}` as const
        const value = scenario[field]
        return (
          <section
            className="phase-content"
            key={phase}
            id={'phase-' + phase}
            aria-labelledby={'phase-tab-' + phase}
            hidden={phase !== active}
          >
            <p className="phase-hint">{hint}</p>
            <div className="fields">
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
                label="Откладывать в месяц"
                inputWrapperOrder={['label', 'input', 'description', 'error']}
                rightSection="₽"
                rightSectionPointerEvents="none"
                description={
                  value === null
                    ? 'Подставлена общая сумма. Её можно менять.'
                    : 'Очистите поле, чтобы вернуть общую сумму.'
                }
                inputMode="decimal"
                placeholder={scenario.B}
                error={errors?.[field]}
                value={value ?? (focused === field ? '' : scenario.B)}
                onFocus={(event) => {
                  if (value === null) event.currentTarget.select()
                }}
                onBlur={() => onFocus()}
                onChange={(event) => {
                  const value = event.currentTarget.value
                  onFocus(value.trim() ? undefined : field)
                  onContribution(phase, value)
                }}
              />
            </div>
          </section>
        )
      })}
    </>
  )
}
