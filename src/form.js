import { example, presets } from './model.js'
import { money } from './format.js'
export const $ = (id) => document.getElementById(id)
const icon = (d) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' + d + '"/></svg>'
const field = (key, label, unit = '₽', hint = '') => `
<div class="field"><label for="${key}">${label}</label>
<div class="control"><input id="${key}" inputmode="${key === 'H' ? 'numeric' : 'decimal'}" autocomplete="off" aria-describedby="hint${key} error${key}">${unit}</div>
<small id="hint${key}">${hint}</small><small class="error" id="error${key}"></small></div>`
$('inputs').innerHTML = `
<h3>${icon('M3 11 12 3l9 8M5 10v11h5v-7h4v7h5V10')}Ипотека</h3>
${field('D', 'Текущий остаток ипотеки')}
<div class="pair">${field('r', 'Ставка годовых', '%')}${field('P', 'Платёж в месяц')}</div>
<small id="budget">При нулевом долге платёж — прежний бюджет на ипотеку, доступный в фазе 3.</small>
<h3>${icon('M20 8H5a2 2 0 0 1 0-4h13v4M3 6v12q0 2 2 2h15V8m0 4h-6v4h6')}Капитал</h3>
${field('C', 'Начальный капитал')}
${field('y', 'Ожидаемая доходность годовых', '%', 'Предполагаемая расчётная ставка. Налоги, комиссии и колебания доходности не учитываются.')}
${field('B', 'Базовое пополнение в месяц', '₽', 'Из собственных средств, отдельно от платежа и дохода капитала.')}
<h3>${icon('M4 5h16v16H4zM4 10h16M8 3v4m8-4v4')}Горизонт расчёта</h3>
${field('H', 'Период наблюдения', '<select id="unit" aria-label="Единицы периода"><option value="years">Лет</option><option value="months">Месяцев</option></select>', 'От 1 месяца до 100 лет.')}
`
$('presets').innerHTML = Object.entries(presets)
  .map(
    ([id, [title, text]]) =>
      `<button id="${id}"><span>${title}</span><small>${text}</small></button>`,
  )
  .join('')
const reinvest = 'Реинвестировать в капитал',
  personal = 'Личные расходы',
  add = 'Пополнение капитала'
function radio(i, title, labels) {
  return `<fieldset><legend>${title}</legend>${Object.entries(labels)
    .map(
      ([v, name]) =>
        `<label><input type="radio" name="${i}" value="${v}">${name}</label>`,
    )
    .join('')}</fieldset>`
}
function phase(n, title, info, content) {
  return `<div class="phase"><h3>Фаза ${n}. ${title}</h3>${info ? '<p>' + info + '</p>' : ''}${content}
    ${field('B' + n, 'Базовое пополнение капитала в месяц')}
    <p id="split${n}"></p></div>`
}
$('phases').innerHTML =
  phase(
    1,
    'Доход капитала меньше платежа по ипотеке',
    'Обязательный платёж вносится из собственных средств',
    radio(0, 'Куда направлять доход капитала?', {
      c: reinvest,
      p: 'Направлять на досрочное погашение',
    }),
  ) +
  phase(
    2,
    'Доход капитала покрывает платёж по ипотеке',
    'Обязательный платёж полностью оплачивается из дохода капитала',
    radio(1, 'Куда направлять доход сверх обязательного платежа?', {
      c: reinvest,
      p: 'На досрочное погашение',
    }) +
      radio(2, 'Куда направлять высвободившийся ипотечный платёж?', {
        c: add,
        p: 'Досрочное погашение',
        o: personal,
      }),
  ) +
  phase(
    3,
    'Ипотека полностью погашена',
    '',
    radio(3, 'Что делать с доходом капитала?', {
      c: reinvest,
      o: 'Получать как пассивный доход',
    }) +
      radio(4, 'Куда направлять деньги, ранее выделявшиеся на ипотеку?', {
        c: add,
        o: personal,
      }),
  )

export function sync(data, result) {
  for (const key of Object.keys(data)) {
    if (key === 'preset' || key === 'rules') continue
    const input = $(key)
    const isPhaseContribution = example[key] === null
    let value = data[key]
    if (isPhaseContribution) {
      const common = result.errors?.B ? '' : data.B.trim()
      input.placeholder = common || 'Общая сумма'
      $('hint' + key).textContent =
        value === null
          ? 'Сумма из исходных данных. Можно указать свою.'
          : 'Очистите поле, чтобы вернуть общую сумму.'
      // Allow the field to stay clear while the user is editing it.
      if (value === null && input !== document.activeElement) value = common
    }
    if (input.value !== (value ?? '')) input.value = value ?? ''
    const message = result.errors?.[key] || ''
    input.setAttribute('aria-invalid', !!message)
    if ($('error' + key)) $('error' + key).textContent = message
    if (message && isPhaseContribution) $('config').open = true
  }
  $('budget').hidden = result.input?.D > 0n
  for (const button of $('presets').children)
    button.setAttribute('aria-pressed', button.id === data.preset)
  $('custom-active').hidden = data.preset !== 'custom'
  for (const radio of document.querySelectorAll('input[type=radio]'))
    radio.checked = data.rules[radio.name] === radio.value
  for (const n of [2, 3]) {
    const B = result.input?.['B' + n],
      P = result.input?.P
    $('split' + n).textContent =
      !result.errors && data.rules[n === 2 ? 2 : 4] === 'c'
        ? (result.rows.some((x) => x.phase === n)
            ? 'Обычно за месяц'
            : 'При наступлении фазы') +
          ': ' +
          money(B) +
          ' базовое + ' +
          money(P) +
          ' высвободившийся платёж = ' +
          money(B + P) +
          ' своих средств.'
        : ''
  }
}
