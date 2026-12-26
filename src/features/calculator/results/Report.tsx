import { Accordion } from '@mantine/core'
import { lazy, Suspense } from 'react'
import type { Result } from '../../../domain/mortgage/engine'
import { duration, money } from '../../../format'
import { MonthlyTable } from './MonthlyTable'

const Charts = lazy(() => import('./Charts'))

export function Report({ result }: { result?: Result }) {
  const metrics = result && [
    ['Сбережения через ' + duration(result.input.H), money(result.totals.endC)],
    ['Заплатите процентов банку', money(result.totals.I)],
    result.totals.endD > 0n
      ? ['Останется долга к концу расчёта', money(result.totals.endD)]
      : ['Заплатите банку из своих денег', money(result.own)],
  ]
  return (
    <section className="report" aria-labelledby="report-title">
      <h2 id="report-title">Подробный расчёт</h2>
      <Accordion className="details" multiple keepMounted={false}>
        <Accordion.Item value="graphs">
          <Accordion.Control>Графики и итоги</Accordion.Control>
          <Accordion.Panel>
            {metrics && (
              <dl className="report-metrics">
                {metrics.map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            )}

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
