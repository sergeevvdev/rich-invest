import '@mantine/charts/styles.css'
import { LineChart } from '@mantine/charts'
import { Progress, Tabs } from '@mantine/core'
import { useMemo, useState } from 'react'
import type { Result } from '../engine'
import { duration, money } from '../format'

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
  {
    title: 'Платежи из своего бюджета',
    keys: ['Mp', 'Ep'],
    names: ['Обычный платёж', 'Досрочный платёж'],
  },
] as const
const colors = ['orange.7', 'forest.7']
const compact = new Intl.NumberFormat('ru-RU', {
  notation: 'compact',
  maximumFractionDigits: 1,
})

function ChartLine({ result, index }: { result: Result; index: 0 | 1 | 2 }) {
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
  return (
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
        index === 0 && result.close
          ? [{ x: result.close.month, color: 'forest.7' }]
          : undefined
      }
    />
  )
}

function Composition({ result }: { result: Result }) {
  const { totals } = result
  const parts = [
    { name: 'Уже накоплено на старте', value: totals.C, color: 'blue.6' },
    { name: 'Отложено из своих денег', value: totals.B, color: 'forest.7' },
    {
      name: 'Добавлено из свободного платежа',
      value: totals.Fc,
      color: 'orange.6',
    },
    {
      name: 'Доход оставлен в сбережениях',
      value: totals.Gc,
      color: 'grape.6',
    },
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
      <dl className="metric-list">
        {parts.map((part) => (
          <div key={part.name}>
            <dt>{part.name}</dt>
            <dd>{money(part.value)}</dd>
          </div>
        ))}
        <div>
          <dt>Сбережения на конец расчёта</dt>
          <dd>{money(totals.endC)}</dd>
        </div>
      </dl>
    </>
  )
}

export default function Charts({ result }: { result: Result }) {
  const [active, setActive] = useState<string | null>('0')
  const { totals, close, first } = result
  const metrics = [
    [
      'Когда доход покрывает платёж',
      first
        ? first.month === 1
          ? 'С начала расчёта'
          : 'Через ' + duration(first.month - 1)
        : 'Не наступило за период',
    ],
    ['Сбережения на начало этого этапа', money(first?.C)],
    [
      'Сбережения после погашения',
      money(
        close?.endC ?? (result.input.D === 0n ? result.input.C : undefined),
      ),
    ],
    ['Сбережения через ' + duration(result.input.H), money(totals.endC)],
    ['Долг на конец расчёта', money(totals.endD)],
    ['Проценты по ипотеке', money(totals.I)],
    ['Выплаты банку', money(result.bank)],
    ['Выплаты из своих денег', money(result.own)],
    ['Выплаты из дохода от сбережений', money(result.income)],
    ['Досрочные платежи', money(result.early)],
    ['Досрочно из дохода', money(totals.Eg)],
    ['Досрочно из своего бюджета', money(totals.Ep)],
    ['Начислено дохода', money(totals.G)],
    ['Выведено дохода', money(totals.Go)],
    ['Всего отложено из своих денег', money(result.contributions)],
    ['Освободившийся платёж до распределения', money(result.freed)],
    ['Из свободного платежа осталось в бюджете', money(totals.Fo)],
    ['Расчётный доход за следующий месяц', money(result.potential)],
  ]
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
        {([0, 1, 2] as const).map((index) => (
          <Tabs.Panel key={index} value={String(index)} pt="md">
            <ChartLine result={result} index={index} />
          </Tabs.Panel>
        ))}
        <Tabs.Panel value="composition" pt="md">
          <Composition result={result} />
        </Tabs.Panel>
      </Tabs>
      <details className="metrics">
        <summary>Все показатели расчёта</summary>
        <dl className="metric-list">
          {metrics.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </details>
    </>
  )
}
