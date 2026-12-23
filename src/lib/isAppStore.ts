// An App Store link reads "App Store", not "Visit live site".
export function isAppStore(href: string | undefined): boolean {
  if (!href) return false
  try {
    return new URL(href).hostname === 'apps.apple.com'
  } catch {
    return false
  }
}
