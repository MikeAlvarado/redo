import type { LocalizedString } from '../i18n/types'

export interface StatMark {
  src: string
  alt: LocalizedString
}

export interface StatRow {
  id: string
  value: number
  prefix?: string
  suffix?: string
  group?: boolean
  source: string
  label: LocalizedString
  body: LocalizedString
  mark?: StatMark
}

// Three numbers, each one a strength (Mike, 2026-12-02): people used what
// he built (8,000+, CV v3.2), he led people (30+, Mike's own account), and
// he launched a new product inside a running company (+Studio past 400 in
// its first months, from the portfolio repo's Kodda entry).
export const stats: StatRow[] = [
  {
    id: 'kodda-users',
    value: 8000,
    suffix: '+',
    group: true,
    source: 'Kodda',
    label: { en: 'People who used Kodda', es: 'Personas que usaron Kodda' },
    body: {
      en: 'We started with 30. They came for pet insurance and stayed for their own wellbeing, and every step of that change came from listening to them.',
      es: 'Empezamos con 30. Llegaron por un seguro para su mascota y se quedaron por su propio bienestar, y cada paso de ese cambio salió de escucharlas.',
    },
    mark: {
      src: '/art/marks/kodda-wordmark-cream.svg',
      alt: { en: 'Kodda wordmark', es: 'Logotipo de Kodda' },
    },
  },
  {
    id: 'kodda-people',
    value: 30,
    suffix: '+',
    source: 'Kodda',
    label: { en: 'People I worked alongside', es: 'Personas con las que trabajé' },
    body: {
      en: 'At Kodda I worked with more than 30 people at once and learned from them constantly. Helping them grow in their careers was an honor.',
      es: 'En Kodda trabajé con más de 30 personas a la vez y aprendí de ellas constantemente. Ayudarlas a crecer en su carrera fue un honor.',
    },
    mark: {
      src: '/art/marks/kodda-wordmark-cream.svg',
      alt: { en: 'Kodda wordmark', es: 'Logotipo de Kodda' },
    },
  },
  {
    id: 'studio-users',
    value: 400,
    suffix: '+',
    source: 'Kodda +Studio',
    label: {
      en: "People in +Studio's first months",
      es: 'Personas en los primeros meses de +Studio',
    },
    body: {
      en: "A new product launched inside a company that was already running: digital programs joined with classes at Monterrey's top fitness studios, from reservations to class credits and waitlists.",
      es: 'Un producto nuevo lanzado dentro de una empresa que ya estaba en marcha: programas digitales unidos a clases en los mejores estudios de fitness de Monterrey, de las reservas a los créditos y las listas de espera.',
    },
    mark: {
      src: '/art/marks/kodda-wordmark-cream.svg',
      alt: { en: 'Kodda wordmark', es: 'Logotipo de Kodda' },
    },
  },
]
