// Espace client (ses tickets et factures) et espace thérapeute (ses séances)
import { useEffect, useState } from 'react'
import { ar, tm, mgNow, bookingAmt } from '../data'
import { Doc, PrintPortal } from './Doc'
import Hexa from './Hexa'
import '../start.css'

export default function Portal({ db, who, onLogout }) {
  const [kind, id] = who.split(':')
  const isC = kind === 'c'
  const me = db && (isC ? db.clients : db.th).find((x) => x.id === id)
  const [doc, setDoc] = useState(null)
  const [paper, setPaper] = useState(false)
  useEffect(() => {
    if (!paper) return
    const t = setTimeout(() => { window.print(); setPaper(false) }, 120)
    return () => clearTimeout(t)
  }, [paper])
  const today = mgNow().iso
  const list = !me ? [] : [...db.bks, ...(isC ? db.sales || [] : [])]
    .filter((b) => (isC ? b.cl === id : b.th === id && b.date >= today))
    .sort((a, b) => (isC ? b.date.localeCompare(a.date) || b.sm - a.sm : a.date.localeCompare(b.date) || a.sm - b.sm))
  const client = (b) => db.clients.find((c) => c.id === b.cl) || {}
  return (
    <main className="shop portal">
      <Hexa />
      <div className="row"><h2 className="grow">{me ? me.name : 'Compte introuvable'} · {isC ? 'Espace client' : 'Espace thérapeute'}</h2><button className="btn" onClick={onLogout}>Quitter</button></div>
      {list.map((b) => (
        <section className="card" key={b.id}>
          <div className="row"><b className="grow">{b.date.split('-').reverse().join('/')} · {tm(b.sm)}</b>{isC && <b>{ar(bookingAmt(b))}</b>}</div>
          <small>{b.lines.map((l) => l.label).join(', ')}{isC ? '' : ' · ' + (client(b).first || client(b).name || '—') + ' · ' + (b.q || '—')}</small>
          {isC && <div className="row">
            <button className="btn" onClick={() => setDoc({ kind: 'ticket', b })}>Ticket</button>
            {b.fct ? <button className="btn blue" onClick={() => setDoc({ kind: 'facture', b })}>Facture</button> : <small>Facture non émise</small>}
          </div>}
        </section>
      ))}
      {!list.length && <p>{isC ? 'Aucun achat pour le moment.' : 'Aucune séance à venir.'}</p>}
      {doc && (
        <div className="veil" onClick={() => setDoc(null)}>
          <div className="card win" onClick={(e) => e.stopPropagation()}>
            <div className="row"><span className="grow" /><button className="btn blue" onClick={() => setPaper(true)}>Imprimer / PDF</button><button className="btn" onClick={() => setDoc(null)}>Fermer</button></div>
            <Doc kind={doc.kind} b={doc.b} db={db} />
          </div>
        </div>
      )}
      {paper && <PrintPortal kind={doc.kind} b={doc.b} db={db} />}
    </main>
  )
}
