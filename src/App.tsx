import React, { useEffect, useState } from 'react'
import { v4 as uuidv4 } from 'uuid'

import './styles.css'

type ColumnId = 'contacts' | 'leads' | 'clients' | 'underContract' | 'closed'

type ContactMethod = 'call' | 'text' | 'email'

type ContactHistoryItem = {
  id: string
  date: string
  method: ContactMethod
  notes?: string
}

type Task = {
  id: string
  title: string
  dueDate?: string
  status: 'todo' | 'inprogress' | 'done'
}

type Card = {
  id: string
  name: string
  phone?: string
  email?: string
  lastContact?: ContactHistoryItem
  contactHistory: ContactHistoryItem[]
  propertyNotes?: string
  deadline?: string
  column: ColumnId
  tasks?: Task[]
}

const defaultTasks = [
  'Offer written',
  'Inspection',
  'Appraisal',
  'Loan commitment',
  'Title review',
  'Closing'
]

const initialCards: Card[] = []

export default function App() {
  const [cards, setCards] = useState<Card[]>(() => {
    try {
      const raw = localStorage.getItem('tc:cards')
      return raw ? JSON.parse(raw) : initialCards
    } catch (e) {
      return initialCards
    }
  })

  useEffect(() => {
    localStorage.setItem('tc:cards', JSON.stringify(cards))
  }, [cards])

  function addCard() {
    const id = uuidv4()
    const newCard: Card = {
      id,
      name: 'New Contact',
      contactHistory: [],
      column: 'contacts'
    }
    setCards((c) => [newCard, ...c])
  }

  function deleteCard(id: string) {
    setCards((c) => c.filter((x) => x.id !== id))
  }

  function updateCard(updated: Card) {
    setCards((c) => c.map((x) => (x.id === updated.id ? updated : x)))
  }

  function onDrop(cardId: string, toColumn: ColumnId) {
    const card = cards.find((c) => c.id === cardId)
    if (!card) return
    const updated = { ...card, column: toColumn }
    if (toColumn === 'underContract' && !updated.tasks) {
      updated.tasks = defaultTasks.map((t) => ({
        id: uuidv4(),
        title: t,
        status: 'todo'
      }))
    }
    updateCard(updated)
  }

  return (
    <div className="app">
      <header>
        <h1>Transaction Coordinator (MVP)</h1>
        <div className="controls">
          <button onClick={addCard}>+ New</button>
        </div>
      </header>
      <main>
        <Board cards={cards} onDrop={onDrop} updateCard={updateCard} deleteCard={deleteCard} />
      </main>
    </div>
  )
}

function Board({ cards, onDrop, updateCard, deleteCard }: { cards: Card[]; onDrop: (id: string, col: ColumnId) => void; updateCard: (c: Card) => void; deleteCard: (id: string) => void }) {
  const columns: { id: ColumnId; title: string }[] = [
    { id: 'contacts', title: 'Contacts' },
    { id: 'leads', title: 'Leads' },
    { id: 'clients', title: 'Clients' },
    { id: 'underContract', title: 'Under Contract' },
    { id: 'closed', title: 'Closed' }
  ]

  function allowDrop(e: React.DragEvent) {
    e.preventDefault()
  }

  function handleDrop(e: React.DragEvent, col: ColumnId) {
    const id = e.dataTransfer.getData('text/plain')
    onDrop(id, col)
  }

  const [expandedCardId, setExpandedCardId] = useState<string | null>(null)

  function handleDropAndExpand(cardId: string, col: ColumnId) {
    onDrop(cardId, col)
    if (col === 'underContract') setExpandedCardId(cardId)
    else if (expandedCardId === cardId) setExpandedCardId(null)
  }

  return (
    <div className="board">
      {columns.map((col) => (
        <div className="column" key={col.id} onDragOver={allowDrop} onDrop={(e) => { const id = e.dataTransfer.getData('text/plain'); handleDropAndExpand(id, col.id) }}>
          <h2>{col.title}</h2>
          <div className="column-body">
            {cards.filter((c) => c.column === col.id).map((card) => (
              <CardView
                card={card}
                key={card.id}
                updateCard={updateCard}
                deleteCard={deleteCard}
                expanded={expandedCardId === card.id}
                onToggleExpand={(id) => setExpandedCardId((cur) => (cur === id ? null : id))}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

function CardView({ card, updateCard, deleteCard, expanded, onToggleExpand }: { card: Card; updateCard: (c: Card) => void; deleteCard: (id: string) => void; expanded?: boolean; onToggleExpand?: (id: string) => void }) {
  const [showModal, setShowModal] = useState(false)
  const [showHistory, setShowHistory] = useState(false)
  // per-field inline editing states
  const [editingName, setEditingName] = useState(false)
  const [editingPhone, setEditingPhone] = useState(false)
  const [editingEmail, setEditingEmail] = useState(false)
  const [editingProperty, setEditingProperty] = useState(false)
  const [nameValue, setNameValue] = useState(card.name)
  const [phoneValue, setPhoneValue] = useState(card.phone || '')
  const [emailValue, setEmailValue] = useState(card.email || '')
  const [propertyValue, setPropertyValue] = useState(card.propertyNotes || '')

  useEffect(() => {
    setNameValue(card.name)
    setPhoneValue(card.phone || '')
    setEmailValue(card.email || '')
  setPropertyValue(card.propertyNotes || '')
  }, [card])

  function onDragStart(e: React.DragEvent) {
    e.dataTransfer.setData('text/plain', card.id)
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key.toLowerCase() === 'm') {
      if (card.column === 'underContract') setShowModal(true)
    }
  }

  // collapse on Escape
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape' && expanded && onToggleExpand) onToggleExpand(card.id)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [expanded, onToggleExpand, card.id])

  // outside click handler to collapse when expanded
  const rootRef = React.useRef<HTMLDivElement | null>(null)
  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (!expanded) return
      if (rootRef.current && !rootRef.current.contains(e.target as Node) && onToggleExpand) {
        onToggleExpand(card.id)
      }
    }
    document.addEventListener('click', onDocClick)
    return () => document.removeEventListener('click', onDocClick)
  }, [expanded, onToggleExpand, card.id])

  function saveField<K extends keyof Card>(key: K, value: Card[K]) {
    updateCard({ ...card, [key]: value })
  }

  function formattedDate(d?: string) {
    if (!d) return ''
    return new Date(d).toLocaleDateString()
  }

  function daysSinceLastContact(h?: ContactHistoryItem) {
    if (!h || !h.date) return null
    const d = new Date(h.date)
    const now = new Date()
    return Math.ceil((now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24))
  }

  function iconForMethod(m?: ContactMethod) {
    if (!m) return '—'
    switch (m) {
      case 'call':
        return '📞'
      case 'text':
        return '📱'
      case 'email':
        return '💻'
      default:
        return '—'
    }
  }

  return (
    <div
      ref={rootRef}
      className={`card ${(() => {
        // color by days since last contact: 0-1 green, 2 yellow, 3 orange, 4+ red
        if (card.tasks && card.tasks.every((t) => t.status === 'done')) return 'deadline-green'
        const days = daysSinceLastContact(card.lastContact)
        if (days === null) return 'deadline-white'
        if (days <= 1) return 'deadline-green'
        if (days === 2) return 'deadline-yellow'
        if (days === 3) return 'deadline-orange'
        if (days >= 4) return 'deadline-red'
        return 'deadline-white'
      })()}`}
      tabIndex={0}
      role="article"
      aria-label={`Card for ${card.name}`}
      onKeyDown={onKeyDown}
      draggable
      onDragStart={onDragStart}
      style={{ position: 'relative' }}
    >
  <div className="card-header" onClick={() => onToggleExpand && onToggleExpand(card.id)}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {editingName ? (
            <input
              autoFocus
              value={nameValue}
              onChange={(e) => setNameValue(e.target.value)}
              onBlur={() => { saveField('name', nameValue); setEditingName(false) }}
              onKeyDown={(e) => { if (e.key === 'Enter') { saveField('name', nameValue); setEditingName(false) } }}
            />
          ) : (
            <strong onClick={() => setEditingName(true)} style={{ cursor: 'text' }}>{card.name}</strong>
          )}
        </div>
        <div className="card-controls">
          <button onClick={() => deleteCard(card.id)}>Delete</button>
        </div>
      </div>
      {card.deadline && (
        <div className="card-deadline" style={{ position: 'absolute', right: 8, top: 8, fontSize: 12 }}>
          {(() => {
            const d = daysUntil(card.deadline)
            if (d === null) return ''
            return d >= 0 ? `${d}d` : `-${Math.abs(d)}d`
          })()}
        </div>
      )}
      <div className="card-body" style={{ paddingRight: 48 }}>
        <div>
          {editingPhone ? (
            <input
              autoFocus
              value={phoneValue}
              onChange={(e) => setPhoneValue(e.target.value)}
              onBlur={() => { saveField('phone', phoneValue || undefined); setEditingPhone(false) }}
              onKeyDown={(e) => { if (e.key === 'Enter') { saveField('phone', phoneValue || undefined); setEditingPhone(false) } }}
            />
          ) : (
            <span onClick={() => setEditingPhone(true)} style={{ cursor: 'text' }}>
              {card.phone ? card.phone : <span className="placeholder">Add phone</span>}
            </span>
          )}
          {card.email ? ' • ' : ''}
          {editingEmail ? (
            <input
              autoFocus
              value={emailValue}
              onChange={(e) => setEmailValue(e.target.value)}
              onBlur={() => { saveField('email', emailValue || undefined); setEditingEmail(false) }}
              onKeyDown={(e) => { if (e.key === 'Enter') { saveField('email', emailValue || undefined); setEditingEmail(false) } }}
            />
          ) : (
            <span onClick={() => setEditingEmail(true)} style={{ cursor: 'text' }}>
              {card.email ? card.email : <span className="placeholder">Add email</span>}
            </span>
          )}
        </div>
        <div>
          <button aria-label="Open contact history" className="linkish" onClick={() => setShowHistory(true)} style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}>
            {card.lastContact ? `${iconForMethod(card.lastContact.method)} ${formattedDate(card.lastContact.date)}` : '—'}
          </button>
        </div>
        <div>
          {editingProperty ? (
            <input
              autoFocus
              value={propertyValue}
              onChange={(e) => setPropertyValue(e.target.value)}
              onBlur={() => { saveField('propertyNotes', propertyValue || undefined); setEditingProperty(false) }}
              onKeyDown={(e) => { if (e.key === 'Enter') { saveField('propertyNotes', propertyValue || undefined); setEditingProperty(false) } }}
            />
          ) : (
            <span onClick={() => setEditingProperty(true)} style={{ cursor: 'text' }}>Property: {card.propertyNotes || '-'}</span>
          )}
        </div>
  {/* deadline removed from main card per request */}
      </div>
      {card.column === 'underContract' && (
        <div className="inner-kanban-preview">
          <small>Under Contract Tasks: {card.tasks?.length || 0}</small>
          <button onClick={() => setShowModal(true)}>Open</button>
        </div>
      )}

  {/* per-field inline editing replaces the old global editor */}

      {showModal && card.tasks && (
        <Modal onClose={() => setShowModal(false)}>
          <InnerKanban card={card} updateCard={updateCard} />
        </Modal>
      )}

      {showHistory && (
        <Modal onClose={() => setShowHistory(false)}>
          <ContactHistoryEditor
            card={card}
            onClose={() => setShowHistory(false)}
            onAdd={(entry) => {
              const updatedHistory = [entry, ...(card.contactHistory || [])]
              const updatedCard = { ...card, contactHistory: updatedHistory, lastContact: entry }
              updateCard(updatedCard)
            }}
            onUpdate={(entry) => {
              const updatedHistory = (card.contactHistory || []).map((h) => (h.id === entry.id ? entry : h))
              const updatedCard = { ...card, contactHistory: updatedHistory, lastContact: card.lastContact && card.lastContact.id === entry.id ? entry : card.lastContact }
              updateCard(updatedCard)
            }}
          />
        </Modal>
      )}
    </div>
  )
}

function ContactHistoryEditor({ card, onClose, onAdd, onUpdate }: { card: Card; onClose: () => void; onAdd: (h: ContactHistoryItem) => void; onUpdate: (h: ContactHistoryItem) => void }) {
  const [date, setDate] = useState<string>(new Date().toISOString().slice(0, 10))
  const [method, setMethod] = useState<ContactMethod>('call')
  const [notes, setNotes] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)

  function submit() {
    if (editingId) {
      const entry: ContactHistoryItem = { id: editingId, date, method, notes }
      onUpdate(entry)
      setEditingId(null)
      onClose()
      return
    }
    const entry: ContactHistoryItem = { id: uuidv4(), date, method, notes }
    onAdd(entry)
    onClose()
  }

  return (
    <div>
      <h4 style={{ margin: '6px 0' }}>Contact history — {card.name}</h4>
      <div style={{ marginBottom: 12 }}>
        {(card.contactHistory || []).map((h) => (
          <div key={h.id} style={{ borderBottom: '1px solid #eee', padding: '6px 0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div><strong>{new Date(h.date).toLocaleDateString()}</strong> {h.method === 'call' ? '📞' : h.method === 'text' ? '📱' : '💻'}</div>
              <div style={{ fontSize: 13, color: '#333' }}>{h.notes}</div>
            </div>
            <div style={{ marginLeft: 8 }}>
              <button onClick={() => { setEditingId(h.id); setDate(h.date); setMethod(h.method); setNotes(h.notes || '') }}>Edit</button>
            </div>
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        <select value={method} onChange={(e) => setMethod(e.target.value as ContactMethod)}>
          <option value="call">Call</option>
          <option value="text">Text</option>
          <option value="email">Email</option>
        </select>
        <button onClick={submit}>{editingId ? 'Save' : 'Add'}</button>
        <button onClick={onClose}>Close</button>
      </div>
      <textarea placeholder="Notes" value={notes} onChange={(e) => setNotes(e.target.value)} style={{ width: '100%', minHeight: 80 }} />
    </div>
  )
}

function Modal({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>
          ×
        </button>
        {children}
      </div>
    </div>
  )
}

function InnerKanban({ card, updateCard }: { card: Card; updateCard: (c: Card) => void }) {
  const [local, setLocal] = useState(card.tasks || [])

  useEffect(() => {
    setLocal(card.tasks || [])
  }, [card.tasks])

  function moveTask(id: string, to: 'todo' | 'inprogress' | 'done') {
    const updated = local.map((t) => (t.id === id ? { ...t, status: to } : t))
    setLocal(updated)
    updateCard({ ...card, tasks: updated })
  }

  function addTask() {
    const t = { id: uuidv4(), title: 'New Task', status: 'todo' as const }
    const updated = [t, ...local]
    setLocal(updated)
    updateCard({ ...card, tasks: updated })
  }

  return (
    <div className="inner-kanban">
      <h3>{card.name} — Transaction Tasks</h3>
      <div className="inner-controls">
        <button onClick={addTask}>Add Task</button>
      </div>
      <div className="inner-columns">
        <div>
          <h4>To Do</h4>
          {local.filter((t) => t.status === 'todo').map((t) => (
            <div key={t.id} className="task">
              <input value={t.title} onChange={(e) => { const updated = local.map(x=> x.id===t.id?{...x,title:e.target.value}:x); setLocal(updated); updateCard({...card,tasks:updated}) }} />
              <input type="date" value={t.dueDate || ''} onChange={(e) => { const updated = local.map(x=> x.id===t.id?{...x,dueDate:e.target.value}:x); setLocal(updated); updateCard({...card,tasks:updated}) }} />
              <button onClick={() => moveTask(t.id, 'inprogress')}>Start</button>
            </div>
          ))}
        </div>
        <div>
          <h4>In Progress</h4>
          {local.filter((t) => t.status === 'inprogress').map((t) => (
            <div key={t.id} className="task">
              <input value={t.title} onChange={(e) => { const updated = local.map(x=> x.id===t.id?{...x,title:e.target.value}:x); setLocal(updated); updateCard({...card,tasks:updated}) }} />
              <input type="date" value={t.dueDate || ''} onChange={(e) => { const updated = local.map(x=> x.id===t.id?{...x,dueDate:e.target.value}:x); setLocal(updated); updateCard({...card,tasks:updated}) }} />
              <button onClick={() => moveTask(t.id, 'done')}>Done</button>
            </div>
          ))}
        </div>
        <div>
          <h4>Done</h4>
          {local.filter((t) => t.status === 'done').map((t) => (
            <div key={t.id} className="task done">
              <input value={t.title} onChange={(e) => { const updated = local.map(x=> x.id===t.id?{...x,title:e.target.value}:x); setLocal(updated); updateCard({...card,tasks:updated}) }} />
              <input type="date" value={t.dueDate || ''} onChange={(e) => { const updated = local.map(x=> x.id===t.id?{...x,dueDate:e.target.value}:x); setLocal(updated); updateCard({...card,tasks:updated}) }} />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
