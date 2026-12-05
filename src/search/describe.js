// Reads every sentence of a topic's summary and picks the one that says what the
// topic is, instead of taking the first. It only quotes MedlinePlus; it never
// writes new medical text.

const MAX = 220
// Key words and phrases that usually follow a topic's name in a definition.
const VERBS = "(is|are|aren't|means|refers to|happens|occurs|forms|starts|causes?|affects?|develops)"
// Sentences that start like a definition but are about something else.
const NOT_DEFINITION = /\b(more likely|less likely|is common|are common|risk|treatment|diagnos|usually has no)/i

const escape = text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
// "Thyroid Diseases" should also match "thyroid disease".
const namePattern = name => escape(name.toLowerCase().replace(/s$/, '')) + 's?'

const clip = text => (text.length <= MAX ? text : text.slice(0, text.lastIndexOf(' ', MAX)) + '…')

// "High Blood Pressure in Pregnancy" is also defined by sentences about
// "high blood pressure".
function namesFor(title, term) {
  const base = title.replace(/( in | and |--|:).*$/i, '')
  return [...new Set([title, base, term].map(name => name.trim()).filter(Boolean))]
}

// "Kidney cancer forms in ...", "Hyperthyroidism, or overactive thyroid, happens ..."
function findSubject(sentences, name) {
  const n = namePattern(name)
  const subject = new RegExp(`^((a|an|the) )?${n}( \\([^)]*\\))?(,[^,]*,)? ${VERBS}(?![a-z])`, 'i')
  const found = sentences.find(s => !s.endsWith('?') && subject.test(s) && !NOT_DEFINITION.test(s))
  return found ? { summary: clip(found), anchor: found } : null
}

function findIndirect(sentences, name) {
  const n = namePattern(name)

  // A description followed by "This is called kidney failure."
  const called = new RegExp(`^this (is|condition is) (called|known as) ((a|an) )?${n}\\b`, 'i')
  const at = sentences.findIndex(s => called.test(s))
  if (at > 0) {
    let from = at - 1
    for (let i = at - 1; i >= Math.max(0, at - 6); i--) {
      if (/^(but )?(if|when|sometimes)\b/i.test(sentences[i])) { from = i; break }
    }
    const opening = sentences[from].replace(/^But (\w)/, (_, first) => first.toUpperCase())
    const gap = from < at - 1 ? ' … ' : ' '
    return { summary: clip(opening) + gap + sentences[at], anchor: sentences[from] }
  }

  // "If you ... you might have arthritis."
  const mightHave = new RegExp(`^(if|when) .*, you (might |may )?have ((a|an) )?${n}\\b`, 'i')
  const symptom = sentences.find(s => mightHave.test(s))
  if (symptom) return { summary: clip(symptom), anchor: symptom }

  // The answer under a "What is ...?" heading.
  const heading = new RegExp(`what (is|are) ((a|an) )?${n}\\?$`, 'i')
  const asked = sentences.findIndex(s => heading.test(s))
  if (asked >= 0 && sentences[asked + 1]) {
    return { summary: clip(sentences[asked + 1]), anchor: sentences[asked + 1] }
  }
  return null
}

export function describe(result, term) {
  const sentences = result.text.split(/(?<=[.?!])\s+/).filter(Boolean)
  // Strongest evidence first: a sentence whose subject is the topic, under any of
  // its names, then the weaker patterns.
  const names = namesFor(result.title, term)
  for (const find of [findSubject, findIndirect]) {
    for (const name of names) {
      const found = find(sentences, name)
      if (found) return { ...result, ...found, defined: true }
    }
  }
  // No definition found: show the first sentence that mentions the search.
  const wanted = term.trim().toLowerCase().replace(/s$/, '')
  const mention = sentences.find(s => !s.endsWith('?') && s.toLowerCase().includes(wanted))
  return mention
    ? { ...result, summary: clip(mention), anchor: mention, defined: false }
    : { ...result, defined: false }
}
