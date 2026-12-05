// Says what a notice or voicemail is about. The model only picks a topic; the
// sentence shown is fixed, so results from the original text cannot leak.
const TOPICS = {
  imaging: ['Imaging', 'This is about an imaging study, such as a scan or X-ray.'],
  test: ['Test result', 'This is about a medical test or its results.'],
  prescription: ['Prescription', 'This is about a prescription or medication.'],
  appointment: ['Appointment', 'This is about an appointment.'],
  message: ['Message', 'Your care team sent you a message.'],
};

const UNSURE = ['Other', 'We could not tell what this is about. Open the original to check.'];

export default {
  TOPICS,
  model: 'naive-bayes',
  minConfidence: 0.5,
  format({ label }) {
    const [category, summary] = TOPICS[label] || UNSURE;
    return { type: TOPICS[label] ? label : 'other', category, summary };
  },
};
