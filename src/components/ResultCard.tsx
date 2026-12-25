import { useEffect, useRef, useState } from 'react'
import { duration, money, roundedMoney } from '../format'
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
}: {
  result?: Result
  annualRate: string
}) {
  const [expanded, setExpanded] = useState(false)
  const [pinned, setPinned] = useState(false)
  const summary = useRef<HTMLElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const dismiss = useRef<HTMLButtonElement>(null)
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
    const target = summary.current
    if (!target) return
    const observer = new IntersectionObserver(([entry]) =>
      setPinned(!entry.isIntersecting && entry.boundingClientRect.bottom < 0),
    )
    observer.observe(target)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!expanded) return
    dismiss.current?.focus({ preventScroll: true })
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      setExpanded(false)
      toggle.current?.focus({ preventScroll: true })
    }
    const mobile = window.matchMedia('(max-width: 760px)')
    const collapse = () => setExpanded(false)
    mobile.addEventListener('change', collapse)
    window.addEventListener('keydown', closeOnEscape)
    return () => {
      mobile.removeEventListener('change', collapse)
      window.removeEventListener('keydown', closeOnEscape)
    }
  }, [expanded])

  return (
    <>
      <section
        className="summary"
        data-expanded={expanded}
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
            {expanded && (
              <button
                type="button"
                ref={dismiss}
                className="dock-close"
                aria-label="Свернуть итог"
                onClick={() => {
                  setExpanded(false)
                  toggle.current?.focus({ preventScroll: true })
                }}
              >
                ×
              </button>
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
      <button
        type="button"
        ref={toggle}
        className="result-dock"
        data-pinned={pinned}
        aria-controls="result"
        aria-expanded={expanded}
        onClick={() => {
          if (window.matchMedia('(max-width: 760px)').matches) {
            setExpanded((open) => !open)
          } else {
            summary.current?.scrollIntoView({ block: 'center' })
          }
        }}
      >
        <span>
          <small>Ваш сценарий</small>
          <strong>
            {capital == null ? capitalLabel : roundedMoney(capital)}
          </strong>
        </span>
        {close && <span className="dock-term">{duration(close.month)}</span>}
        <i aria-hidden="true">↑</i>
      </button>
    </>
  )
}
