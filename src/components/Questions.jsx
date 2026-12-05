import { useState } from 'react'

const DOCTORS = ['Urology', 'Orthopedics', 'Primary Care', 'Radiology']

export default function Questions({ questions, setQuestions }) {
  const [text, setText] = useState('')
  const [doctor, setDoctor] = useState(DOCTORS[0])

  function add(e) {
    e.preventDefault()
    if (!text.trim()) return
    setQuestions([...questions, { id: `q${Date.now()}`, doctor, text: text.trim(), done: false }])
    setText('')
  }

  function toggle(id) {
    setQuestions(questions.map(q => (q.id === id ? { ...q, done: !q.done } : q)))
  }

  // group by doctor so each visit has its own list
  const groups = DOCTORS.map(d => ({ d, items: questions.filter(q => q.doctor === d) })).filter(g => g.items.length)

  return (
    <div>
      <h1 className="page-title">Questions for my doctors</h1>

      <form className="card add" onSubmit={add}>
        <input value={text} onChange={e => setText(e.target.value)} placeholder="Type a question..." />
        <div className="add-row">
          <select value={doctor} onChange={e => setDoctor(e.target.value)}>
            {DOCTORS.map(d => <option key={d}>{d}</option>)}
          </select>
          <button type="submit" className="primary">Add</button>
        </div>
      </form>

      {groups.map(g => (
        <section key={g.d}>
          <h2>{g.d}</h2>
          {g.items.map(q => (
            <label key={q.id} className={`card q ${q.done ? 'done' : ''}`}>
              <input type="checkbox" checked={q.done} onChange={() => toggle(q.id)} />
              <span>{q.text}</span>
            </label>
          ))}
        </section>
      ))}
    </div>
  )
}
