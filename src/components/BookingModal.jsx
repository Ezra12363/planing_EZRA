import { useState } from 'react'
import {
  CL, PAY, STATUS, INVOICE_MODES, dayInfo, tm, tmc, parseHM, durTxt, fmt, ar, docNo, qtyTxt,
  lineFields, lineTTC, totals, syncMain, tvaRate, START, END
} from '../data'
import { Doc, PrintPortal } from './Doc'

const Ico = ({ d, size = 15 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>
)

export function Field({ label, children, wide }) {
  return <div className={'fld' + (wide ? ' wide' : '')}><label>{label}</label>{children}</div>
}

// Aperçu + impression d'un ticket / d'une facture
function DocModal({ kind, b, db, onClose }) {
  return (
    <div className="mback top" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal docm" role="dialog" aria-label="Aperçu du document">
        <div className="mh">
          <h2>{kind === 'ticket' ? 'Ticket / reçu' : 'Facture'} · aperçu</h2>
          <div className="mact">
            <button className="btn pr" onClick={() => window.print()}>Imprimer / PDF</button>
            <button className="btn" onClick={onClose}>Fermer</button>
          </div>
        </div>
        <div className="mb docbg"><Doc kind={kind} b={b} db={db} /></div>
      </div>
      <PrintPortal kind={kind} b={b} db={db} />
    </div>
  )
}

export default function BookingModal({ init, isNew, db, onClose, onSave, onDelete }) {
  const [f, setF] = useState(init)
  const [err, setErr] = useState('')
  const [doc, setDoc] = useState(null)
  const locked = !!f.fct                         // facture émise → lignes verrouillées
  const up = (p) => setF((q) => ({ ...q, ...p }))
  const y = db.settings.year
  const cnt = db.counters[y] || { tk: 0, fct: 0 }
  const t = totals(f.lines)
  const mainTva = db.tva

  const setLine = (i, p) => setF((q) => ({ ...q, lines: q.lines.map((l, j) => (j === i ? { ...l, ...p } : l)) }))
  const pickProd = (i, pid) => {
    const pr = db.catalog.find((x) => x.id === pid)
    if (pr) setLine(i, lineFields(pr, f.lines[i].lvl ?? 0, mainTva))
  }
  const setLvl = (i, lvl) => {
    const pr = db.catalog.find((x) => x.id === f.lines[i].pid)
    setLine(i, { lvl, ...(pr ? { pu: pr.prices[lvl] ?? f.lines[i].pu } : {}) })
  }
  const setTva = (i, code) => setLine(i, { tva: code, rate: tvaRate(mainTva, code) })
  const addLine = () => {
    const pr = db.catalog.find((x) => x.unit === 'u') || db.catalog[0]
    setF((q) => ({ ...q, lines: [...q.lines, { ...lineFields(pr, 0, mainTva), lvl: 0, qty: 1, disc: 0 }] }))
  }
  const delLine = (i) => setF((q) => ({ ...q, lines: q.lines.filter((_, j) => j !== i) }))
  const setDur = (dm) => setF((q) => ({ ...q, dm, lines: q.fct ? q.lines : syncMain(q.lines, dm) }))

  const submit = (issue) => {
    const e = onSave(f, issue)
    if (e) setErr(e)
  }

  const prod = (l) => db.catalog.find((x) => x.id === l.pid)
  const okTh = db.th.filter((x) => x.ok || x.id === f.th)

  return (
    <div className="mback" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal bkm" role="dialog" aria-label={isNew ? 'Nouvelle réservation' : 'Modifier la réservation'}>
        <div className="mh">
          <h2>
            {isNew ? 'Nouvelle réservation' : 'Modifier la réservation'}
            <small>
              {f.tk ? docNo(db.settings.tkPre, f.tkYear, f.tk) : 'Ticket : ' + docNo(db.settings.tkPre, y, cnt.tk + 1) + ' (attribué à l’enregistrement)'}
              {' · '}
              {f.fct ? docNo(db.settings.fctPre, f.fctYear, f.fct) : 'Facture non émise'}
            </small>
          </h2>
          <button className="ibtn" onClick={onClose} aria-label="Fermer"><Ico d={<path d="M6 6l12 12M18 6L6 18" />} /></button>
        </div>

        <div className="mb">
          <section className="msec">
            <h3>Réservation</h3>
            <div className="grid g4">
              <Field label="Client" wide>
                <select value={f.cl} onChange={(e) => up({ cl: e.target.value })} disabled={locked}>
                  <option value="">— Choisir un client —</option>
                  {CL.map((c) => <option key={c.id} value={c.id}>{c.name} · {c.tel}</option>)}
                </select>
              </Field>
              <Field label="Thérapeute" wide>
                <select value={f.th} onChange={(e) => up({ th: e.target.value })}>
                  {okTh.map((x) => <option key={x.id} value={x.id}>{x.name} · {x.age} ans{x.ok ? '' : ' (absente)'}</option>)}
                </select>
              </Field>
              <Field label="Date"><input type="date" value={f.date} onChange={(e) => e.target.value && up({ date: e.target.value })} /></Field>
              <Field label="Début"><input type="time" min={tmc(START * 60)} max={tmc(END * 60)} value={tmc(f.sm)} onChange={(e) => up({ sm: parseHM(e.target.value) })} /></Field>
              <Field label={'Durée (min) · ' + durTxt(f.dm)}>
                <input type="number" min="1" step="5" value={f.dm} onChange={(e) => setDur(Math.max(1, +e.target.value || 1))} disabled={locked} />
              </Field>
              <Field label="Fin"><input value={tm(f.sm + f.dm)} readOnly /></Field>
              <Field label="Quartier"><input value={f.q} onChange={(e) => up({ q: e.target.value })} placeholder="Ivandry" /></Field>
              <Field label="Distance"><input value={f.km} onChange={(e) => up({ km: e.target.value })} placeholder="4,2 km" /></Field>
            </div>
            <div className="fld" style={{ marginTop: 10 }}>
              <label>Statut</label>
              <div className="seg stt">
                {Object.entries(STATUS).map(([k, v]) => (
                  <button key={k} type="button" className={f.st === k ? 'on s-' + k : ''} onClick={() => up({ st: k })}>
                    <span className="sw" style={{ background: v.sw, borderColor: v.bd }} />{v.n}
                  </button>
                ))}
              </div>
            </div>
          </section>

          <section className="msec">
            <h3>Paiement</h3>
            <div className="grid g4">
              <Field label="Mode de paiement">
                <select value={f.pay || ''} onChange={(e) => up({ pay: e.target.value || null })}>
                  <option value="">À payer (non payé)</option>
                  {Object.entries(PAY).map(([k, v]) => <option key={k} value={k}>{v.n}</option>)}
                </select>
              </Field>
              <Field label="Numéro payeur"><input value={f.payNo} disabled={!f.pay} onChange={(e) => up({ payNo: e.target.value })} placeholder="0321063927" /></Field>
              <Field label="Transaction" wide><input value={f.txn} disabled={!f.pay} onChange={(e) => up({ txn: e.target.value })} placeholder="TXN-000098" /></Field>
            </div>
          </section>

          <section className="msec">
            <h3>
              Facture · produits et services
              {locked && <span className="lockb">Facture émise — lignes verrouillées</span>}
            </h3>
            <div className="tscroll">
              <table className="lt">
                <thead>
                  <tr>
                    <th style={{ minWidth: 190 }}>Produit / service</th><th>Code MC</th><th>Code famille</th><th>Code TVA</th>
                    <th>Niveau de prix</th><th className="r">PU TTC</th><th className="r">Qté</th><th className="r">Rem. %</th><th className="r">Total TTC</th><th />
                  </tr>
                </thead>
                <tbody>
                  {f.lines.map((l, i) => (
                    <tr key={i}>
                      <td>
                        <select value={prod(l) ? l.pid : ''} disabled={locked} onChange={(e) => pickProd(i, e.target.value)}>
                          {!prod(l) && <option value="">{l.label}</option>}
                          {db.catalog.map((p) => <option key={p.id} value={p.id}>{p.code} · {p.label}</option>)}
                        </select>
                        {l.main && <small className="hint2">Ligne principale : la quantité suit la durée</small>}
                      </td>
                      <td><input value={l.mc} disabled={locked} onChange={(e) => setLine(i, { mc: e.target.value })} style={{ width: 78 }} /></td>
                      <td><input value={l.fam} disabled={locked} onChange={(e) => setLine(i, { fam: e.target.value })} style={{ width: 64 }} /></td>
                      <td>
                        <select value={l.tva} disabled={locked} onChange={(e) => setTva(i, e.target.value)}>
                          {db.tva.map((x) => <option key={x.code} value={x.code}>{x.code} · {x.rate} %</option>)}
                        </select>
                      </td>
                      <td>
                        <select value={l.lvl ?? 0} disabled={locked} onChange={(e) => setLvl(i, +e.target.value)}>
                          {db.levels.map((n, k) => <option key={k} value={k}>{k + 1} · {n}</option>)}
                        </select>
                      </td>
                      <td className="r"><input type="number" min="0" step="500" value={l.pu} disabled={locked} onChange={(e) => setLine(i, { pu: +e.target.value || 0 })} style={{ width: 92, textAlign: 'right' }} /></td>
                      <td className="r">
                        <input type="number" min="0" step="0.25" value={l.qty} disabled={locked || l.main} onChange={(e) => setLine(i, { qty: +e.target.value || 0 })} style={{ width: 64, textAlign: 'right' }} />
                      </td>
                      <td className="r"><input type="number" min="0" max="100" step="1" value={l.disc || 0} disabled={locked} onChange={(e) => setLine(i, { disc: Math.min(100, +e.target.value || 0) })} style={{ width: 56, textAlign: 'right' }} /></td>
                      <td className="r tot">{fmt(lineTTC(l))}</td>
                      <td>{!l.main && !locked && <button type="button" className="ibtn danger sm" aria-label="Supprimer la ligne" onClick={() => delLine(i)}><Ico d={<path d="M6 6l12 12M18 6L6 18" />} size={13} /></button>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!locked && <button type="button" className="btn" style={{ marginTop: 8 }} onClick={addLine}>+ Ajouter une ligne</button>}

            <div className="fbot">
              <div className="fld">
                <label>Format de la facture</label>
                <div className="seg">
                  {INVOICE_MODES.map((m) => (
                    <button key={m.k} type="button" title={m.t} className={f.mode === m.k ? 'on' : ''} onClick={() => up({ mode: m.k })}>{m.l}</button>
                  ))}
                </div>
                <small className="hint2">{(INVOICE_MODES.find((m) => m.k === f.mode) || {}).t}</small>
              </div>
              <div className="sum">
                <div><span>Total HT</span><b>{ar(t.ht)}</b></div>
                {t.by.map((x) => <div key={x.code}><span>TVA {x.code} ({x.rate} %)</span><b>{ar(x.tva)}</b></div>)}
                <div className="g"><span>Total TTC</span><b>{ar(t.ttc)}</b></div>
              </div>
            </div>
          </section>

          {err && <div className="err" role="alert">{err}</div>}
        </div>

        <div className="mf">
          {!isNew && <button type="button" className="btn danger" onClick={() => onDelete(f.id)}>Supprimer</button>}
          <span style={{ flex: 1 }} />
          <button type="button" className="btn" onClick={() => setDoc('ticket')}>Ticket</button>
          <button type="button" className="btn" onClick={() => setDoc('facture')}>Aperçu facture</button>
          {!f.fct && <button type="button" className="btn" onClick={() => submit(true)}>Émettre la facture</button>}
          <button type="button" className="btn" onClick={onClose}>Annuler</button>
          <button type="button" className="btn pr" onClick={() => submit(false)}>Enregistrer</button>
        </div>
      </div>
      {doc && <DocModal kind={doc} b={f} db={db} onClose={() => setDoc(null)} />}
    </div>
  )
}
