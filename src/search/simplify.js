// Swaps medical words for everyday ones. It uses a fixed, reviewable list rather
// than generating new text, so it cannot invent or drop medical facts. The
// medical word stays in brackets so the patient can still match it to a chart.
// Medical reviewers: please check every pair.
const PLAIN = [
  ['malignant', 'cancerous'],
  ['benign', 'not cancerous'],
  ['metastasis', 'spread of cancer'],
  ['metastatic', 'spread to other parts'],
  ['carcinoma', 'cancer'],
  ['lesions', 'abnormal areas'],
  ['lesion', 'abnormal area'],
  ['chronic', 'long-term'],
  ['acute', 'sudden'],
  ['hypertension', 'high blood pressure'],
  ['hypotension', 'low blood pressure'],
  ['renal', 'kidney'],
  ['hepatic', 'liver'],
  ['pulmonary', 'lung'],
  ['cardiac', 'heart'],
  ['cardiovascular', 'heart and blood vessel'],
  ['vascular', 'blood vessel'],
  ['respiratory', 'breathing'],
  ['gastrointestinal', 'stomach and gut'],
  ['neurological', 'nerve and brain'],
  ['vertebrae', 'backbones'],
  ['inflammation', 'swelling and irritation'],
  ['diagnose', 'identify'],
  ['prognosis', 'expected outcome'],
  ['biopsy', 'tissue sample test'],
  ['abnormalities', 'unusual features'],
  ['allergens', 'allergy triggers'],
  ['lipoproteins', 'fat-carrying proteins'],
  ['synthetic', 'man-made'],
  ['obstructive', 'blocking'],
]

const inBrackets = (text, index) => {
  const before = text.slice(0, index)
  return before.lastIndexOf('(') > before.lastIndexOf(')')
}

// Words in the topic's own title are part of a condition's name (for example
// "pulmonary hypertension"), so they are left as written.
export function simplify(text, title = '') {
  let result = String(text)
  const name = title.toLowerCase().split(/[^a-z]+/)
  for (const [term, plain] of PLAIN) {
    if (name.includes(term)) continue
    // Leave it alone if the source already gives the everyday words.
    if (result.toLowerCase().includes(plain)) continue
    result = result.replace(new RegExp('\\b(?:(a|an) )?(' + term + ')\\b', 'i'), (match, article, word, index, whole) => {
      // Skip words already explained in brackets, before or after.
      if (inBrackets(whole, index) || whole.slice(index + match.length).startsWith(' (')) return match
      const swapped = `${plain} (${word.toLowerCase()})`
      const first = word[0] !== word[0].toLowerCase()
      if (!article) return first ? swapped[0].toUpperCase() + swapped.slice(1) : swapped
      let next = /^[aeiou]/i.test(plain) ? 'an' : 'a'
      if (article[0] === 'A') next = next[0].toUpperCase() + next.slice(1)
      return `${next} ${swapped}`
    })
  }
  return result
}
