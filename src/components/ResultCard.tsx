import { duration, money, roundedMoney } from '../format'
import type { Result } from '../engine'

export function ResultCard({
  result,
  annualRate,
  invalid,
}: {
  result?: Result
  annualRate: string
  invalid: boolean
}) {
  const close = result?.close
  const term = result?.term
  const saved = result?.saved
  const first = result?.first
  const coverage = first
    ? first.month === 1
      ? 'С первого месяца'
      : 'Через ' + duration(first.month - 1)
    : close
      ? 'Ипотека закрывается раньше'
      : 'В этом периоде не наступает'
  const closedBeforeStart = result?.input.D === 0n

  return (
    <section className="outcome" id="result" aria-labelledby="outcome-label">
      <div className="outcome-label" id="outcome-label">
        {close
          ? 'Столько денег останется, когда закроется ипотека'
          : 'Результат расчёта'}
      </div>
      <div className="result-value" aria-live="polite">
        {close
          ? roundedMoney(close.endC)
          : invalid
            ? 'Проверьте поля'
            : closedBeforeStart
              ? 'Ипотека уже закрыта'
              : 'Долг остаётся'}
      </div>
      <p className="outcome-context">
        {close
          ? saved != null && saved > 0
            ? 'По расчёту ипотека закроется на ' + duration(saved) + ' раньше.'
            : 'Погашение через ' + duration(close.month) + '.'
          : invalid
            ? 'После исправления полей расчёт обновится.'
            : closedBeforeStart
              ? 'Сбережения сейчас: ' + money(result?.input.C)
              : 'На конец выбранного периода: ' + money(result?.last.endD)}
      </p>
      {term && close ? (
        <div className="tracks">
          <div className="track">
            <div>
              <span>По выбранной стратегии</span>
              <strong>{duration(close.month)}</strong>
            </div>
            <div className="track-rail" aria-hidden="true">
              <div
                style={{
                  width: Math.min(100, (close.month * 100) / term) + '%',
                }}
              />
            </div>
          </div>
          <div className="track baseline">
            <div>
              <span>Только платёж по графику</span>
              <strong>{duration(term)}</strong>
            </div>
            <div className="track-rail" aria-hidden="true">
              <div />
            </div>
          </div>
          <p className="scale-note">
            Нижняя полоса показывает срок, если вносить обычный платёж без
            доплат.
          </p>
        </div>
      ) : null}
      {result && !closedBeforeStart && (
        <div className="coverage" aria-live="polite">
          <strong>
            {coverage} доход от сбережений будет покрывать платеж по ипотеке
          </strong>
          {!first && close && (
            <small>
              До закрытия ипотеки доход за месяц не достигает размера платежа.
            </small>
          )}
        </div>
      )}
      {result && (
        <p className="outcome-note">
          {close ? 'В эту сумму входят деньги, которые вы сами отложили. ' : ''}
          В расчёте заложено {annualRate.trim().replace('.', ',')}% годовых по
          сбережениям.
        </p>
      )}
    </section>
  )
}
