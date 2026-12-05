// Summaries are fixed sentences chosen by topic. The original text is never
// copied into a summary, so results, values and diagnoses cannot leak through.
// Order matters: the first matching rule wins.
const RULES = [
  {
    category: 'Imaging',
    pattern: /\b(x-?ray|mri|ct scan|ultrasound|mammogram|imaging|radiology)\b/i,
    summary: 'This is about an imaging study, such as a scan or X-ray.',
  },
  {
    category: 'Test result',
    pattern: /\b(test|lab|labs|results?|panel|biopsy|blood ?work|screening)\b/i,
    summary: 'This is about a medical test or its results.',
  },
  {
    category: 'Prescription',
    pattern: /\b(prescriptions?|refills?|pharmacy|medications?)\b/i,
    summary: 'This is about a prescription or medication.',
  },
  {
    category: 'Appointment',
    pattern: /\b(appointment|visit|schedul\w*|reschedul\w*|check-?in)\b/i,
    summary: 'This is about an appointment.',
  },
  {
    category: 'Billing',
    pattern: /\b(bill|billing|statement|payment|balance|insurance|amount due)\b/i,
    summary: 'This is about a bill, payment or insurance.',
  },
  {
    category: 'Message',
    pattern: /\b(message|care team)\b/i,
    summary: 'Your care team sent you a message.',
  },
];

const FALLBACK = {
  category: 'Other',
  summary: 'We could not tell what this is about. Open the original to check.',
};

const CALLBACK = /\b(call (us |me )?back|return (my|our|this) call|give (us|me) a call|please call)\b/i;

function summarize(item) {
  const text = String(item.text || '');
  const rule = RULES.find((r) => r.pattern.test(text)) || FALLBACK;
  // The original text is deliberately left out of what we return.
  return {
    id: item.id,
    source: item.source,
    from: item.from,
    date: item.date,
    category: rule.category,
    summary: rule.summary,
    needsCallback: CALLBACK.test(text),
  };
}

module.exports = { summarize };
