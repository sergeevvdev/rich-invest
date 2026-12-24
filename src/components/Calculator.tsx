import '@mantine/core/styles.css'
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import {
  Accordion,
  ActionIcon,
  Button,
  MantineProvider,
  Modal,
  Select,
  TextInput,
  createTheme,
  useComputedColorScheme,
  useMantineColorScheme,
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
import { ResultCard, ResultDock } from './ResultCard'
import { MonthlyTable } from './MonthlyTable'
import { PhaseEditor, strategyNames, strategyNotes } from './PhaseEditor'

const Charts = lazy(() => import('./Charts'))
const theme = createTheme({
  primaryColor: 'ocean',
  colors: {
    ocean: [
      '#eff8ff',
      '#e4f1fa',
      '#c3e3f4',
      '#98cde6',
      '#6bb5d8',
      '#439cc7',
      '#2882b1',
      '#1d6a97',
      '#175780',
      '#164664',
    ],
  },
  primaryShade: { light: 7, dark: 7 },
  defaultRadius: 'sm',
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

function ThemeSwitch() {
  const { setColorScheme } = useMantineColorScheme()
  const dark =
    useComputedColorScheme('light', { getInitialValueInEffect: true }) ===
    'dark'
  return (
    <ActionIcon
      size={34}
      variant="subtle"
      className="theme-toggle"
      aria-label={dark ? 'Включить светлую тему' : 'Включить тёмную тему'}
      onClick={() => setColorScheme(dark ? 'light' : 'dark')}
    >
      <svg
        width="19"
        height="19"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        aria-hidden="true"
      >
        {dark ? (
          <>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1" />
          </>
        ) : (
          <path d="M21 14a9 9 0 0 1-11-11 9 9 0 1 0 11 11Z" />
        )}
      </svg>
    </ActionIcon>
  )
}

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
      <header className="site-header">
        <a className="brand" href="./">
          <span aria-hidden="true"></span>Rich Invest
        </a>
        <nav className="header-actions">
          <a className="guide-link" href="#how">
            Как это работает
          </a>
          <ThemeSwitch />
        </nav>
      </header>
      <div className="hero">
        <h1>Ипотека и накопления</h1>
        <p className="intro">Узнайте, что изменит ваш ежемесячный взнос.</p>
      </div>
      <ResultCard result={calculated} invalid={!!errors} annualRate={y} />
      <div className="input-groups">
        <section className="input-group" aria-labelledby="mortgage-heading">
          <div className="card-heading">
            <h2 id="mortgage-heading">Ипотека</h2>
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
        </section>
        <section className="input-group" aria-labelledby="savings-heading">
          <h2 id="savings-heading">Сбережения</h2>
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
        </section>
        <section className="input-group" aria-labelledby="strategy-heading">
          <h2 id="strategy-heading">Стратегия</h2>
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
          <Button
            component="a"
            className="customize-link"
            href="#phases"
            onClick={goToPhases}
          >
            Настроить стратегию под себя <span aria-hidden="true"> ↓</span>
          </Button>
        </section>
      </div>
      <p className="scenario-note">
        Условия и ставки постоянны. Налоги, комиссии и инфляция не учтены.
        Фактический результат может отличаться.
      </p>
      <ResultDock result={calculated} invalid={!!errors} />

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
        variant="default"
        transitionDuration={320}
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
    <MantineProvider theme={theme} defaultColorScheme="light">
      <CalculatorForm />
    </MantineProvider>
  )
}
