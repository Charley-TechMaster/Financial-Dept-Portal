export function formatName(rawName: string): string {
  if (!rawName) return ''
  const parts = rawName.split(',')
  if (parts.length < 2) return rawName.trim()
  const last = parts[0].trim()
  const firstParts = parts[1].trim().split(' ')
  const firstName = firstParts.filter(p => p.length > 1 || p === '').join(' ').replace(/\s+/g, ' ').trim()
  return `${firstName} ${last}`
}
