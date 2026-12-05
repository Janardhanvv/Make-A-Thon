// Uses what is already in the app to guess what the patient is likely asking
// about. Everything stays in the browser: only the typed words are searched.
//
// Privacy rule: a report the patient has not opened must not influence results,
// so only its heading counts, the same part the inbox already shows.
import { words } from './relevance.js'

// Words too general to say anything about a particular patient.
const GENERIC = new Set(('about after alone also back been before call cancer care change check checking come '
  + 'coming does doctor down early finding follow from have healing here into issue kind more month need '
  + 'new not ordered other plan primary report result right left scan scheduled scheduling seen shows '
  + 'the and for are was were has had not but its his her our their any all can may one two who how why which than then also into over under between during more most some such other very only own same too out off per via ray crash sign test that them there these this time tell what when will with without your you imaging').split(' ').flatMap(words))

const meaningful = text => words(text).filter(w => w.length > 2 && !/\d/.test(w) && !GENERIC.has(w))

export function buildContext({ data, settings, opened = {} }) {
  return data.groups
    .filter(group => group.id !== 'admin') // scheduling and billing are not health topics
    .map(group => {
      const mode = settings[group.id]?.mode
      const text = [group.label]
      for (const item of data.inbox.filter(i => i.group === group.id)) {
        text.push(item.title)
        if (item.kind === 'upcoming') text.push(item.reason)
        // Report wording counts only after the patient has opened it.
        else if (opened[item.id]) text.push(item.original, item.plain)
      }
      return { label: group.label, mode, words: new Set(meaningful(text.filter(Boolean).join(' '))) }
    })
}

export function tailor(results, term, areas) {
  const asked = new Set(words(term))
  // Prefer the care areas that mention the search; otherwise consider them all.
  const matching = areas.filter(a => [...asked].some(w => a.words.has(w)))
  const pool = matching.length ? matching : areas

  return results
    .map(result => {
      const found = new Set(words([result.title, ...result.altTitles, result.text].join(' ')))
      let best = { score: 0 }
      for (const area of pool) {
        const shared = [...area.words].filter(w => !asked.has(w) && found.has(w))
        if (shared.length > best.score) best = { score: shared.length, area: area.label, shared }
      }
      const personal = best.score
        ? `May relate to “${best.area}” in your app: also mentions ${best.shared.slice(0, 3).join(', ')}.`
        : null
      return { ...result, personal, score: best.score }
    })
    // How well it matches the typed words still comes first.
    .sort((a, b) => a.rank - b.rank || b.score - a.score)
}
