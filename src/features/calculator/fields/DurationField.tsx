import { Select, TextInput } from '@mantine/core'
import type { Unit } from '../../../domain/mortgage/model'

const units = [
  { value: 'years', label: 'Лет' },
  { value: 'months', label: 'Месяцев' },
]
export function DurationField({
  id,
  label,
  value,
  unit,
  unitLabel,
  error,
  onValue,
  onUnit,
}: {
  id: string
  label: string
  value: string
  unit: Unit
  unitLabel: string
  error?: string
  onValue: (value: string) => void
  onUnit: (unit: Unit) => void
}) {
  return (
    <div className="term-field">
      <label htmlFor={id}>{label}</label>
      <div className="term-control" data-mixed={value.includes('мес.')}>
        <TextInput
          id={id}
          inputMode="numeric"
          value={value}
          error={error}
          onChange={(event) => onValue(event.currentTarget.value)}
        />
        <Select
          aria-label={unitLabel}
          allowDeselect={false}
          data={units}
          value={unit}
          onChange={(next) => {
            if (next === 'years' || next === 'months') onUnit(next)
          }}
        />
      </div>
    </div>
  )
}
