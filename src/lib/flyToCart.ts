/**
 * "Throws" a copy of the product image into the header cart along a curved path,
 * then bumps the cart icon. Resolves when the item lands, so the cart count can
 * tick up exactly on impact. Skips the animation for reduced motion.
 */
const SIZE = 64 // flyer diameter in px

export function flyToCart(source: Element | null | undefined): Promise<void> {
  const target = document.querySelector<HTMLElement>('[data-cart-target]')
  if (!source || !target || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return Promise.resolve()
  }

  const s = source.getBoundingClientRect()
  const t = target.getBoundingClientRect()
  const x0 = s.left + s.width / 2
  const y0 = s.top + s.height / 2
  const x2 = t.left + t.width / 2
  const y2 = t.top + t.height / 2
  // Control point straight above the start, level with (just above) the cart:
  // the item rises, then sweeps sideways and drops into the basket.
  const x1 = x0 + (x2 - x0) * 0.1
  const y1 = Math.max(4, y2 - 70)

  const flyer = document.createElement('div')
  flyer.setAttribute('aria-hidden', 'true')
  Object.assign(flyer.style, {
    position: 'fixed', left: '0', top: '0', zIndex: '70', pointerEvents: 'none',
    width: `${SIZE}px`, height: `${SIZE}px`, padding: '6px', borderRadius: '9999px',
    background: '#fff', boxShadow: '0 6px 20px rgba(0,0,0,0.18)', overflow: 'hidden',
    willChange: 'transform, opacity',
  })
  const clone = source.cloneNode(true) as HTMLElement
  clone.removeAttribute('data-fly-source')
  clone.removeAttribute('loading')
  Object.assign(clone.style, { width: '100%', height: '100%', padding: '0' })
  flyer.appendChild(clone)
  document.body.appendChild(flyer)

  // Sample the quadratic Bézier into keyframes (compositor-only: transform + opacity).
  const steps = 28
  const frames: Keyframe[] = []
  for (let i = 0; i <= steps; i++) {
    const p = i / steps
    const u = 1 - p
    const x = u * u * x0 + 2 * u * p * x1 + p * p * x2
    const y = u * u * y0 + 2 * u * p * y1 + p * p * y2
    const scale = p < 0.15 ? 1.5 - p * 2 : 1.2 - (p - 0.15) * (0.9 / 0.85) // 1.5 → 1.2 → 0.3
    const opacity = p < 0.08 ? p / 0.08 : p > 0.88 ? 1 - ((p - 0.88) / 0.12) * 0.8 : 1
    frames.push({
      offset: p,
      opacity,
      transform: `translate(${x - SIZE / 2}px, ${y - SIZE / 2}px) scale(${scale}) rotate(${p * 18}deg)`,
    })
  }

  const dist = Math.hypot(x2 - x0, y2 - y0)
  const duration = Math.min(950, Math.max(600, dist * 0.9))
  const flight = flyer.animate(frames, {
    duration,
    easing: 'cubic-bezier(0.45, 0, 0.75, 0.85)', // lifts gently, accelerates into the basket
    fill: 'forwards',
  })

  return flight.finished.then(
    () => {
      flyer.remove()
      target.animate(
        [
          { transform: 'scale(1) rotate(0)' },
          { transform: 'scale(1.22) rotate(-8deg)', offset: 0.35 },
          { transform: 'scale(0.96) rotate(3deg)', offset: 0.7 },
          { transform: 'scale(1) rotate(0)' },
        ],
        { duration: 420, easing: 'ease-out' },
      )
    },
    () => flyer.remove(),
  )
}
