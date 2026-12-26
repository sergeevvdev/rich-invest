import { Button, TextInput } from '@mantine/core'
import type { useCalculator } from '../state/useCalculator'
import {
  convertDuration,
  parseFixed,
  toMonths,
} from '../../../domain/mortgage/validate'
import { DurationField } from './DurationField'

type FormFields = Pick<
  ReturnType<typeof useCalculator>,
  'values' | 'errors' | 'change'
>

function ScenarioField({
  label,
  field,
  description,
  values,
  errors,
  change,
}: FormFields & {
  label: string
  field: 'D' | 'r' | 'P' | 'C' | 'y' | 'B'
  description?: string
}) {
  return (
    <TextInput
      id={'field-' + field}
      label={label}
      description={description}
      inputWrapperOrder={['label', 'input', 'description', 'error']}
      rightSection={field === 'r' || field === 'y' ? '%' : '₽'}
      rightSectionPointerEvents="none"
      inputMode="decimal"
      value={values[field]}
      error={errors?.[field]}
      onChange={(event) => {
        const value = event.currentTarget.value
        if (field === 'P') change({ P: value, automatic: false })
        else change({ [field]: value }, field === 'D' || field === 'r')
      }}
    />
  )
}

export function MortgageFields(props: FormFields) {
  const {
    values: { D, term, termUnit, automatic },
    change,
  } = props
  const invalidTerm =
    automatic && parseFixed(D, 2) !== 0n && toMonths(term, termUnit) == null
  return (
    <section className="calculator-group" aria-labelledby="mortgage-heading">
      <h2 id="mortgage-heading">Ипотека</h2>
      <p>Возьмите суммы и срок из приложения банка.</p>
      <div className="fields">
        <ScenarioField {...props} field="D" label="Остаток долга" />
        <ScenarioField {...props} field="r" label="Ставка по ипотеке" />
        <DurationField
          id="remaining"
          label="Осталось платить"
          value={term}
          unit={termUnit}
          unitLabel="Единицы оставшегося срока"
          error={invalidTerm ? 'От 1 месяца до 100 лет' : undefined}
          onValue={(term) => change({ term }, true)}
          onUnit={(next) =>
            change(
              { term: convertDuration(term, termUnit, next), termUnit: next },
              automatic,
            )
          }
        />
        <div>
          <ScenarioField
            {...props}
            field="P"
            label="Платёж по ипотеке"
            description={
              automatic
                ? 'Можно вписать сумму из приложения банка.'
                : 'Указан вручную.'
            }
          />
          {!automatic && (
            <Button
              size="compact-xs"
              variant="subtle"
              onClick={() => change({}, true)}
            >
              Рассчитать снова
            </Button>
          )}
        </div>
      </div>
    </section>
  )
}

export function SavingsFields(props: FormFields) {
  const {
    values: { H, unit },
    errors,
    change,
  } = props
  return (
    <section className="calculator-group" aria-labelledby="capital-heading">
      <h2 id="capital-heading">Сбережения</h2>
      <p>Сколько можете откладывать помимо платежа банку.</p>
      <div className="fields">
        <ScenarioField {...props} field="B" label="Могу откладывать в месяц" />
        <ScenarioField {...props} field="C" label="Уже накоплено" />
        <ScenarioField
          {...props}
          field="y"
          label="Доход в год"
          description="Сколько, по вашему предположению, принесут сбережения за год. Можно указать 0%."
        />
        <DurationField
          id="horizon"
          label="Период расчёта"
          value={H}
          unit={unit}
          unitLabel="Единицы периода расчёта"
          error={errors?.H}
          onValue={(H) => change({ H })}
          onUnit={(next) =>
            change({ H: convertDuration(H, unit, next), unit: next })
          }
        />
      </div>
    </section>
  )
}
