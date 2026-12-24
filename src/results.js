import { $ } from './form.js'
import { money, duration } from './format.js'
const card = (label, value, note) =>
  `<div><span>${label}</span><strong>${value}</strong><small>${note}</small></div>`
const lines = (items) =>
  items
    .map(
      ([name, v]) =>
        `<div class="line"><span>${name}</span><b>${typeof v === 'string' ? v : money(v)}</b></div>`,
    )
    .join('')
export function results(a) {
  const { input, close, first, totals: t, term, saved } = a
  const H = duration(input.H)
  const missing = !input.D
    ? 'Ипотека уже погашена'
    : close
      ? 'Не потребовалась: ипотека закрыта раньше'
      : 'Не достигнута за горизонт расчёта'
  $('period').textContent = 'За ' + H
  $('highlights').innerHTML =
    card(
      'Погашение по сценарию',
      close ? 'Через ' + duration(close.month) : '—',
      !input.D
        ? 'Ипотека уже погашена'
        : close
          ? 'Конец ' +
            close.month +
            '-го месяца' +
            (saved > 0
              ? '<br>На ' + duration(saved) + ' раньше обычного графика'
              : '')
          : 'Не погашена за горизонт расчёта',
    ) +
    card(
      'Доход покрывает платёж',
      first
        ? first.month === 1
          ? 'С начала расчёта'
          : 'С ' + first.month + '-го месяца'
        : '—',
      !first
        ? missing
        : first.month === 1
          ? 'Доход покрывает платёж'
          : 'Через ' + duration(first.month - 1),
    ) +
    card('Расчётный капитал через ' + H, money(t.endC), 'На конец расчёта')
  const metrics = [
    ['Капитал на начало самообеспечения', first ? first.C : '— ' + missing],
    [
      'Капитал при погашении ипотеки',
      !input.D ? input.C : close ? close.endC : '— За пределами периода',
    ],
    [
      'Проценты по ипотеке · ' +
        (close ? 'за оставшийся срок ипотеки' : 'за период расчёта'),
      t.I,
    ],
    ['Долг на конец расчёта', t.endD],
    ['Потенциальный доход за следующий месяц', a.potential],
  ]
  if (input.D)
    metrics.push([
      'Срок без досрочных платежей',
      term ? duration(term) : 'Более 100 лет',
    ])
  if (saved > 0) metrics.push(['Срок сокращён на', duration(saved)])
  $('metrics').innerHTML = lines(metrics)
  $('flows').innerHTML =
    '<h3>Выплаты банку за ' +
    H +
    '</h3>' +
    lines([
      ['Всего заплачено банку', a.bank],
      ['Из собственных средств', a.own],
      ['Из дохода капитала', a.income],
      ['Всего досрочно', a.early],
      ['Досрочно из дохода', t.Eg],
      ['Досрочно из бюджета', t.Ep],
    ]) +
    '<h3>Капитал за ' +
    H +
    '</h3>' +
    lines([
      ['Заработанный доход', t.G],
      ['Полученный пассивный доход', t.Go],
      ['Всего собственных пополнений', a.contributions],
      ['Начальный капитал', t.C],
      ['+ Базовые пополнения', t.B],
      ['+ Пополнения из бюджета', t.Fc],
      ['+ Реинвестированный доход', t.Gc],
      ['Итоговый капитал', t.endC],
    ]) +
    '<h3>Высвободившийся бюджет за ' +
    H +
    '</h3><p>Это часть прежнего ипотечного бюджета. Она не увеличивает заработанный доход.</p>' +
    lines([
      ['До распределения', a.freed],
      ['На досрочное погашение', t.Ep],
      ['В капитал', t.Fc],
      ['На личные расходы', t.Fo],
    ])
}
const detailedColumns = {
  D: 'Долг на начало',
  I: 'Проценты банка',
  Mp: 'Платёж из своих',
  Mg: 'Платёж из дохода',
  Eg: 'Досрочно из дохода',
  Ep: 'Досрочно из своих',
  endD: 'Долг на конец',
  C: 'Капитал на начало',
  G: 'Доход капитала',
  B: 'Базовое пополнение',
  Fc: 'В капитал из бюджета',
  Gc: 'Реинвестировано',
  Go: 'Пассивный доход',
  Fo: 'Личные расходы из бюджета',
  endC: 'Капитал на конец',
}
const mainColumns = {
  M: 'Обязательный платёж',
  early: 'Досрочные платежи',
  endD: detailedColumns.endD,
  B: detailedColumns.B,
  G: detailedColumns.G,
  endC: detailedColumns.endC,
}
export function table(a) {
  if (!$('schedule').open) return
  const columns =
    $('table-columns').getAttribute('aria-expanded') === 'true'
      ? detailedColumns
      : mainColumns
  const payoffNote =
    '<details><summary>Погашение</summary>Остатки дохода и бюджета распределены по фазе 3. Базовый взнос — по фазе начала месяца.</details>'
  const row = (r) => {
    const amounts = Object.keys(columns)
      .map(
        (key) =>
          '<td>' + money(key === 'early' ? r.Eg + r.Ep : r[key]) + '</td>',
      )
      .join('')
    return `<tr><th scope="row">${r.month || 'Итого'}${r === a.close ? payoffNote : ''}</th><td>${r.phase || '—'}</td>${amounts}</tr>`
  }
  $('table').innerHTML =
    '<table><thead><tr><th scope="col">Месяц</th><th scope="col">Фаза</th>' +
    Object.values(columns)
      .map((v) => '<th scope="col">' + v + '</th>')
      .join('') +
    '</tr></thead><tbody>' +
    a.rows.map(row).join('') +
    '</tbody><tfoot>' +
    row(a.totals) +
    '</tfoot></table>'
}
