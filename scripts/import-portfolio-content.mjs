import { mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs'
import { existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, extname, join } from 'node:path'
import sharp from 'sharp'

const PORTFOLIO_DIR =
  process.env.PORTFOLIO_DIR ??
  process.argv[2] ??
  join(homedir(), 'Developer', 'personal', 'portfolio', 'portfolio')

const OUT_DATA = join(process.cwd(), 'src', 'data', 'projects.ts')
const OUT_ART = join(process.cwd(), 'public', 'projects')

const LOCALES = ['en', 'es']

// Carousel order. Everything else keeps `featured: false`.
// The carousel loops and opens on the first entry, so the last one sits on its left.
const FEATURED = [
  'midflight',
  'aiMeter',
  'dataMeter',
  'preride',
  'vitrina',
  'contribMirror',
  'mediterra',
  'koddaStudio',
  'hazloFacil',
  'apex',
  'lightcycleArena',
  'reactPractice',
  'tequilaKaos',
  'meanwhile',
]

// `React Practice` ships as `React Lab`; i18nKey, slug and image paths are unchanged.
const TITLE_OVERRIDES = {
  reactPractice: { en: 'React Lab', es: 'React Lab' },
}

const CATEGORY_OVERRIDES = {
  reactPractice: { en: 'Open Source', es: 'Código abierto' },
}

// Vitrina's own detail shot IS a Mediterra screen (the library powers that
// shop), so the carousel showed two near-identical slides in a row and the
// "Open Source Library" eyebrow sat over vitamin bottles. The npm page reads
// "library" at a glance. Value is a basename from that entry's `images`.
const COVER_OVERRIDES = {
  vitrina: 'vitrina-npm',
}

// P's imageAlt describes `entry.image`; an overridden cover needs its own alt.
const COVER_ALT_OVERRIDES = {
  vitrina: {
    en: 'The vitrina package page on npm, with the README and install command',
    es: 'La página del paquete vitrina en npm, con el README y el comando de instalación',
  },
}

// Compressions of each project's own description; they add no claim the
// description does not already make.
const SUMMARIES = {
  meanwhile: {
    en: 'An iPhone app that keeps the apps you choose out of reach while a Focus is on, and lets you open them only a few times the rest of the day.',
    es: 'Una app para iPhone que deja fuera de tu alcance las apps que elijas mientras un Enfoque está activo, y te deja abrirlas solo unas veces el resto del día.',
  },
  midflight: {
    en: 'No debrief needed: pick up any task where it was left, for people who direct coding agents.',
    es: 'Sin debrief: retoma cualquier tarea donde se quedó, para quien dirige agentes de código.',
  },
  contribMirror: {
    en: 'A GitHub Action that mirrors one account\'s contributions onto another\'s graph. Dates only.',
    es: 'Una GitHub Action que refleja las contribuciones de una cuenta en la gráfica de otra. Solo fechas.',
  },
  preride: {
    en: 'Which route to ride today and when to leave: a Rust physics engine and a SwiftUI app for cyclists.',
    es: 'Qué ruta hacer hoy y a qué hora salir: un motor de física en Rust y una app SwiftUI para ciclistas.',
  },
  hazloFacil: {
    en: 'A landing that tests a product for small businesses, on top of WhatsApp Business.',
    es: 'Una landing que prueba un producto para negocios pequeños, sobre WhatsApp Business.',
  },
  siteLog: {
    en: 'A project tracker for construction teams: a layered Express API and a React client.',
    es: 'Un rastreador de obras para equipos de construcción: API en Express por capas y cliente en React.',
  },
  vitrina: {
    en: 'An open-source React library for draggable, zoomable planes of objects.',
    es: 'Librería React de código abierto: planos de objetos arrastrables y con zoom.',
  },
  mediterra: {
    en: 'A bilingual editorial site and a draggable shop for a preventive-medicine practice.',
    es: 'Sitio editorial bilingüe y tienda arrastrable para un consultorio de medicina preventiva.',
  },
  aiMeter: {
    en: 'Your AI limits at a glance, in the Mac\'s notch and on iPhone, iPad and Apple Watch. On the App Store.',
    es: 'Tus límites de IA de un vistazo, en el notch del Mac y en iPhone, iPad y Apple Watch. En la App Store.',
  },
  dataMeter: {
    en: 'The GB left on your mobile plan, the days until your cutoff and whether they will last, in an iPhone widget.',
    es: 'Los GB que te quedan en tu plan, los días que faltan para tu corte y si te alcanzan, en un widget del iPhone.',
  },
  koddaStudio: {
    en: 'The wellness company I co-founded and took through Y Combinator, from 30 users to more than 8,000.',
    es: 'La empresa de bienestar que cofundé y llevé por Y Combinator, de 30 usuarios a más de 8,000.',
  },
  apex: {
    en: 'Draw a track, pick a car, and get the fastest line through it, from real vehicle physics.',
    es: 'Dibuja una pista, elige un auto y obtén la línea más rápida, con física real de vehículos.',
  },
  tequilaKaos: {
    en: 'Digital strategy and the website for a Mexican tequila liqueur, from brand to launch.',
    es: 'Estrategia digital y sitio para un licor mexicano de tequila, de la marca al lanzamiento.',
  },
  reactPractice: {
    en: 'React 19 exercises, from Wordle to a small SQL engine, each with its source beside it.',
    es: 'Ejercicios en React 19, de Wordle a un pequeño motor SQL, cada uno con su código al lado.',
  },
  lightcycleArena: {
    en: 'A Tron-style lightcycle game with a 3D cockpit in three.js and bots that carve the arena.',
    es: 'Juego de lightcycles estilo Tron con cabina 3D en three.js y bots que parten la arena.',
  },
  cloudFunctionsTs: {
    en: 'A typed Firebase Functions starter with the patterns I reach for.',
    es: 'Base tipada de Firebase Functions con los patrones que uso siempre.',
  },
  yCombinator: {
    en: "Kodda was accepted into Y Combinator's S21 batch.",
    es: 'Kodda fue aceptada en el batch S21 de Y Combinator.',
  },
  pmp: {
    en: 'Project Management Professional training, completed in 2025.',
    es: 'Formación Project Management Professional, completada en 2025.',
  },
}

// A repo link to a private repository 404s for every visitor. Verified against
// the GitHub REST API on 2026-08-27 (contrib-mirror on 2026-10-28); `tequilakaos` is NOT
// public and is dropped.
const PUBLIC_REPOS = new Set([
  'https://github.com/MikeAlvarado/vitrina',
  'https://github.com/MikeAlvarado/AIMeter',
  'https://github.com/MikeAlvarado/getapex',
  'https://github.com/MikeAlvarado/lightcycle_arena',
  'https://github.com/MikeAlvarado/cloudfunctions-ts',
  'https://github.com/MikeAlvarado/react_practice',
  'https://github.com/MikeAlvarado/contrib-mirror',
])

const CONTENT_FIELDS = ['title', 'category', 'role', 'description', 'tags', 'imageAlt']

function fail(message) {
  console.error(`import-portfolio-content FAILED — ${message}`)
  process.exit(1)
}

function readMessages(locale) {
  const path = join(PORTFOLIO_DIR, 'messages', `${locale}.json`)
  if (!existsSync(path)) fail(`missing source file ${path}`)
  return JSON.parse(readFileSync(path, 'utf8'))
}

function readProjectMeta() {
  const path = join(PORTFOLIO_DIR, 'components', 'sections', 'Projects.tsx')
  if (!existsSync(path)) fail(`missing source file ${path}`)
  const source = readFileSync(path, 'utf8')
  const start = source.search(/const PROJECT_META\s*:[^=]*=\s*\[/)
  if (start === -1) fail(`could not find PROJECT_META in ${path}`)
  const open = source.indexOf('[', source.indexOf('=', start))
  let depth = 0
  let end = -1
  for (let i = open; i < source.length; i += 1) {
    if (source[i] === '[') depth += 1
    else if (source[i] === ']') {
      depth -= 1
      if (depth === 0) {
        end = i
        break
      }
    }
  }
  if (end === -1) fail('PROJECT_META array is unbalanced')
  const literal = source
    .slice(open, end + 1)
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '')
    .replace(/([{,]\s*)([A-Za-z_$][\w$]*)\s*:/g, '$1"$2":')
    .replace(/'/g, '"')
    .replace(/,(\s*[\]}])/g, '$1')
  try {
    return JSON.parse(literal)
  } catch (error) {
    fail(`could not parse PROJECT_META: ${error.message}`)
  }
}

function checkParity(messages, meta) {
  const buckets = LOCALES.map((locale) => {
    const bucket = messages[locale]?.ProjectsPage?.projects
    if (!bucket) fail(`${locale}.json has no ProjectsPage.projects`)
    return [locale, bucket]
  })
  const problems = []
  const keys = new Set(buckets.flatMap(([, bucket]) => Object.keys(bucket)))

  for (const key of keys) {
    for (const [locale, bucket] of buckets) {
      if (!bucket[key]) {
        problems.push(`projects.${key} is missing from ${locale}.json`)
        continue
      }
      for (const field of CONTENT_FIELDS) {
        if (bucket[key][field] === undefined) {
          problems.push(`projects.${key}.${field} is missing from ${locale}.json`)
        }
      }
    }
    const [en, es] = buckets.map(([, bucket]) => bucket[key])
    if (en?.tags && es?.tags && en.tags.length !== es.tags.length) {
      problems.push(
        `projects.${key}.tags has ${en.tags.length} entries in en.json and ${es.tags.length} in es.json`,
      )
    }
  }

  for (const entry of meta) {
    if (!keys.has(entry.i18nKey)) {
      problems.push(`PROJECT_META references projects.${entry.i18nKey}, absent from both locales`)
    }
    if (!SUMMARIES[entry.i18nKey]) {
      problems.push(`no summary written for projects.${entry.i18nKey}`)
    }
  }
  for (const key of FEATURED) {
    if (!meta.some((entry) => entry.i18nKey === key)) {
      problems.push(`featured order names ${key}, which PROJECT_META does not define`)
    }
  }

  if (problems.length > 0) {
    console.error('import-portfolio-content FAILED — locale parity check:')
    for (const problem of problems) console.error(`  · ${problem}`)
    process.exit(1)
  }
}

function slugify(i18nKey) {
  return i18nKey.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()
}

async function convertImage(sourcePath) {
  const name = `${basename(sourcePath, extname(sourcePath))}.webp`
  const target = join(OUT_ART, name)
  const image = sharp(sourcePath)
  const { width, height } = await image.metadata()
  await image.webp({ quality: 82, effort: 5 }).toFile(target)
  return { src: `/projects/${name}`, width, height }
}

function ts(value) {
  return JSON.stringify(value)
}

function localized(pair) {
  return `{ en: ${ts(pair.en)}, es: ${ts(pair.es)} }`
}

function renderImage(image) {
  return `{ src: ${ts(image.src)}, width: ${image.width}, height: ${image.height} }`
}

function renderProject(project) {
  const lines = [
    '  {',
    `    id: ${ts(project.id)},`,
    `    slug: ${ts(project.slug)},`,
    `    title: ${localized(project.title)},`,
    `    summary: ${localized(project.summary)},`,
    `    description: ${localized(project.description)},`,
    `    category: ${localized(project.category)},`,
    '    categories: [',
    ...project.categories.map((category) => `      ${localized(category)},`),
    '    ],',
    `    year: ${ts(project.year)},`,
    `    role: ${localized(project.role)},`,
    `    cover: ${renderImage(project.cover)},`,
    `    coverAlt: ${localized(project.coverAlt)},`,
    '    gallery: [',
    ...project.gallery.map((image) => `      ${renderImage(image)},`),
    '    ],',
  ]
  const links = Object.entries(project.links).filter(([, href]) => Boolean(href))
  if (links.length > 0) {
    lines.push(`    links: { ${links.map(([key, href]) => `${key}: ${ts(href)}`).join(', ')} },`)
  }
  lines.push(`    featured: ${project.featured},`, '  },')
  return lines.join('\n')
}

function render(projects) {
  return `import type { Locale, LocalizedString } from '../i18n/types'

export type { Locale, LocalizedString }

export interface ProjectImage {
  src: string
  width: number
  height: number
}

export interface Project {
  id: string
  slug: string
  title: LocalizedString
  summary: LocalizedString
  description: LocalizedString
  category: LocalizedString
  categories: LocalizedString[]
  // A single year, or a span such as "2020 – 2025" for long-running work.
  year: string
  client?: string
  role: LocalizedString
  cover: ProjectImage
  coverAlt: LocalizedString
  gallery: ProjectImage[]
  links?: { live?: string; site?: string; repo?: string; caseStudy?: string }
  featured: boolean
}

// Generated by scripts/import-portfolio-content.mjs — edit that script, not this file.
export const projects: Project[] = [
${projects.map(renderProject).join('\n')}
]
`
}

async function main() {
  const messages = Object.fromEntries(
    LOCALES.map((locale) => [locale, readMessages(locale)]),
  )
  const meta = readProjectMeta()
  checkParity(messages, meta)

  mkdirSync(OUT_ART, { recursive: true })
  for (const file of readdirSync(OUT_ART)) unlinkSync(join(OUT_ART, file))

  const converted = new Map()
  const convert = async (webPath) => {
    if (converted.has(webPath)) return converted.get(webPath)
    const source = join(PORTFOLIO_DIR, 'public', webPath.replace(/^\//, ''))
    if (!existsSync(source)) fail(`missing image ${source}`)
    const image = await convertImage(source)
    converted.set(webPath, image)
    return image
  }

  const ordered = [
    ...FEATURED.map((key) => meta.find((entry) => entry.i18nKey === key)),
    ...meta.filter((entry) => !FEATURED.includes(entry.i18nKey)),
  ]

  const projects = []
  for (const entry of ordered) {
    const key = entry.i18nKey
    const content = Object.fromEntries(
      LOCALES.map((locale) => [locale, messages[locale].ProjectsPage.projects[key]]),
    )
    const pick = (field) => ({ en: content.en[field], es: content.es[field] })
    const categories = content.en.tags.map((tag, index) => ({
      en: tag,
      es: content.es.tags[index],
    }))
    const repo = entry.repo && PUBLIC_REPOS.has(entry.repo) ? entry.repo : undefined

    projects.push({
      id: key,
      slug: slugify(key),
      title: TITLE_OVERRIDES[key] ?? pick('title'),
      summary: SUMMARIES[key],
      description: pick('description'),
      category: CATEGORY_OVERRIDES[key] ?? pick('category'),
      categories,
      year: String(entry.year),
      role: pick('role'),
      cover: await convert(
        (COVER_OVERRIDES[key] &&
          entry.images.find((path) =>
            basename(path, extname(path)).startsWith(COVER_OVERRIDES[key]),
          )) ||
          entry.image,
      ),
      coverAlt: COVER_ALT_OVERRIDES[key] ?? pick('imageAlt'),
      gallery: await Promise.all(entry.images.map(convert)),
      links: { live: entry.link, site: entry.website, repo },
      featured: FEATURED.includes(key),
    })
  }

  writeFileSync(OUT_DATA, render(projects))
  const dropped = meta.filter((entry) => entry.repo && !PUBLIC_REPOS.has(entry.repo))
  console.log(`import-portfolio-content — ${projects.length} projects → ${OUT_DATA}`)
  console.log(`  ${converted.size} images → ${OUT_ART}`)
  console.log(`  featured (${FEATURED.length}): ${FEATURED.join(', ')}`)
  for (const entry of dropped) {
    console.log(`  dropped non-public repo link: ${entry.i18nKey} → ${entry.repo}`)
  }
}

await main()
