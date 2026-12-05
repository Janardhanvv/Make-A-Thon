// Reports every group whose terms appear in the text. It does not guess: a wrong
// link could hide, or reveal, a notice against the patient's wishes.
function train(examples) {
  const groups = Object.entries(examples).map(([label, terms]) => ({
    label,
    pattern: new RegExp(`\\b(${terms.join('|')})`, 'i'),
  }));
  return {
    predict: (text) => ({
      labels: groups.filter((g) => g.pattern.test(String(text))).map((g) => g.label),
      confidence: 1,
    }),
  };
}

export default { train }
