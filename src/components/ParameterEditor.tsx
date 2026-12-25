import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react'

export const stepNames = ['Ипотека', 'Капитал', 'Стратегия'] as const

export function ParameterEditor({
  previews,
  fields,
}: {
  previews: readonly string[]
  fields: readonly ReactNode[]
}) {
  const [selection, setSelection] = useState({ index: 0, open: false })
  const triggers = useRef<HTMLDivElement>(null)

  const fold = useRef<HTMLDivElement>(null)

  const close = useCallback(() => {
    setSelection({ index: selection.index, open: false })
    triggers.current
      ?.querySelector<HTMLButtonElement>('#edit-' + selection.index)
      ?.focus()
  }, [selection.index])

  useEffect(() => {
    const panel = fold.current
    if (!panel || !selection.open) return
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented) close()
    }
    panel.addEventListener('keydown', handleEscape)
    return () => panel.removeEventListener('keydown', handleEscape)
  }, [selection.open, close])

  return (
    <section
      className="adjustments"
      aria-labelledby="adjustments-title"
      data-open={selection.open}
      style={{ '--opened': selection.index } as CSSProperties}
    >
      <div className="adjust-heading">
        <h2 id="adjustments-title">Параметры расчёта</h2>
        <p>Изменения сразу видны в результате</p>
      </div>
      <div className="fold-triggers" ref={triggers}>
        {stepNames.map((name, index) => (
          <button
            key={name}
            id={'edit-' + index}
            type="button"
            aria-label={name}
            aria-describedby={'preview-' + index}
            aria-expanded={selection.open && selection.index === index}
            aria-controls={'fold-panel-' + index}
            onClick={() =>
              setSelection({
                index,
                open: selection.index !== index || !selection.open,
              })
            }
          >
            <span>
              <strong>{name}</strong>
              <small id={'preview-' + index}>{previews[index]}</small>
            </span>
            <i className="fold-icon" aria-hidden="true" />
          </button>
        ))}
      </div>
      <div
        ref={fold}
        className="fold"
        data-open={selection.open}
        inert={!selection.open}
      >
        <div className="fold-clip">
          <div className="fold-content">
            {stepNames.map((name, index) => (
              <section
                className="fold-panel"
                key={name}
                id={'fold-panel-' + index}
                aria-labelledby={'edit-' + index}
                hidden={selection.index !== index}
              >
                {fields[index]}
              </section>
            ))}
            <div className="fold-footer">
              <button
                className="secondary collapse-action"
                type="button"
                onClick={close}
              >
                Свернуть <span aria-hidden="true">↑</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
