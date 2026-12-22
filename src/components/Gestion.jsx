// Gestion : Fichier clients, Thérapeutes, Utilisateurs (droits selon le rôle)
import { useState } from 'react'
import { ar, tm, FLAGS, ROLES, COUNTER_ID, bookingAmt, levelOf } from '../data'

const LV = ['Nouveau', 'Bronze', 'Argent', 'Or']
const day = (d) => d.split('-').reverse().join('/')
const NAT = () => Object.entries(FLAGS).map(([k, f]) => [k, f.lab])
const SEX = [['', '—'], ['H', 'Homme'], ['F', 'Femme']]

export default function Gestion({ page, db, setDb, users, setUsers, me, canCA, say }) {
  const [q, setQ] = useState('')
  const [tab, setTab] = useState('all')
  const [form, setForm] = useState(null)
  const [err, setErr] = useState('')
  const r = me.role, sup = r === 'sup', boss = sup || r === 'resp'
  const isU = page === 'users', isT = page === 'th'
  if (isU && !boss) return <main className="shop"><p>Accès réservé au Superviseur et au Responsable.</p></main>

  const canAdd = isT || isU ? boss : boss || r === 'emp'
  const mayEdit = (x) => (isU ? sup || ['emp', 'stag'].includes(x.role) : canAdd)
  const roles = Object.entries(ROLES).filter(([k]) => sup || k === 'emp' || k === 'stag').map(([k, v]) => [k, v.n])
  const list = isU ? users : isT ? db.th : db.clients.filter((c) => c.id !== COUNTER_ID)
  const tabs = isU ? [['all', 'Tous'], ...Object.entries(ROLES).map(([k, v]) => [k, v.short])]
    : isT ? [['all', 'Tous'], ['ok', 'Actifs'], ['out', 'OUT']]
    : [['all', 'Tous'], ...LV.map((l, i) => [String(i), l])]
  const inTab = (x, k) => k === 'all' || (isU ? x.role === k : isT ? x.ok === (k === 'ok') : levelOf(x.ca) === +k)
  const shown = list.filter((x) => inTab(x, tab) && [x.name, x.tel, x.zone, x.email].join(' ').toLowerCase().includes(q.toLowerCase()))

  // [clé, libellé, type ou liste de choix]
  const fields = isU
    ? [['name', 'Nom'], ['role', 'Rôle', roles], ['sex', 'Sexe', SEX], ['tel', 'Téléphone'], ['email', 'E-mail', 'email'], ['dob', 'Date de naissance', 'date'], ['address', 'Adresse'], ['cin', 'N° CIN'], ['code', 'Code (1 à 8 chiffres)', 'password'], ['photo', 'Photo de profil', 'img']]
    : isT ? [['name', 'Nom'], ['tel', 'Téléphone'], ['fl', 'Nationalité', NAT()], ['email', 'E-mail', 'email'], ['sex', 'Sexe', SEX], ['dob', 'Date de naissance', 'date'], ['age', 'Âge', 'number'], ['address', 'Adresse'], ['zone', 'Quartier'], ['spec', 'Spécialités (séparées par des virgules)'], ['bio', 'Biographie'], ['exp', 'Années d’expérience', 'number'], ['radius', 'Rayon de service (km)', 'number'], ['price', 'Tarif de base', 'number'], ['commission', 'Commission (%)', 'number'], ['cin', 'N° CIN'], ['verif', 'Vérification', [['approved', 'Approuvé'], ['pending', 'En attente'], ['rejected', 'Rejeté']]], ['photo', 'Photo de profil', 'img'], ['cinDoc', 'Document CIN', 'img'], ['certif', 'Certificat professionnel', 'img']]
    : [['name', 'Nom et prénom'], ['tel', 'Téléphone'], ['email', 'E-mail', 'email'], ['sex', 'Sexe', SEX], ['dob', 'Date de naissance', 'date'], ['fl', 'Nationalité', NAT()], ['address', 'Adresse'], ['cin', 'N° CIN / passeport'], ['notes', 'Remarques et préférences'], ['photo', 'Photo', 'img']]

  const open = (x) => {
    setErr('')
    const base = x || (isU ? { role: 'stag', sex: '', code: '' } : isT ? { fl: 'MG', age: 25, spec: [], ok: false, verif: 'pending' } : { fl: 'MG' })
    setForm({ ...base, spec: (base.spec || []).join(', ') })
  }
  const write = (fn) => (isU ? setUsers(fn) : setDb((p) => ({ ...p, [isT ? 'th' : 'clients']: fn(p[isT ? 'th' : 'clients']) })))
  const save = (e) => {
    e.preventDefault()
    const f = { ...form, name: (form.name || '').trim() }
    if (!f.name) return setErr('Le nom est obligatoire.')
    if (isU) {
      if (!/^\d{1,8}$/.test(f.code)) return setErr('Code : 1 à 8 chiffres.')
      if (users.some((u) => u.id !== f.id && u.code === f.code)) return setErr('Ce code est déjà utilisé.')
      if (f.id === me.id && f.role !== me.role) return setErr('Vous ne pouvez pas changer votre propre rôle.')
      delete f.spec
    } else if (isT) { f.spec = f.spec.split(',').map((s) => s.trim()).filter(Boolean); f.age = +f.age || 0 }
    else delete f.spec
    if (f.dob) f.age = Math.floor((Date.now() - new Date(f.dob)) / 31557600000)
    if (isT) { f.verif = f.verif || 'approved'; if (f.verif !== 'approved') f.ok = false }
    if (f.id) write((l) => l.map((x) => (x.id === f.id ? f : x)))
    else {
      const id = page[0] + Date.now().toString(36)
      const extra = isT ? { ca: 0, n: 0, rate: 5, since: new Date().getFullYear(), langs: ['Français'] } : isU ? {} : { visits: 0, ca: 0, fav: 'cash' }
      write((l) => [...l, { ...extra, ...f, id }])
    }
    say((f.id ? 'Modification enregistrée : ' : 'Ajout enregistré : ') + f.name)
    setForm(null)
  }
  const hist = form && form.id && !isU ? [...db.bks, ...(db.sales || [])].filter((b) => (isT ? b.th : b.cl) === form.id).sort((a, b) => b.date.localeCompare(a.date)) : []
  const canDel = form && form.id && sup && form.id !== me.id && !hist.length
  const del = () => { if (!err.startsWith('Confirmer')) return setErr('Confirmer : cliquez encore sur Supprimer.'); write((l) => l.filter((x) => x.id !== form.id)); say('Suppression effectuée : ' + form.name); setForm(null) }
  const toggle = (x) => { say(((isT ? x.ok : !x.off) ? 'Désactivé : ' : 'Activé : ') + x.name); write((l) => l.map((y) => (y.id === x.id ? (isT ? { ...y, ok: !y.ok } : { ...y, off: !y.off }) : y))) }

  const upload = (k, file) => {
    if (!file) return
    const img = new Image(), url = URL.createObjectURL(file)
    img.onload = () => {
      const z = Math.min(1, 600 / Math.max(img.width, img.height)), c = document.createElement('canvas')
      c.width = img.width * z; c.height = img.height * z
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url)
      setForm((p) => ({ ...p, [k]: c.toDataURL('image/jpeg', 0.7) }))
    }
    img.src = url
  }
  const verify = (x, verif) => { write((l) => l.map((y) => (y.id === x.id ? { ...y, verif, ok: verif === 'approved' } : y))); say((verif === 'approved' ? 'Approuvé : ' : 'Rejeté : ') + x.name) }
  const bulk = (on) => { const ids = shown.filter((x) => x.id !== me.id && mayEdit(x)).map((x) => x.id); write((l) => l.map((y) => (ids.includes(y.id) ? (isT ? { ...y, ok: on && (y.verif || 'approved') === 'approved' } : { ...y, off: !on }) : y))); say((on ? 'Activation' : 'Désactivation') + ' groupée : ' + ids.length) }

  return (
    <main className="shop">
      <div className="row"><h2 className="grow">{isU ? 'Utilisateurs' : isT ? 'Thérapeutes' : 'Fichier clients'}</h2>
        {canAdd && <button className="btn blue" onClick={() => open()}>+ Ajouter</button>}</div>
      <div className="row">{tabs.map(([k, l]) => <button key={k} className={'btn' + (tab === k ? ' blue' : '')} onClick={() => setTab(k)}>{l} ({list.filter((x) => inTab(x, k)).length})</button>)}</div>
      <input type="search" placeholder="Rechercher (nom, téléphone…)" aria-label="Rechercher" value={q} onChange={(e) => setQ(e.target.value)} />
      {boss && (isT || isU) && <div className="row"><button className="btn" onClick={() => bulk(true)}>Activer la liste affichée</button><button className="btn" onClick={() => bulk(false)}>Désactiver la liste affichée</button></div>}
      <div className="gcards">
        {shown.map((x) => (
          <article className="card gcard" key={x.id}>
            <div className="row"><span className="gav">{x.photo ? <img src={x.photo} alt="" style={{ borderRadius: '50%' }} /> : (x.name || '?')[0]}</span>
              <div className="grow"><b>{x.name}</b><small>{isU ? ROLES[x.role].n : x.tel}</small></div>
              <em className={'gst' + ((isT ? !x.ok : x.off) ? ' gst-out' : '')}>{isT ? (x.ok ? 'Actif' : 'OUT') : isU ? (x.off ? 'Désactivé' : 'Actif') : LV[levelOf(x.ca)]}</em></div>
            <small>{isU ? [x.tel, x.email].filter(Boolean).join(' · ') || '—'
              : isT ? [(FLAGS[x.fl] || {}).lab, x.age + ' ans', x.zone, (x.spec || []).join(', ')].filter(Boolean).join(' · ')
              : [(FLAGS[x.fl] || {}).lab, x.visits + ' visites', canCA ? ar(x.ca) : ''].filter(Boolean).join(' · ')}</small>
            {isT && canCA && <small>CA {ar(x.ca)} · commission {x.commission ?? 10} %</small>}
            {isT && boss && x.verif && x.verif !== 'approved' && <div className="row"><span className="grow">{x.verif === 'pending' ? 'À vérifier' : 'Rejeté'}</span><button className="btn" onClick={() => verify(x, 'approved')}>Approuver</button><button className="btn" onClick={() => verify(x, 'rejected')}>Rejeter</button></div>}
            {mayEdit(x) && <div className="row">
              <button className="btn" onClick={() => open(x)}>Voir / Modifier</button>
              {(isT || (isU && x.id !== me.id)) && <button className="btn" onClick={() => toggle(x)}>{(isT ? x.ok : !x.off) ? 'Désactiver' : 'Activer'}</button>}
            </div>}
          </article>
        ))}
        {!shown.length && <p>Aucun résultat.</p>}
      </div>
      {form && (
        <div className="veil" onClick={() => setForm(null)}>
          <form className="card win" onClick={(e) => e.stopPropagation()} onSubmit={save}>
            <h3>{form.id ? 'Modifier' : 'Ajouter'}</h3>
            {fields.map(([k, l, t]) => (
              <label className="fld" key={k}>{l}
                {t === 'img'
                  ? <>{form[k] ? <img src={form[k]} alt="" style={{ width: 90, height: 60, objectFit: 'contain' }} /> : null}<input type="file" accept="image/*" onChange={(e) => upload(k, e.target.files[0])} /></>
                  : Array.isArray(t)
                  ? <select value={form[k] || ''} onChange={(e) => setForm({ ...form, [k]: e.target.value })}>{t.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select>
                  : <input type={t || 'text'} autoComplete="off" value={form[k] ?? ''} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />}
              </label>
            ))}
            {err && <div className="err" role="alert">{err}</div>}
            <div className="row">{canDel && <button type="button" className="btn danger" onClick={del}>Supprimer</button>}<span className="grow" />
              <button type="button" className="btn" onClick={() => setForm(null)}>Fermer</button><button className="btn blue">Enregistrer</button></div>
            {hist.slice(0, 10).map((b) => <small key={b.id}>{day(b.date)} · {tm(b.sm)} · {b.lines.map((x) => x.label).join(', ')}{canCA ? ' · ' + ar(bookingAmt(b)) : ''}</small>)}
          </form>
        </div>
      )}
    </main>
  )
}
