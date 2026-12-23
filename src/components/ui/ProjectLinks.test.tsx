import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { Project } from '../../data/projects'
import { LanguageProvider } from '../../i18n/LanguageProvider'
import { isAppStore } from '../../lib/isAppStore'
import { ProjectLinks } from './ProjectLinks'

describe('isAppStore', () => {
  it('is true only for apps.apple.com', () => {
    expect(isAppStore('https://apps.apple.com/app/x/id1')).toBe(true)
    expect(isAppStore('https://example.com/apps.apple.com')).toBe(false)
    expect(isAppStore(undefined)).toBe(false)
    expect(isAppStore('not a url')).toBe(false)
  })
})

describe('ProjectLinks', () => {
  it('labels an App Store link "App Store" and keeps the product site', () => {
    const project = {
      links: { live: 'https://apps.apple.com/app/x/id1', site: 'https://example.com/' },
    } as unknown as Project
    render(
      <LanguageProvider>
        <ProjectLinks project={project} />
      </LanguageProvider>,
    )
    expect(screen.getByRole('link', { name: 'App Store' })).toHaveAttribute('href', 'https://apps.apple.com/app/x/id1')
    expect(screen.getByRole('link', { name: 'Product site' })).toHaveAttribute('href', 'https://example.com/')
  })
})
