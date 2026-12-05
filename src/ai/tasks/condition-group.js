// Which health areas a diagnosis name or a notice mentions.
export default {
  model: 'term-match',
  minConfidence: 0,
  format: ({ labels }) => labels,
};
