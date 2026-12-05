const ai = require('../ai');

const CALLBACK = /\b(call (us |me )?back|return (my|our|this) call|give (us|me) a call|please call)\b/i;

function summarize(item) {
  const text = String(item.text || '');
  // The original text is deliberately left out of what we return.
  return {
    id: item.id,
    source: item.source,
    from: item.from,
    date: item.date,
    ...ai.run('notice-category', text),
    needsCallback: CALLBACK.test(text),
  };
}

module.exports = { summarize };
