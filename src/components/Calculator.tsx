import '@mantine/core/styles.css'
import { useEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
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
import { amount } from '../format'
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
import { ParameterEditor, stepNames } from './ParameterEditor'
import { Report } from './Report'

const theme = createTheme({
  primaryColor: 'ocean',
  colors: {
    ocean: [
      '#eefaf6',
      '#d8eee5',
      '#a8dcca',
      '#7bcab4',
      '#55b29c',
      '#2d9985',
      '#138371',
      '#006a59',
      '#005646',
      '#034437',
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

function previewMoney(value: string) {
  const parsed = parseFixed(value, 2)
  return parsed == null ? '—' : amount(parsed) + ' ₽'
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
  const [step, setStep] = useState(0)
  const [finished, setFinished] = useState(false)
  const [customOpen, setCustomOpen] = useState(false)
  const [resetOpened, setResetOpened] = useState(false)
  const [focusedContribution, setFocusedContribution] = useState<string>()
  const [basePreset, setBasePreset] = useState<Preset | null>(null)
  const wizard = useRef<HTMLElement>(null)
  const stepHeading = useRef<HTMLHeadingElement>(null)
  const reportHeading = useRef<HTMLHeadingElement>(null)
  const customButton = useRef<HTMLButtonElement>(null)
  const workspace = useRef<HTMLDivElement>(null)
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
    form.setValues(next)
    const { term, termUnit, automatic, ...input } = next
    setStamp(
      db.current.save(input, { term, termUnit, automatic }).lastModifiedAt,
    )
    setAvailable(db.current.available)
  }

  function goToStep(next: number) {
    flushSync(() => setStep(next))
    stepHeading.current?.focus({ preventScroll: true })
    if (window.matchMedia('(max-width: 760px)').matches) {
      wizard.current?.scrollIntoView({ block: 'start' })
    }
  }

  function reset() {
    db.current.clear()
    setBasePreset(null)
    form.setValues(initial)
    setStamp(undefined)
    setAvailable(db.current.available)
    setStep(0)
    setFinished(false)
    setCustomOpen(false)
    setFocusedContribution(undefined)
    setResetOpened(false)
    window.scrollTo({ top: 0 })
  }

  const isAutoTermInvalid =
    automatic && parseFixed(D, 2) !== 0n && toMonths(term, termUnit) == null
  const invalidStep =
    step === 0
      ? isAutoTermInvalid || Boolean(errors?.D || errors?.r || errors?.P)
      : step === 1 && Boolean(errors?.B || errors?.C || errors?.y || errors?.H)

  function advance() {
    if (invalidStep) {
      wizard.current
        ?.querySelector<HTMLElement>('[aria-invalid="true"]')
        ?.focus()
      return
    }
    if (step < 2) {
      goToStep(step + 1)
      return
    }
    const reveal = () => {
      flushSync(() => setFinished(true))
      window.scrollTo({ top: 0, behavior: 'instant' })
      reportHeading.current?.focus({ preventScroll: true })
    }
    const canMorph = !window.matchMedia(
      '(max-width: 760px), (prefers-reduced-motion: reduce)',
    ).matches
    const target = workspace.current
    if (canMorph && target && document.startViewTransition) {
      target.dataset.morph = 'true'
      const transition = document.startViewTransition(reveal)
      const cleanup = () => delete target.dataset.morph
      void transition.finished.then(cleanup, cleanup)
    } else {
      reveal()
    }
  }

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
              variant={selected ? 'filled' : 'light'}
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
  const choices = (
    <fieldset className="presets" aria-label="Готовые варианты стратегии">
      {(Object.keys(presets) as Preset[]).map((id) => (
        <label className="choice" key={id}>
          <input
            type="radio"
            name="strategy"
            checked={preset === id}
            onChange={() => setStrategy(id)}
          />
          <span>
            {strategyNames[id]}
            <small>{strategyNotes[id]}</small>
          </span>
        </label>
      ))}
    </fieldset>
  )
  const strategy = (
    <>
      <div className="strategy-header">
        <h3>{customOpen ? 'Своя настройка' : 'Готовые варианты'}</h3>
        <button
          type="button"
          className="personalize"
          ref={customButton}
          aria-expanded={customOpen}
          aria-controls="custom-fold"
          onClick={() => setCustomOpen((open) => !open)}
        >
          <span>
            {customOpen ? 'К готовым вариантам' : 'Настроить под себя'}
          </span>
          <i className="fold-icon" aria-hidden="true" />
        </button>
      </div>
      <div className="fold" data-open={!customOpen} inert={customOpen}>
        <div className="fold-clip report-presets">{choices}</div>
      </div>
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
  const custom =
    preset === 'custom' ||
    contributionFields.some((key) => scenario[key] != null)

  return (
    <>
      <header className="site-bar">
        <a className="brand" href="./">
          <span className="mark" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          Rich Invest
        </a>
        <span className="site-caption">Калькулятор ипотеки</span>
        <nav className="header-actions">
          <a className="about-trigger" href="#how">
            Как это работает{' '}
            <span className="diagonal-arrow" aria-hidden="true" />
          </a>
          <ThemeSwitch />
        </nav>
      </header>
      {!finished && (
        <div className="intro">
          <h1>
            Закройте ипотеку <em>раньше.</em>
          </h1>
          <p>
            Посмотрите, как регулярные взносы в капитал меняют срок ипотеки и
            сколько денег может остаться после её закрытия.
          </p>
        </div>
      )}
      <div className="workspace" ref={workspace} data-finished={finished}>
        <ResultCard result={calculated} annualRate={y} />
        {finished ? (
          <>
            <ParameterEditor
              previews={[
                previewMoney(D) + (errors?.r ? '' : ' · ' + r.trim() + '%'),
                previewMoney(B) + ' / мес.',
                custom ? 'Своя настройка' : strategyNames[preset],
              ]}
              fields={[mortgage, capital, strategy]}
            />
            <Report result={calculated} heading={reportHeading} />
          </>
        ) : (
          <section
            className="wizard"
            ref={wizard}
            aria-label="Настроить расчёт"
          >
            <nav className="stepper" aria-label="Шаги расчёта">
              {stepNames.map((name, index) => (
                <button
                  key={name}
                  type="button"
                  disabled={index > step}
                  aria-current={index === step ? 'step' : undefined}
                  onClick={() => goToStep(index)}
                >
                  <span aria-hidden="true">{index + 1}</span>
                  {name}
                </button>
              ))}
            </nav>
            <div className="wizard-step" key={step}>
              <h2 tabIndex={-1} ref={stepHeading}>
                {stepNames[step]}
              </h2>
              <p>
                {
                  [
                    'Введите данные из приложения или графика банка.',
                    'Задайте сумму, которую сможете откладывать сверх ипотеки.',
                    'Выберите, куда направлять доход от капитала.',
                  ][step]
                }
              </p>
              {[mortgage, capital, choices][step]}
              {step === 2 && preset === 'custom' && (
                <p className="saved-strategy">
                  Используются сохранённые правила вашей стратегии.
                </p>
              )}
            </div>
            <div className="wizard-actions">
              {step > 0 && (
                <button
                  className="secondary"
                  type="button"
                  onClick={() => goToStep(step - 1)}
                >
                  ← Назад
                </button>
              )}
              <button className="primary" type="button" onClick={advance}>
                {step === 2 ? 'Завершить ✓' : 'Далее →'}
              </button>
            </div>
          </section>
        )}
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
