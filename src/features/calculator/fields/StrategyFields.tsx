import { Select } from '@mantine/core'
import { useRef, useState } from 'react'
import {
  presets,
  type Errors,
  type Preset,
  type Scenario,
} from '../../../domain/mortgage/model'
import { PhaseEditor } from './PhaseEditor'

const strategyNames = {
  income_prepay: 'Доход от сбережений — в ипотеку',
  accumulate_prepay: 'Сначала накопить больше',
  capital_growth: 'Продолжать копить',
  budget_relief: 'Оставлять деньги на расходы',
  custom: 'Моя стратегия',
}
const strategyNotes = {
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

const presetOptions = (Object.keys(presets) as Preset[]).map((id) => ({
  value: id,
  label: strategyNames[id],
}))
const customOptions = [
  ...presetOptions,
  { value: 'custom', label: 'Своя настройка' },
]

export function StrategyFields({
  scenario,
  errors,
  basePreset,
  setStrategy,
  onRule,
  onContribution,
}: {
  scenario: Scenario
  errors?: Errors
  basePreset: Preset | null
  setStrategy: (preset: Preset) => void
  onRule: (index: number, value: string) => void
  onContribution: (phase: number, value: string) => void
}) {
  const { preset } = scenario
  const [customOpen, setCustomOpen] = useState(false)
  const customButton = useRef<HTMLButtonElement>(null)
  return (
    <>
      <div className="strategy-header">
        <h2 id="strategy-heading">Стратегия</h2>
        <button
          type="button"
          className="personalize"
          ref={customButton}
          aria-expanded={customOpen}
          aria-controls="custom-fold"
          onClick={() => setCustomOpen((open) => !open)}
        >
          <span>
            {customOpen ? 'Свернуть настройки' : 'Настроить под себя'}
          </span>
          <i className="fold-icon" aria-hidden="true" />
        </button>
      </div>
      <Select
        label="Готовый вариант"
        value={preset}
        allowDeselect={false}
        data={preset === 'custom' ? customOptions : presetOptions}
        onChange={(value) => {
          if (value && Object.hasOwn(presets, value))
            setStrategy(value as Preset)
        }}
      />
      <p className="strategy-description" key={preset}>
        {strategyNotes[preset]}
      </p>
      <div
        className="fold custom-fold"
        id="custom-fold"
        data-open={customOpen}
        inert={!customOpen}
      >
        <div className="fold-clip">
          <div className="phase-editor">
            <div className="phase-head">
              <div>
                <h3>Что делать с деньгами</h3>
                <p>
                  Выберите, сколько откладывать и куда направлять деньги на
                  каждом этапе.
                </p>
              </div>
              {preset === 'custom' && basePreset && (
                <button
                  className="text-action"
                  type="button"
                  onClick={() => {
                    setStrategy(basePreset)
                    customButton.current?.focus({ preventScroll: true })
                  }}
                >
                  Вернуть правила стратегии
                </button>
              )}
            </div>
            <PhaseEditor
              scenario={scenario}
              errors={errors}
              onRule={onRule}
              onContribution={onContribution}
            />
          </div>
        </div>
      </div>
    </>
  )
}
