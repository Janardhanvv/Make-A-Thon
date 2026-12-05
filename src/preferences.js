export const PREFS_KEY = 'waypoint-prefs-v2'
const LEGACY_PREFS_KEY = 'waypoint-prefs'

export function readPreferences(storage) {
  for (const key of [PREFS_KEY, LEGACY_PREFS_KEY]) {
    try {
      const saved = JSON.parse(storage.getItem(key))
      if (saved && typeof saved === 'object' && !Array.isArray(saved)) return preferences(saved)
    } catch { /* Try the previous format or use defaults when storage is unavailable. */ }
  }
  return preferences()
}
export const PAGES = {
  inbox: { label: 'Inbox', icon: 'inbox' },
  team: { label: 'Care team', icon: 'team' },
  calendar: { label: 'Calendar', icon: 'calendar' },
  search: { label: 'Search', icon: 'search' },
  settings: { label: 'Settings', icon: 'settings', locked: true },
}

export function preferences(saved) {
  const pages = []
  const seen = new Set()
  if (Array.isArray(saved?.pages)) {
    for (const page of saved.pages) {
      if (!page || !Object.hasOwn(PAGES, page.id) || seen.has(page.id)) continue
      seen.add(page.id)
      pages.push({ id: page.id, on: PAGES[page.id].locked === true || page.on !== false })
    }
  }
  for (const id of Object.keys(PAGES)) {
    if (!seen.has(id)) pages.push({ id, on: true })
  }
  return {
    pages,
    theme: saved?.theme === 'night' ? 'night' : ['sage', 'warm'].includes(saved?.theme) ? 'sage' : 'blue',
    textSize: saved?.textSize === 'large' ? 'large' : 'normal',
    density: saved?.density === 'compact' ? 'compact' : 'cozy',
  }
}
