import clsx from 'clsx'
import { useEffect, useRef, useState } from 'react'
import {
  Aperture, Backpack, Binoculars, Camera, Check, Eye, Heart, Link2, Microscope, Moon, ShoppingCartPlus,
  Smartphone, Sparkles, Telescope, Thermometer, ZoomIn, type LucideIcon,
} from 'lucide-react'
import { brandLabel, featureLabels, useLabels } from '../lib/filters'
import { asset, formatPrice, formatWeight } from '../lib/format'
import { flyToCart } from '../lib/flyToCart'
import { useStore } from '../lib/store'
import type { Product } from '../data/products'

const placeholderIcon: Record<string, LucideIcon> = {
  fuglekikkerter: Binoculars, natsynskikkerter: Moon, monokikkerter: Binoculars, boernekikkerter: Binoculars,
  'termiske-spottere': Thermometer, teleskoper: Telescope, udsigtskikkerter: Telescope, okularer: Eye,
  filtre: Aperture, fotoadaptere: Smartphone, mikroskoper: Microscope, lupper: ZoomIn,
  'kikkerttasker-og-etuier': Backpack, remme: Link2, stativer: Camera, stativhoveder: Camera, 'rens-og-pleje': Sparkles,
}

function specLine(p: Product, max = 5) {
  const parts: string[] = []
  if (p.mag) {
    const m = p.mag[0] === p.mag[1] ? `${fmt(p.mag[0])}` : `${fmt(p.mag[0])}-${fmt(p.mag[1])}`
    parts.push(p.objective ? `${m}x${p.objective}mm` : `${m}x`)
  }
  if (p.spec) parts.push(p.spec)
  parts.push(formatWeight(p.weight), p.type)
  if (p.uses[0]) parts.push(useLabels[p.uses[0]])
  if (p.features[0]) parts.push(featureLabels[p.features[0]])
  return parts.slice(0, max).join(' · ')
}
const fmt = (n: number) => String(n).replace('.', ',')

export function ProductImage({ p, className }: { p: Product; className?: string }) {
  if (p.image) {
    return (
      <img
        src={asset(`img/products/${p.image}.webp`)}
        alt=""
        loading="lazy"
        data-fly-source
        className={clsx('h-full w-full object-contain mix-blend-multiply transition-transform duration-300 ease-out motion-safe:group-hover:scale-110', className)}
      />
    )
  }
  const Icon = placeholderIcon[p.sub] ?? Binoculars
  return (
    <div data-fly-source className={clsx('flex h-full w-full flex-col items-center justify-center gap-2 text-[#b8c4ce]', className)}>
      <Icon className="size-1/4" strokeWidth={1.2} aria-hidden />
      <span className="text-[11px] tracking-wide">Billede på vej</span>
    </div>
  )
}

function Badges({ p }: { p: Product }) {
  return (
    <>
      {p.badge && (
        <span className="absolute top-3 left-3 rounded-full bg-badge px-2.5 py-0.5 text-xs font-medium text-white">
          {p.badge === 'nyhed' ? 'Nyhed' : 'Populær'}
        </span>
      )}
      {p.member && (
        <span className="absolute right-3 bottom-3 rounded-full bg-sale px-3 py-0.5 text-xs font-medium text-white">
          Medlemspris
        </span>
      )}
    </>
  )
}

function FavoriteButton({ p }: { p: Product }) {
  const { favorites, toggleFavorite } = useStore()
  const on = favorites.has(p.id)
  const [ghosts, setGhosts] = useState<number[]>([])
  return (
    <button
      type="button"
      onClick={() => {
        if (!on) setGhosts((g) => [...g, Date.now()])
        toggleFavorite(p.id)
      }}
      aria-pressed={on}
      aria-label={on ? `Fjern ${p.name} fra favoritter` : `Gem ${p.name} som favorit`}
      className="absolute top-2 right-2 z-10 grid size-9 place-items-center rounded-full text-[#c9d2da] transition hover:bg-white hover:text-primary"
    >
      <Heart className={clsx('size-5 transition', on && 'scale-110 fill-wishlist text-wishlist')} strokeWidth={1.5} />
      {ghosts.map((id) => (
        <Heart
          key={id}
          aria-hidden
          className="animate-heart-ghost pointer-events-none absolute size-5 fill-wishlist text-wishlist"
          strokeWidth={1.5}
          onAnimationEnd={() => setGhosts((g) => g.filter((x) => x !== id))}
        />
      ))}
    </button>
  )
}

function Price({ p, large }: { p: Product; large?: boolean }) {
  const discounted = p.oldPrice !== undefined && p.oldPrice > p.price
  return (
    <div className="min-w-0 whitespace-nowrap">
      {discounted && (
        <div className="text-xs text-muted line-through">
          <span className="sr-only">Før </span>
          {formatPrice(p.oldPrice!)}
        </div>
      )}
      <div className={clsx('font-bold', large ? 'text-xl' : 'text-lg', discounted ? 'text-sale-text' : 'text-ink')}>
        {discounted && <span className="sr-only">Nu </span>}
        {formatPrice(p.price)}
      </div>
    </div>
  )
}

function AddToCart({ p, block }: { p: Product; block?: boolean }) {
  const { addToCart } = useStore()
  // Timestamp of the latest add (0 = idle). Used as a key so the check redraws on every click.
  const [added, setAdded] = useState(0)
  const timer = useRef<number>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  const onClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    const source = e.currentTarget.closest('article')?.querySelector('[data-fly-source]')
    setAdded(Date.now())
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setAdded(0), 2200)
    // The count ticks up when the item lands in the basket.
    flyToCart(source).then(addToCart)
  }

  const layer = 'col-start-1 row-start-1 flex items-center justify-center gap-[inherit] transition duration-300 ease-[cubic-bezier(.2,.8,.2,1)] motion-reduce:transition-none'
  return (
    <>
      <button
        type="button"
        onClick={onClick}
        className={clsx(
          'grid shrink-0 overflow-hidden rounded-full px-4 py-2.5 text-sm font-medium whitespace-nowrap text-white transition-[background-color,scale] ease-out active:scale-[0.98] motion-reduce:transition-none',
          'gap-2',
          // Hover/press respond quickly; the green "added" swap keeps a slower, deliberate fade.
          added ? 'bg-success duration-300' : 'bg-primary duration-100 hover:bg-primary-dark',
          block && 'w-full max-[380px]:gap-1.5 max-[380px]:px-2 max-[380px]:text-[13px]',
        )}
      >
        <span aria-hidden={!!added} className={clsx(layer, added ? '-translate-y-4 opacity-0' : 'translate-y-0 opacity-100 delay-75')}>
          <ShoppingCartPlus className="size-4" aria-hidden />
          Tilføj til kurv
        </span>
        <span aria-hidden={!added} className={clsx(layer, added ? 'translate-y-0 opacity-100 delay-75' : 'translate-y-4 opacity-0')}>
          {added ? <Check key={added} className="animate-check-draw size-4" strokeWidth={2.75} aria-hidden /> : <Check className="size-4" aria-hidden />}
          Lagt i kurven
        </span>
      </button>
      <span role="status" className="sr-only">{added ? `${p.name} er lagt i kurven` : ''}</span>
    </>
  )
}

export function ProductCard({ p, view }: { p: Product; view: 'grid' | 'list' }) {
  const title = (
    <>
      <div className="text-xs text-muted">{brandLabel(p.brand)}</div>
      <h3 className="mt-0.5 font-medium text-ink">{p.name}</h3>
    </>
  )

  if (view === 'list') {
    return (
      <article className="group flex gap-3 rounded-2xl bg-card p-1.5 sm:gap-8">
        <div className="relative w-32 shrink-0 sm:w-52">
          <div className="relative aspect-square overflow-hidden rounded-xl bg-card-img">
            <ProductImage p={p} className="p-3" />
            <Badges p={p} />
          </div>
          <FavoriteButton p={p} />
        </div>
        <div className="flex min-w-0 flex-1 flex-col justify-center gap-3 py-2 pr-3 sm:gap-8 sm:py-6 sm:pr-6">
          <div>
            {title}
            <p className="mt-1 text-xs text-muted">{specLine(p)}</p>
          </div>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <Price p={p} />
            <AddToCart p={p} />
          </div>
        </div>
      </article>
    )
  }

  return (
    <article className="group @container flex h-full flex-col rounded-2xl bg-card p-1.5">
      <div className="relative">
        <div className="relative aspect-[1.02] overflow-hidden rounded-xl bg-card-img">
          <ProductImage p={p} className="p-6 sm:p-8" />
          <Badges p={p} />
        </div>
        <FavoriteButton p={p} />
      </div>
      <div className="flex flex-1 flex-col px-3 pt-4 pb-3 sm:px-5 sm:pb-4">
        {title}
        <p className="mt-1 truncate text-xs text-muted" title={specLine(p)}>
          <span className="@2xs:hidden">{specLine(p, 3)}</span>
          <span className="hidden @2xs:inline">{specLine(p)}</span>
        </p>
        {/* One shared breakpoint (card width) so every card switches layout together.
            21rem fits the longest prices ("34.999,00 kr.") beside the button. */}
        <div className="mt-auto flex flex-col gap-3 pt-4 @[21rem]:flex-row @[21rem]:items-end @[21rem]:justify-between">
          <Price p={p} />
          <div className="@[21rem]:hidden"><AddToCart p={p} block /></div>
          <div className="hidden @[21rem]:block"><AddToCart p={p} /></div>
        </div>
      </div>
    </article>
  )
}
