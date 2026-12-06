// A small text classifier (multinomial naive Bayes) that learns from examples.
// It runs in this process: no network, downloads or packages.
const STOPWORDS = new Set(('a an and are at be been by can for from has have hello hi i in is it its me my of on or '
  + 'our please so that the there this to us was we when will with you your').split(' '));

function tokenize(text) {
  const words = (String(text).toLowerCase().match(/[a-z]+(?:-[a-z]+)*/g) || [])
    .map((w) => w.replace(/-/g, ''))
    .map((w) => (w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w))
    .filter((w) => w.length > 1 && !STOPWORDS.has(w));
  // Word pairs help with phrases such as "blood work" or "care team".
  return words.concat(words.slice(1).map((w, i) => `${words[i]}_${w}`));
}

// examples: { label: [text, ...] }
function train(examples) {
  const vocabulary = new Set();
  const labels = Object.entries(examples).map(([label, texts]) => {
    const counts = new Map();
    let total = 0;
    for (const token of texts.flatMap(tokenize)) {
      counts.set(token, (counts.get(token) || 0) + 1);
      vocabulary.add(token);
      total += 1;
    }
    return { label, counts, total, size: texts.length };
  });
  const exampleCount = labels.reduce((sum, l) => sum + l.size, 0);

  // Returns the best label, or null when the text has no familiar words.
  function predict(text) {
    const tokens = tokenize(text).filter((t) => vocabulary.has(t));
    if (!tokens.length) return { label: null, confidence: 0 };
    const scores = labels.map(({ label, counts, total, size }) => ({
      label,
      score: tokens.reduce(
        (sum, t) => sum + Math.log(((counts.get(t) || 0) + 0.2) / (total + 0.2 * vocabulary.size)),
        Math.log(size / exampleCount),
      ),
    })).sort((a, b) => b.score - a.score);
    const top = scores[0].score;
    const confidence = 1 / scores.reduce((sum, s) => sum + Math.exp(s.score - top), 0);
    return { label: scores[0].label, confidence };
  }

  return { predict };
}

module.exports = { train, tokenize };
