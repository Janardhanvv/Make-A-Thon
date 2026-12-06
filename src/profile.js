// The patient's own details: who they are, how to reach them, and their doctors.
// They come from Epic after sign-in, or from the manual entry page.
const KEY = 'waypoint-profile'

export function readProfile() {
  try { return JSON.parse(window.localStorage.getItem(KEY)) } catch { return null }
}

export function saveProfile(profile) {
  try { window.localStorage.setItem(KEY, JSON.stringify(profile)) } catch { /* this tab only */ }
}

export function clearProfile() {
  try { window.localStorage.removeItem(KEY) } catch { /* ignore */ }
}

// Details Epic supplies for the signed-in test patient
export function epicProfile(data) {
  return {
    source: 'epic',
    name: data.patient.name, phone: data.patient.phone, email: data.patient.email,
    primary: data.careManager.name,
    doctors: Object.fromEntries(data.groups.map(g => [g.id, { ...g.careTeam[0] }])),
  }
}

// Apply the profile on top of the base data the screens read
export function withProfile(data, profile) {
  if (!profile) return { ...data, profileSource: null }
  return {
    ...data,
    profileSource: profile.source,
    patient: { ...data.patient, name: profile.name || data.patient.name, phone: profile.phone || '', email: profile.email || '' },
    careManager: { ...data.careManager, name: profile.primary || data.careManager.name },
    groups: data.groups.map(g => {
      const mine = profile.doctors?.[g.id] || {}
      return {
        ...g,
        label: mine.label?.trim() || g.label,
        careTeam: [{ name: mine.name?.trim() || g.careTeam[0].name, role: mine.role?.trim() || g.careTeam[0].role }],
      }
    }),
  }
}

export const sourceLabel = source => (source === 'epic' ? 'From Epic' : 'From your profile')
