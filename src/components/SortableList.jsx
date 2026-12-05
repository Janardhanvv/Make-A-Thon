import { useRef, useState } from 'react'

// Drag the handle to reorder. Uses pointer events, so it works with a mouse and on phones.
// Arrow buttons give the same control from the keyboard.
export default function SortableList({ items, onReorder, renderItem, label }) {
  const [dragging, setDragging] = useState(null)
  const [preview, setPreview] = useState(null)
  const refs = useRef({})
  const list = preview || items

  function start(event, id) {
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    setDragging(id)
    setPreview(items)
  }

  function move(event) {
    if (!dragging) return
    const y = event.clientY
    const others = list.filter(item => item.id !== dragging)
    let index = others.length
    for (let i = 0; i < others.length; i++) {
      const box = refs.current[others[i].id]?.getBoundingClientRect()
      if (box && y < box.top + box.height / 2) { index = i; break }
    }
    const moved = list.find(item => item.id === dragging)
    const next = [...others.slice(0, index), moved, ...others.slice(index)]
    if (next.some((item, i) => item.id !== list[i].id)) setPreview(next)
  }

  function end() {
    if (dragging && preview) onReorder(preview.map(item => item.id))
    setDragging(null)
    setPreview(null)
  }

  function step(i, dir) {
    const j = i + dir
    if (j < 0 || j >= items.length) return
    const next = [...items]
    ;[next[i], next[j]] = [next[j], next[i]]
    onReorder(next.map(item => item.id))
  }

  return (
    <div className="sortable" aria-label={label}>
      {list.map((item, i) => (
        <div key={item.id} ref={el => { refs.current[item.id] = el }}
          className={'sortable-item' + (dragging === item.id ? ' dragging' : '')}>
          <button type="button" className="drag-handle" aria-label={'Drag to reorder ' + (item.label || '')}
            onPointerDown={e => start(e, item.id)} onPointerMove={move} onPointerUp={end} onPointerCancel={end}>
            <span aria-hidden="true">⋮⋮</span>
          </button>
          <div className="sortable-body">{renderItem(item, i)}</div>
          <div className="sortable-arrows">
            <button type="button" className="icon-btn" aria-label={'Move ' + (item.label || '') + ' up'} onClick={() => step(i, -1)} disabled={i === 0}>▲</button>
            <button type="button" className="icon-btn" aria-label={'Move ' + (item.label || '') + ' down'} onClick={() => step(i, 1)} disabled={i === list.length - 1}>▼</button>
          </div>
        </div>
      ))}
    </div>
  )
}
