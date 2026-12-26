import NumberFlow from '@number-flow/react'
import { useEffect, useState } from 'react'
import { roundedMoney } from '../../../format'

const duration = { duration: 450, easing: 'cubic-bezier(.22,.7,.25,1)' }
const format = { maximumFractionDigits: 0 }

export function AnimatedAmount({ cents }: { cents: bigint }) {
  const [ready, setReady] = useState(false)
  const rubles = (cents + 50n) / 100n
  // Keep the exact bigint rendering for amounts that do not fit comfortably
  // in the animated display or exceed Number's safe range.
  const canRoll = rubles < 1_000_000_000_000n

  useEffect(() => {
    let secondFrame = 0
    const firstFrame = requestAnimationFrame(() => {
      secondFrame = requestAnimationFrame(() => setReady(true))
    })
    return () => {
      cancelAnimationFrame(firstFrame)
      cancelAnimationFrame(secondFrame)
    }
  }, [])

  return (
    <span
      className="rubles"
      data-live={ready && canRoll}
      data-wide={rubles >= 1_000_000_000n}
    >
      <span className="rubles-exact">{roundedMoney(cents)}</span>
      {canRoll && (
        <span className="rubles-motion" aria-hidden="true">
          <NumberFlow
            value={ready ? Number(rubles) : 0}
            locales="ru-RU"
            format={format}
            suffix=" ₽"
            transformTiming={duration}
            spinTiming={duration}
            respectMotionPreference
          />
        </span>
      )}
    </span>
  )
}
