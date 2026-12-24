import test from 'node:test'
import assert from 'node:assert/strict'
import { storage, ttl } from '../src/storage.js'
import { example } from '../src/model.js'
test('T16', () => {
  let t = 1,
    raw
  const db = storage(
    () => ({
      getItem: () => raw,
      setItem: (k, v) => (raw = v),
      removeItem: () => {
        raw = null
      },
    }),
    () => t,
  )
  db.save(example)
  t += ttl - 3600000
  assert.deepEqual(db.read().data, example)
  assert.equal(db.read().lastModifiedAt, 1)
  t += 3600000
  assert.equal(db.read(), undefined)
  assert.equal(raw, null)
  db.save(example)
  t += 20
  db.save({ ...example, B: '' })
  t += ttl - 10
  assert.equal(db.read().data.B, '')
  db.clear()
  assert.equal(raw, null)
  for (raw of ['{', 'null', '{"schemaVersion":2}'])
    assert.equal(db.read(), undefined)
  const blocked = storage(() => {
    throw Error()
  })
  blocked.save(example)
  assert.equal(blocked.read(), undefined)
  assert.equal(blocked.available, false)
})
test('Неизвестные поля и некорректные правила', () => {
  let raw
  const db = storage(() => ({
    getItem: () => raw,
    setItem: (k, v) => (raw = v),
    removeItem: () => {
      raw = null
    },
  }))
  for (const patch of [
    { extra: 'bad' },
    { rules: 'ppppp' },
    { B1: false },
    { unit: 'days' },
  ]) {
    db.save({ ...example, ...patch })
    assert.equal(db.read(), undefined)
    assert.equal(raw, null)
  }
})
