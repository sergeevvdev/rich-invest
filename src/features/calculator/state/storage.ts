import {
  example,
  presets,
  type Scenario,
  type PaymentOptions,
  type Preset,
} from '../../../domain/mortgage/model'

export const key = 'mortgage-capital-calculator:v1'
export const ttl = 7 * 86400000

interface StoredScenario {
  schemaVersion: 1
  lastModifiedAt: number
  data: Scenario
  payment?: PaymentOptions
}
type StorageAccess = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

function valid(value: unknown): value is StoredScenario {
  if (typeof value !== 'object' || value === null) return false
  const { data, payment, lastModifiedAt, schemaVersion } =
    value as Partial<StoredScenario>
  if (schemaVersion !== 1 || !Number.isSafeInteger(lastModifiedAt) || !data)
    return false
  const keys = Object.keys(example) as (keyof Scenario)[]
  return (
    Object.keys(data).length === keys.length &&
    keys.every(
      (k) =>
        typeof data[k] === 'string' ||
        (example[k] === null && data[k] === null),
    ) &&
    ['years', 'months'].includes(data.unit) &&
    /^[cp][cp][cpo][co][co]$/.test(data.rules) &&
    (data.preset === 'custom' ||
      (Object.hasOwn(presets, data.preset) &&
        presets[data.preset as Preset] === data.rules)) &&
    (payment === undefined ||
      (payment &&
        typeof payment.term === 'string' &&
        ['years', 'months'].includes(payment.termUnit) &&
        typeof payment.automatic === 'boolean'))
  )
}

export function storage(
  get: () => StorageAccess = () => window.localStorage,
  now = Date.now,
) {
  let available = true
  function access<T>(fn: (db: StorageAccess) => T): T | undefined {
    try {
      return fn(get())
    } catch {
      available = false
    }
  }
  const clear = () => access((db) => db.removeItem(key))
  function read() {
    const raw = access((db) => db.getItem(key))
    if (raw == null) return
    let snapshot: unknown
    try {
      snapshot = JSON.parse(raw)
    } catch {
      return clear()
    }
    if (valid(snapshot)) {
      const age = now() - snapshot.lastModifiedAt
      if (age >= 0 && age < ttl) return snapshot
    }
    return clear()
  }
  function save(data: Scenario, payment?: PaymentOptions) {
    const snapshot: StoredScenario = {
      schemaVersion: 1,
      lastModifiedAt: now(),
      data,
      payment,
    }
    access((db) => db.setItem(key, JSON.stringify(snapshot)))
    return snapshot
  }
  return {
    read,
    save,
    clear,
    get available() {
      return available
    },
  }
}
