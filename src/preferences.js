// Keep the format and key used by existing installations of the browser demo.
export const PREFS_KEY = 'waypoint-prefs'
export const PAGES = {
  inbox: { label: 'Inbox', icon: 'inbox' },
  team: { label: 'Care team', icon: 'team' },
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
    theme: ['calm', 'warm', 'night'].includes(saved?.theme) ? saved.theme : 'calm',
    textSize: saved?.textSize === 'large' ? 'large' : 'normal',
    density: saved?.density === 'compact' ? 'compact' : 'cozy',
  }
}
