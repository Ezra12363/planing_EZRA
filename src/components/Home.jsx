// Page d'accueil : chiffres du jour, raccourcis, agenda, alertes, notifications, mon compte
import Secret from './Secret'
import { useState } from 'react'
import { ar, tm, ROLES, COUNTER_ID, bookingAmt } from '../data'

const Box = ({ title, children }) => <section className="card"><h3>{title}</h3>{children}</section>
const Line = ({ a, b }) => <div className="row"><span className="grow">{a}</span><b>{b}</b></div>

export default function Home({ db, setDb, me, users, setUsers, clock, canCA, go, say }) {
  const [code, setCode] = useState('')
  const day = db.bks.filter((b) => b.date === clock.iso).sort((a, b) => a.sm - b.sm)
  const name = (l, id) => (l.find((x) => x.id === id) || {}).name || '—'
  const n = (f) => day.filter(f).length
  const clients = db.clients.filter((c) => c.id !== COUNTER_ID)
  const busy = new Set(day.filter((b) => b.sm <= clock.min && b.sm + b.dm > clock.min).map((b) => b.th))
  const free = db.th.filter((t) => t.ok && !busy.has(t.id))
  const kpis = [['Réservations du jour', day.length], ['À payer', n((b) => !b.pay)], ['Arrivées', n((b) => b.st === 'arr')], ['Terminées', n((b) => b.st === 'done')],
    ...(canCA ? [['CA du jour', ar([...day, ...(db.sales || []).filter((x) => x.date === clock.iso)].reduce((a, b) => a + bookingAmt(b), 0))]] : []),
    ['Clients', clients.length], ['Thérapeutes actifs', db.th.filter((t) => t.ok).length]]
  const links = [[null, 'Planning'], ['vente', 'Vente comptoir'], ['clients', 'Fichier clients'], ['th', 'Thérapeutes'],
    ...(canCA ? [['users', 'Utilisateurs'], ['pay', 'Paiements'], ['fid', 'Fidélité et primes']] : [])]
  const notes = db.notifs || [], unread = notes.filter((x) => !x.read).length
  const low = db.catalog.filter((p) => p.stockIn != null && p.stockIn <= (p.alert || 0))
  const pending = db.th.filter((t) => t.verif === 'pending')
  const md = clock.iso.slice(5, 7)
  const births = [...clients, ...db.th, ...users].filter((x) => x.dob && x.dob.slice(5, 7) === md)
  const top = (l) => [...l].sort((a, b) => b.ca - a.ca).slice(0, 5).map((x) => <Line key={x.id} a={x.name} b={ar(x.ca)} />)
  const changeCode = (e) => {
    e.preventDefault()
    if (!/^\d{1,8}$/.test(code) || users.some((u) => u.id !== me.id && u.code === code)) return say('Code refusé : 1 à 8 chiffres, non utilisé.', 'err')
    setUsers((l) => l.map((u) => (u.id === me.id ? { ...u, code } : u))); setCode(''); say('Votre code a été modifié.')
  }
  return (
    <main className="shop">
      <h2>Bonjour {me.name} · {ROLES[me.role].short}</h2>
      <div className="row">{kpis.map(([k, v]) => <div className="card stat" key={k}><b>{v}</b><span>{k}</span></div>)}</div>
      <div className="row">{links.map(([k, l]) => <button key={l} className="btn blue" onClick={() => go(k)}>{l}</button>)}</div>
      <div className="gcards">
        <Box title="Prochaines séances">
          {day.filter((b) => b.sm + b.dm > clock.min && b.st !== 'done').slice(0, 8).map((b) => <Line key={b.id} a={tm(b.sm) + ' · ' + name(db.clients, b.cl)} b={name(db.th, b.th)} />)}
        </Box>
        <Box title={'Libres maintenant (' + free.length + ')'}>{free.slice(0, 8).map((t) => <Line key={t.id} a={t.name} b={t.zone} />)}</Box>
        <Box title={'Notifications (' + unread + ' non lues)'}>
          {notes.slice(0, 8).map((x) => <Line key={x.id} a={x.read ? x.t : '● ' + x.t} b={x.by} />)}
          {!notes.length && <small>Aucune notification.</small>}
          <div className="row"><button className="btn" onClick={() => setDb((p) => ({ ...p, notifs: notes.map((x) => ({ ...x, read: true })) }))}>Tout marquer lu</button>
            <button className="btn" onClick={() => setDb((p) => ({ ...p, notifs: [] }))}>Tout supprimer</button></div>
        </Box>
        <Box title="Alertes">
          <Line a="Thérapeutes à vérifier" b={pending.length} />
          <Line a="Produits en stock bas" b={low.length} />
          {low.slice(0, 5).map((p) => <small key={p.id}>{p.label}</small>)}
          <Line a="Anniversaires du mois" b={births.length} />
          {births.slice(0, 5).map((x) => <small key={x.id}>{x.name} · {x.dob.slice(8)}/{md}</small>)}
        </Box>
        {canCA && <Box title="Top thérapeutes">{top(db.th)}</Box>}
        {canCA && <Box title="Meilleurs clients">{top(clients)}</Box>}
        <Box title="Mon compte">
          <form className="row" onSubmit={changeCode}><Secret inputMode="numeric" maxLength={8} placeholder="Nouveau code" aria-label="Nouveau code" value={code} onChange={(e) => setCode(e.target.value)} /><button className="btn">Changer mon code</button></form>
        </Box>
      </div>
    </main>
  )
}
