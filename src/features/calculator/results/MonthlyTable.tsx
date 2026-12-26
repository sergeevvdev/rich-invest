import { Button, Table } from '@mantine/core'
import { useState } from 'react'
import type { Result } from '../../../domain/mortgage/engine'
import type { MonthlyRow, Totals } from '../../../domain/mortgage/model'
import { money } from '../../../format'

const all = {
  D: 'Долг на начало',
  I: 'Проценты банка',
  Mp: 'Платёж из своих денег',
  Mg: 'Платёж из дохода',
  Eg: 'Досрочно из дохода',
  Ep: 'Досрочно из своих денег',
  endD: 'Долг на конец',
  C: 'Сбережения на начало',
  G: 'Доход от сбережений',
  B: 'Отложили за месяц',
  Fc: 'Прежний платёж в сбережения',
  Gc: 'Доход оставлен в сбережениях',
  Go: 'Доход на расходы',
  Fo: 'Из прежнего платежа на расходы',
  endC: 'Сбережения на конец',
}
const main = {
  M: 'Обычный платёж',
  early: 'Досрочные платежи',
  endD: all.endD,
  B: all.B,
  G: all.G,
  endC: all.endC,
}
export function MonthlyTable({ result }: { result: Result }) {
  const [detail, setDetail] = useState(false)
  const columns = Object.entries(detail ? all : main) as [
    keyof Totals | 'early',
    string,
  ][]
  function cells(row: Totals) {
    return columns.map(([key]) => (
      <Table.Td key={key}>
        {money(key === 'early' ? row.Eg + row.Ep : row[key])}
      </Table.Td>
    ))
  }
  function row(month: MonthlyRow) {
    return (
      <Table.Tr key={month.month}>
        <Table.Th scope="row">
          {month.month}
          {month === result.close && (
            <details className="payoff-note">
              <summary>Ипотека закрыта</summary>Остаток дохода и прежнего
              платежа распределён по правилам после закрытия ипотеки. Сумма,
              которую вы откладываете, взята из настроек на начало месяца.
            </details>
          )}
        </Table.Th>
        <Table.Td>{month.phase}</Table.Td>
        {cells(month)}
      </Table.Tr>
    )
  }
  return (
    <>
      <Button
        size="compact-sm"
        variant="light"
        onClick={() => setDetail((value) => !value)}
        aria-expanded={detail}
        aria-controls="monthly-table"
      >
        {detail ? 'Показать основные столбцы' : 'Показать все столбцы'}
      </Button>
      <Table.ScrollContainer
        minWidth={detail ? 1700 : 780}
        maxHeight="65vh"
        type="native"
        className="table-scroll"
      >
        <Table id="monthly-table" stickyHeader highlightOnHover striped>
          <Table.Thead>
            <Table.Tr>
              <Table.Th scope="col">Месяц</Table.Th>
              <Table.Th scope="col">Этап</Table.Th>
              {columns.map(([key, title]) => (
                <Table.Th scope="col" key={key}>
                  {title}
                </Table.Th>
              ))}
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>{result.rows.map(row)}</Table.Tbody>
          <Table.Tfoot>
            <Table.Tr>
              <Table.Th scope="row">Итого</Table.Th>
              <Table.Td>—</Table.Td>
              {cells(result.totals)}
            </Table.Tr>
          </Table.Tfoot>
        </Table>
      </Table.ScrollContainer>
    </>
  )
}
