import { useState, useSyncExternalStore } from 'react'
import { CalendarPlus, Check, CreditCard, Download, Minus, Plus, Ticket } from 'lucide-react'
import release from '../release.json'
import { GlassButton, GlassLink } from '@/components/ui/glass-button'

const program = release.events
export const hasEvents = !!program?.dates?.length
function money(value) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: program.currency, minimumFractionDigits: 0 }).format(value)
}
function when(event, options) {
  return new Date(event.start).toLocaleString('en-GB', { timeZone: event.zone, ...options })
}
const day = event => when(event, { day: 'numeric', month: 'short', year: 'numeric' })
const hour = event => when(event, { hour: '2-digit', minute: '2-digit', timeZoneName: 'short' })

// One simulated order per show, scoped to this release and browser.
const fallback = new Map()
function subscribe(update) {
  window.addEventListener('storage', update)
  window.addEventListener('pass-change', update)
  return () => {
    window.removeEventListener('storage', update)
    window.removeEventListener('pass-change', update)
  }
}
function usePass(event) {
  const key = JSON.stringify(['demo-ticket', release.title, release.artist, event.start, event.venue, event.price, program.currency])
  const raw = useSyncExternalStore(subscribe, () => {
    if (fallback.has(key)) return fallback.get(key)
    try { return localStorage.getItem(key) } catch { return null }
  })
  function save(order) {
    const value = order && JSON.stringify(order)
    try {
      if (order) localStorage.setItem(key, value)
      else localStorage.removeItem(key)
      fallback.delete(key)
    } catch { fallback.set(key, value) }
    window.dispatchEvent(new Event('pass-change'))
  }
  return [raw && JSON.parse(raw), save]
}

function Show({ event, open }) {
  const [pass] = usePass(event)
  const expired = Date.parse(event.start) <= Date.now()
  return <div className="show">
    <time dateTime={event.start}>{day(event)}<small>{hour(event)}</small></time>
    <strong>{event.city}<small>{event.venue}</small></strong>
    <span>{money(event.price)}</span>
    <GlassButton className="primary" tone="accent" disabled={!pass && expired} onClick={() => open(event)} aria-haspopup="dialog">
      <Ticket size={18}/>{pass ? 'View pass' : expired ? 'Ended' : 'Tickets'}
    </GlassButton>
  </div>
}

export function Events({ open }) {
  return <section id="events" aria-labelledby="event-title">
    <div className="spread">
      <div><p className="minor">Demo events</p><h2 id="event-title" className="headline">{program.title}</h2></div>
      <div><p className="prose">{program.description}</p>
        <p className="fine">Sample dates and venues. Checkout is simulated and no money changes hands.</p>
      </div>
    </div>
    <div className="shows">
      {program.dates.map(event => <Show key={event.start + event.venue} event={event} open={open} />)}
    </div>
  </section>
}

function calendar(event, pass) {
  const stamp = date => new Date(date).toISOString().replace(/[-:]/g, '').slice(0,15) + 'Z'
  const escape = text => text.replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g,'\\n')
  const start = Date.parse(event.start)
  return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Studio//Demo pass//EN','BEGIN:VEVENT',
    'UID:' + pass.id + '@demo.invalid', 'DTSTAMP:' + stamp(pass.created),
    'DTSTART:' + stamp(start), 'DTEND:' + stamp(start + program.duration * 60000),
    'SUMMARY:Demo - ' + escape(program.title),
    'LOCATION:' + escape(event.venue + ', ' + event.city), 'DESCRIPTION:Sample event only. No admission.',
    'END:VEVENT','END:VCALENDAR',''].join('\r\n')
}

export function Checkout({ event, close }) {
  const [pass, save] = usePass(event)
  const [qty, setQty] = useState(1)
  const [step, setStep] = useState('choose')
  const count = pass?.qty || qty
  const total = money(event.price * count)
  const summary = [program.title, event.venue + ', ' + event.city, day(event) + ' · ' + hour(event)]
  const tickets = count + (count === 1 ? ' ticket' : ' tickets')
  const review = step === 'pay'
  function pay() {
    const id = 'DEMO-' + crypto.getRandomValues(new Uint32Array(1))[0].toString(16).toUpperCase()
    save({ id, created: Date.now(), qty })
    setStep('choose')
  }

  return <div className="checkout">
    <div className="stub">
      <span className="minor">{pass ? 'Demo pass' : 'Demo checkout'}</span>
      <h3>{summary[0]}</h3>
      <p>{summary[1]}<br/>{summary[2]}</p>
      {pass && <strong>{tickets} · {pass.id}</strong>}
    </div>
    {pass ? <>
      <p role="status"><Check size={18}/> Simulated payment of {total} complete.</p>
      <small>No charge was made. This sample pass is invalid for admission.</small>
      <GlassLink className="primary" tone="accent" download={pass.id + '.txt'} href={'data:text/plain;charset=utf-8,' +
        encodeURIComponent(['DEMO ONLY · NO ADMISSION', ...summary, tickets, pass.id, 'Simulated total ' + total].join('\n'))}>
        <Download size={18} /> Download pass
      </GlassLink>
      <a download={pass.id + '.ics'} href={'data:text/calendar;charset=utf-8,' + encodeURIComponent(calendar(event,pass))}>
        <CalendarPlus size={18}/> Add demo to calendar
      </a>
      {step === 'reset' ? <div className="order-row"><button onClick={() => setStep('choose')}>Keep pass</button>
        <button onClick={() => { save(null); close() }}>Confirm removal</button></div> :
        <button key="remove" className="fine" onClick={() => setStep('reset')}>Remove demo pass</button>}
    </> : <>
      {!review && <div className="order-row">
        <span>General admission<small>{money(event.price)} each</small></span>
        <div className="counter">
          <GlassButton aria-label="One fewer ticket" size="icon" disabled={qty === 1} onClick={() => setQty(qty - 1)}><Minus size={17}/></GlassButton>
          <output>{qty}</output>
          <GlassButton aria-label="One more ticket" size="icon" disabled={qty === 6} onClick={() => setQty(qty + 1)}><Plus size={17}/></GlassButton>
        </div>
      </div>}
      {review && <div className="order-row"><CreditCard/>Test card •••• 4242<button onClick={() => setStep('choose')}>Edit tickets</button></div>}
      <div className="order-row"><b>Total for {tickets}</b><b>{total}</b></div>
      <small>Simulation only. No booking or payment will be made.</small>
      <GlassButton className="primary" tone="accent" onClick={review ? pay : () => setStep('pay')}>
        {review ? 'Simulate payment · ' + total : 'Review order'}
      </GlassButton>
    </>}
  </div>
}
