import { example, presets } from './model.js'
import { simulate } from './engine.js'
import { storage, ttl } from './storage.js'
import { $, sync } from './form.js'
import { results, table } from './results.js'
import { chart } from './chart.js'

const db = storage()
let data,
  stamp,
  timer,
  current,
  index = 0
function draw() {
  if (current?.rows) chart(current, index)
}
function render() {
  current = simulate(data)
  sync(data, current)
  const usesExample = Object.keys(example)
    .filter((key) => key !== 'preset' && key !== 'rules')
    .every((key) => data[key] === example[key])
  $('example').hidden = $('example-guide').hidden = !usesExample
  $('results-title').textContent = usesExample
    ? 'Результаты примера'
    : 'Результаты'
  $('storage').textContent = db.available
    ? 'Настройки сохраняются в этом браузере на 7 дней с последнего изменения'
    : 'Сохранение в этом браузере недоступно'
  $('warning').hidden = !current.errors
  $('schedule').hidden =
    $('output').hidden =
    $('highlights').hidden =
      !!current.errors
  $('period').textContent = ''
  if (current.rows) {
    results(current)
    draw()
    table(current)
  }
  clearTimeout(timer)
  if (stamp != null)
    timer = setTimeout(expire, Math.max(1, stamp + ttl - Date.now()))
}
function restore() {
  const state = db.read()
  data = { ...(state?.data ?? example) }
  for (const [key, value] of Object.entries(data)) {
    if (example[key] === null && value?.trim() === '') data[key] = null
  }
  stamp = state?.lastModifiedAt
  render()
}
function expire() {
  if (stamp != null && Date.now() - stamp >= ttl) restore()
}
function update(patch) {
  if (Object.keys(patch).every((k) => patch[k] === data[k])) return
  data = { ...data, ...patch }
  stamp = db.save(data).lastModifiedAt
  render()
}
document.addEventListener('input', ({ target: t }) => {
  if (t.type === 'radio') {
    const rules = data.rules.split('')
    rules[t.name] = t.value
    update({ rules: rules.join(''), preset: 'custom' })
  } else if (Object.hasOwn(example, t.id)) {
    const value = example[t.id] === null && !t.value.trim() ? null : t.value
    update({ [t.id]: value })
  }
})
$('presets').onclick = (e) => {
  const preset = e.target.closest('button')?.id
  if (preset) update({ preset, rules: presets[preset][2] })
}
$('reset').onclick = () => {
  if (confirm('Сбросить настройки и вернуться к примеру?')) {
    db.clear()
    stamp = undefined
    data = { ...example }
    index = 0
    $('config').open = false
    render()
  }
}
document.querySelectorAll('.tabs button').forEach(
  (b, i) =>
    (b.onclick = () => {
      index = i
      draw()
    }),
)
$('schedule').ontoggle = () => {
  if (current.rows) table(current)
}
$('table-columns').onclick = ({ currentTarget: button }) => {
  const expanded = button.getAttribute('aria-expanded') === 'true'
  button.setAttribute('aria-expanded', String(!expanded))
  button.textContent = expanded
    ? 'Показать все столбцы'
    : 'Показать основные столбцы'
  table(current)
  $('table').scrollLeft = 0
}
$('phases').addEventListener('focusout', ({ target }) => {
  if (data[target.id] === null)
    target.value = current.errors?.B ? '' : data.B.trim()
})
window.addEventListener('resize', draw)
window.addEventListener('focus', expire)
window.addEventListener('pageshow', expire)
document.addEventListener('visibilitychange', expire)
restore()
