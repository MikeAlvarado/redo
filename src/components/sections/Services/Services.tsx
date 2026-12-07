import { services } from '../../../data/services'
import { useLanguage } from '../../../hooks/useLanguage'
import { useRevealOnScroll } from '../../../hooks/useRevealOnScroll'
import { SectionHeading } from '../../ui/SectionHeading'
import { ServiceRow } from './ServiceRow'

export function Services() {
  const { t } = useLanguage()
  const headingRef = useRevealOnScroll<HTMLDivElement>({ selector: '[data-reveal]' })

  return (
    <section
      id="about"
      data-section="services"
      className="px-inset-sm nav:px-inset py-section"
    >
      <SectionHeading
        ref={headingRef}
        reveal
        text={t.services.heading}
        sub={t.services.sub}
        subClassName="max-w-md"
        className="mb-heading"
      />
      <ul aria-label={t.services.listLabel} className="mx-auto flex max-w-6xl flex-col">
        {services.map((service) => (
          <ServiceRow key={service.id} service={service} />
        ))}
      </ul>
    </section>
  )
}
