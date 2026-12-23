// Gestion : Fichier clients, Thérapeutes, Utilisateurs (droits selon le rôle)
import { POSTES } from '../postes'
import '../start.css'
import Phone, { Pick, PhoneInput } from './Phone'
import Icon from './Icon'
import { useState } from 'react'
import { ageOf } from '../age'
import { ar, tm, FLAGS, ROLES, COUNTER_ID, bookingAmt, levelOf } from '../data'

const LV = ['Nouveau', 'Bronze', 'Argent', 'Or']
const day = (d) => d.split('-').reverse().join('/')
const NAT = () => Object.entries(FLAGS).map(([k, f]) => [k, f.lab])
const SEX = [['', '—'], ['H', 'Homme'], ['F', 'Femme']]

// les listes à drapeaux ne doivent pas être dans un <label>
const Wrap = ({ k, children, ...p }) => (k === 'tel' || k === 'fl' ? <div {...p}>{children}</div> : <label {...p}>{children}</label>)

// Activer : utilisateur ; désactiver : utilisateur barré
const UserIcon = ({ off }) => (
  <Icon size={18}><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6" />{off && <path d="M3 3l18 18" />}</Icon>
)

export default function Gestion({ page, db, setDb, users, setUsers, me, canCA, say }) {
  const [q, setQ] = useState('')
  const [tab, setTab] = useState('all')
  const [form, setForm] = useState(null)
  const [view, setView] = useState(null)
  const [err, setErr] = useState('')
  const [sort, setSort] = useState('name')
  const [ask, setAsk] = useState(null) // { run, on, label, step, pwd, bad }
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
    .sort((a, b) => (sort === 'ca' ? (b.ca || 0) - (a.ca || 0) : String((sort === 'fl' ? (FLAGS[a.fl] || {}).lab : a[sort]) || '').localeCompare(String((sort === 'fl' ? (FLAGS[b.fl] || {}).lab : b[sort]) || ''), 'fr')))

  // [clé, libellé, type ou liste de choix]
  const fields = isU
    ? [['last', 'Nom'], ['first', 'Prénom'], ['role', 'Rôle', roles], ['poste', 'Poste (menu de démarrage)', Object.entries(POSTES)], ['fl', 'Nationalité', NAT()], ['sex', 'Sexe', SEX], ['tel', 'Téléphone'], ['email', 'E-mail', 'email'], ['dob', 'Date de naissance', 'date'], ['age', 'Âge', 'age'], ['address', 'Adresse'], ['cin', 'N° CIN'], ['code', 'Code (1 à 8 chiffres)', 'password'], ['photo', 'Photo de profil', 'img']]
    : isT ? [['last', 'Nom'], ['first', 'Prénom'], ['tel', 'Téléphone'], ['fl', 'Nationalité', NAT()], ['email', 'E-mail', 'email'], ['sex', 'Sexe', SEX], ['dob', 'Date de naissance', 'date'], ['age', 'Âge', 'age'], ['address', 'Adresse'], ['zone', 'Quartier'], ['spec', 'Spécialités (séparées par des virgules)'], ['bio', 'Biographie'], ['exp', 'Années d’expérience', 'number'], ['radius', 'Rayon de service (km)', 'number'], ['price', 'Tarif de base', 'number'], ['cin', 'N° CIN'], ['verif', 'Vérification', [['approved', 'Approuvé'], ['pending', 'En attente'], ['rejected', 'Rejeté']]], ['photo', 'Photo de profil', 'img'], ['cinDoc', 'Document CIN', 'img'], ['certif', 'Certificat professionnel', 'img'], ['code', 'Code de connexion (1 à 8 chiffres)', 'password']]
    : [['last', 'Nom'], ['first', 'Prénom'], ['zone', 'Ville / quartier'], ['tel', 'Téléphone'], ['email', 'E-mail', 'email'], ['sex', 'Sexe', SEX], ['dob', 'Date de naissance', 'date'], ['age', 'Âge', 'age'], ['fl', 'Nationalité', NAT()], ['address', 'Adresse'], ['cin', 'N° CIN / passeport'], ['notes', 'Remarques et préférences'], ['photo', 'Photo', 'img'], ['code', 'Code de connexion (1 à 8 chiffres)', 'password']]

  // anciennes fiches : on sépare le nom et le prénom
  const names = (x) => {
    if (!x || x.first != null || x.last != null) return x
    if (isT) return { ...x, first: x.name, last: '' }
    const p = String(x.name || '').trim().split(' ')
    return p.length > 1 ? { ...x, first: p.pop(), last: p.join(' ') } : { ...x, first: '', last: p[0] }
  }
  const open = (x) => {
    setErr('')
    const base = names(x) || (isU ? { role: 'stag', sex: '', code: '' } : isT ? { fl: 'MG', spec: [], ok: false, verif: 'pending' } : { fl: 'MG' })
    setForm({ ...base, spec: (base.spec || []).join(', ') })
  }
  const write = (fn) => (isU ? setUsers(fn) : setDb((p) => ({ ...p, [isT ? 'th' : 'clients']: fn(p[isT ? 'th' : 'clients']) })))
  const save = (e) => {
    e.preventDefault()
    const last = (form.last || '').trim(), first = (form.first || '').trim()
    const f = { ...form, last, first, name: isT ? first : [last, first].filter(Boolean).join(' ') }
    if (/^\+\d+\s*$/.test(f.tel || '')) f.tel = ''
    if (!f.name) return setErr(isT ? 'Le prénom est obligatoire (affiché sur le planning).' : 'Le nom ou le prénom est obligatoire.')
    if (f.code && (!/^\d{1,8}$/.test(f.code) || [...users, ...db.clients, ...db.th].some((u) => u.id !== f.id && u.code === f.code))) return setErr('Code refusé : 1 à 8 chiffres, non utilisé par un autre compte.')
    if (isU) {
      if (!/^\d{1,8}$/.test(f.code)) return setErr('Code : 1 à 8 chiffres.')
      if (users.some((u) => u.id !== f.id && u.code === f.code)) return setErr('Ce code est déjà utilisé.')
      if (f.id === me.id && f.role !== me.role) return setErr('Vous ne pouvez pas changer votre propre rôle.')
      delete f.spec
    } else if (isT) { f.spec = f.spec.split(',').map((s) => s.trim()).filter(Boolean) }
    else delete f.spec
    if (f.dob && ageOf(f.dob) == null) return setErr('Date de naissance invalide.')
    if (isT && !f.dob) return setErr('La date de naissance est obligatoire (elle sert à calculer l’âge).')
    if (f.dob) f.age = ageOf(f.dob)
    else delete f.age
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
  const confirm = (on, label, run) => setAsk({ on, label, run, step: 1, pwd: '', bad: false })
  const doToggle = (x) => { say(((isT ? x.ok : !x.off) ? 'Désactivé : ' : 'Activé : ') + x.name); write((l) => l.map((y) => (y.id === x.id ? (isT ? { ...y, ok: !y.ok } : { ...y, off: !y.off }) : y))) }

  const toggle = (x) => confirm(isT ? !x.ok : !!x.off, x.name, () => doToggle(x))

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
      {boss && (isT || isU) && <div className="row"><button className="btn gbulk ggreen" onClick={() => confirm(true, 'la liste affichée', () => bulk(true))}><UserIcon off={false} />Activer la liste affichée</button><button className="btn gbulk gred" onClick={() => confirm(false, 'la liste affichée', () => bulk(false))}><UserIcon off={true} />Désactiver la liste affichée</button></div>}
      <label>Trier par <select value={sort} onChange={(e) => setSort(e.target.value)}><option value="name">Ordre alphabétique</option><option value="fl">Nationalité</option><option value="zone">Ville</option>{canCA && !isU && <option value="ca">Chiffre d’affaires</option>}</select></label>
      {ask && <div className="veil"><form className="card win" onSubmit={(e) => { e.preventDefault(); if (ask.pwd !== me.code) return setAsk({ ...ask, pwd: '', bad: true }); ask.run(); setAsk(null) }}>
        <h3>Voulez-vous {ask.on ? 'activer' : 'désactiver'} {ask.label} ?</h3>
        {ask.step === 1 ? <div className="row"><button type="button" className="btn ggreen" onClick={() => setAsk({ ...ask, step: 2 })}>Oui</button><button type="button" className="btn gred" onClick={() => setAsk(null)}>Non</button></div>
          : <><input type="password" inputMode="numeric" autoFocus placeholder="Votre mot de passe" value={ask.pwd} onChange={(e) => setAsk({ ...ask, pwd: e.target.value, bad: false })} />
            {ask.bad && <div className="err" role="alert">Mot de passe incorrect.</div>}
            <div className="row"><button className="btn blue">Valider</button><button type="button" className="btn" onClick={() => setAsk(null)}>Annuler</button></div></>}
      </form></div>}
      <div className="gcards lines">
        {shown.map((x) => (
          <article className="card gcard" key={x.id}>
            <div className="row"><span className="gav">{x.photo ? <img src={x.photo} alt="" style={{ borderRadius: '50%' }} /> : (x.name || '?')[0]}</span>
              <div className="grow"><b>{x.name}</b>{isU && <small>{ROLES[x.role].n}</small>}{x.tel ? <small><Phone tel={x.tel} flag={false} /></small> : null}</div>
              <em className={'gst' + ((isT ? !x.ok : x.off) ? ' gst-out' : '')}>{isT ? (x.ok ? 'Actif' : 'OUT') : isU ? (x.off ? 'Désactivé' : 'Actif') : LV[levelOf(x.ca)]}</em></div>
            <small>{FLAGS[x.fl] ? <span className="flag sm" style={{ background: FLAGS[x.fl].bg, marginRight: 6 }} /> : null}{isU ? [(FLAGS[x.fl] || {}).lab, x.email].filter(Boolean).join(' · ') || '—'
              : isT ? [(FLAGS[x.fl] || {}).lab, x.age != null && x.age + ' ans', x.zone, (x.spec || []).join(', ')].filter(Boolean).join(' · ')
              : [(FLAGS[x.fl] || {}).lab, x.visits + ' visites', canCA ? ar(x.ca) : ''].filter(Boolean).join(' · ')}</small>
            {isT && canCA && <small>CA {ar(x.ca)} · commission {Number(db.settings.commission ?? 10)} %</small>}
            {isT && boss && x.verif && x.verif !== 'approved' && <div className="row"><span className="grow">{x.verif === 'pending' ? 'À vérifier' : 'Rejeté'}</span><button className="btn" onClick={() => verify(x, 'approved')}>Approuver</button><button className="btn" onClick={() => verify(x, 'rejected')}>Rejeter</button></div>}
            <div className="row">
              <button className="btn gic" title="Voir" aria-label="Voir" onClick={() => setView(names(x))}><Icon size={18}><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></Icon></button>
              {mayEdit(x) && <button className="btn blue gic" onClick={() => open(x)} title="Modifier" aria-label="Modifier"><Icon size={18}><path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4" /></Icon></button>}
              {mayEdit(x) && <>
              {boss && (isT || (isU && x.id !== me.id)) && <button className={'btn gic' + ((isT ? x.ok : !x.off) ? ' gred' : ' ggreen')} title={(isT ? x.ok : !x.off) ? 'Désactiver' : 'Activer'} aria-label={(isT ? x.ok : !x.off) ? 'Désactiver' : 'Activer'} onClick={() => toggle(x)}><UserIcon off={isT ? x.ok : !x.off} /></button>}
              </>}
            </div>
          </article>
        ))}
        {!shown.length && <p>Aucun résultat.</p>}
      </div>
      {view && (
        <div className="veil" onClick={() => setView(null)}>
          <div className="card win" role="dialog" aria-label={view.name} onClick={(e) => e.stopPropagation()}>
            <div className="row"><h3 className="grow">{view.name}</h3><button className="btn" onClick={() => setView(null)}>Fermer</button></div>
            {view.photo ? <img src={view.photo} alt="" style={{ width: 90, height: 90 }} /> : null}
            {fields.filter(([k, , t]) => k !== 'code' && t !== 'img').map(([k, l, t]) => {
              const v = k === 'age' ? ageOf(view.dob) : view[k], none = v == null || String(v) === '' || (k === 'spec' && !v.length)
              return <div className="row" key={k}><span className="grow">{l}</span><b>
                {none ? '—' : k === 'tel' ? <Phone tel={v} flag={false} /> : k === 'fl' && FLAGS[v] ? <span className="tel"><span className="flag sm" style={{ background: FLAGS[v].bg }} />{FLAGS[v].lab}</span>
                  : Array.isArray(t) ? (t.find(([o]) => o === v) || [0, v])[1] : k === 'spec' ? [].concat(v).join(', ') : k === 'dob' ? day(v) : k === 'age' ? v + ' ans' : v}
              </b></div>
            })}
            {!isU && !isT && <div className="row"><span className="grow">Visites{canCA ? ' · CA' : ''}</span><b>{view.visits}{canCA ? ' · ' + ar(view.ca) : ''}</b></div>}
            {isT && canCA && <div className="row"><span className="grow">CA cumulé</span><b>{ar(view.ca)}</b></div>}
            <div className="row"><span className="grow">Accès par code</span><b>{view.code ? 'Activé' : 'Non défini'}</b></div>
            {['cinDoc', 'certif'].map((k) => (view[k] ? <img key={k} src={view[k]} alt={k} style={{ maxWidth: '100%' }} /> : null))}
          </div>
        </div>
      )}
      {form && (
        <div className="veil" onClick={() => setForm(null)}>
          <form className="card win gform" onClick={(e) => e.stopPropagation()} onSubmit={save}>
            <div className="row ghead"><h3 className="grow">{form.id ? 'Modifier' : 'Ajouter'}</h3><button type="button" className="btn" title="Fermer" aria-label="Fermer la fenêtre" onClick={() => setForm(null)}>✕</button></div>
            {fields.map(([k, l, t]) => (
              <Wrap className="fld" key={k} k={k}>{l}
                {t === 'img'
                  ? <>{form[k] ? <img src={form[k]} alt="" style={{ width: 90, height: 60, objectFit: 'contain' }} /> : null}<input type="file" accept="image/*" onChange={(e) => upload(k, e.target.files[0])} /></>
                  : k === 'tel' ? <PhoneInput value={form.tel} fl={form.fl} onChange={(tel) => setForm((p) => ({ ...p, tel }))} />
                  : k === 'age' ? <input readOnly tabIndex={-1} className="ro" value={ageOf(form.dob) == null ? '—' : ageOf(form.dob) + ' ans'} />
                  : k === 'fl' ? <Pick value={form.fl} onChange={(fl) => setForm((p) => ({ ...p, fl }))} />
                  : Array.isArray(t)
                  ? <select value={form[k] || ''} onChange={(e) => setForm({ ...form, [k]: e.target.value })}>{t.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select>
                  : <input type={t || 'text'} autoComplete="off" value={form[k] ?? ''} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />}
              </Wrap>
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
