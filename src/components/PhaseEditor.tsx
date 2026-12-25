import { Select, TextInput } from '@mantine/core'
import { useState } from 'react'
import type { Errors, Scenario } from '../model'

export const strategyNames = {
  income_prepay: 'Доход от капитала — в ипотеку',
  accumulate_prepay: 'Сначала нарастить капитал',
  capital_growth: 'Продолжать наращивать капитал',
  budget_relief: 'Оставлять больше денег в бюджете',
  custom: 'Моя стратегия',
}
export const strategyNotes = {
  income_prepay:
    'Вы откладываете каждый месяц. Доход от этих денег идёт на досрочные платежи.',
  accumulate_prepay:
    'Пока доход меньше платежа, он пополняет сбережения. Затем излишек дохода и свободный платёж идут на ипотеку.',
  capital_growth: 'Излишек дохода и свободный платёж пополняют сбережения.',
  budget_relief:
    'Доход покрывает платёж, свои деньги можно оставить в бюджете. После закрытия ипотеки доход можно забирать.',
  custom: 'Расчёт использует ваши настройки по этапам.',
}

const keep = { value: 'c', label: 'Оставить в капитале' }
const debt = { value: 'p', label: 'Внести досрочно' }
const spend = { value: 'o', label: 'Оставить в бюджете' }
const phases = [
  {
    phase: 1,
    title: 'Пока платите сами',
    hint: 'Досрочный взнос уменьшает долг и будущие проценты. Доход, оставленный в сбережениях, помогает им расти.',
    fields: [[0, 'Куда направлять доход?', [keep, debt]]],
  },
  {
    phase: 2,
    title: 'Доход покрывает платёж',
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
                    ? 'Из основных данных. Можно указать свою сумму.'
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
