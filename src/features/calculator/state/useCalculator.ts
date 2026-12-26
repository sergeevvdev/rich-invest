import { useEffect, useMemo, useState } from 'react'
import { simulate } from '../../../domain/mortgage/engine'
import {
  contributionFields,
  initialPayment,
  initialScenario,
  presets,
  type PaymentOptions,
  type Preset,
  type Scenario,
} from '../../../domain/mortgage/model'
import { estimatePayment } from '../../../domain/mortgage/payment'
import { storage, ttl } from './storage'

type Values = Scenario & PaymentOptions

const initial: Values = {
  ...initialScenario,
  ...initialPayment,
  P: estimatePayment(initialScenario, initialPayment),
}

export function useCalculator() {
  const [values, setValues] = useState(initial)
  const [stamp, setStamp] = useState<number>()
  const [available, setAvailable] = useState(true)
  const [basePreset, setBasePreset] = useState<Preset | null>(null)
  const [database] = useState(storage)
  const calculation = useMemo(() => simulate(values), [values])

  useEffect(() => {
    function restore() {
      const saved = database.read()
      if (saved) {
        // Older snapshots stored only the bank payment. Keep it as manual.
        setValues({
          ...saved.data,
          ...(saved.payment ?? { ...initialPayment, automatic: false }),
        })
        setStamp(saved.lastModifiedAt)
      }
      setAvailable(database.available)
    }

    restore()
  }, [database])

  useEffect(() => {
    if (stamp == null) return
    const expiresAt = stamp + ttl
    function expire() {
      if (Date.now() < expiresAt) return
      database.clear()
      setValues(initial)
      setBasePreset(null)
      setStamp(undefined)
    }
    const timer = window.setTimeout(expire, Math.max(0, expiresAt - Date.now()))
    window.addEventListener('focus', expire)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('focus', expire)
    }
  }, [database, stamp])

  function change(patch: Partial<Values>, recalculate = false) {
    const next = { ...values, ...patch }
    if (recalculate) {
      next.automatic = true
      next.P = estimatePayment(next, next)
    }
    const { term, termUnit, automatic, ...scenario } = next
    setValues(next)
    setStamp(
      database.save(scenario, { term, termUnit, automatic }).lastModifiedAt,
    )
    setAvailable(database.available)
  }

  function reset() {
    database.clear()
    setValues(initial)
    setBasePreset(null)
    setStamp(undefined)
    setAvailable(database.available)
  }

  function setStrategy(preset: Preset) {
    setBasePreset(preset)
    change({ preset, rules: presets[preset] })
  }

  function setRule(index: number, value: string) {
    const { rules, preset } = values
    const updated = rules.slice(0, index) + value + rules.slice(index + 1)
    const base = preset === 'custom' ? basePreset : preset
    setBasePreset(base)
    change({
      rules: updated,
      preset: base && presets[base] === updated ? base : 'custom',
    })
  }

  function setContribution(phase: number, value: string) {
    change({ [contributionFields[phase - 1]]: value.trim() ? value : null })
  }

  return {
    values,
    errors: calculation.errors,
    result: 'rows' in calculation ? calculation : undefined,
    available,
    basePreset,
    change,
    reset,
    setStrategy,
    setRule,
    setContribution,
  }
}
