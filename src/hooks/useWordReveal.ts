import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import type { RefObject } from 'react'
import { warnEmptyQuery } from '../lib/dev'
import { usePrefersReducedMotion } from './usePrefersReducedMotion'

gsap.registerPlugin(ScrollTrigger, useGSAP)

export const DORMANT_OPACITY = 0.18

// Word i starts at time i on a timeline of duration (count - 1 + window) and
// runs for `window` units, so adjacent words overlap by (window - 1) and the
// wipe reads continuous; the last word still lands exactly at progress 1.
export function wordProgress(
  progress: number,
  index: number,
  count: number,
  window = 1.6,
): number {
  if (count <= 0) return 1
  const timeline = count - 1 + window
  return gsap.utils.clamp(0, 1, (progress * timeline - index) / window)
}

export function wordOpacity(
  progress: number,
  index: number,
  count: number,
  window = 1.6,
): number {
  return (
    DORMANT_OPACITY + (1 - DORMANT_OPACITY) * wordProgress(progress, index, count, window)
  )
}

// 0 when the track's top meets the viewport's, 1 when its sticky stage has
// used up the track. Read from live rects on every update: iOS changes the
// viewport height after ScrollTrigger has measured, so its own start and end
// can be off by a whole toolbar.
export function stageProgress(
  trackTop: number,
  trackHeight: number,
  stageHeight: number,
) {
  const travel = trackHeight - stageHeight
  if (travel <= 0) return 0
  return gsap.utils.clamp(0, 1, -trackTop / travel)
}

interface WordRevealOptions {
  window?: number
  revision?: unknown
}

export function useWordReveal<T extends HTMLElement>(
  track: RefObject<T | null>,
  stage: RefObject<HTMLElement | null>,
  { window: windowSize = 1.6, revision }: WordRevealOptions = {},
) {
  const reduced = usePrefersReducedMotion()

  useGSAP(
    () => {
      const root = track.current
      const stageEl = stage.current
      if (!root || !stageEl) return
      const words = gsap.utils.toArray<HTMLElement>('[data-word]', root)
      if (words.length === 0) {
        warnEmptyQuery('useWordReveal', '[data-word]')
        return
      }
      if (reduced) {
        words.forEach((word) => {
          gsap.set(word, { opacity: 1 })
        })
        return
      }
      const setters = words.map(
        (word) => gsap.quickSetter(word, 'opacity') as (value: number) => void,
      )
      const apply = () => {
        const rect = root.getBoundingClientRect()
        const progress = stageProgress(rect.top, rect.height, stageEl.offsetHeight)
        setters.forEach((set, index) =>
          set(wordOpacity(progress, index, words.length, windowSize)),
        )
      }
      ScrollTrigger.create({
        trigger: root,
        start: 'top bottom',
        end: 'bottom top',
        onUpdate: apply,
      })
      apply()
    },
    { dependencies: [reduced, windowSize, revision], scope: track },
  )
}
