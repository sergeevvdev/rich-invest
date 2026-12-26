import '@mantine/charts/styles.css'
import '@mantine/core/styles/Tabs.css'
import '@mantine/core/styles/Progress.css'
import { LineChart } from '@mantine/charts'
import { Progress, Tabs } from '@mantine/core'
import { useMemo, useState } from 'react'
import type { Result } from '../../../domain/mortgage/engine'
import { duration, money } from '../../../format'

const chartTypes = [
  {
    title: 'Долг и сбережения',
    keys: ['endD', 'endC'],
    names: ['Остаток долга', 'Сбережения'],
  },
  {
    title: 'Доход и платёж',
    keys: ['G', 'M'],
    names: ['Доход от сбережений', 'Платёж банку'],
  },
] as const
const colors = ['orange.7', 'ocean.7']
const compact = new Intl.NumberFormat('ru-RU', {
  notation: 'compact',
  maximumFractionDigits: 1,
})

function ChartLine({ result, index }: { result: Result; index: 0 | 1 }) {
  const { keys, names } = chartTypes[index]
  const points = useMemo(() => {
    const rows = result.rows.map((row) => ({
      month: row.month,
      first: row[keys[0]],
      second: row[keys[1]],
    }))
    return index === 0
      ? [{ month: 0, first: result.input.D, second: result.input.C }, ...rows]
      : rows
  }, [index, keys, result])
  const data = points.map((row) => ({
    month: row.month,
    first: Number(row.first) / 100,
    second: Number(row.second) / 100,
  }))
  function tooltip({
    active,
    label,
  }: {
    active?: boolean
    label?: number | string
  }) {
    if (!active || label == null) return null
    const month = Number(label)
    const point = points[index === 0 ? month : month - 1]
    if (!point) return null
    return (
      <div className="chart-tooltip">
        <strong>{month === 0 ? 'Начало расчёта' : duration(month)}</strong>
        <span>
          {names[0]} · {money(point.first)}
        </span>
        <span>
          {names[1]} · {money(point.second)}
        </span>
      </div>
    )
  }
  const payoffMonth = index === 0 ? result.close?.month : undefined
  return (
    <>
      {payoffMonth != null && (
        <p className="chart-marker">
          Ипотека закрыта через {duration(payoffMonth)}
        </p>
      )}
      <LineChart
        h={265}
        data={data}
        dataKey="month"
        curveType="linear"
        withDots={false}
        series={[
          { name: 'first', label: names[0], color: colors[0] },
          { name: 'second', label: names[1], color: colors[1] },
        ]}
        withLegend
        yAxisProps={{ width: 52 }}
        xAxisProps={{ tickFormatter: (value) => duration(Number(value)) }}
        valueFormatter={(value) => compact.format(value)}
        tooltipProps={{ content: tooltip }}
        lineChartProps={{ accessibilityLayer: true }}
        referenceLines={
          payoffMonth != null
            ? [{ x: payoffMonth, color: 'gray.6', strokeDasharray: '4 4' }]
            : undefined
        }
      />
    </>
  )
}

function Composition({ result }: { result: Result }) {
  const { totals } = result
  const parts = [
    { name: 'Было в начале', value: totals.C, color: 'gray.6' },
    {
      name: 'Откладывали каждый месяц',
      value: totals.B,
      color: 'ocean.7',
    },
    {
      name: 'Отложили из прежнего платежа по ипотеке',
      value: totals.Fc,
      color: 'orange.7',
    },
    {
      name: 'Доход, который оставили в сбережениях',
      value: totals.Gc,
      color: 'teal.7',
    },
  ]
  const incomeMetrics = [
    { name: 'Весь доход от сбережений', value: totals.G },
    { name: 'Из дохода ушло на ипотеку', value: result.income },
    { name: 'Из дохода оставили на расходы', value: totals.Go },
    { name: 'Доход за месяц на итоговую сумму', value: result.potential },
  ]
  return (
    <>
      {totals.endC > 0n ? (
        <Progress.Root size="lg" aria-label="Состав сбережений">
          {parts
            .filter((part) => part.value > 0n)
            .map((part) => (
              <Progress.Section
                key={part.name}
                color={part.color}
                value={(Number(part.value) * 100) / Number(totals.endC)}
                aria-label={part.name}
              />
            ))}
        </Progress.Root>
      ) : (
        <p>На конец расчёта сбережений нет.</p>
      )}
      <dl className="report-metrics">
        {parts.map((part) => (
          <div key={part.name}>
            <dt>
              <span
                className="metric-dot"
                style={{
                  backgroundColor:
                    'var(--mantine-color-' + part.color.replace('.', '-') + ')',
                }}
                aria-hidden="true"
              />
              {part.name}
            </dt>
            <dd>{money(part.value)}</dd>
          </div>
        ))}
        <div>
          <dt>Сбережения на конец расчёта</dt>
          <dd>{money(totals.endC)}</dd>
        </div>
      </dl>
      <h3 className="composition-income">Что принесли сбережения</h3>
      <dl className="report-metrics">
        {incomeMetrics.map(({ name, value }) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{money(value)}</dd>
          </div>
        ))}
      </dl>
      <p className="composition-note">
        Доход за месяц рассчитан по той же ставке на сумму сбережений в конце
        расчёта.
      </p>
    </>
  )
}

export default function Charts({ result }: { result: Result }) {
  const [active, setActive] = useState<string | null>('0')
  return (
    <>
      <Tabs value={active} onChange={setActive} keepMounted={false}>
        <Tabs.List>
          {chartTypes.map(({ title }, index) => (
            <Tabs.Tab key={title} value={String(index)}>
              {title}
            </Tabs.Tab>
          ))}
          <Tabs.Tab value="composition">Состав сбережений</Tabs.Tab>
        </Tabs.List>
        {([0, 1] as const).map((index) => (
          <Tabs.Panel key={index} value={String(index)} pt="md">
            <ChartLine result={result} index={index} />
          </Tabs.Panel>
        ))}
        <Tabs.Panel value="composition" pt="md">
          <Composition result={result} />
        </Tabs.Panel>
      </Tabs>
    </>
  )
}
