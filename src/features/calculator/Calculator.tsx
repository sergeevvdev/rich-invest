import { MantineProvider } from '@mantine/core'
import { useState, type ReactNode } from 'react'
import { MortgageFields, SavingsFields } from './fields/ScenarioFields'
import { StrategyFields } from './fields/StrategyFields'
import { ScenarioSettings } from './ScenarioSettings'
import { ResultCard } from './results/ResultCard'
import { Report } from './results/Report'
import { ThemeSwitch } from './ThemeSwitch'
import { calculatorTheme } from './theme'
import { useCalculator } from './state/useCalculator'

export default function Calculator({ children }: { children?: ReactNode }) {
  const calculator = useCalculator()
  const { values, errors, change, result } = calculator
  const [resetCount, setResetCount] = useState(0)
  const fields = { values, errors, change }

  return (
    <MantineProvider theme={calculatorTheme} defaultColorScheme="light">
      <div className="appearance">
        <ThemeSwitch />
      </div>
      {children}
      <div className="workspace">
        <section className="wizard" aria-label="Параметры расчёта">
          <MortgageFields {...fields} />
          <SavingsFields {...fields} />
          <section
            className="calculator-group"
            aria-labelledby="strategy-heading"
          >
            <StrategyFields
              key={resetCount}
              scenario={values}
              errors={errors}
              basePreset={calculator.basePreset}
              setStrategy={calculator.setStrategy}
              onRule={calculator.setRule}
              onContribution={calculator.setContribution}
            />
          </section>
        </section>
        <ResultCard result={result} />
        <Report result={result} />
      </div>
      <ScenarioSettings
        available={calculator.available}
        onReset={() => {
          calculator.reset()
          setResetCount((count) => count + 1)
          window.scrollTo({ top: 0 })
        }}
      />
    </MantineProvider>
  )
}
