import { BOXES } from './BoxBoard'
import { PhoneInput, telTxt } from './Phone'
import { useEffect, useRef, useState } from 'react'
import { durQty, unitKey,
  FLAGS, PAY, STATUS, nationOptions, INVOICE_MODES, tm, tmc, parseHM, durTxt, fmt, ar, tkNo, fctNo, qtyTxt,
  settle, lineFields, lineTTC, totals, syncMain, packParts, COUNTER_ID, START, END, mgNow
, versLines } from '../data'
import { newPayId } from '../numbering'
import { CURRENCIES, CUR_FLAGS, setCurrency, useCurrency, moneyIn } from '../currency'
import { Doc, PrintPortal } from './Doc'
import { ArrhesPick } from './Arrhes'
import { applyOne } from '../remise'
import SplitBill from './SplitBill'
import { TICKET_TYPES, ticketKind, staysOf } from '../ticketType'
import { backdrop } from './backdrop'
import MoneyInput from './MoneyInput'

import iconClass from './iconColor'
const Ico = ({ d, size = 15 }) => (
  <svg className={iconClass(d)} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>
)

export function Field({ label, children, wide }) {
  return <div className={'fld' + (wide ? ' wide' : '')}><label>{label}</label>{children}</div>
}

const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

// Liste déroulante AVEC recherche (ex. « huile », « savon », « coupe »…)
function SearchSelect({ label, items, disabled, onPick }) {
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [hi, setHi] = useState(false)
  const [rect, setRect] = useState(null)
  const inp = useRef(null)
  const res = items.filter((p) => !q || norm(p.label + ' ' + p.code).includes(norm(q))).slice(0, 60)

  const measure = () => { if (inp.current) { const r = inp.current.getBoundingClientRect(); setRect({ left: r.left, top: r.bottom + 2, width: Math.max(r.width, 260), up: window.innerHeight - r.bottom < 240, bottom: window.innerHeight - r.top + 2 }) } }
  const pick = (p) => { onPick(p.id); setOpen(false); setQ(''); inp.current && inp.current.blur() }
  // clavier virtuel / rotation : on remesure la liste tant qu'elle est ouverte
  useEffect(() => {
    if (!open) return
    const m = () => measure()
    window.addEventListener('resize', m)
    const vv = window.visualViewport
    if (vv) { vv.addEventListener('resize', m); vv.addEventListener('scroll', m) }
    return () => { window.removeEventListener('resize', m); if (vv) { vv.removeEventListener('resize', m); vv.removeEventListener('scroll', m) } }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])
  const key = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setHi((h) => Math.min(res.length - 1, h + 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setHi((h) => Math.max(0, h - 1)) }
    else if (e.key === 'Enter') { e.preventDefault(); if (res[hi]) pick(res[hi]) }
    else if (e.key === 'Escape') { e.stopPropagation(); setOpen(false); inp.current && inp.current.blur() }
  }
  return (
    <>
      <input
        ref={inp} className="ss" type="text" enterKeyHint="search" disabled={disabled} autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck="false"
        value={open ? q : label} placeholder={open ? 'Rechercher : huile, savon, coupe…' : ''}
        title="Cliquer puis taper pour rechercher un produit ou un service"
        onFocus={() => { setQ(''); setHi(0); measure(); setOpen(true) }}
        onBlur={() => setTimeout(() => setOpen(false), 180)}
        onChange={(e) => { setQ(e.target.value); setHi(0); measure() }}
        onKeyDown={key}
      />
      {open && rect && (
        <div className="ssl" style={{ left: rect.left, width: rect.width, ...(rect.up ? { bottom: rect.bottom } : { top: rect.top }) }} onMouseDown={(e) => e.preventDefault()} onPointerDown={(e) => { if (e.pointerType === 'mouse') e.preventDefault() }}>
          {res.length === 0 && <div className="ssn">Aucun résultat pour « {q} »</div>}
          {res.map((p, i) => (
            <button type="button" key={p.id} className={i === hi ? 'on' : ''} onMouseEnter={() => setHi(i)} onClick={() => pick(p)}>
              <span>{p.label}</span><small>{p.kind === 'pack' ? 'PACK · ' : ''}{p.code}</small>
            </button>
          ))}
        </div>
      )}
    </>
  )
}

// Aperçu à l'écran d'un ticket / d'une facture
function DocModal({ kind, b, db, onClose }) {
  const [format, setFormat] = useState('ticket')
  const [arrPct, setArrPct] = useState(0)
  return (
    <div className="mback top" {...backdrop(() => onClose())}>
      <div className="modal docm" role="dialog" aria-label="Document à l'écran">
        <div className="mh">
          <h2>{kind === 'ticket' ? 'Ticket / reçu' : 'Facture'} · aperçu</h2>
          <div className="mact">
            <button className="btn pr" onClick={() => { setFormat('ticket'); setTimeout(() => window.print(), 120) }}>Imprimer ticket</button>
            <button className="btn" onClick={() => { setFormat('a4'); setTimeout(() => window.print(), 120) }}>Imprimer A4</button>
            <button className="btn" onClick={onClose}>Fermer</button>
          </div>
        </div>
        <div className="mb docbg"><ArrhesPick value={arrPct} onChange={setArrPct} /><Doc kind={kind} b={b} db={db} arrPct={arrPct} /></div>
      </div>
      <PrintPortal kind={kind} b={b} db={db} format={format} arrPct={arrPct} />
    </div>
  )
}

const SIMP_LABELS = ['Hébergement Complet', 'Repas Complet', 'Repas et Boissons inclus', 'Soins Complets', 'Séminaire Complet', 'Séminaire Résidentiel', 'Séminaire Semi-Résidentiel']

// petite fenêtre de choix (OUI / NON, Sur écran / Sur papier…)
function Ask({ title, children, foot, onClose }) {
  return (
    <div className="mback top" {...backdrop(() => onClose())}>
      <div className="modal sm" role="alertdialog" aria-label={title}>
        <div className="mh"><h2>{title}</h2></div>
        <div className="mb">{children}</div>
        <div className="mf">{foot}</div>
      </div>
    </div>
  )
}

export default function BookingModal({ init, isNew, db, onClose, onSave, onDelete, onAddClient, counter, sales, onPickSale, onNewSale }) {
  const curCode = useCurrency()
  const [f, setF] = useState(init)
  useEffect(() => { setF((q) => applyOne(q, db)) }, [f.lines, f.cl])
  const natOpts = nationOptions(db.settings.company.country)   // nationalité du pays d'installation en 1er
  const [err, setErr] = useState('')
  const [doc, setDoc] = useState(null)         // aperçu à l'écran
  const [ask, setAsk] = useState(null)         // choix Sur écran / Sur papier
  const [conf, setConf] = useState(false)      // « Passage du Ticket en Facture ! »
  const [paper, setPaper] = useState(null)     // impression directe
  const [nc, setNc] = useState(null)           // création d'un nouveau client
  const [sharing, setSharing] = useState(false) // partage du ticket entre clients
  const locked = !!f.fct                         // facture émise → lignes verrouillées
  const up = (p) => setF((q) => ({ ...q, ...p }))
  const y = db.settings.year
  const cnt = { tk: db.counters.tk || 0, fct: db.counters.fct || 0 }
  const t = totals(f.lines)
  const clients = db.clients

  useEffect(() => {
    if (!paper) return
    const id = setTimeout(() => { window.print(); setPaper(null) }, 120)
    return () => clearTimeout(id)
  }, [paper])

  const setLine = (i, p) => setF((q) => ({ ...q, lines: q.lines.map((l, j) => (j === i ? { ...l, ...p } : l)) }))
  const pickProd = (i, pid) => {
    const pr = db.catalog.find((x) => x.id === pid)
    if (pr) setLine(i, { ...lineFields(pr, f.lines[i].lvl ?? 0, db), ...(f.lines[i].main && !f.fct ? { qty: durQty(f.dm, pr.unit) } : {}) })
  }
  const setLvl = (i, lvl) => {
    const pr = db.catalog.find((x) => x.id === f.lines[i].pid)
    setLine(i, { lvl, ...(pr ? { pu: pr.prices[lvl] ?? f.lines[i].pu, ...(pr.kind === 'pack' ? { parts: packParts(pr, lvl, db) } : {}) } : {}) })
  }
  const addLine = () => {
    const pr = db.catalog.find((x) => unitKey(x.unit) === 'u' && x.kind !== 'pack') || db.catalog[0]
    setF((q) => ({ ...q, lines: [...q.lines, { ...lineFields(pr, 0, db), lvl: 0, qty: 1, disc: 0, ...(counter ? { d: mgNow().iso } : {}) }] }))
  }
  const delLine = (i) => setF((q) => ({ ...q, lines: q.lines.filter((_, j) => j !== i) }))
  const setDur = (dm) => setF((q) => ({ ...q, dm, lines: q.fct ? q.lines : syncMain(q.lines, dm) }))

  // paiement ⇄ statut : payé = bleue, non payé = jaune
  const setPay = (pay) => setF((q) => ({ ...q, pay, st: pay && q.st === 'res' ? 'pay' : !pay && q.st === 'pay' ? 'res' : q.st }))

  const submit = () => {
    const r = onSave(f, false, false)
    if (r && r.err) setErr(r.err)
  }
  const issue = () => {
    const r = onSave(f, true, true)
    setConf(false)
    if (r.err) return setErr(r.err)
    setErr('')
    setF(r.b)
    setAsk({ kind: 'facture' })
  }
  const askPrint = (kind) => {
    if (kind === 'facture' && !f.fct) return setConf(true)
    setAsk({ kind })
  }
  const createClient = () => {
    if (!nc.name.trim()) return setErr('Indiquez le nom du nouveau client.')
    if (!nc.tel.trim() || /^\+\d+\s*$/.test(nc.tel)) return setErr('Indiquez le téléphone du nouveau client.')
    const id = onAddClient({ name: nc.name.trim(), tel: nc.tel.trim(), fl: nc.fl })
    up({ cl: id })
    setNc(null)
    setErr('')
  }

  const prod = (l) => db.catalog.find((x) => x.id === l.pid)
  const okTh = db.th.filter((x) => x.ok || x.id === f.th)
  const tkTxt = f.tk ? tkNo(f.tkYear, f.tk) : tkNo(y, cnt.tk + 1)

  return (
    <div className="mback" {...backdrop(() => onClose())}>
      <div className="modal bkm" role="dialog" aria-label={counter ? 'Vente comptoir direct' : isNew ? 'Nouvelle réservation' : 'Modifier la réservation'}>
        <div className="mh">
          <h2>
            {counter ? 'Vente comptoir direct' : isNew ? 'Nouvelle réservation' : 'Modifier la réservation'}
            <small>
              {tkTxt}{f.tk ? '' : ' (attribué à l’enregistrement)'}
              {' · '}
              {f.fct ? fctNo(f.fctYear, f.fct) : 'Facture non émise'}
            </small>
          </h2>
          <button className="ibtn" onClick={onClose} aria-label="Fermer"><Ico d={<path d="M6 6l12 12M18 6L6 18" />} /></button>
        </div>

        <div className="mb bkb">
          {counter && (() => {
            const root = f.extraOf || f.id
            const linked = (db.sales || []).filter((x) => x.id === root || x.extraOf === root)
            return linked.length > 1 && (
              <div className="cdl2 linked">
                <small>Tickets de cette chambre :</small>
                {linked.map((x) => (
                  <button type="button" key={x.id} className={'chp' + (x.id === f.id ? ' on' : '')} onClick={() => x.id !== f.id && onPickSale(x)}>
                    {x.extraOf ? 'NOTE EXTRA' : 'NOTE'} {x.table} · TK {String(x.tk).padStart(6, '0')}
                  </button>
                ))}
              </div>
            )
          })()}
          {counter && (
            <section className="msec cdsec">
              <h3>Vente comptoir direct · facturation sans réservation</h3>
              <div className="grid g4">
                <Field label="Client" wide>
                  <select value={f.cl} onChange={(e) => up({ cl: e.target.value })} disabled={locked}>
                    {clients.map((c) => <option key={c.id} value={c.id}>{c.id === COUNTER_ID ? '★ ' : ''}{c.name}{c.id === COUNTER_ID ? '' : ' · ' + telTxt(c.tel)}</option>)}
                  </select>
                </Field>
                <Field label="Couverts"><input type="number" min="0" value={f.pax || ''} onChange={(e) => up({ pax: Math.max(0, Math.floor(+e.target.value || 0)) })} /></Field>
                <Field label="Date"><input value={f.date.split('-').reverse().join('/')} readOnly /></Field>
                <Field label="Heure"><input value={tm(f.sm)} readOnly /></Field>
              </div>
              {(sales && sales.length > 0) && (
                <div className="cdl2">
                  <small>Ventes du jour :</small>
                  {sales.map((x) => (
                    <button type="button" key={x.id} className={'chp' + (x.id === f.id ? ' on' : '')} onClick={() => onPickSale(x)}>
                      {x.tk ? 'TK ' + String(x.tk).padStart(6, '0') : 'brouillon'} · {ar(totals(x.lines).ttc)}
                    </button>
                  ))}
                  {!isNew && <button type="button" className="chp new" onClick={onNewSale}>+ Nouvelle vente</button>}
                </div>
              )}
            </section>
          )}
          {!counter && <section className="msec">
            <h3>Réservation</h3>
            <div className="grid g4">
              <Field label="Client" wide>
                <select value={nc ? '__new' : f.cl} onChange={(e) => {
                  if (e.target.value === '__new') setNc({ name: '', tel: '', fl: natOpts.pref[0].k })
                  else { setNc(null); up({ cl: e.target.value }) }
                }} disabled={locked}>
                  <option value="">— Choisir un client —</option>
                  <option value="__new">+ Créer un nouveau client…</option>
                  {clients.map((c) => <option key={c.id} value={c.id}>{c.name} · {telTxt(c.tel)}</option>)}
                </select>
              </Field>
              <Field label="Masseur(se) N°1" wide>
                <select value={f.th} onChange={(e) => up({ th: e.target.value })}>
                  {okTh.map((x) => <option key={x.id} value={x.id}>{x.name} · {x.age} ans{x.ok ? '' : ' (absente)'}</option>)}
                </select>
              </Field>
              {[['th2', 'Masseur(se) N°2'], ['th3', 'Coiffeur(se) N°1']].map(([k, l]) => (
                <Field label={l} key={k} wide>
                  <select value={f[k] || ''} onChange={(e) => up({ [k]: e.target.value })}>
                    <option value="">— aucun —</option>
                    {db.th.filter((x) => x.ok && x.id !== f.th && x.id !== f[k === 'th2' ? 'th3' : 'th2']).map((x) => {
                      const busy = db.bks.some((o) => o.id !== f.id && o.date === f.date && [o.th, o.th2, o.th3].includes(x.id) && o.sm < f.sm + f.dm && o.sm + o.dm > f.sm)
                      return <option key={x.id} value={x.id} disabled={busy}>{x.name}{busy ? ' (occupé)' : ''}</option>
                    })}
                  </select>
                </Field>
              ))}
              <Field label="N° box / coiffeuse" wide>
                <select value={f.box || ''} onChange={(e) => up({ box: e.target.value })}>
                  <option value="">— aucune —</option>
                  {BOXES.map(([b, , ic, form]) => <option key={b} value={b} disabled={db.bks.some((o) => o.id !== f.id && o.box === b && o.date === f.date && o.sm < f.sm + f.dm && o.sm + o.dm > f.sm)}>{ic} {b} · {form}</option>)}
                </select>
              </Field>
              {nc && (
                <div className="newcl">
                  <b>Nouveau client</b>
                  <Field label="Nom et prénom"><input autoFocus value={nc.name} onChange={(e) => setNc({ ...nc, name: e.target.value })} placeholder="Rakoto Jean" /></Field>
                  <div className="fld"><label>Téléphone</label><PhoneInput value={nc.tel} fl={nc.fl} onChange={(tel) => setNc((p) => ({ ...p, tel }))} /></div>
                  <Field label="Nationalité">
                    <select value={nc.fl} onChange={(e) => setNc({ ...nc, fl: e.target.value })}>
                      <optgroup label="Nationalités préférentielles">
                        {natOpts.pref.map((x) => <option key={x.k} value={x.k}>{x.lab}</option>)}
                      </optgroup>
                      <optgroup label="Toutes les nationalités (A–Z)">
                        {natOpts.rest.map((x) => <option key={x.k} value={x.k}>{x.lab}</option>)}
                      </optgroup>
                    </select>
                  </Field>
                  <div className="nca">
                    <button type="button" className="btn pr" onClick={createClient}>Créer le client</button>
                    <button type="button" className="btn" onClick={() => setNc(null)}>Annuler</button>
                  </div>
                </div>
              )}
            </div>
            <div className="grid g6" style={{ marginTop: 10 }}>
              <Field label="Date"><input type="date" value={f.date} onChange={(e) => e.target.value && up({ date: e.target.value })} /></Field>
              <Field label="Début"><input type="time" min={tmc(START * 60)} max={tmc(END * 60)} value={tmc(f.sm)} onChange={(e) => up({ sm: parseHM(e.target.value) })} /></Field>
              <Field label={'Durée (min) · ' + durTxt(f.dm)}>
                <input type="number" min="1" step="5" value={f.dm} onChange={(e) => setDur(Math.max(1, +e.target.value || 1))} disabled={locked} />
              </Field>
              <Field label="Fin"><input value={tm(f.sm + f.dm)} readOnly /></Field>
            </div>
            <div className="fld" style={{ marginTop: 10 }}>
              <label>Statut</label>
              <div className="seg stt">
                {Object.entries(STATUS).map(([k, v]) => (
                  <button key={k} type="button" className={f.st === k ? 'on s-' + k : ''} onClick={() => { if (k === 'pay' && !f.pay) return setErr('Choisissez d’abord le mode de paiement : une réservation payée est en BLEUE.'); setErr(''); up({ st: k }) }}>
                    <span className="sw" style={{ background: v.sw, borderColor: v.bd }} />{v.n}
                  </button>
                ))}
              </div>
            </div>
          </section>}

          <section className="msec">
            <h3>Paiement</h3>
            <div className="grid g4">
              <Field label="Mode de paiement">
                <select value={f.pay || ''} onChange={(e) => setPay(e.target.value || null)}>
                  <option value="">À payer (non payé)</option>
                  {Object.entries(PAY).map(([k, v]) => <option key={k} value={k}>{v.n}</option>)}
                </select>
              </Field>
              <Field label="Numéro payeur"><input value={f.payNo} disabled={!f.pay} onChange={(e) => up({ payNo: e.target.value })} placeholder="0321063927" /></Field>
              <Field label="Transaction" wide><input value={f.txn} disabled={!f.pay} onChange={(e) => up({ txn: e.target.value })} placeholder="TXN-000098" /></Field>
            </div>
          </section>

          <section className="msec">
            <h3>Détails du ticket</h3>
            <div className="grid g4">
              <Field label="Type de ticket" wide>
                <select value={f.kind || ''} onChange={(e) => up({ kind: e.target.value })}>
                  <option value="">Automatique · {TICKET_TYPES[ticketKind({ ...f, kind: '' }, db)]}</option>
                  {Object.entries(TICKET_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </Field>
              {ticketKind(f, db) === 'resto' && !counter && <Field label="Couverts"><input type="number" min="0" value={f.pax || ''} onChange={(e) => up({ pax: +e.target.value || 0 })} /></Field>}
              {['dayuse', 'nuit', 'salle'].includes(ticketKind(f, db)) && (staysOf(f, db).length
                ? <p className="note">Les détails viennent de la réservation liée (planning hôtel / salle).</p>
                : (() => {
                  const kind = ticketKind(f, db), m = f.stay || {}
                  const set = (o) => up({ stay: { ...m, ...o } })
                  const num = (k, label) => <Field label={label}><input type="number" min="0" value={m[k] || ''} onChange={(e) => set({ [k]: +e.target.value || 0 })} /></Field>
                  const time = (k, label) => <Field label={label}><input type="time" value={m[k] == null ? '' : tmc(m[k])} onChange={(e) => set({ [k]: e.target.value ? parseHM(e.target.value) : null })} /></Field>
                  return (<>
                    <Field label={kind === 'salle' ? 'Salle' : 'N° chambre'}><input value={m.room ?? (f.table || '').replace(/^#/, '')} onChange={(e) => set({ room: e.target.value })} /></Field>
                    <Field label={kind === 'nuit' ? 'Arrivée' : 'Date'}><input type="date" value={m.from || f.date} onChange={(e) => set({ from: e.target.value })} /></Field>
                    {kind === 'nuit' && <Field label="Départ"><input type="date" min={m.from || f.date} value={m.to || ''} onChange={(e) => set({ to: e.target.value })} /></Field>}
                    {kind !== 'nuit' && time('h1', kind === 'salle' ? 'De' : 'Arrivée')}
                    {kind !== 'nuit' && time('h2', kind === 'salle' ? 'À' : 'Départ')}
                    {num('adults', kind === 'salle' ? 'Participants' : 'Adultes')}
                    {kind !== 'salle' && num('kids', 'Enfants')}
                  </>)
                })())}
            </div>
          </section>

          <section className="msec inv">
            <h3>
              {tkTxt} · Produits et services
              {locked && <span className="lockb">Facture émise — lignes verrouillées</span>}
            </h3>
            <div className="tscroll vs">
              <table className="lt">
                <thead>
                  <tr>
                    <th style={{ width: '38%' }}>Produit / service</th>
                    <th>Niveau de prix</th><th className="r">PU TTC</th><th className="r">Qté</th><th className="r">Rem. %</th><th className="r">Total TTC</th><th />
                  </tr>
                </thead>
                <tbody>
                  {f.lines.length === 0 && <tr><td colSpan={7} className="emp">Aucune ligne : cliquez sur « + Ajouter une ligne », puis choisissez le produit.</td></tr>}
                  {f.lines.map((l, i) => (
                    <tr key={i}>
                      <td>
                        <SearchSelect label={l.label} items={db.catalog} disabled={locked} onPick={(pid) => pickProd(i, pid)} />
                        <span className="ltime">{['h1', 'h2'].map((k, n) => <label key={k}>{n ? 'à' : 'De'} <input type="time" value={l[k] || ''} disabled={locked} onChange={(e) => up({ lines: f.lines.map((x, j) => (j === i ? { ...x, [k]: e.target.value } : x)) })} /></label>)}</span>
                        {l.main && <small className="hint2">Ligne principale : la quantité suit la durée</small>}
                        {l.pack && <small className="hint2">Pack / forfait tout compris : seul le prix du pack est imprimé</small>}
                      </td>
                      <td>
                        <select value={l.lvl ?? 0} disabled={locked} onChange={(e) => setLvl(i, +e.target.value)}>
                          {db.levels.map((n, k) => <option key={k} value={k}>{k + 1} · {n}</option>)}
                        </select>
                      </td>
                      <td className="r">
                        <MoneyInput value={l.pu} disabled={locked} aria-label="Prix unitaire TTC"
                          onChange={(v) => setLine(i, { pu: v })} style={{ width: 96, textAlign: 'right' }} />
                      </td>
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
          </section>
          {err && <div className="err" role="alert">{err}</div>}
        </div>

        {/* partie FIXE : ajout de ligne, format, totaux */}
        <div className="mfix">
          {!locked && <button type="button" className="btn" onClick={addLine}>+ Ajouter une ligne</button>}
          <div className="multi">
            <b>MULTI-PAIEMENTS</b>
            {(() => {
              const l = f.pays || []
              const put = (list) => {
                let other = 0
                const net = settle(f, t.ttc).net
                const pays = list.map((p) => { if (p.m === 'cash') return p; const a = Math.min(+p.a || 0, Math.max(0, net - other)); other += a; return { ...p, a } }); const x = settle({ ...f, pays, pay: null }, t.ttc); up({ pays, pay: pays.length && !x.reste ? pays[0].m : null }) }
              const st = settle(f, t.ttc)
              const recu = st.pays.reduce((a, x) => a + (+x.a || 0), 0)
              const cash = st.pays.filter((x) => x.m === 'cash').reduce((a, x) => a + (+x.a || 0), 0)
              return (<>
                <div className="multi-add">{Object.entries(PAY).map(([id, p]) => <button type="button" className="btn" key={id} onClick={() => put([...l, { d: mgNow().iso, m: id, a: l.length ? st.reste : st.net }])}>+ {p.n}</button>)}</div>
                {l.map((x, i) => (
                  <div className="vrow" key={i}>
                    <select aria-label="Mode" value={x.m} onChange={(e) => put(l.map((y, j) => (j === i ? { ...y, m: e.target.value } : y)))}>{Object.entries(PAY).map(([id, p]) => <option key={id} value={id}>{p.n}</option>)}</select>
                    <MoneyInput value={x.a} onChange={(a) => put(l.map((y, j) => (j === i ? { ...y, a } : y)))} />
                    <button type="button" className="btn" aria-label="Retirer" onClick={() => put(l.filter((_, j) => j !== i))}>×</button>
                  </div>
                ))}
                <div className="multi-sum">
                  <span>À encaisser <b>{ar(st.net)}</b></span><span>Total reçu <b>{ar(recu)}</b></span>
                  <span>Espèces rendues <b>{ar(st.rendu)}</b></span><span className={st.reste ? 'due' : 'ok'}>Reste à payer <b>{ar(st.reste)}</b></span>
                </div>
                {st.rendu > cash && <div className="err" role="alert">Le trop-perçu dépasse les espèces reçues : vérifiez les montants.</div>}
              </>)
            })()}
          </div>
          <details className="vers">
            <summary>Acomptes · Arrhes</summary>
            {[['acomptes', 'Acomptes', 'Versé à l’arrivée du client (avec N° ticket)'], ['arrhes', 'Arrhes', 'Versé à la réservation, déduit à l’ouverture du ticket']].map(([k, lab, def]) => {
              const l = f[k] || []
              const put = (i, o) => up({ [k]: l.map((x, j) => (j === i ? { ...x, ...o } : x)) })
              return (
                <div key={k}>
                  <b title={def}>{lab} ⓘ</b> <small>{def}</small>
                  {l.map((x, i) => (
                    <div className="vrow" key={i}>
                      {x.no && <small>{x.no}</small>}
                      <input type="date" aria-label="Date" value={x.d} onChange={(e) => put(i, { d: e.target.value })} />
                      <select aria-label="Mode" value={x.m} onChange={(e) => put(i, { m: e.target.value })}>{Object.entries(PAY).map(([id, p]) => <option key={id} value={id}>{p.n}</option>)}</select>
                      <MoneyInput value={x.a} onChange={(a) => put(i, { a })} />
                      <button type="button" className="btn" aria-label="Retirer" onClick={() => up({ [k]: l.filter((_, j) => j !== i) })}>×</button>
                    </div>
                  ))}
                  <button type="button" className="btn" onClick={() => up({ [k]: [...l, { id: newPayId(), d: f.date, m: f.pay || Object.keys(PAY)[0], a: 0 }] })}>+ Versement</button>
                </div>
              )
            })}
          </details>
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
              <div className="g"><span>Total TTC</span><b>{ar(t.ttc)}</b></div>
              <div className="g"><span>Net à payer</span><b>{ar(t.ttc)}</b></div>
              {versLines(f.arrhes, f.acomptes).map((x, i) => <div key={i}><span>{x.text}</span><b>-{ar(x.a)}</b></div>)}
              {settle(f, t.ttc).rendu > 0 && <div><span>Espèces rendues</span><b>-{ar(settle(f, t.ttc).rendu)}</b></div>}
              <div className="g"><span>Reste à payer</span><b>{ar(settle(f, t.ttc).reste)}</b></div>
            </div>
          </div>
        </div>

        <div className="mf">
          {!isNew && <button type="button" className="btn danger" onClick={() => onDelete(f.id)}>{counter ? 'Supprimer la vente' : 'Annuler la réservation'}</button>}
          <span style={{ flex: 1 }} />
          <button type="button" className="btn" disabled={!f.lines.length} onClick={() => setSharing(true)}>👥 Partager{f.split?.n > 1 ? ' (' + f.split.n + ')' : ''}</button>
          <button type="button" className="btn" onClick={() => askPrint('ticket')}>Imprimer « Ticket »</button>
          <button type="button" className="btn" onClick={() => askPrint('facture')}>Imprimer « Facture »</button>
          <button type="button" className="btn" onClick={onClose}>Fermer</button>
          <button type="button" className="btn pr" onClick={submit}>Enregistrer</button>
        </div>
      </div>

      {conf && (
        <Ask title="Passage du Ticket en Facture !" onClose={() => setConf(false)}
          foot={<><span style={{ flex: 1 }} /><button className="btn no" onClick={() => setConf(false)}>NON</button><button className="btn yes" autoFocus onClick={issue}>OUI</button></>}>
          <p><b>{tkTxt}</b> va devenir une facture.</p>
          <p className="note">Un numéro de facture sera attribué et les lignes seront verrouillées.</p>
        </Ask>
      )}
      {ask && (
        <Ask title={'Impression ' + (ask.kind === 'ticket' ? 'Ticket ' + (f.tk ? db.settings.tkPre + '/' + f.tkYear + '/' + String(f.tk).padStart(6, '0') : '') : 'Facture ' + (f.fct ? db.settings.fctPre + '/' + f.fctYear + '/' + String(f.fct).padStart(6, '0') : ''))} onClose={() => setAsk(null)}
          foot={<>
            <button className="btn" onClick={() => setAsk(null)}>Annuler</button>
            <span style={{ flex: 1 }} />
            <button className="btn" autoFocus onClick={() => { setDoc(ask.kind); setAsk(null) }}>Aperçu</button>
            <button className="btn pr" onClick={() => { setPaper({ kind: ask.kind, format: 'ticket' }); setAsk(null) }}>Imprimer ticket</button>
            <button className="btn pr" onClick={() => { setPaper({ kind: ask.kind, format: 'a4' }); setAsk(null) }}>Imprimer A4</button>
          </>}>
          <div className="pk">
            <label>Type d’impression</label>
            <div className="seg">
              {INVOICE_MODES.map((m) => (
                <button key={m.k} type="button" title={m.t} className={f.mode === m.k ? 'on' : ''} onClick={() => up({ mode: m.k })}>{m.l}</button>
              ))}
            </div>
            {f.mode === 'simp' && (
              <div className="grid g2 simp">
                <Field label="Qté"><input type="number" min="1" value={f.simpQty ?? 1} onChange={(e) => up({ simpQty: e.target.value === '' ? '' : Math.max(1, +e.target.value || 1) })} /></Field>
                <Field label="Libellé">
                  <select value={f.simpLabel || ''} onChange={(e) => up({ simpLabel: e.target.value })}>
                    <option value="">Automatique</option>
                    {SIMP_LABELS.map((x) => <option key={x} value={x}>{x}</option>)}
                  </select>
                </Field>
              </div>
            )}
            <label>Devises disponibles</label>
            <div className="pkc">
              {CURRENCIES.map((c) => (
                <button key={c.code} type="button" className={'pkb' + (curCode === c.code ? ' on' : '')} onClick={() => setCurrency(c.code)}>
                  <span className="flag sm" style={{ background: CUR_FLAGS[c.flag] }} />
                  <b>{c.lab}</b><small>{c.code}</small>
                  <em>{moneyIn(t.ttc, c.code)}</em>
                </button>
              ))}
            </div>
            <small className="hint2">Les taux se modifient à la main dans Réglages ; ils suivent le taux du jour tant qu’ils ne sont pas modifiés.</small>
          </div>
        </Ask>
      )}
      {doc && <DocModal kind={doc} b={f} db={db} onClose={() => setDoc(null)} />}
      {paper && <PrintPortal kind={paper.kind} format={paper.format} b={f} db={db} />}
      {sharing && (
        <SplitBill b={f} db={db} onClose={() => setSharing(false)}
          onSave={(x) => { const r = onSave(x, false, true); if (!r.err) { setF(r.b); setErr('') } return r }} />
      )}
    </div>
  )
}
