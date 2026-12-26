import { useEffect, useRef } from 'react'

const mint = '#c2ffd8'
const blue = '#465efb'
const pulseDuration = 1170
const rings = 46
const segments = 116
const turn = Math.PI * 2

export function IrisBackdrop({
  resultKey,
  edited,
}: {
  resultKey: string | null
  edited: boolean
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const onResult = useRef<(key: string | null, edited: boolean) => void>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let width = 0
    let height = 0
    let frame = 0
    let pointer: { x: number; y: number } | null = null
    let light = { x: 0, y: 0 }
    let glow = 0
    let pulseAt = -Infinity
    let timer = 0
    let previous: string | null = null

    function schedule() {
      if (!frame) frame = requestAnimationFrame(draw)
    }

    function draw(time: number) {
      frame = 0
      if (!context || !width || !height) return
      context.clearRect(0, 0, width, height)
      if (motion.matches) return

      glow += ((pointer ? 1 : 0) - glow) * 0.13
      if (pointer) {
        light.x += (pointer.x - light.x) * 0.18
        light.y += (pointer.y - light.y) * 0.18
      }
      const phase = (time - pulseAt) / pulseDuration
      const strength = phase >= 0 && phase < 1 ? Math.sin(Math.PI * phase) : 0
      if (glow < 0.015 && strength === 0) {
        if (phase < 1) schedule()
        return
      }

      const compact = width <= 760
      const centerX = width * (compact ? 0.4 : 0.25)
      const centerY = height * (compact ? 0.53 : 0.56)
      const radius = Math.min(width * (compact ? 0.76 : 0.46), height * 0.59)
      const tilt = -0.43 + (light.y / height - 0.5) * glow * 0.16
      const twist = -0.42 + (light.x / width - 0.5) * glow * 0.085
      const cosTilt = Math.cos(tilt)
      const sinTilt = Math.sin(tilt)
      const cosTwist = Math.cos(twist)
      const sinTwist = Math.sin(twist)
      const seconds = time / 1000

      let spotlight: CanvasGradient | undefined
      if (glow >= 0.015) {
        const spotRadius = Math.min(210, Math.max(85, radius * 0.38))
        spotlight = context.createRadialGradient(
          light.x,
          light.y,
          0,
          light.x,
          light.y,
          spotRadius,
        )
        spotlight.addColorStop(0, mint)
        spotlight.addColorStop(0.24, mint + 'dd')
        spotlight.addColorStop(0.58, blue + '88')
        spotlight.addColorStop(1, blue + '00')
      }

      let wave: CanvasGradient | undefined
      if (strength > 0) {
        wave = context.createLinearGradient(
          centerX - radius,
          centerY,
          centerX + radius,
          centerY,
        )
        wave.addColorStop(0, mint)
        wave.addColorStop(1, blue)
      }

      context.lineWidth = 1
      context.globalCompositeOperation = 'screen'
      for (let ring = 1; ring < rings; ring++) {
        const theta = (ring / rings - 0.5) * Math.PI
        const latitudeY = Math.sin(theta)
        const circle = Math.cos(theta)
        context.beginPath()
        let lastFront = false

        for (let slice = 0; slice <= segments; slice++) {
          const angle = (slice * turn) / segments
          const surface =
            1 +
            0.044 * Math.sin(6 * angle + theta * 5 + seconds * 0.59) +
            0.027 * Math.sin(3 * angle - theta * 8 - seconds * 0.39)
          const x = circle * Math.cos(angle) * surface
          const z = circle * Math.sin(angle) * surface
          const y =
            latitudeY +
            0.035 * circle * Math.sin(4 * angle + theta * 9 + seconds * 0.44)
          const rotatedY = y * cosTilt - z * sinTilt
          const front = y * sinTilt + z * cosTilt > -0.07

          if (front) {
            const px = centerX + radius * (x * cosTwist - rotatedY * sinTwist)
            const py = centerY + radius * (x * sinTwist + rotatedY * cosTwist)
            if (lastFront) context.lineTo(px, py)
            else context.moveTo(px, py)
          }
          lastFront = front
        }

        if (wave) {
          const crest =
            Math.exp(-((ring / rings - phase) ** 2) / 0.006) * strength
          if (crest > 0.01) {
            context.globalAlpha = crest * 0.26
            context.strokeStyle = wave
            context.stroke()
          }
        }
        if (spotlight) {
          context.globalAlpha = glow * (ring % 4 === 0 ? 0.93 : 0.66)
          context.strokeStyle = spotlight
          context.stroke()
        }
      }
      context.globalAlpha = 1
      context.globalCompositeOperation = 'source-over'
      schedule()
    }

    function resize() {
      if (!canvas || !context) return
      width = canvas.clientWidth
      height = canvas.clientHeight
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5)
      canvas.width = Math.round(width * ratio)
      canvas.height = Math.round(height * ratio)
      context.setTransform(ratio, 0, 0, ratio, 0, 0)
      schedule()
    }

    function move(event: PointerEvent) {
      if (event.pointerType === 'touch' || motion.matches) return
      if (glow < 0.015) light = { x: event.clientX, y: event.clientY }
      pointer = { x: event.clientX, y: event.clientY }
      schedule()
    }

    function leave() {
      pointer = null
    }

    function motionChanged() {
      leave()
      glow = 0
      pulseAt = -Infinity
      window.clearTimeout(timer)
      schedule()
    }

    onResult.current = (key, edited) => {
      window.clearTimeout(timer)
      const changed = key !== null && key !== previous
      previous = key
      if (
        !edited ||
        !changed ||
        motion.matches ||
        performance.now() - pulseAt < pulseDuration
      )
        return
      timer = window.setTimeout(() => {
        pulseAt = performance.now()
        schedule()
      }, 140)
    }

    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    window.addEventListener('pointermove', move, { passive: true })
    document.documentElement.addEventListener('pointerleave', leave)
    window.addEventListener('blur', leave)
    motion.addEventListener('change', motionChanged)

    return () => {
      onResult.current = null
      observer.disconnect()
      window.clearTimeout(timer)
      cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', move)
      document.documentElement.removeEventListener('pointerleave', leave)
      window.removeEventListener('blur', leave)
      motion.removeEventListener('change', motionChanged)
    }
  }, [])

  useEffect(() => {
    onResult.current?.(resultKey, edited)
  }, [resultKey, edited])

  return (
    <div className="page-gradient" aria-hidden="true">
      <canvas className="iris-canvas" ref={canvasRef} />
    </div>
  )
}
