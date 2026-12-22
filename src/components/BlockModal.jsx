// Blocage thérapeute : date(s) et plage horaire (heures / minutes) pendant lesquelles la thérapeute ne travaille pas.
// Matin = avant 12H · Après-midi = à partir de 12H (couleurs distinctes dans le planning).
import { useState } from 'react'
import { backdrop } from './backdrop'
import { START, END, NOON, dayInfo, tm, newId } from '../data'

const p2 = (n) => String(n).padStart(2, '0')
const hhmm = (m) => p2(Math.floor(m / 60)) + ':' + p2(m % 60)
const toMin = (v) => { const [h, m] = String(v).split(':').map(Number); return (h || 0) * 60 + (m || 0) }
export const periodOf = (b) => (b.sm <= START * 60 && b.em >= END * 60 ? 'Journée' : b.em <= NOON ? 'Matin' : b.sm >= NOON ? 'Après-midi' : 'Matin + après-midi')

export default function BlockModal({ say, db, setDb, today, date, onClose }) {
  const [f, setF] = useState({ th: (db.th[0] || {}).id || '', from: date || today, to: date || today, sm: START * 60, em: END * 60, reason: '' })
  const [err, setErr] = useState('')
  const up = (p) => { setF((q) => ({ ...q, ...p })); setErr('') }
  const preset = (sm, em) => up({ sm, em })
  const blocks = (db.blocks || []).slice().sort((a, b) => a.from.localeCompare(b.from) || a.sm - b.sm)
  const thName = (id) => (db.th.find((t) => t.id === id) || { name: '?' }).name

  const add = () => {
    if (!f.th) return setErr('Choisissez une thérapeute.')
    if (!f.from || !f.to) return setErr('Indiquez la date de début et la date de fin.')
    if (f.to < f.from) return setErr('La date de fin est avant la date de début.')
    if (f.em <= f.sm) return setErr('L’heure de fin doit être après l’heure de début.')
    if (f.sm < START * 60 || f.em > END * 60) return setErr('Plage autorisée : ' + tm(START * 60) + ' – ' + tm(END * 60) + '.')
    const k = db.bks.find((o) => o.th === f.th && o.date >= f.from && o.date <= f.to && f.sm < o.sm + o.dm && f.em > o.sm)
    if (k) return setErr('Une réservation existe déjà le ' + dayInfo(k.date).full + ' (' + tm(k.sm) + ' – ' + tm(k.sm + k.dm) + ') : déplacez-la d’abord.')
    say('Indisponibilité enregistrée.')
    setDb((p) => ({ ...p, blocks: [...(p.blocks || []), { id: newId(), th: f.th, from: f.from, to: f.to, sm: f.sm, em: f.em, reason: f.reason.trim() }] }))
    setF((q) => ({ ...q, reason: '' }))
  }
  const del = (id) => { say('Indisponibilité supprimée.'); setDb((p) => ({ ...p, blocks: (p.blocks || []).filter((x) => x.id !== id) })) }

  return (
    <div className="mback" {...backdrop(() => onClose())}>
      <div className="modal" style={{ width: 'min(680px,100%)' }} role="dialog" aria-label="Blocage thérapeute">
        <div className="mh">
          <h2>Blocage thérapeute<small>Dates et heures pendant lesquelles la thérapeute ne travaille pas (congé, absence, formation…)</small></h2>
          <button className="btn pr" onClick={onClose}>Terminer</button>
        </div>
        <div className="mb">
          <section className="msec">
            <h3>Nouveau blocage</h3>
            <div className="grid g2">
              <div className="fld"><label>Thérapeute</label>
                <select value={f.th} onChange={(e) => up({ th: e.target.value })}>
                  {db.th.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </div>
              <div className="fld"><label>Motif (facultatif)</label><input value={f.reason} onChange={(e) => up({ reason: e.target.value })} placeholder="Congé, formation, rendez-vous…" /></div>
              <div className="fld"><label>Du (date)</label><input type="date" value={f.from} onChange={(e) => up({ from: e.target.value, to: f.to < e.target.value ? e.target.value : f.to })} /></div>
              <div className="fld"><label>Au (date)</label><input type="date" min={f.from} value={f.to} onChange={(e) => up({ to: e.target.value })} /></div>
              <div className="fld"><label>De (heure : minutes)</label><input type="time" step="300" value={hhmm(f.sm)} onChange={(e) => up({ sm: toMin(e.target.value) })} /></div>
              <div className="fld"><label>À (heure : minutes)</label><input type="time" step="300" value={hhmm(f.em)} onChange={(e) => up({ em: toMin(e.target.value) })} /></div>
            </div>
            <div className="blkpre">
              <button type="button" className={'chp am' + (f.sm === START * 60 && f.em === NOON ? ' on' : '')} onClick={() => preset(START * 60, NOON)}>Matin {tm(START * 60)}–{tm(NOON)}</button>
              <button type="button" className={'chp pm' + (f.sm === NOON && f.em === END * 60 ? ' on' : '')} onClick={() => preset(NOON, END * 60)}>Après-midi {tm(NOON)}–{tm(END * 60)}</button>
              <button type="button" className={'chp' + (f.sm === START * 60 && f.em === END * 60 ? ' on' : '')} onClick={() => preset(START * 60, END * 60)}>Journée entière</button>
            </div>
            {err && <div className="err" role="alert">{err}</div>}
            <button className="btn pr" style={{ marginTop: 10 }} onClick={add}>Bloquer cette plage</button>
          </section>

          <section className="msec">
            <h3>Blocages enregistrés ({blocks.length})</h3>
            {blocks.length === 0 && <p className="note">Aucun blocage.</p>}
            {blocks.map((b) => {
              const per = periodOf(b)
              return (
                <div className="blkrow" key={b.id}>
                  <span className={'bper ' + (per === 'Matin' ? 'am' : per === 'Après-midi' ? 'pm' : 'dy')}>{per}</span>
                  <span className="bt"><b>{thName(b.th)}</b>
                    <small>{b.from === b.to ? dayInfo(b.from).long : dayInfo(b.from).full + ' → ' + dayInfo(b.to).full} · {tm(b.sm)} – {tm(b.em)}{b.reason ? ' · ' + b.reason : ''}</small>
                  </span>
                  <button type="button" className="ibtn danger sm" aria-label="Supprimer le blocage" onClick={() => del(b.id)}>×</button>
                </div>
              )
            })}
          </section>
        </div>
      </div>
    </div>
  )
}
