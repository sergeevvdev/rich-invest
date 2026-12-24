import { duration, money } from './format.js'
import { $ } from './form.js'
const charts = [
  ['Капитал и остаток ипотеки', 'Капитал', 'Остаток ипотеки', 'endC', 'endD'],
  [
    'Доход капитала и платёж по ипотеке',
    'Доход капитала',
    'Обязательный платёж',
    'G',
    'M',
  ],
  [
    'Ипотечная нагрузка на личный бюджет',
    'Обязательный платёж',
    'Досрочный платёж',
    'Mp',
    'Ep',
  ],
  ['Из чего состоит накопленный капитал'],
]
const colors = ['#008571', '#df7738', '#4776cb', '#9670ce']
const dot = (i) => '<i style="background:' + colors[i] + '"></i>'
function composition(el, { totals: t }) {
  if (!t.endC) {
    el.textContent = 'Капитал на конец расчёта равен 0 ₽'
    return
  }
  const items = [
    ['Начальный капитал', t.C],
    ['Базовые пополнения', t.B],
    ['Из бюджета ипотеки', t.Fc],
    ['Реинвестированный доход', t.Gc],
  ]
  el.innerHTML =
    '<div class="stack">' +
    items
      .map(
        ([, v], i) =>
          `<div style="background:${colors[i]};flex:${Number(v) / Number(t.endC)}"></div>`,
      )
      .join('') +
    '</div>' +
    items
      .map(
        ([name, v], i) =>
          `<div class="line"><span>${dot(i)}${name}</span><b>${money(v)}</b></div>`,
      )
      .join('')
}
export function chart(a, index) {
  const el = $('chart')
  const [title, left, right, k, l] = charts[index]
  $('chartTitle').textContent = title
  document
    .querySelectorAll('.tabs button')
    .forEach((b, i) => b.setAttribute('aria-pressed', i === index))
  if (index === 3) return composition(el, a)
  const { input, rows, first, close } = a
  const points = index
    ? rows
    : [{ month: 0, endC: input.C, endD: input.D }, ...rows]
  const count = points.length - 1
  const width = el.clientWidth
  const max = Math.max(
    100,
    ...points.flatMap((p) => [Number(p[k]), Number(p[l])]),
  )
  const power = 10 ** Math.floor(Math.log10(max / 4))
  const step = Math.ceil(max / 4 / power) * power
  const compact = new Intl.NumberFormat('ru-RU', {
    notation: 'compact',
    maximumFractionDigits: 2,
  })
  const tick = (v) => (v >= 1e14 ? v.toExponential(1) : compact.format(v))
  const pad = Math.max(
    35,
    ...[1, 2, 3, 4].map((n) => tick((step * n) / 100).length * 7 + 9),
  )
  const w = width - pad - 13
  const x = (i) => pad + w * (count ? i / count : 0.5)
  const y = (v) => 224 - (Number(v) / step) * 50
  let svg =
    '<defs><linearGradient id="wash" x2="0" y2="1"><stop stop-color="#00aa88" stop-opacity=".19"/><stop offset="1" stop-color="#00aa88" stop-opacity=".01"/></linearGradient></defs>'
  for (let i = 0; i <= 4; i++) {
    const h = y(step * i)
    svg += `<path d="M${pad} ${h}h${w}" stroke="#dfe7ea" stroke-dasharray="3 3"/><text x="${pad - 9}" text-anchor="end" y="${h + 4}">${tick((step * i) / 100)}</text>`
  }
  const years = count >= 36 && !index && count % 12 === 0
  const ticks = Math.min(years ? count / 12 : count, width < 450 ? 4 : 6)
  for (let i = 0; i <= ticks; i++) {
    const interval = years ? 12 : 1
    const j = interval * Math.round((i * count) / interval / (ticks || 1))
    svg += `<text x="${x(j)}" y="246" text-anchor="middle">${years ? Math.round(j / 12) : points[j].month}</text>`
  }
  const marks = []
  if (!index) {
    for (const [m, name] of [
      [first?.month - 1, 'Самообеспечение'],
      [close?.month, 'Погашение'],
    ]) {
      if (!Number.isFinite(m)) continue
      const n = marks.length + 1
      svg += `<path d="M${x(m)} 24V224" stroke="#688480" stroke-dasharray="5 4"/><circle cx="${x(m)}" cy="12" r="10" fill="#e1efec"/><text x="${x(m)}" y="16" text-anchor="middle">${n}</text>`
      marks.push(n + ' · ' + name + ' (' + m + ' мес. от старта)')
    }
  }
  for (const [i, key] of [k, l].entries()) {
    const path = points.map((p, j) => x(j) + ',' + y(p[key])).join(' ')
    if (!i)
      svg += `<polygon points="${x(0)},224 ${path} ${x(count)},224" fill="url(#wash)"/>`
    svg += `<polyline points="${path}" fill="none" stroke="${colors[i]}" stroke-width="2.7" stroke-linejoin="round"/><circle cx="${x(count)}" cy="${y(points[count][key])}" r="4" fill="${colors[i]}"/>`
  }
  el.innerHTML = `<div class="legend"><span>${dot(0)}${left}</span><span>${dot(1)}${right}</span></div>
  <div class="canvas"><svg width="100%" height="256" role="slider" tabindex="0" aria-label="${title}, стрелки для выбора месяца" aria-valuemin="${points[0].month}" aria-valuemax="${input.H}">${svg}<path id="cursor" stroke="#516260"/></svg><div id="tip" hidden></div></div>
  <small>₽ · ${years ? 'Годы' : 'Месяцы'} от начала расчёта</small>
  <div class="marks">${marks.map((s) => '<span>' + s + '</span>').join('')}</div>`
  const graph = el.querySelector('svg'),
    tip = $('tip')
  let pos = count
  function show(j) {
    pos = Math.max(0, Math.min(j, count))
    const p = points[pos]
    const text =
      (p.month ? duration(p.month) : 'Начало расчёта') +
      '\n' +
      left +
      ': ' +
      money(p[k]) +
      '\n' +
      right +
      ': ' +
      money(p[l])
    graph.setAttribute('aria-valuenow', p.month)
    graph.setAttribute('aria-valuetext', text)
    tip.textContent = text
    tip.hidden = false
    tip.style.left =
      Math.max(
        0,
        Math.min(width - tip.offsetWidth, x(pos) - tip.offsetWidth / 2),
      ) + 'px'
    $('cursor').setAttribute('d', 'M' + x(pos) + ' 24V224')
  }
  function hide() {
    tip.hidden = true
    $('cursor').removeAttribute('d')
  }
  show(pos)
  hide()
  graph.onpointerdown = graph.onpointermove = (e) =>
    show(
      Math.round(
        ((e.clientX - graph.getBoundingClientRect().left - pad) / w) * count,
      ),
    )
  graph.onfocus = () => show(pos)
  graph.onpointerleave = graph.onblur = hide
  graph.onkeydown = (e) => {
    if (e.key === 'Escape') hide()
    const j = { ArrowLeft: pos - 1, ArrowRight: pos + 1, Home: 0, End: count }[
      e.key
    ]
    if (j != null) {
      e.preventDefault()
      show(j)
    }
  }
}
