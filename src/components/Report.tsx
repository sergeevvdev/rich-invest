import { Accordion } from '@mantine/core'
import { lazy, Suspense, type Ref } from 'react'
import type { Result } from '../engine'
import { duration, money } from '../format'
import { MonthlyTable } from './MonthlyTable'

const Charts = lazy(() => import('./Charts'))

export function Report({
  result,
  heading,
}: {
  result?: Result
  heading: Ref<HTMLHeadingElement>
}) {
  const metrics = result && [
    ['Капитал на конец периода', money(result.totals.endC)],
    ['Остаток долга на конец периода', money(result.totals.endD)],
    ['Проценты за период расчёта', money(result.totals.I)],
    ['Уплачено банку', money(result.bank)],
    [
      'Когда доход покроет платёж',
      result.first
        ? result.first.month === 1
          ? 'С первого месяца'
          : 'Через ' + duration(result.first.month - 1)
        : 'Не наступило',
    ],
    ['Только платёж по графику', result.term ? duration(result.term) : '—'],
  ]
  return (
    <section className="report" aria-labelledby="report-title">
      <h1 id="report-title" ref={heading} tabIndex={-1}>
        Результаты
      </h1>
      {metrics ? (
        <dl className="report-metrics">
          {metrics.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <output>Проверьте параметры расчёта.</output>
      )}
      <Accordion
        className="details"
        multiple
        defaultValue={['graphs']}
        keepMounted={false}
      >
        <Accordion.Item value="graphs">
          <Accordion.Control>Графики и итоги</Accordion.Control>
          <Accordion.Panel>
            {result ? (
              <Suspense fallback={<p>Загружаем графики…</p>}>
                <Charts result={result} />
              </Suspense>
            ) : (
              <p>Проверьте параметры расчёта.</p>
            )}
          </Accordion.Panel>
        </Accordion.Item>
        <Accordion.Item value="schedule">
          <Accordion.Control>Подробный расчёт по месяцам</Accordion.Control>
          <Accordion.Panel>
            {result ? (
              <MonthlyTable result={result} />
            ) : (
              <p>Проверьте параметры расчёта.</p>
            )}
          </Accordion.Panel>
        </Accordion.Item>
      </Accordion>
    </section>
  )
}
