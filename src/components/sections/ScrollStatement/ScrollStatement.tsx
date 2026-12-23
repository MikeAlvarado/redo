import { Fragment, useRef, type ReactNode } from 'react'
import { useLanguage } from '../../../hooks/useLanguage'
import { useMediaQuery } from '../../../hooks/useMediaQuery'
import { useWordReveal } from '../../../hooks/useWordReveal'
import { DotGrid } from '../../ui/DotGrid'

export function ScrollStatement({ footer, text }: { footer?: ReactNode; text?: string }) {
  const { t } = useLanguage()
  const statement = text ?? t.statement
  const isMobile = useMediaQuery('(max-width: 767px)')
  const trackRef = useRef<HTMLDivElement | null>(null)
  const stageRef = useRef<HTMLDivElement | null>(null)
  useWordReveal(trackRef, stageRef, {
    window: isMobile ? 2.4 : 1.6,
    revision: statement,
  })

  return (
    <section data-section="statement">
      {/* The browser holds the stage with position:sticky, never a JS pin: a
          pin keeps the height it measured, and iOS changes the viewport after
          that. overflow-clip (unlike hidden) leaves sticky working. */}
      <div ref={trackRef} className="relative overflow-clip">
        <div ref={stageRef} className="sticky top-0 flex min-h-svh flex-col">
          {/* Reaches the bottom edge when the browser's toolbars are hidden. */}
          <DotGrid className="-bottom-[calc(100lvh-100svh)]" />
          <div className="nav:px-16 max-tab:pt-24 relative flex flex-1 items-center justify-center px-6">
            <p className="font-display text-statement text-cream max-w-[52rem] text-center">
              {statement.split(' ').map((word, index) => (
                <Fragment key={`${word}-${index}`}>
                  <span data-word className="inline-block">
                    {word}
                  </span>{' '}
                </Fragment>
              ))}
            </p>
          </div>
          {footer && <div className="relative">{footer}</div>}
        </div>
        <div aria-hidden className="h-[120svh] motion-reduce:hidden md:h-[180svh]" />
      </div>
    </section>
  )
}
