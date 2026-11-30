import React, { useEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Activity, ArrowDownLeft, ArrowUpRight, AudioLines, Bell, Check, CheckCircle2,
  ChevronDown, CircleHelp, Clock3, Command, CreditCard, IndianRupee, Languages,
  LayoutDashboard, ListFilter, Mic, MicOff, MoreHorizontal, Plus, Search,
  Send, Settings2, ShieldCheck, Sparkles, Store, Trash2, Users, Volume2,
  Wallet, X, Undo2, MessageCircle, CalendarDays
} from 'lucide-react'
import './styles.css'

const STORAGE_KEY = 'bol-bill-v1'
const today = () => new Date().toISOString().slice(0, 10)
const money = value => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value || 0)
const initialCustomers = [
  { id: 'c1', name: 'Ramesh Kumar', nickname: 'Ramesh', aliases: ['రమేష్', 'రమేష్ కుమార్'], phone: '98765 43210', note: 'Near temple', createdAt: today() },
  { id: 'c2', name: 'Sita Devi', nickname: 'Sita', aliases: ['సీత', 'సీతా దేవి'], phone: '98765 12340', note: 'Regular customer', createdAt: today() },
  { id: 'c3', name: 'Arjun Rao', nickname: 'Arjun', aliases: ['అర్జున్'], phone: '99887 76655', note: 'Next street', createdAt: today() },
  { id: 'c4', name: 'Lakshmi', nickname: 'Lakshmi aunty', aliases: ['లక్ష్మి'], phone: '91234 56780', note: 'Apartment 2B', createdAt: today() },
  { id: 'c5', name: 'Mohammed Imran', nickname: 'Imran', aliases: ['ఇమ్రాన్'], phone: '90000 12345', note: 'Opposite bakery', createdAt: today() }
]
const initialTransactions = [
  { id: 't1', customerId: 'c1', type: 'credit', amount: 500, note: 'Groceries', date: today(), createdAt: Date.now() - 3600000, confirmed: true },
  { id: 't2', customerId: 'c2', type: 'credit', amount: 320, note: 'Monthly essentials', date: today(), createdAt: Date.now() - 7200000, confirmed: true },
  { id: 't3', customerId: 'c1', type: 'payment', amount: 200, note: 'Cash payment', date: today(), createdAt: Date.now() - 5400000, confirmed: true },
  { id: 't4', customerId: 'c3', type: 'credit', amount: 850, note: 'Household items', date: today(), createdAt: Date.now() - 1800000, confirmed: true },
  { id: 't5', customerId: 'c4', type: 'payment', amount: 400, note: 'UPI payment', date: today(), createdAt: Date.now() - 900000, confirmed: true },
]
function loadStore() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY))
    if (saved?.customers && saved?.transactions) return saved
  } catch { /* Use safe sample data when storage is unavailable or invalid. */ }
  return { customers: initialCustomers, transactions: initialTransactions }
}
function getBalance(customerId, transactions) {
  return transactions.filter(t => t.customerId === customerId).reduce((sum, t) => sum + (t.type === 'credit' ? t.amount : -t.amount), 0)
}
function parseAmount(text) {
  const match = text.match(/(?:₹|rs\.?\s*)?([0-9]+(?:,[0-9]{3})*(?:\.[0-9]{1,2})?)/i)
  return match ? Number(match[1].replaceAll(',', '')) : null
}
function findCustomer(text, customers) {
  const clean = text.toLowerCase()
  return customers.find(c => clean.includes(c.name.toLowerCase()) || clean.includes(c.nickname.toLowerCase()) || (c.aliases || []).some(alias => clean.includes(alias.toLowerCase()))) || null
}
function parseCommand(text, customers) {
  const amount = parseAmount(text)
  const customer = findCustomer(text, customers)
  const lower = text.toLowerCase()
  if (!customer) return { error: 'I could not identify that customer. Please say their saved name, or choose a customer manually.' }
  if (/how much|balance|kitna|kitne|baaki|outstanding|owe|due|ఎంత|బాకీ|మిగిలింది/.test(lower) && !/add|credit|udhaar|payment|paid|jama|అప్పు|జమ|రాయండి/.test(lower)) return { action: 'balance', customer }
  if (!amount || amount <= 0) return { error: 'I heard the customer, but not a clear amount. Please say the amount again.' }
  if (/paid|payment|jama|de diye|receive|received|pay(?:ment)?|చెల్లించారు|కట్టారు|ఇచ్చారు/.test(lower)) return { action: 'payment', customer, amount }
  if (/add|credit|udhaar|likho|jodo|account mein|అప్పు|జమ|రాయండి|ఖాతాలో/.test(lower)) return { action: 'credit', customer, amount }
  return { error: 'Try saying “Add 240 rupees credit to Ramesh” or “Ramesh paid 300 rupees”.' }
}

function App() {
  const [store, setStore] = useState(loadStore)
  const [active, setActive] = useState('voice')
  const [query, setQuery] = useState('')
  const [listFilter, setListFilter] = useState('all')
  const [language, setLanguage] = useState('hi-IN')
  const [listening, setListening] = useState(false)
  const [transcript, setTranscript] = useState('')
  const [message, setMessage] = useState('Namaste! Tell me what happened at the counter.')
  const [pending, setPending] = useState(null)
  const [modal, setModal] = useState('')
  const [selectedCustomer, setSelectedCustomer] = useState(null)
  const [newCustomer, setNewCustomer] = useState({ name: '', phone: '', note: '' })
  const [manualEntry, setManualEntry] = useState({ customerId: '', type: 'credit', amount: '', note: '' })
  const [toast, setToast] = useState('')
  const recognitionRef = useRef(null)

  useEffect(() => { localStorage.setItem(STORAGE_KEY, JSON.stringify(store)) }, [store])
  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(''), 2800)
    return () => clearTimeout(timer)
  }, [toast])
  const balances = useMemo(() => store.customers.map(c => ({ ...c, balance: getBalance(c.id, store.transactions) })), [store])
  const totalOutstanding = balances.reduce((sum, c) => sum + c.balance, 0)
  const todayTransactions = store.transactions.filter(t => t.date === today())
  const todayCredit = todayTransactions.filter(t => t.type === 'credit').reduce((s, t) => s + t.amount, 0)
  const todayPayments = todayTransactions.filter(t => t.type === 'payment').reduce((s, t) => s + t.amount, 0)
  const customerName = id => store.customers.find(c => c.id === id)?.name || 'Unknown customer'
  const filteredCustomers = balances.filter(c => `${c.name} ${c.nickname} ${c.phone}`.toLowerCase().includes(query.toLowerCase()))
  const filteredTransactions = [...store.transactions].filter(t => {
    const matchesSearch = `${customerName(t.customerId)} ${t.note}`.toLowerCase().includes(query.toLowerCase())
    return matchesSearch && (listFilter === 'all' || t.type === listFilter)
  }).sort((a, b) => b.createdAt - a.createdAt)

  function speak(text) {
    if (!('speechSynthesis' in window)) return
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = language
    utterance.rate = 0.94
    window.speechSynthesis.speak(utterance)
  }
  function stopListening() {
    recognitionRef.current?.stop()
    setListening(false)
  }
  function startListening() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) {
      setMessage('Voice recognition is not available in this browser. Use the text command box below.')
      setToast('Try Chrome or use text input.')
      return
    }
    const recognition = new SpeechRecognition()
    recognition.lang = language
    recognition.interimResults = true
    recognition.continuous = false
    recognitionRef.current = recognition
    setTranscript('')
    setListening(true)
    setMessage('Listening… speak naturally.')
    recognition.onresult = event => {
      let finalText = ''
      let interim = ''
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) finalText += event.results[i][0].transcript
        else interim += event.results[i][0].transcript
      }
      setTranscript(finalText || interim)
      if (finalText) handleCommand(finalText)
    }
    recognition.onerror = event => {
      setListening(false)
      setMessage(event.error === 'not-allowed' ? 'Microphone permission was blocked. Allow microphone access or type a command.' : 'I did not catch that. Please try again or type your command.')
    }
    recognition.onend = () => setListening(false)
    try { recognition.start() } catch { setListening(false); setMessage('Microphone could not start. Please try again.') }
  }
  function handleCommand(rawText) {
    const result = parseCommand(rawText, store.customers)
    setTranscript(rawText)
    if (result.error) { setMessage(result.error); speak(result.error); return }
    if (result.action === 'balance') {
      const balance = getBalance(result.customer.id, store.transactions)
      const answer = `${result.customer.name} has an outstanding balance of ${money(balance)}.`
      setMessage(answer)
      speak(answer)
      setSelectedCustomer(result.customer.id)
      return
    }
    setPending({ ...result, sourceText: rawText })
    const actionText = result.action === 'credit' ? 'add credit' : 'record a payment'
    const confirmation = `Please confirm: ${actionText} of ${money(result.amount)} for ${result.customer.name}?`
    setMessage(confirmation)
    speak(confirmation)
  }
  function confirmPending() {
    if (!pending) return
    const transaction = {
      id: `t${Date.now()}`, customerId: pending.customer.id, type: pending.action,
      amount: pending.amount, note: pending.action === 'credit' ? 'Voice credit entry' : 'Voice payment entry',
      date: today(), createdAt: Date.now(), confirmed: true
    }
    setStore(prev => ({ ...prev, transactions: [...prev.transactions, transaction] }))
    const result = pending.action === 'credit' ? `Done. ${money(pending.amount)} credit added for ${pending.customer.name}.` : `Done. ${money(pending.amount)} payment recorded for ${pending.customer.name}.`
    setMessage(result)
    speak(result)
    setPending(null)
    setToast('Transaction saved successfully')
  }
  function cancelPending() { setPending(null); setMessage('No changes made. What would you like to do next?'); setToast('Transaction cancelled') }
  function addCustomer(event) {
    event.preventDefault()
    if (!newCustomer.name.trim()) return
    const customer = { id: `c${Date.now()}`, name: newCustomer.name.trim(), nickname: newCustomer.name.trim().split(' ')[0], phone: newCustomer.phone.trim(), note: newCustomer.note.trim(), createdAt: today() }
    setStore(prev => ({ ...prev, customers: [...prev.customers, customer] }))
    setNewCustomer({ name: '', phone: '', note: '' })
    setModal('')
    setToast('Customer added')
  }
  function addManualTransaction(event) {
    event.preventDefault()
    const amount = Number(manualEntry.amount)
    if (!manualEntry.customerId || !amount || amount <= 0) return
    const transaction = { id: `t${Date.now()}`, customerId: manualEntry.customerId, type: manualEntry.type, amount, note: manualEntry.note.trim() || 'Manual entry', date: today(), createdAt: Date.now(), confirmed: true }
    setStore(prev => ({ ...prev, transactions: [...prev.transactions, transaction] }))
    setManualEntry({ customerId: '', type: 'credit', amount: '', note: '' })
    setModal('')
    setToast('Ledger entry saved')
  }
  function undoTransaction(id) {
    const target = store.transactions.find(t => t.id === id)
    if (!target || !window.confirm(`Delete this ${target.type} entry of ${money(target.amount)}? This will change the customer's balance.`)) return
    setStore(prev => ({ ...prev, transactions: prev.transactions.filter(t => t.id !== id) }))
    setToast('Entry removed and balance recalculated')
  }
  function resetDemo() {
    if (!window.confirm('Reset all data to the original demo customers and transactions?')) return
    setStore({ customers: initialCustomers, transactions: initialTransactions })
    setToast('Demo data restored')
  }
  const navItems = [
    { id: 'voice', label: 'Voice Assistant', icon: AudioLines },
    { id: 'customers', label: 'Customers', icon: Users },
    { id: 'ledger', label: 'Udhaar Ledger', icon: Wallet },
    { id: 'summary', label: 'Daily Summary', icon: LayoutDashboard },
  ]

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><AudioLines size={22}/></div><div><strong>BOL BILL</strong><span>YOUR VOICE. YOUR LEDGER.</span></div></div>
      <div className="shop-switch"><div className="shop-icon"><Store size={18}/></div><div><b>Sri Lakshmi Stores</b><small>Kirna shop account</small></div><ChevronDown size={15}/></div>
      <div className="nav-label">WORKSPACE</div>
      <nav>{navItems.map(item => <button key={item.id} className={`nav-item ${active === item.id ? 'active' : ''}`} onClick={() => { setActive(item.id); setQuery('') }}><item.icon size={18}/><span>{item.label}</span>{item.id === 'voice' && <i className="live-dot"/>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="privacy-note"><ShieldCheck size={17}/><div><b>Your data stays here</b><small>Saved on this device</small></div></div><button className="nav-item" onClick={resetDemo}><Settings2 size={18}/><span>Reset demo data</span></button><div className="profile"><div className="avatar">SK</div><div><b>Shopkeeper</b><small>Owner account</small></div><MoreHorizontal size={18}/></div></div>
    </aside>
    <main className="main-area">
      <header className="topbar"><div className="mobile-brand"><div className="brand-mark"><AudioLines size={19}/></div><b>BOL BILL</b></div><div className="breadcrumb">Sri Lakshmi Stores <span>/</span> {navItems.find(n => n.id === active)?.label}</div><div className="top-actions"><span className="sync-pill"><span/> Saved locally</span><button className="icon-button" title="Notifications"><Bell size={18}/></button><div className="avatar small">SK</div></div></header>
      <div className="content-wrap">
        <section className="welcome-row"><div><div className="eyebrow"><Sparkles size={14}/> SIMPLE BOOKKEEPING, BY VOICE</div><h1>{active === 'voice' ? 'Your counter. Your voice.' : navItems.find(n => n.id === active)?.label}</h1><p>{active === 'voice' ? 'Keep serving customers. Bol Bill will take care of the hisaab.' : active === 'customers' ? 'Know every customer and what is still outstanding.' : active === 'ledger' ? 'Every credit and payment, in one clear place.' : 'A simple picture of how your shop is doing today.'}</p></div><div className="date-chip"><CalendarDays size={16}/>{new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</div></section>
        <section className="stats-grid">
          <StatCard icon={Wallet} label="Total outstanding" value={money(totalOutstanding)} hint={`${balances.filter(c => c.balance > 0).length} customers have dues`} tone="violet"/>
          <StatCard icon={ArrowUpRight} label="Credit given today" value={money(todayCredit)} hint="New udhaar entries" tone="orange"/>
          <StatCard icon={ArrowDownLeft} label="Payments received" value={money(todayPayments)} hint="Collected today" tone="green"/>
          <StatCard icon={Users} label="Total customers" value={store.customers.length} hint="In your customer book" tone="blue"/>
        </section>

        {active === 'voice' && <section className="voice-layout">
          <div className="panel voice-panel"><div className="panel-heading"><div><div className="section-kicker">VOICE DESK</div><h2>Talk to your ledger</h2></div><div className="secure-label"><ShieldCheck size={14}/> Confirmation required</div></div>
            <div className={`voice-orb-wrap ${listening ? 'is-listening' : ''}`}><div className="voice-orb-glow"/><button className="voice-orb" onClick={listening ? stopListening : startListening} aria-label={listening ? 'Stop listening' : 'Start voice command'}>{listening ? <AudioLines size={36}/> : <Mic size={36}/>}</button><span className="orb-caption">{listening ? 'LISTENING…' : 'TAP TO SPEAK'}</span></div>
            <div className="assistant-status"><span className={listening ? 'status-dot listening' : 'status-dot'}/>{listening ? 'I’m listening. Go ahead.' : 'Ready when you are'}</div>
            <div className="language-select"><Languages size={16}/><span>Speak in</span><select value={language} onChange={e => setLanguage(e.target.value)}><option value="hi-IN">Hindi / Hinglish</option><option value="te-IN">Telugu</option><option value="en-IN">English (India)</option></select></div>
            <div className="transcript-box"><div className="transcript-label">WHAT I HEARD</div><p>{transcript || 'Your spoken command will appear here…'}</p></div>
            <div className="assistant-message"><div className="assistant-avatar"><AudioLines size={17}/></div><div><b>Bol Bill</b><p>{message}</p></div><button className="sound-button" onClick={() => speak(message)} title="Read response aloud"><Volume2 size={17}/></button></div>
            {pending && <div className="confirm-card"><div className="confirm-top"><div className="confirm-icon"><ShieldCheck size={18}/></div><div><b>Confirm this transaction</b><small>Nothing is saved until you approve.</small></div></div><div className="confirm-detail"><span>{pending.action === 'credit' ? 'ADD CREDIT' : 'PAYMENT RECEIVED'}</span><strong>{money(pending.amount)}</strong><small>For {pending.customer.name}</small></div><div className="confirm-actions"><button className="btn-secondary" onClick={cancelPending}>Cancel</button><button className="btn-primary" onClick={confirmPending}><Check size={16}/> Confirm & save</button></div></div>}
            <div className="text-command"><div className="input-with-icon"><Command size={16}/><input value={transcript} onChange={e => setTranscript(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleCommand(transcript)} placeholder="Or type: Add 240 rupees to Ramesh…"/><button onClick={() => handleCommand(transcript)} disabled={!transcript.trim()}><Send size={16}/></button></div><small>Voice not working? Type a command and press Enter.</small></div>
          </div>
          <div className="right-column"><div className="panel quick-panel"><div className="panel-heading"><div><div className="section-kicker">TRY SAYING</div><h2>Quick commands</h2></div><CircleHelp size={18} className="muted-icon"/></div><div className="command-list"><CommandExample text="Ramesh ke account mein 240 rupaye udhaar likho" tag="Add credit" onClick={() => { setTranscript('Ramesh ke account mein 240 rupaye udhaar likho'); handleCommand('Ramesh ke account mein 240 rupaye udhaar likho') }}/><CommandExample text="Sita paid 300 rupees" tag="Record payment" onClick={() => { setTranscript('Sita paid 300 rupees'); handleCommand('Sita paid 300 rupees') }}/><CommandExample text="How much does Ramesh owe?" tag="Check balance" onClick={() => { setTranscript('How much does Ramesh owe?'); handleCommand('How much does Ramesh owe?') }}/></div></div>
            <div className="panel recent-panel"><div className="panel-heading"><div><div className="section-kicker">LATEST ACTIVITY</div><h2>Recent entries</h2></div><button className="text-link" onClick={() => setActive('ledger')}>View all <span>→</span></button></div><TransactionList transactions={[...store.transactions].sort((a,b) => b.createdAt-a.createdAt).slice(0,4)} customerName={customerName}/></div>
            <div className="tip-card"><div className="tip-icon"><Sparkles size={17}/></div><div><b>A little tip</b><p>Always check the amount in the confirmation before saving. Your ledger should never have to guess.</p></div></div>
          </div>
        </section>}

        {active === 'customers' && <section className="panel page-panel"><div className="toolbar"><div className="search-box"><Search size={17}/><input placeholder="Search customers…" value={query} onChange={e => setQuery(e.target.value)}/></div><button className="btn-primary" onClick={() => setModal('customer')}><Plus size={17}/> Add customer</button></div><div className="table-wrap"><table><thead><tr><th>CUSTOMER</th><th>PHONE</th><th>NOTE</th><th>OUTSTANDING</th><th> </th></tr></thead><tbody>{filteredCustomers.map(c => <tr key={c.id}><td><div className="customer-cell"><div className="avatar customer-avatar">{c.name.split(' ').map(n => n[0]).slice(0,2).join('').toUpperCase()}</div><div><b>{c.name}</b><small>{c.nickname}</small></div></div></td><td>{c.phone || '—'}</td><td className="muted-cell">{c.note || '—'}</td><td><b className={c.balance > 0 ? 'amount-due' : 'amount-clear'}>{money(c.balance)}</b></td><td><button className="row-action" onClick={() => { setSelectedCustomer(c.id); setModal('customer-detail') }}>View details <span>→</span></button></td></tr>)}</tbody></table>{filteredCustomers.length === 0 && <EmptyState text="No customers match your search."/>}</div></section>}

        {active === 'ledger' && <section className="panel page-panel"><div className="toolbar"><div className="search-box"><Search size={17}/><input placeholder="Search by customer or note…" value={query} onChange={e => setQuery(e.target.value)}/></div><div className="toolbar-actions"><div className="filter-select"><ListFilter size={16}/><select value={listFilter} onChange={e => setListFilter(e.target.value)}><option value="all">All entries</option><option value="credit">Credit only</option><option value="payment">Payments only</option></select></div><button className="btn-primary" onClick={() => setModal('entry')}><Plus size={17}/> Add entry</button></div></div><div className="ledger-summary"><div><span>ENTRIES SHOWN</span><b>{filteredTransactions.length}</b></div><div><span>OUTSTANDING</span><b>{money(totalOutstanding)}</b></div><div><span>TODAY'S NET CHANGE</span><b className={todayCredit-todayPayments >= 0 ? 'amount-due' : 'amount-clear'}>{todayCredit-todayPayments >= 0 ? '+' : '−'}{money(Math.abs(todayCredit-todayPayments))}</b></div></div><div className="table-wrap"><table><thead><tr><th>TRANSACTION</th><th>DATE & TIME</th><th>NOTE</th><th>AMOUNT</th><th> </th></tr></thead><tbody>{filteredTransactions.map(t => <tr key={t.id}><td><div className="transaction-cell"><div className={`transaction-icon ${t.type}`} >{t.type === 'credit' ? <ArrowUpRight size={17}/> : <ArrowDownLeft size={17}/>}</div><div><b>{customerName(t.customerId)}</b><small>{t.type === 'credit' ? 'Credit added' : 'Payment received'}</small></div></div></td><td>{new Date(t.createdAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</td><td className="muted-cell">{t.note}</td><td><b className={t.type === 'credit' ? 'amount-due' : 'amount-clear'}>{t.type === 'credit' ? '+' : '−'}{money(t.amount)}</b></td><td><button className="row-icon" title="Undo entry" onClick={() => undoTransaction(t.id)}><Undo2 size={16}/></button></td></tr>)}</tbody></table>{filteredTransactions.length === 0 && <EmptyState text="No ledger entries found."/>}</div></section>}

        {active === 'summary' && <section className="summary-layout"><div className="panel summary-main"><div className="panel-heading"><div><div className="section-kicker">TODAY AT A GLANCE</div><h2>Your shop's daily hisaab</h2></div><span className="date-chip"><CalendarDays size={15}/>{new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span></div><div className="summary-big"><span>TOTAL OUTSTANDING</span><strong>{money(totalOutstanding)}</strong><small>Across {balances.filter(c => c.balance > 0).length} customers with pending dues</small></div><div className="flow-bars"><div className="flow-row"><div className="flow-label"><span className="flow-dot credit-dot"/>Credit given <b>{money(todayCredit)}</b></div><div className="bar-track"><div className="bar-fill credit-fill" style={{ width: `${todayCredit+todayPayments ? todayCredit/(todayCredit+todayPayments)*100 : 0}%` }}/></div></div><div className="flow-row"><div className="flow-label"><span className="flow-dot payment-dot"/>Payments received <b>{money(todayPayments)}</b></div><div className="bar-track"><div className="bar-fill payment-fill" style={{ width: `${todayCredit+todayPayments ? todayPayments/(todayCredit+todayPayments)*100 : 0}%` }}/></div></div></div><div className="net-card"><div><span>NET CHANGE TODAY</span><b>{todayCredit-todayPayments >= 0 ? '+' : '−'}{money(Math.abs(todayCredit-todayPayments))}</b></div><small>{todayCredit >= todayPayments ? 'Outstanding increased today' : 'Outstanding reduced today'}</small></div></div><div className="panel summary-side"><div className="panel-heading"><div><div className="section-kicker">FOLLOW UP</div><h2>Customers to check in</h2></div><Users size={18} className="muted-icon"/></div>{[...balances].filter(c => c.balance > 0).sort((a,b) => b.balance-a.balance).slice(0,5).map(c => <div className="due-person" key={c.id}><div className="avatar customer-avatar">{c.name.split(' ').map(n=>n[0]).slice(0,2).join('').toUpperCase()}</div><div className="due-info"><b>{c.name}</b><small>{c.phone || 'No phone added'}</small></div><strong>{money(c.balance)}</strong></div>)}{balances.every(c => c.balance <= 0) && <EmptyState text="Everyone is up to date. Nice work!"/>}<div className="reminder-note"><MessageCircle size={16}/><span>Reminder messages are prepared for your review. This prototype does not send WhatsApp messages.</span></div></div></section>}
      </div>
      <footer className="footer"><span>© 2026 BOL BILL</span><span><ShieldCheck size={13}/> Prototype · Data saved on this device</span><span>Made for India's kirana shops</span></footer>
    </main>
    {modal && <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && setModal('')}><div className="modal"><div className="modal-head"><div><div className="section-kicker">BOL BILL</div><h2>{modal === 'customer' ? 'Add a customer' : modal === 'entry' ? 'Add ledger entry' : 'Customer details'}</h2></div><button className="icon-button" onClick={() => setModal('')}><X size={18}/></button></div>
      {modal === 'customer' && <form onSubmit={addCustomer} className="modal-form"><label>Customer name<input autoFocus required value={newCustomer.name} onChange={e => setNewCustomer({...newCustomer, name:e.target.value})} placeholder="e.g. Ramesh Kumar"/></label><label>Phone number <span className="optional">OPTIONAL</span><input value={newCustomer.phone} onChange={e => setNewCustomer({...newCustomer, phone:e.target.value})} placeholder="10-digit mobile number"/></label><label> पहचान / Note <span className="optional">OPTIONAL</span><input value={newCustomer.note} onChange={e => setNewCustomer({...newCustomer, note:e.target.value})} placeholder="e.g. Near temple"/></label><button className="btn-primary full-width" type="submit"><Plus size={17}/> Save customer</button></form>}
      {modal === 'entry' && <form onSubmit={addManualTransaction} className="modal-form"><label>Customer<select required value={manualEntry.customerId} onChange={e => setManualEntry({...manualEntry, customerId:e.target.value})}><option value="">Choose customer</option>{store.customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label><label>Entry type<select value={manualEntry.type} onChange={e => setManualEntry({...manualEntry, type:e.target.value})}><option value="credit">Credit given (udhaar)</option><option value="payment">Payment received</option></select></label><label>Amount (₹)<input required type="number" min="1" step="1" value={manualEntry.amount} onChange={e => setManualEntry({...manualEntry, amount:e.target.value})} placeholder="Enter amount"/></label><label>Note <span className="optional">OPTIONAL</span><input value={manualEntry.note} onChange={e => setManualEntry({...manualEntry, note:e.target.value})} placeholder="e.g. Grocery items"/></label><button className="btn-primary full-width" type="submit"><Check size={17}/> Save entry</button></form>}
      {modal === 'customer-detail' && <CustomerDetail customer={balances.find(c => c.id === selectedCustomer)} transactions={store.transactions} onClose={() => setModal('')}/>}
    </div></div>}
    {toast && <div className="toast"><CheckCircle2 size={17}/>{toast}</div>}
  </div>
}
function StatCard({ icon: Icon, label, value, hint, tone }) { return <div className="stat-card"><div className={`stat-icon ${tone}`}><Icon size={19}/></div><div className="stat-label">{label}</div><div className="stat-value">{value}</div><div className="stat-hint">{hint}</div></div> }
function CommandExample({ text, tag, onClick }) { return <button className="command-example" onClick={onClick}><div className="command-spark"><AudioLines size={16}/></div><div><p>“{text}”</p><span>{tag}</span></div><span className="command-arrow">↗</span></button> }
function TransactionList({ transactions, customerName }) { return <div className="mini-transactions">{transactions.map(t => <div className="mini-transaction" key={t.id}><div className={`transaction-icon ${t.type}`}>{t.type === 'credit' ? <ArrowUpRight size={16}/> : <ArrowDownLeft size={16}/>}</div><div className="mini-tx-info"><b>{customerName(t.customerId)}</b><small>{t.type === 'credit' ? 'Credit added' : 'Payment received'} · {new Date(t.createdAt).toLocaleTimeString('en-IN', {hour:'2-digit', minute:'2-digit'})}</small></div><strong className={t.type === 'credit' ? 'amount-due' : 'amount-clear'}>{t.type === 'credit' ? '+' : '−'}{money(t.amount)}</strong></div>)}</div> }
function EmptyState({ text }) { return <div className="empty-state"><div><Wallet size={22}/></div><p>{text}</p></div> }
function CustomerDetail({ customer, transactions, onClose }) { if (!customer) return <EmptyState text="Customer not found."/>; const rows = transactions.filter(t => t.customerId === customer.id).sort((a,b) => b.createdAt-a.createdAt); return <div className="customer-detail"><div className="detail-profile"><div className="avatar detail-avatar">{customer.name.split(' ').map(n=>n[0]).slice(0,2).join('').toUpperCase()}</div><div><b>{customer.name}</b><small>{customer.phone || 'No phone number'}</small></div></div><div className="detail-balance"><span>OUTSTANDING BALANCE</span><strong>{money(customer.balance)}</strong></div><h3>Transaction history</h3>{rows.length ? rows.map(t => <div className="detail-row" key={t.id}><div><b>{t.type === 'credit' ? 'Credit added' : 'Payment received'}</b><small>{new Date(t.createdAt).toLocaleString('en-IN')}</small></div><strong className={t.type === 'credit' ? 'amount-due' : 'amount-clear'}>{t.type === 'credit' ? '+' : '−'}{money(t.amount)}</strong></div>) : <EmptyState text="No transactions yet."/>}<button className="btn-secondary full-width" onClick={onClose}>Close</button></div> }

createRoot(document.getElementById('root')).render(<React.StrictMode><App/></React.StrictMode>)
