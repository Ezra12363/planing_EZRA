// « Rattaché à » : sociétés, ONG, ministères existants, avec création (NIF, STAT, RCS, contact)
import { useState } from 'react'
export const ORG_TYPES = ['Société', 'ONG', 'Ministère', 'Association', 'Tour Operator', 'Fondation']
export const orgList = (db) => {
  const list = [...(db.orgs || [])]
  for (const c of db.clients) {
    const name = c.attach || c.company
    if (name && !list.some((o) => o.name.toLowerCase() === name.toLowerCase())) list.push({ name })
  }
  return list.sort((a, b) => a.name.localeCompare(b.name, 'fr'))
}
const FIELDS = [['name', 'Nom *'], ['type', 'Type'], ['nif', 'NIF'], ['stat', 'STAT'], ['rcs', 'RCS'], ['contact', 'Personne à contacter'], ['tel', 'Téléphone'], ['email', 'E-mail']]

export default function OrgPick({ db, setDb, value, onChange }) {
  const [edit, setEdit] = useState(null)
  const [err, setErr] = useState('')
  const list = orgList(db)
  const cur = list.find((o) => o.name === value)
  const save = () => {
    const o = { ...edit, name: (edit.name || '').trim() }
    if (!o.name) return setErr('Le nom est obligatoire.')
    if (list.some((x) => x.name.toLowerCase() === o.name.toLowerCase() && x.name !== edit.old)) return setErr('Cet organisme existe déjà : choisissez-le dans la liste.')
    const { old, ...item } = o
    setDb((p) => ({
      ...p, orgs: [...(p.orgs || []).filter((x) => x.name !== (old || item.name)), item],
      clients: old && old !== item.name ? p.clients.map((c) => ((c.attach || c.company) === old ? { ...c, attach: item.name, company: item.name } : c)) : p.clients
    }))
    onChange(item.name); setEdit(null); setErr('')
  }
  return (
    <>
      <div className="orow">
        <select aria-label="Rattaché à" value={value || ''} onChange={(e) => { setEdit(null); onChange(e.target.value) }}>
          <option value="">— aucun —</option>{list.map((o) => <option key={o.name} value={o.name}>{o.name}{o.type ? ' (' + o.type + ')' : ''}</option>)}
        </select>
        <button type="button" className="xs dark" onClick={() => { setErr(''); setEdit({ type: 'Société' }) }}>+ Créer</button>
        {cur && <button type="button" className="xs line" onClick={() => { setErr(''); setEdit({ type: 'Société', ...cur, old: cur.name }) }}>Modifier</button>}
      </div>
      {cur && !edit && <small>{[['NIF', cur.nif], ['STAT', cur.stat], ['RCS', cur.rcs], ['Contact', cur.contact], ['Tél', cur.tel], ['E-mail', cur.email]].filter((x) => x[1]).map((x) => x.join(' : ')).join(' · ')}</small>}
      {edit && (
        <div className="obox">
          {FIELDS.map(([k, l]) => (
            <label key={k}>{l}
              {k === 'type' ? <select value={edit.type} onChange={(e) => setEdit({ ...edit, type: e.target.value })}>{ORG_TYPES.map((t) => <option key={t}>{t}</option>)}</select>
                : <input value={edit[k] || ''} onChange={(e) => setEdit({ ...edit, [k]: e.target.value })} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); save() } }} />}
            </label>
          ))}
          {err && <div className="err" role="alert">{err}</div>}
          <div className="orow"><button type="button" className="xs line" onClick={() => setEdit(null)}>Annuler</button><button type="button" className="xs pay" onClick={save}>Enregistrer l’organisme</button></div>
        </div>
      )}
    </>
  )
}
