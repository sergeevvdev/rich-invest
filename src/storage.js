import { example, presets } from './model.js'
export const key = 'mortgage-capital-calculator:v1'
export const ttl = 7 * 86400000
function valid(s) {
  const d = s?.data
  return (
    s?.schemaVersion === 1 &&
    Number.isSafeInteger(s.lastModifiedAt) &&
    d &&
    Object.keys(d).length === Object.keys(example).length &&
    Object.keys(example).every(
      (k) => typeof d[k] === 'string' || (example[k] === null && d[k] === null),
    ) &&
    ['years', 'months'].includes(d.unit) &&
    /^[cp][cp][cpo][co][co]$/.test(d.rules) &&
    (d.preset === 'custom' ||
      (Object.hasOwn(presets, d.preset) && presets[d.preset][2] === d.rules))
  )
}
export function storage(get = () => localStorage, now = Date.now) {
  let available = true
  function access(fn) {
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
    let s
    try {
      s = JSON.parse(raw)
    } catch {
      return clear()
    }
    const age = now() - s?.lastModifiedAt
    if (valid(s) && age >= 0 && age < ttl) return s
    clear()
  }
  function save(data) {
    const s = { schemaVersion: 1, lastModifiedAt: now(), data }
    access((db) => db.setItem(key, JSON.stringify(s)))
    return s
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
