import { duration, money } from '../../../format'
import type { Result } from '../../../domain/mortgage/engine'
import { AnimatedAmount } from './AnimatedAmount'
import { useCompactResult } from './useCompactResult'

function DurationTracks({ result }: { result?: Result }) {
  const close = result?.close
  const term = result?.term
  const scale = Math.max(close?.month ?? 0, term ?? 0, 1)
  const timing = close
    ? duration(close.month)
    : result?.input.D === 0n
      ? 'Уже закрыта'
      : result
        ? 'За период не закрыта'
        : '—'

  return (
    <div className="timeline" aria-label="Сравнение сроков ипотеки">
      <div className="timeline-top">
        <p>С вашей стратегией</p>
        <strong className="term" key={timing}>
          {timing}
        </strong>
      </div>
      <div className="rail strategy-bar" aria-hidden="true">
        <i style={{ width: ((close?.month ?? 0) * 100) / scale + '%' }} />
      </div>
      <div className="timeline-top reference">
        <p>Только платёж по графику</p>
        <strong>{term ? duration(term) : '—'}</strong>
      </div>
      <div className="rail reference-bar" aria-hidden="true">
        <i style={{ width: ((term ?? 0) * 100) / scale + '%' }} />
      </div>
    </div>
  )
}

export function ResultCard({ result }: { result?: Result }) {
  const { compact, dock, comparison } = useCompactResult()
  const close = result?.close
  const first = result?.first
  const alreadyClosed = result?.input.D === 0n
  const capital = close?.endC ?? (alreadyClosed ? result.input.C : undefined)
  const capitalLabel = !result ? 'Проверьте поля' : 'Долг остаётся'
  const note = !result
    ? 'Проверьте выделенные поля.'
    : alreadyClosed
      ? 'Ипотека уже закрыта. Здесь показано, сколько у вас есть сейчас.'
      : close
        ? 'В сумму входят деньги, которые вы отложите. Налоги, комиссии и рост цен не учтены.'
        : 'Долг на конец расчёта: ' + money(result.last.endD)
  const milestone = first
    ? (first.month === 1
        ? 'С первого месяца'
        : 'Через ' + duration(first.month - 1)) + ' доход покроет весь платёж.'
    : close
      ? 'Ипотека закрывается раньше, чем доход сможет покрыть весь платёж.'
      : 'За этот срок доход не вырастет до суммы платежа.'

  return (
    <div className="summary-slot">
      <section className="summary" id="result" aria-label="Результат расчёта">
        <div className="summary-inner">
          <div className="balance-block">
            <p className="balance-label">
              {alreadyClosed
                ? 'Уже накоплено'
                : 'Останется после закрытия ипотеки'}
            </p>
            <div
              className="result-value"
              data-message={capital == null}
              aria-live="polite"
            >
              {capital == null ? (
                capitalLabel
              ) : (
                <AnimatedAmount cents={capital} />
              )}
            </div>
          </div>
          <div className="result-comparison" ref={comparison}>
            {result?.saved != null && result.saved > 0 && (
              <p className="result-saving" key={result.saved}>
                На {duration(result.saved)} раньше
              </p>
            )}
            <DurationTracks result={result} />
          </div>
          {result && !alreadyClosed && (
            <p className="milestone" aria-live="polite">
              <span className="milestone-icon" aria-hidden="true">
                <i className="diagonal-arrow" />
              </span>
              <span key={milestone}>{milestone}</span>
            </p>
          )}
          <p className="summary-note">{note}</p>
        </div>
      </section>
      <section
        className="summary compact-summary"
        id="compact-result"
        ref={dock}
        data-compact="true"
        data-visible={compact}
        aria-hidden={!compact}
        aria-label="Краткий результат расчёта"
      >
        <div className="summary-inner">
          <div className="balance-block">
            <p className="balance-label">
              {alreadyClosed
                ? 'Уже накоплено'
                : 'Останется после закрытия ипотеки'}
            </p>
            <div className="result-value">
              {capital == null ? (
                capitalLabel
              ) : (
                <AnimatedAmount cents={capital} />
              )}
            </div>
          </div>
          <DurationTracks result={result} />
          {result && !alreadyClosed && <p className="milestone">{milestone}</p>}
        </div>
      </section>
    </div>
  )
}
