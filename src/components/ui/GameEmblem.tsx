import { useId } from 'react'
import { cn } from '../../lib/utils'

interface Props {
  subtitle?: string
  className?: string
}

/**
 * Hand-crafted original Final Fantasy VIII main-menu title lockup on an open,
 * borderless Balamb twilight stage:
 * - Asymmetric sweeping crimson-to-amber Amano flame-ribbon wings
 * - Crossed Revolver Gunblade silhouette + sculpted Griever Winged-Lion crest
 * - Sculpted wide-tracked FINAL FANTASY VIII wordmark physically overlapping
 *   and intersecting the emblem & flame cascade + Balamb Garden SeeD hairline rule
 */
export function GameEmblem({
  subtitle = 'BALAMB GARDEN · SeeD FIELD ARCHIVE',
  className,
}: Props) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const emberGrad = `ff8-ember-${uid}`
  const ribbonGrad = `ff8-ribbon-${uid}`
  const silverGrad = `ff8-silver-${uid}`
  const bladeGrad = `ff8-blade-${uid}`
  const stageGlow = `ff8-glow-${uid}`

  return (
    <div className={cn('ff8-title-stage relative w-full py-3 sm:py-5', className)}>
      <div className="mx-auto w-full max-w-[46rem]">
        <svg
          viewBox="0 0 760 256"
          role="img"
          aria-label="Final Fantasy VIII — Balamb Garden SeeD Field Archive"
          className="block h-auto w-full select-none"
        >
          <defs>
            {/* Atmospheric crimson-twilight aura fading cleanly to transparent well inside the frame */}
            <radialGradient id={stageGlow} cx="46%" cy="43%" r="42%">
              <stop offset="0%" className="ff8-stop-aura-core" />
              <stop offset="50%" className="ff8-stop-aura-mid" />
              <stop offset="100%" className="ff8-stop-aura-edge" />
            </radialGradient>

            {/* Iconic FFVIII Amano crimson -> vermilion -> amber-gold gradient */}
            <linearGradient id={emberGrad} x1="25%" y1="4%" x2="62%" y2="96%">
              <stop offset="0%" className="ff8-stop-ember-1" />
              <stop offset="38%" className="ff8-stop-ember-2" />
              <stop offset="76%" className="ff8-stop-ember-3" />
              <stop offset="100%" className="ff8-stop-ember-4" />
            </linearGradient>

            <linearGradient id={ribbonGrad} x1="12%" y1="12%" x2="88%" y2="88%">
              <stop offset="0%" className="ff8-stop-ember-1" />
              <stop offset="52%" className="ff8-stop-ember-2" />
              <stop offset="100%" className="ff8-stop-ember-3" />
            </linearGradient>

            {/* Machined silver-pewter Griever lion crest gradient */}
            <linearGradient id={silverGrad} x1="18%" y1="6%" x2="82%" y2="94%">
              <stop offset="0%" className="ff8-stop-silver-1" />
              <stop offset="46%" className="ff8-stop-silver-2" />
              <stop offset="100%" className="ff8-stop-silver-3" />
            </linearGradient>

            {/* Brushed Revolver Gunblade steel sheen */}
            <linearGradient id={bladeGrad} x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" className="ff8-stop-silver-3" />
              <stop offset="48%" className="ff8-stop-silver-1" />
              <stop offset="100%" className="ff8-stop-silver-2" />
            </linearGradient>
          </defs>

          {/* Soft open-stage twilight radial glow (borderless, fades to transparent before frame edges) */}
          <ellipse cx="352" cy="108" rx="250" ry="88" fill={`url(#${stageGlow})`} />

          {/* LAYER 1: Asymmetric sweeping crimson-ember Amano flame-ribbon wings */}
          <g aria-hidden="true">
            {/* Upper sweeping left-to-right crimson flame wing */}
            <path
              d="M112 114C154 64 218 30 304 20c54-6 106 8 156 31-42-8-82-10-124 2-68 18-132 54-198 84 18-15 36-30 58-42-32 10-58 16-84 19Z"
              fill={`url(#${emberGrad})`}
              opacity="0.92"
            />
            {/* Secondary flaring right-side ember wing */}
            <path
              d="M366 36c62-12 126-2 192 28 32 15 62 32 88 52-42-14-84-26-130-28-52-3-98 8-146 28 30-26 56-48 92-60-34-6-64-12-96-20Z"
              fill={`url(#${ribbonGrad})`}
              opacity="0.88"
            />
            {/* Lower cascading Amano calligraphic flame strands intersecting FINAL FANTASY & VIII cleanly above subtitle */}
            <path
              d="M276 80c-22 38-30 82-14 124 5 12 14 19 25 18-11-22-12-52-1-86 9-26 26-44 46-58l-56 2Z"
              fill={`url(#${emberGrad})`}
              opacity="0.88"
            />
            <path
              d="M314 104c-12 38-8 78 18 114-9-28-5-60 13-90 13-22 34-38 60-48-34 0-66 8-91 24Z"
              fill={`url(#${emberGrad})`}
              opacity="0.8"
            />
            <path
              d="M396 96c22 32 26 70 8 112 9-32 1-64-20-92l12-20Z"
              fill={`url(#${ribbonGrad})`}
              opacity="0.74"
            />
            {/* Fine feathered Amano ink wisps */}
            <path
              d="M168 88c52-34 114-50 184-48M428 48c58 6 112 24 162 52M246 164c3 22 14 42 32 54"
              stroke={`url(#${emberGrad})`}
              strokeWidth="2.2"
              strokeLinecap="round"
              fill="none"
              opacity="0.72"
            />
          </g>

          {/* LAYER 2: Crossed Revolver Gunblade silhouette behind Griever Winged-Lion crest */}
          <g aria-hidden="true">
            {/* Revolver Gunblade angled dynamically bottom-left -> top-right */}
            <g transform="translate(22 0)">
              {/* Broad metallic Gunblade blade */}
              <path
                d="M276 150 458 26l26-6-12 24-174 126-22-20Z"
                fill={`url(#${bladeGrad})`}
                className="ff8-emblem-outline"
                strokeWidth="1.8"
                strokeLinejoin="miter"
              />
              {/* Blade fuller & bevel gleam */}
              <path
                d="M294 146 462 32"
                className="ff8-emblem-gleam"
                strokeWidth="1.6"
                strokeLinecap="square"
              />
              {/* Revolver 6-chamber cylinder */}
              <path
                d="M250 148 272 132l18 22-22 16-18-22Z"
                fill={`url(#${silverGrad})`}
                className="ff8-emblem-outline"
                strokeWidth="1.8"
              />
              <path
                d="M258 149 273 138M264 156 279 145"
                className="ff8-emblem-outline"
                strokeWidth="1.2"
              />
              {/* Curved pistol grip + trigger guard */}
              <path
                d="M255 162 228 196l-15-8 25-34 17 8Z"
                fill={`url(#${silverGrad})`}
                className="ff8-emblem-outline"
                strokeWidth="1.7"
                strokeLinejoin="round"
              />
              <path
                d="M262 167c5 6 4 14-2 19-6 4-13 3-18-2"
                fill="none"
                className="ff8-emblem-outline"
                strokeWidth="1.7"
                strokeLinecap="round"
              />
              {/* Pommel chain ring */}
              <circle
                cx="216"
                cy="200"
                r="5.2"
                fill="none"
                className="ff8-emblem-outline"
                strokeWidth="1.8"
              />
            </g>

            {/* Griever Winged-Lion Pendant Crest (fierce roaring lion profile left, wing-mane plumes right, fleur-de-lis cross & vertical dagger) */}
            <g transform="translate(342 12)">
              {/* Pendant top bail */}
              <rect
                x="-4.5"
                y="2"
                width="9"
                height="16"
                fill={`url(#${silverGrad})`}
                className="ff8-emblem-outline"
                strokeWidth="1.6"
              />
              {/* Fierce roaring Griever lion head & swept wing-mane plumes */}
              <path
                d="M-6 20c-14 2-27 9-37 18-8 7-17 10-23 14l4 8c6 1 12-1 17 1l-5 8c6 3 12 4 18 1-4 7-10 11-18 10 3 7 11 12 22 12 8 0 15-3 20-8l3 24c-10 4-18 10-24 18 10 0 17-3 23-8l2 50 6 38 6-38 2-50c6 5 13 8 23 8-6-8-14-14-24-18l3-24c12 10 28 14 46 8 18-6 32-18 44-32-14 4-26 4-38-1 12-5 20-12 24-22-12 5-24 4-34-1 10-6 18-14 24-24-14 5-26 5-38 0 6-6 10-12 12-19-12 5-24 7-36 6-4-4-8-6-13-6Z"
                fill={`url(#${silverGrad})`}
                className="ff8-emblem-outline"
                strokeWidth="1.9"
                strokeLinejoin="round"
              />
              {/* Fleur-de-lis cross guard relief */}
              <path
                d="M-26 118c10-10 18-10 26-3 8-7 16-7 26 3-10 5-18 6-26 2-8 4-16 3-26-2Z"
                fill={`url(#${silverGrad})`}
                className="ff8-emblem-outline"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
              {/* Fierce lion eye, snarling snout/fangs & vertical dagger fuller */}
              <path
                d="M-43 42l13-4-4 5M-49 56l5 6 6-5M-35 72c5-2 10-2 15 0M0 112v84"
                fill="none"
                className="ff8-emblem-outline"
                strokeWidth="1.65"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Flowing wing-mane specular ridges */}
              <path
                d="M12 36c20 4 38 2 56-6M10 52c22 8 44 8 68-2M8 68c22 10 44 10 64 2"
                fill="none"
                className="ff8-emblem-gleam"
                strokeWidth="1.35"
                strokeLinecap="round"
              />
            </g>
          </g>

          {/* LAYER 3: Physically overlapping/intersecting sculpted FINAL FANTASY VIII wordmark */}
          <g>
            {/* Primary wide-tracked classical serif wordmark intersecting Griever dagger & flame cascade */}
            <text
              x="380"
              y="150"
              textAnchor="middle"
              className="ff8-wordmark-main"
              textLength="664"
              lengthAdjust="spacing"
            >
              FINAL FANTASY
            </text>

            {/* Balamb Garden SeeD hairline rule with centered crimson-gold-steel diamond pip */}
            <line x1="48" y1="164" x2="352" y2="164" className="ff8-hairline" strokeWidth="1.8" />
            <line x1="408" y1="164" x2="712" y2="164" className="ff8-hairline" strokeWidth="1.8" />
            <path
              d="M380 156 392 164 380 172 368 164 380 156Z"
              className="ff8-hairline-pip"
            />
            <path d="M356 164h8M396 164h8" className="ff8-hairline-accent" strokeWidth="2.2" />

            {/* Sculpted Roman Numeral VIII overlapping lower Griever blade tip */}
            <text
              x="380"
              y="207"
              textAnchor="middle"
              className="ff8-wordmark-numeral"
            >
              V I I I
            </text>

            {/* Crisp Balamb Garden SeeD micro-subtitle cleanly framed below the cascade */}
            <text
              x="380"
              y="241"
              textAnchor="middle"
              className="ff8-wordmark-sub"
            >
              {subtitle}
            </text>
          </g>
        </svg>
      </div>
    </div>
  )
}
