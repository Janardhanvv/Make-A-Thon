import { useState } from 'react'

function MyQuestion({ question, update }) {
  const [editing, setEditing] = useState(false)
  const [answer, setAnswer] = useState(question.answer)
  function save(event) {
    event.preventDefault()
    update({ type: 'answer', id: question.id, answer: answer.trim() })
    setEditing(false)
  }
  return (
    <article className="question-entry">
      <strong>{question.text}</strong>
      {question.answer && <p>My notes · {question.answer}</p>}
      {editing ? (
        <form className="handoff-form" onSubmit={save}>
          <label>What I heard<textarea maxLength={1000} value={answer} onChange={e => setAnswer(e.target.value)} /></label>
          <div className="actions">
            <button className="ghost">Save notes</button>
            <button type="button" className="link" onClick={() => setEditing(false)}>Cancel</button>
          </div>
        </form>
      ) : (
        <button className="link" onClick={() => { setAnswer(question.answer); setEditing(true) }}>
          {question.answer ? 'Edit my notes' : 'Add notes from the conversation'}
        </button>
      )}
    </article>
  )
}

export default function ItemDetail({ item, explain, questions, update, onBack }) {
  const [showPlain, setShowPlain] = useState(explain)
  const [text, setText] = useState('')
  const [feedback, setFeedback] = useState('')
  const own = questions.filter(q => q.itemId === item.id)

  function add(event) {
    event.preventDefault()
    if (!text.trim()) return
    update({ type: 'add-question', question: { id: globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2), itemId: item.id, text: text.trim(), answer: '' } })
    setText('')
    setFeedback('Question saved to this report.')
  }
  return (
    <div>
      <button className="back" onClick={onBack}>‹ Back</button>
      <p className="muted">{item.source} · {item.date}</p>
      <h1 className="page-title">{item.title}</h1>
      <section className="card">
        <p className="label">Example source document</p>
        <pre className="original">{item.original}</pre>
      </section>
      {item.plain && (showPlain ? (
        <section className="card soft">
          <p className="label">Plain-language example</p>
          <p>{item.plain}</p>
          <button className="link" onClick={() => setShowPlain(false)}>Hide explanation</button>
        </section>
      ) : (
        <button className="ghost wide" onClick={() => setShowPlain(true)}>Show plain-language example</button>
      ))}
      {item.ask && (
        <section className="card">
          <p className="label">Questions you might ask your doctor</p>
          <ul>{item.ask.map(q => <li key={q}>{q}</li>)}</ul>
        </section>
      )}
      <section className="card">
        <h2>My questions</h2>
        {own.map(q => <MyQuestion key={q.id} question={q} update={update} />)}
        <form className="handoff-form" onSubmit={add}>
          <label>Question for my next conversation
            <textarea required maxLength={500} value={text} onChange={e => setText(e.target.value)} />
          </label>
          <p className="muted">Use fictional details. Questions stay in this browser.</p>
          <button className="ghost">Save question</button>
        </form>
        <p className="ok-text" role="status">{feedback}</p>
      </section>
    </div>
  )
}
