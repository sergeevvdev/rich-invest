import '@mantine/core/styles.css'
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import {
  Accordion,
  Button,
  MantineProvider,
  Modal,
  Select,
  TextInput,
  createTheme,
} from '@mantine/core'
import { useForm } from '@mantine/form'
import { simulate } from '../engine'
import {
  contributionFields,
  initialPayment,
  initialScenario,
  presets,
  type Scenario,
  type PaymentOptions,
  type Preset,
} from '../model'
import { estimatePayment } from '../payment'
import { convertDuration, parseFixed, toMonths } from '../validate'
import { storage, ttl } from '../storage'
import { ResultCard } from './ResultCard'
import { MonthlyTable } from './MonthlyTable'
import { PhaseEditor, strategyNames, strategyNotes } from './PhaseEditor'

const Charts = lazy(() => import('./Charts'))
const theme = createTheme({
  primaryColor: 'forest',
  colors: {
    forest: [
      '#eff6ed',
      '#e3eee2',
      '#ccdfcf',
      '#accbb5',
      '#86b394',
      '#609b77',
      '#447f5e',
      '#30654b',
      '#244f3e',
      '#193c30',
    ],
  },
  defaultRadius: 'md',
  fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, sans-serif',
})
const units = [
  { value: 'years', label: 'Лет' },
  { value: 'months', label: 'Месяцев' },
]
const initial = {
  ...initialScenario,
  ...initialPayment,
  P: estimatePayment(initialScenario, initialPayment),
}
type FormValues = Scenario & PaymentOptions

function CalculatorForm() {
  const form = useForm<FormValues>({
    initialValues: initial,
    mode: 'controlled',
  })
  const { term, termUnit, automatic, ...scenario } = form.values
  const { D, r, P, C, y, B, H, unit, B1, B2, B3, preset, rules } = scenario
  const result = useMemo(
    () => simulate({ D, r, P, C, y, B, H, unit, B1, B2, B3, preset, rules }),
    [D, r, P, C, y, B, H, unit, B1, B2, B3, preset, rules],
  )
  const errors = result.errors
  const calculated = 'rows' in result ? result : undefined
  const [stamp, setStamp] = useState<number>()
  const [available, setAvailable] = useState(true)
  const [sections, setSections] = useState<string[]>([])
  const [resetOpened, setResetOpened] = useState(false)
  const [focusedContribution, setFocusedContribution] = useState<string>()
  const db = useRef(storage())

  useEffect(() => {
    const saved = db.current.read()
    if (saved) {
      // Existing versions kept only the bank payment, so retain it as a manual payment.
      form.setValues({
        ...saved.data,
        ...(saved.payment ?? { ...initialPayment, automatic: false }),
      })
      setStamp(saved.lastModifiedAt)
    }
    setAvailable(db.current.available)
    // Hydrate once after the static example has rendered.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (stamp == null) return
    const expire = () => {
      if (Date.now() - stamp < ttl) return
      db.current.clear()
      form.setValues(initial)
      setStamp(undefined)
    }
    const timer = window.setTimeout(
      expire,
      Math.max(0, stamp + ttl - Date.now()),
    )
    window.addEventListener('focus', expire)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('focus', expire)
    }
    // The expiry timer depends only on the timestamp of the last edit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stamp])

  function change(patch: Partial<FormValues>, recalculate = false) {
    const next = { ...form.getValues(), ...patch }
    if (recalculate) {
      next.automatic = true
      next.P = estimatePayment(next, next)
    }
    form.setValues(next)
    const { term, termUnit, automatic, ...input } = next
    setStamp(
      db.current.save(input, { term, termUnit, automatic }).lastModifiedAt,
    )
    setAvailable(db.current.available)
  }

  function reset() {
    db.current.clear()
    form.setValues(initial)
    setStamp(undefined)
    setAvailable(db.current.available)
    setSections([])
    setResetOpened(false)
  }

  const isExample = Object.entries(initial).every(
    ([key, value]) => form.values[key as keyof FormValues] === value,
  )
  const isAutoTermInvalid =
    automatic && parseFixed(D, 2) !== 0n && toMonths(term, termUnit) == null
  const setStrategy = (selected: string | null) => {
    if (!selected || selected === 'custom') return
    const next = selected as Preset
    change({ preset: next, rules: presets[next][2] })
  }
  const goToPhases = () =>
    setSections((current) =>
      current.includes('phases') ? current : [...current, 'phases'],
    )
  function field(
    key: 'D' | 'r' | 'P' | 'C' | 'y' | 'B',
    label: string,
    suffix: string,
    description?: string,
  ) {
    return (
      <TextInput
        id={'field-' + key}
        label={label}
        description={description}
        inputWrapperOrder={['label', 'input', 'description', 'error']}
        rightSection={suffix}
        rightSectionPointerEvents="none"
        inputMode="decimal"
        value={scenario[key]}
        error={errors?.[key]}
        onChange={(event) => {
          const value = event.currentTarget.value
          if (key === 'P') change({ P: value, automatic: false })
          else change({ [key]: value }, key === 'D' || key === 'r')
        }}
      />
    )
  }

  return (
    <>
      <div className="calculator-grid">
        <section className="inputs-card" aria-labelledby="data-heading">
          <div className="card-heading">
            <h2 id="data-heading">Ваши данные</h2>
            {isExample && (
              <span className="example-label">Заполнен пример</span>
            )}
          </div>
          <div className="fields">
            {field(
              'D',
              'Остаток долга',
              '₽',
              'Основной долг из приложения банка.',
            )}
            {field(
              'r',
              'Ставка по ипотеке',
              '%',
              'Годовая ставка по договору.',
            )}
            <div className="term-field">
              <label htmlFor="remaining">Осталось платить</label>
              <div className="term-control" data-mixed={term.includes('мес.')}>
                <TextInput
                  id="remaining"
                  inputMode="numeric"
                  value={term}
                  aria-describedby="term-hint"
                  error={
                    isAutoTermInvalid ? 'От 1 месяца до 100 лет' : undefined
                  }
                  onChange={(event) =>
                    change({ term: event.currentTarget.value }, true)
                  }
                />
                <Select
                  aria-label="Единицы оставшегося срока"
                  allowDeselect={false}
                  data={units}
                  value={termUnit}
                  onChange={(value) => {
                    if (value !== 'years' && value !== 'months') return
                    change(
                      {
                        term: convertDuration(term, termUnit, value),
                        termUnit: value,
                      },
                      automatic,
                    )
                  }}
                />
              </div>
              <p className="hint" id="term-hint">
                Оставшийся срок из графика банка.
              </p>
            </div>
            <div>
              {field(
                'P',
                'Платёж по ипотеке',
                '₽',
                automatic
                  ? 'Расчётный платёж. Можно вписать свой.'
                  : 'Указан вручную.',
              )}
              {!automatic && (
                <Button
                  size="compact-xs"
                  variant="subtle"
                  onClick={() => change({}, true)}
                >
                  Рассчитать снова
                </Button>
              )}
            </div>
          </div>

          <div className="contribution">
            {field(
              'B',
              'Могу откладывать в месяц',
              '₽',
              'Сумма сверх платежа по ипотеке.',
            )}
            <div className="quick" aria-label="Примеры ежемесячных сумм">
              {['3 000', '5 000', '10 000'].map((value) => (
                <Button
                  key={value}
                  size="compact-sm"
                  radius="xl"
                  variant={
                    parseFixed(B, 2) === parseFixed(value, 2)
                      ? 'filled'
                      : 'light'
                  }
                  aria-pressed={parseFixed(B, 2) === parseFixed(value, 2)}
                  onClick={() => change({ B: value })}
                >
                  {value} ₽
                </Button>
              ))}
            </div>
          </div>
          <div className="assumptions">
            <h3>Условия расчёта</h3>
            <div className="fields assumptions-fields">
              {field('C', 'Уже накоплено', '₽')}
              {field(
                'y',
                'Доход по сбережениям',
                '%',
                'Сколько закладываем за год. Можно ввести 0.',
              )}
              <div className="term-field">
                <label htmlFor="horizon">Период расчёта</label>
                <div className="term-control" data-mixed={H.includes('мес.')}>
                  <TextInput
                    id="horizon"
                    inputMode="numeric"
                    value={H}
                    error={errors?.H}
                    onChange={(event) =>
                      change({ H: event.currentTarget.value })
                    }
                  />
                  <Select
                    aria-label="Единицы периода расчёта"
                    allowDeselect={false}
                    data={units}
                    value={unit}
                    onChange={(value) => {
                      if (value !== 'years' && value !== 'months') return
                      change({
                        H: convertDuration(H, unit, value),
                        unit: value,
                      })
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
          <div className="strategy-select">
            <Select
              label="Стратегия"
              description={strategyNotes[preset]}
              inputWrapperOrder={['label', 'input', 'description', 'error']}
              allowDeselect={false}
              value={preset}
              error={errors?.rules}
              data={Object.entries(strategyNames)
                .filter(([id]) => id !== 'custom' || preset === 'custom')
                .map(([value, label]) => ({ value, label }))}
              onChange={setStrategy}
            />
          </div>
        </section>
        <div className="result-column">
          <ResultCard result={calculated} invalid={!!errors} annualRate={y} />
          <a className="customize-link" href="#phases" onClick={goToPhases}>
            Настроить стратегию под себя <span aria-hidden="true">↓</span>
          </a>
        </div>
      </div>

      <div className="settings-line">
        <span>
          {available
            ? 'Настройки хранятся в этом браузере 7 дней с последнего изменения.'
            : 'Сохранение в этом браузере недоступно.'}
        </span>
        <Button
          variant="subtle"
          size="compact-sm"
          onClick={() => setResetOpened(true)}
        >
          Сбросить настройки
        </Button>
      </div>

      <Accordion
        variant="separated"
        multiple
        value={sections}
        onChange={setSections}
        className="details"
      >
        <Accordion.Item id="phases" value="phases">
          <Accordion.Control>Настройки стратегии</Accordion.Control>
          <Accordion.Panel>
            <PhaseEditor
              scenario={scenario}
              errors={errors}
              focused={focusedContribution}
              onFocus={setFocusedContribution}
              onRule={(index, value) =>
                change({
                  rules: rules.slice(0, index) + value + rules.slice(index + 1),
                  preset: 'custom',
                })
              }
              onContribution={(phase, value) =>
                change({
                  [contributionFields[phase - 1]]: value.trim() ? value : null,
                })
              }
            />
          </Accordion.Panel>
        </Accordion.Item>
        <Accordion.Item value="graphs">
          <Accordion.Control>Графики и итоги</Accordion.Control>
          <Accordion.Panel>
            {sections.includes('graphs') &&
              (calculated ? (
                <Suspense fallback={<p>Загружаем графики…</p>}>
                  <Charts result={calculated} />
                </Suspense>
              ) : (
                <p>Проверьте исходные данные.</p>
              ))}
          </Accordion.Panel>
        </Accordion.Item>
        <Accordion.Item value="schedule">
          <Accordion.Control>Подробный расчёт по месяцам</Accordion.Control>
          <Accordion.Panel>
            {sections.includes('schedule') &&
              (calculated ? (
                <MonthlyTable result={calculated} />
              ) : (
                <p>Проверьте исходные данные.</p>
              ))}
          </Accordion.Panel>
        </Accordion.Item>
      </Accordion>
      <Modal
        opened={resetOpened}
        onClose={() => setResetOpened(false)}
        title="Вернуться к примеру?"
        centered
      >
        <p className="modal-copy">
          Введённые данные и настройки стратегии будут сброшены.
        </p>
        <div className="modal-actions">
          <Button variant="default" onClick={() => setResetOpened(false)}>
            Отмена
          </Button>
          <Button onClick={reset}>Сбросить</Button>
        </div>
      </Modal>
    </>
  )
}

export default function Calculator() {
  return (
    <MantineProvider theme={theme} forceColorScheme="light">
      <CalculatorForm />
    </MantineProvider>
  )
}
