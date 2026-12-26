import { useEffect, useRef } from 'react'

const darkPalette = { near: '#c2ffd8', far: '#687dff' }
const lightPalette = { near: '#176b59', far: '#344ccb' }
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
    let centerX = 0
    let centerY = 0
    let radius = 0
    let spotRadius = 0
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
      const reduced = motion.matches
      const targetGlow = pointer && !reduced ? 1 : 0
      glow += (targetGlow - glow) * 0.13
      if (pointer) {
        light.x += (pointer.x - light.x) * 0.18
        light.y += (pointer.y - light.y) * 0.18
      }
      const phase = reduced ? Infinity : (time - pulseAt) / pulseDuration
      const strength = phase >= 0 && phase < 1 ? Math.sin(Math.PI * phase) : 0

      const tilt = -0.43 + (light.y / height - 0.5) * glow * 0.16
      const twist = -0.42 + (light.x / width - 0.5) * glow * 0.085
      const cosTilt = Math.cos(tilt)
      const sinTilt = Math.sin(tilt)
      const cosTwist = Math.cos(twist)
      const sinTwist = Math.sin(twist)
      const seconds = reduced ? 0 : time / 1000

      const isLight =
        document.documentElement.dataset.mantineColorScheme === 'light'
      const palette = isLight ? lightPalette : darkPalette

      let spotlight: CanvasGradient | undefined
      if (glow >= 0.015) {
        spotlight = context.createRadialGradient(
          light.x,
          light.y,
          0,
          light.x,
          light.y,
          spotRadius,
        )
        spotlight.addColorStop(0, palette.near)
        spotlight.addColorStop(0.24, palette.near + 'ef')
        spotlight.addColorStop(0.58, palette.far + 'b0')
        spotlight.addColorStop(1, palette.far + '00')
      }

      let wave: CanvasGradient | undefined
      if (strength > 0) {
        wave = context.createLinearGradient(
          centerX - radius,
          centerY,
          centerX + radius,
          centerY,
        )
        wave.addColorStop(0, palette.near)
        wave.addColorStop(1, palette.far)
      }

      const resting = context.createRadialGradient(
        centerX,
        centerY,
        radius * 0.08,
        centerX,
        centerY,
        radius,
      )
      resting.addColorStop(0, palette.near)
      resting.addColorStop(1, palette.far)
      context.globalCompositeOperation = isLight ? 'source-over' : 'screen'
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

        context.globalAlpha = ring % 4 === 0 ? 0.2 : 0.14
        context.lineWidth = 0.8
        context.strokeStyle = resting
        context.stroke()
        if (wave) {
          const crest =
            Math.exp(-((ring / rings - phase) ** 2) / 0.006) * strength
          if (crest > 0.01) {
            context.strokeStyle = wave
            if (crest > 0.16) {
              context.globalAlpha = crest * (isLight ? 0.13 : 0.21)
              context.lineWidth = 5
              context.stroke()
            }
            context.globalAlpha = crest * 0.77
            context.lineWidth = 1 + crest * 0.85
            context.stroke()
          }
        }
        if (spotlight) {
          const highlight = ring % 4 === 0
          context.strokeStyle = spotlight
          if (highlight) {
            context.globalAlpha = glow * (isLight ? 0.12 : 0.2)
            context.lineWidth = 3.5
            context.stroke()
          }
          context.globalAlpha = glow * (highlight ? 0.98 : 0.73)
          context.lineWidth = highlight ? 1.25 : 1
          context.stroke()
        }
      }
      context.globalAlpha = 1
      context.globalCompositeOperation = 'source-over'
      const lightIsMoving =
        pointer && Math.hypot(pointer.x - light.x, pointer.y - light.y) > 0.3
      if (phase < 1 || lightIsMoving || Math.abs(targetGlow - glow) >= 0.015)
        schedule()
    }

    function resize() {
      if (!canvas || !context) return
      width = canvas.clientWidth
      height = canvas.clientHeight
      const compact = width <= 760
      centerX = width * (compact ? 0.4 : 0.25)
      centerY = height * (compact ? 0.53 : 0.56)
      radius = Math.min(width * (compact ? 0.76 : 0.46), height * 0.59)
      spotRadius = Math.min(210, Math.max(85, radius * 0.38))
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5)
      canvas.width = Math.round(width * ratio)
      canvas.height = Math.round(height * ratio)
      context.setTransform(ratio, 0, 0, ratio, 0, 0)
      schedule()
    }

    function move(event: PointerEvent) {
      if (event.pointerType === 'touch' || motion.matches) return
      // Skip hover rendering where the light cannot reach the sphere.
      if (
        Math.hypot(event.clientX - centerX, event.clientY - centerY) >
        radius + spotRadius + 20
      ) {
        if (pointer) leave()
        return
      }
      if (glow < 0.015) light = { x: event.clientX, y: event.clientY }
      pointer = { x: event.clientX, y: event.clientY }
      schedule()
    }

    function leave() {
      pointer = null
      schedule()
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
    const themeObserver = new MutationObserver(schedule)
    themeObserver.observe(document.documentElement, {
      attributeFilter: ['data-mantine-color-scheme'],
    })
    window.addEventListener('pointermove', move, { passive: true })
    document.documentElement.addEventListener('pointerleave', leave)
    window.addEventListener('blur', leave)
    motion.addEventListener('change', motionChanged)

    return () => {
      onResult.current = null
      observer.disconnect()
      themeObserver.disconnect()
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
