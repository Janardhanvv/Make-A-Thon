import { useEffect, useRef, useState } from 'react'

// Proof of concept: one tap plays the speaker's side of a scripted exchange,
// pausing while the presenter says the patient's lines. Nothing listens.
const ASK_PAUSE = 4000 // "Hey Waypoint, do I have any new updates?"
const YES_PAUSE = 3000 // "Yes."

const OFFER = ['Yes, you have one new update. Would you like me to read it out loud?']
// One entry per sentence; some browsers cut off a single long utterance.
const UPDATE = [
  'You have a thyroid ultrasound scheduled for Saturday, December twelfth.',
  'It was ordered by your primary care doctor.',
  'This is a reminder only, with no test results.',
  "That's the end of your update.",
]

export default function SpeakerDemo() {
  const [running, setRunning] = useState(false)
  const run = useRef(0) // Changes on stop, so late callbacks do nothing.
  const timer = useRef(null)
  const lines = useRef([]) // Keeps utterances alive until they finish.
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window

  function stop() {
    run.current += 1
    clearTimeout(timer.current)
    window.speechSynthesis?.cancel()
    setRunning(false)
  }
  useEffect(() => stop, [])

  function say(sentences, then) {
    const id = run.current
    lines.current = sentences.map(text => {
      const line = new window.SpeechSynthesisUtterance(text)
      line.lang = 'en-US'
      line.rate = 0.95
      return line
    })
    lines.current.at(-1).onend = () => { if (run.current === id) then() }
    lines.current.forEach(line => window.speechSynthesis.speak(line))
  }

  function wait(ms, then) {
    timer.current = setTimeout(then, ms)
  }

  function start() {
    stop()
    setRunning(true)
    // A silent line during the tap lets phones speak again after the pause.
    window.speechSynthesis.speak(new window.SpeechSynthesisUtterance(' '))
    wait(ASK_PAUSE, () => say(OFFER, () => wait(YES_PAUSE, () => say(UPDATE, () => setRunning(false)))))
  }

  if (!supported) return null
  return (
    <button className="ghost wide" disabled onClick={running ? stop : start}>
      {running ? 'Stop spoken notifications' : 'Enable spoken notifications'}
    </button>
  )
}
