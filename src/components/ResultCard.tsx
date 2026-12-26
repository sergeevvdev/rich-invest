import { useEffect, useRef, useState } from 'react'
import { duration, money } from '../format'
import type { Result } from '../engine'
import { AnimatedAmount } from './AnimatedAmount'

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

export function ResultCard({
  result,
  annualRate,
  finished,
}: {
  result?: Result
  annualRate: string
  finished: boolean
}) {
  const [compact, setCompact] = useState(false)
  const slot = useRef<HTMLDivElement>(null)
  const summary = useRef<HTMLElement>(null)
  const close = result?.close
  const first = result?.first
  const alreadyClosed = result?.input.D === 0n
  const capital = close?.endC ?? (alreadyClosed ? result.input.C : undefined)
  const capitalLabel = !result ? 'Проверьте поля' : 'Долг остаётся'
  const note = !result
    ? 'После исправления полей расчёт обновится.'
    : alreadyClosed
      ? 'Ипотека уже закрыта. Показан начальный капитал.'
      : close
        ? 'Сумма включает взносы. Налоги, комиссии и инфляция не учтены.'
        : 'Долг на конец расчёта: ' + money(result.last.endD)
  const milestone = first
    ? (first.month === 1
        ? 'С первого месяца'
        : 'Через ' + duration(first.month - 1)) + ' доход покроет весь платёж.'
    : close
      ? 'Ипотека закрывается раньше, чем доход покроет весь платёж.'
      : 'Доход не покрывает весь платёж в этом периоде.'

  useEffect(() => {
    const host = slot.current
    const card = summary.current
    if (!host || !card) return
    const root = document.documentElement
    const mobile = window.matchMedia('(max-width: 760px)')
    let frame = 0
    let condensed = card.dataset.compact === 'true'

    function measure() {
      frame = 0
      if (!host || !card) return
      const bounds = host.getBoundingClientRect()
      // Keep the open column free while the desktop form is still alongside the result.
      const next = mobile.matches
        ? bounds.bottom <= 140
        : finished
          ? bounds.bottom <= 100
          : bounds.top <= 24
      if (next === condensed) return
      if (next)
        host.style.setProperty('--result-height', card.offsetHeight + 'px')
      condensed = next
      setCompact(next)
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(measure)
    }

    const observer = new ResizeObserver(() => {
      if (card.dataset.compact === 'true') {
        root.style.setProperty(
          '--result-clearance',
          card.offsetHeight + 20 + 'px',
        )
      }
      schedule()
    })
    observer.observe(card)
    observer.observe(host)
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    schedule()

    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      cancelAnimationFrame(frame)
      root.style.removeProperty('--result-clearance')
    }
  }, [finished])

  return (
    <div className="summary-slot" ref={slot}>
      <section
        className="summary"
        data-compact={compact}
        id="result"
        aria-label="Результат расчёта"
        ref={summary}
      >
        <div className="summary-inner">
          <div className="summary-top">
            <p className="summary-kicker">
              <span aria-hidden="true" />
              Ваш сценарий
            </p>
            {result && (
              <p className="yield">
                {annualRate.trim().replace('.', ',')}% годовых в расчёте
              </p>
            )}
          </div>
          <div className="balance-block">
            <p className="balance-label">
              {alreadyClosed
                ? 'Капитал на начало расчёта'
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
          <DurationTracks result={result} />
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
    </div>
  )
}
