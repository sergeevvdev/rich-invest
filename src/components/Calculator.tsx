import '@mantine/core/styles.css'
import { useEffect, useMemo, useRef, useState } from 'react'
import {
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
import { ResultCard } from './ResultCard'
import { PhaseEditor, strategyNames, strategyNotes } from './PhaseEditor'
import { Report } from './Report'
import { IrisBackdrop } from './IrisBackdrop'

const theme = createTheme({
  primaryColor: 'ocean',
  colors: {
    ocean: [
      '#edf0ff',
      '#dce3ff',
      '#c2ceff',
      '#a0b0ff',
      '#8295ff',
      '#657bff',
      '#546cfb',
      '#465efb',
      '#3a4ed7',
      '#3040ad',
    ],
  },
  primaryShade: { light: 7, dark: 7 },
  defaultRadius: 'md',
  fontFamily: 'Inter, Segoe UI, DejaVu Sans, sans-serif',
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
  const resultKey = calculated
    ? [
        calculated.close?.month,
        calculated.close?.endC,
        calculated.term,
        calculated.last.endD,
        calculated.last.endC,
        calculated.first?.month,
      ].join(':')
    : null
  const [edited, setEdited] = useState(false)
  const [stamp, setStamp] = useState<number>()
  const [available, setAvailable] = useState(true)
  const [customOpen, setCustomOpen] = useState(false)
  const [resetOpened, setResetOpened] = useState(false)
  const [focusedContribution, setFocusedContribution] = useState<string>()
  const [basePreset, setBasePreset] = useState<Preset | null>(null)
  const customButton = useRef<HTMLButtonElement>(null)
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
      setEdited(false)
      form.setValues(initial)
      setBasePreset(null)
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
    setEdited(true)
    form.setValues(next)
    const { term, termUnit, automatic, ...input } = next
    setStamp(
      db.current.save(input, { term, termUnit, automatic }).lastModifiedAt,
    )
    setAvailable(db.current.available)
  }

  function reset() {
    db.current.clear()
    setBasePreset(null)
    setEdited(false)
    form.setValues(initial)
    setStamp(undefined)
    setAvailable(db.current.available)
    setCustomOpen(false)
    setFocusedContribution(undefined)
    setResetOpened(false)
    window.scrollTo({ top: 0 })
  }

  const isAutoTermInvalid =
    automatic && parseFixed(D, 2) !== 0n && toMonths(term, termUnit) == null
  function setStrategy(next: Preset) {
    setBasePreset(next)
    change({ preset: next, rules: presets[next][2] })
  }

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

  const mortgage = (
    <div className="fields">
      {field('D', 'Остаток долга', '₽')}
      {field('r', 'Ставка по ипотеке', '%')}
      <div className="term-field">
        <label htmlFor="remaining">Осталось платить</label>
        <div className="term-control" data-mixed={term.includes('мес.')}>
          <SelectDuration
            id="remaining"
            value={term}
            error={isAutoTermInvalid ? 'От 1 месяца до 100 лет' : undefined}
            unit={termUnit}
            unitLabel="Единицы оставшегося срока"
            onValue={(term) => change({ term }, true)}
            onUnit={(next) =>
              change(
                {
                  term: convertDuration(term, termUnit, next),
                  termUnit: next,
                },
                automatic,
              )
            }
          />
        </div>
      </div>
      <div>
        {field(
          'P',
          'Платёж по ипотеке',
          '₽',
          automatic
            ? 'Расчётный. Можно вписать платёж из банка.'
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
  )
  const capital = (
    <>
      <div className="fields">
        {field('B', 'Могу откладывать в месяц', '₽')}
        {field('C', 'Уже накоплено', '₽')}
        {field(
          'y',
          'Доходность для расчёта',
          '%',
          'Годовая ставка для сценария. Можно ввести 0%.',
        )}
        <div className="term-field">
          <label htmlFor="horizon">Период расчёта</label>
          <div className="term-control" data-mixed={H.includes('мес.')}>
            <SelectDuration
              id="horizon"
              value={H}
              unit={unit}
              unitLabel="Единицы периода расчёта"
              error={errors?.H}
              onValue={(H) => change({ H })}
              onUnit={(next) =>
                change({ H: convertDuration(H, unit, next), unit: next })
              }
            />
          </div>
        </div>
      </div>
      <div className="quick" aria-label="Примеры ежемесячных сумм">
        {['3 000', '5 000', '10 000'].map((value) => {
          const selected = parseFixed(B, 2) === parseFixed(value, 2)
          return (
            <Button
              key={value}
              size="compact-sm"
              radius="xl"
              variant={selected ? 'filled' : 'default'}
              aria-pressed={selected}
              onClick={() => change({ B: value })}
            >
              <span>{value} ₽</span>
            </Button>
          )
        })}
      </div>
    </>
  )
  const strategy = (
    <>
      <div className="strategy-header">
        <h2 id="strategy-heading">Стратегия</h2>
        <button
          type="button"
          className="personalize"
          ref={customButton}
          aria-expanded={customOpen}
          aria-controls="custom-fold"
          onClick={() => setCustomOpen((open) => !open)}
        >
          <span>
            {customOpen ? 'Свернуть настройки' : 'Настроить под себя'}
          </span>
          <i className="fold-icon" aria-hidden="true" />
        </button>
      </div>
      <Select
        label="Готовый вариант"
        value={preset}
        allowDeselect={false}
        data={[
          ...Object.keys(presets).map((id) => ({
            value: id,
            label: strategyNames[id as Preset],
          })),
          ...(preset === 'custom'
            ? [{ value: 'custom', label: 'Своя настройка' }]
            : []),
        ]}
        onChange={(value) => {
          if (value && Object.hasOwn(presets, value))
            setStrategy(value as Preset)
        }}
      />
      <p className="strategy-description" key={preset}>
        {preset === 'custom'
          ? 'Используются ваши правила по этапам.'
          : strategyNotes[preset]}
      </p>
      <div
        className="fold custom-fold"
        id="custom-fold"
        data-open={customOpen}
        inert={!customOpen}
      >
        <div className="fold-clip">
          <div className="phase-editor">
            <div className="phase-head">
              <div>
                <h3>Распределение денег по этапам</h3>
                <p>Выберите, что делать с доходом и сколько откладывать.</p>
              </div>
              {preset === 'custom' && basePreset && (
                <button
                  className="text-action"
                  type="button"
                  onClick={() => {
                    setStrategy(basePreset)
                    customButton.current?.focus({ preventScroll: true })
                  }}
                >
                  Вернуть правила шаблона
                </button>
              )}
            </div>
            <PhaseEditor
              scenario={scenario}
              errors={errors}
              focused={focusedContribution}
              onFocus={setFocusedContribution}
              onRule={(index, value) => {
                const next =
                  rules.slice(0, index) + value + rules.slice(index + 1)
                const base = preset === 'custom' ? basePreset : preset
                setBasePreset(base)
                change({
                  rules: next,
                  preset: base && presets[base][2] === next ? base : 'custom',
                })
              }}
              onContribution={(phase, value) =>
                change({
                  [contributionFields[phase - 1]]: value.trim() ? value : null,
                })
              }
            />
          </div>
        </div>
      </div>
    </>
  )
  return (
    <>
      <IrisBackdrop resultKey={resultKey} edited={edited} />
      <div className="appearance">
        <ThemeSwitch />
      </div>
      <div className="intro">
        <h1>
          Ипотека <em>и капитал</em>
        </h1>
        <p>
          Посмотрите, на сколько раньше можно закрыть ипотеку и сколько денег
          останется после погашения.
        </p>
      </div>
      <div className="workspace">
        <section className="wizard" aria-label="Параметры расчёта">
          <section
            className="calculator-group"
            aria-labelledby="mortgage-heading"
          >
            <h2 id="mortgage-heading">Ипотека</h2>
            <p>Введите данные из приложения или графика банка.</p>
            {mortgage}
          </section>
          <section
            className="calculator-group"
            aria-labelledby="capital-heading"
          >
            <h2 id="capital-heading">Капитал</h2>
            <p>Сколько сможете откладывать сверх платежа банку.</p>
            {capital}
          </section>
          <section
            className="calculator-group"
            aria-labelledby="strategy-heading"
          >
            {strategy}
          </section>
        </section>
        <ResultCard result={calculated} annualRate={y} />
        <Report result={calculated} />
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

function SelectDuration({
  id,
  value,
  unit,
  unitLabel,
  error,
  onValue,
  onUnit,
}: {
  id: string
  value: string
  unit: Scenario['unit']
  unitLabel: string
  error?: string
  onValue: (value: string) => void
  onUnit: (unit: Scenario['unit']) => void
}) {
  return (
    <>
      <TextInput
        id={id}
        inputMode="numeric"
        value={value}
        error={error}
        onChange={(event) => onValue(event.currentTarget.value)}
      />
      <Select
        aria-label={unitLabel}
        allowDeselect={false}
        data={units}
        value={unit}
        onChange={(next) => {
          if (next === 'years' || next === 'months') onUnit(next)
        }}
      />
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
