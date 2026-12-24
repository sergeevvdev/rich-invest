import { useEffect, useRef, useState } from 'react'
import { duration, money } from '../format'
import type { Result } from '../engine'
import { AnimatedAmount } from './AnimatedAmount'

function DurationTracks({ month, term }: { month: number; term: number }) {
  return (
    <div className="tracks" aria-label="Сравнение сроков ипотеки">
      <div className="track">
        <div>
          <span>С вашей стратегией</span>
          <strong>{duration(month)}</strong>
        </div>
        <div className="track-rail" aria-hidden="true">
          <div style={{ width: Math.min(100, (month * 100) / term) + '%' }} />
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
    </div>
  )
}

type ResultProps = { result?: Result; invalid: boolean }

export function ResultCard({
  result,
  annualRate,
  invalid,
}: ResultProps & { annualRate: string }) {
  const close = result?.close
  const term = result?.term
  const saved = result?.saved
  const first = result?.first
  const closedBeforeStart = result?.input.D === 0n

  return (
    <section
      className="results-grid"
      id="result"
      aria-label="Результат расчёта"
      tabIndex={-1}
    >
      <div className="outcome glass">
        <h2 className="outcome-label">
          {close ? 'Останется к погашению' : 'Результат расчёта'}
        </h2>
        <div className="result-value" aria-live="polite">
          {close ? (
            <AnimatedAmount cents={close.endC} />
          ) : invalid ? (
            'Проверьте поля'
          ) : closedBeforeStart ? (
            'Ипотека уже закрыта'
          ) : (
            'Долг остаётся'
          )}
        </div>
        <p className="outcome-context">
          {close
            ? saved != null && saved > 0
              ? 'По расчёту ипотека закроется на ' +
                duration(saved) +
                ' раньше.'
              : 'Погашение через ' + duration(close.month) + '.'
            : invalid
              ? 'После исправления полей расчёт обновится.'
              : closedBeforeStart
                ? 'Сбережения сейчас: ' + money(result?.input.C)
                : 'На конец выбранного периода: ' + money(result?.last.endD)}
        </p>
        {close && (
          <p className="outcome-note">
            В эту сумму входят деньги, которые вы сами отложили.
          </p>
        )}
      </div>
      <div className="comparison glass">
        <h2>Срок ипотеки</h2>
        {term && close ? (
          <DurationTracks month={close.month} term={term} />
        ) : (
          <p className="coverage">
            {term && result
              ? 'Только платёж по графику: ' + duration(term)
              : close
                ? 'По выбранной стратегии: ' + duration(close.month)
                : 'Сравнение появится, когда известны оба срока.'}
          </p>
        )}
        {result && !closedBeforeStart && (
          <p className="coverage" aria-live="polite">
            <strong>
              {first
                ? (first.month === 1
                    ? 'С первого месяца'
                    : 'Через ' + duration(first.month - 1)) +
                  ' доход покроет весь платёж.'
                : close
                  ? 'Ипотека закрывается раньше, чем доход покроет весь платёж.'
                  : 'Доход не покрывает весь платёж в этом периоде.'}
            </strong>
          </p>
        )}
        {result && (
          <p className="scale-note">
            В расчёте {annualRate.trim().replace('.', ',')}% годовых по
            сбережениям.
          </p>
        )}
      </div>
    </section>
  )
}

export function ResultDock({ result, invalid }: ResultProps) {
  const [visible, setVisible] = useState(false)
  const dock = useRef<HTMLElement>(null)

  useEffect(() => {
    const target = document.querySelector('.result-value')
    if (!target || !dock.current) return
    const panel = dock.current
    const observer = new IntersectionObserver(([entry]) =>
      setVisible(!entry.isIntersecting),
    )
    const size = new ResizeObserver(() =>
      document.documentElement.style.setProperty(
        '--result-dock-height',
        panel.offsetHeight + 'px',
      ),
    )
    observer.observe(target)
    size.observe(panel)
    return () => {
      observer.disconnect()
      size.disconnect()
      document.documentElement.style.removeProperty('--result-dock-height')
    }
  }, [])

  const close = result?.close
  const term = result?.term
  return (
    <aside
      ref={dock}
      className="result-dock"
      inert={!visible}
      data-visible={visible}
      aria-label="Текущий результат"
    >
      <div className="dock-value">
        <span>{close ? 'Останется к погашению' : 'По расчёту'}</span>
        <strong>
          {close ? (
            <AnimatedAmount cents={close.endC} />
          ) : invalid ? (
            'Проверьте поля'
          ) : result?.input.D === 0n ? (
            'Ипотека закрыта'
          ) : (
            'Долг остаётся'
          )}
        </strong>
        {close && !term && <span>Через {duration(close.month)}</span>}
      </div>
      {term && close && <DurationTracks month={close.month} term={term} />}
      <a href="#result">
        К расчёту <span aria-hidden="true">↑</span>
      </a>
    </aside>
  )
}
