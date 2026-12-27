// Gestion : Fichier clients, Thérapeutes, Utilisateurs (droits selon le rôle)
import Remise from './Remise'
import OrgPick from './OrgPick'
import Secret from './Secret'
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
const Wrap = ({ k, children, ...p }) => (k === 'tel' || k === 'fl' || k === 'attach' ? <div {...p}>{children}</div> : <label {...p}>{children}</label>)

// Activer : utilisateur ; désactiver : utilisateur barré
const UserIcon = ({ off }) => (
  <Icon size={18}><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6" />{off && <path d="M3 3l18 18" />}</Icon>
)

// portrait de démonstration (randomuser.me) : fiches de démo seulement (identifiant court)
const photoOf = (x) => {
  if (x.photo || String(x.id).length >= 7) return x.photo
  const n = [...String(x.id)].reduce((a, c) => a * 31 + c.charCodeAt(0), 7)
  const g = x.sex === 'H' ? 'men' : x.sex === 'F' || x.spec ? 'women' : n % 2 ? 'men' : 'women'
  return `https://randomuser.me/api/portraits/${g}/${n % 99}.jpg`
}

export default function Gestion({ page, db, setDb, users, setUsers, me, canCA, say, q = '' }) {
  const [tab, setTab] = useState('all')
  const [form, setForm] = useState(null)
  const [view, setView] = useState(null)
  const [err, setErr] = useState('')
  const [sort, setSort] = useState('name')
  const [dir, setDir] = useState(1)
  const [tab2, setTab2] = useState('form')
  const [org, setOrg] = useState('')
  const [nat, setNat] = useState('')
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

  const visits = (x) => [...db.bks, ...(db.sales || [])].filter((b) => b.cl === x.id).map((b) => b.date).sort()
  // [clé, libellé, type ou liste de choix]
  const fields = isU
    ? [['last', 'Nom'], ['first', 'Prénom'], ['role', 'Rôle', roles], ['poste', 'Poste (menu de démarrage)', Object.entries(POSTES)], ['fl', 'Nationalité', NAT()], ['sex', 'Sexe', SEX], ['tel', 'Téléphone'], ['email', 'E-mail', 'email'], ['dob', 'Date de naissance', 'date'], ['age', 'Âge', 'age'], ['address', 'Adresse'], ['cin', 'N° CIN'], ['code', 'Code (1 à 8 chiffres)', 'password'], ['photo', 'Photo de profil', 'img']]
    : isT ? [['last', 'Nom'], ['first', 'Prénom'], ['tel', 'Téléphone'], ['fl', 'Nationalité', NAT()], ['email', 'E-mail', 'email'], ['sex', 'Sexe', SEX], ['dob', 'Date de naissance', 'date'], ['age', 'Âge', 'age'], ['address', 'Adresse'], ['zone', 'Quartier'], ['spec', 'Spécialités (séparées par des virgules)'], ['bio', 'Biographie'], ['exp', 'Années d’expérience', 'number'], ['radius', 'Rayon de service (km)', 'number'], ['price', 'Tarif de base', 'number'], ['cin', 'N° CIN'], ['verif', 'Vérification', [['approved', 'Approuvé'], ['pending', 'En attente'], ['rejected', 'Rejeté']]], ['photo', 'Photo de profil', 'img'], ['cinDoc', 'Document CIN', 'img'], ['certif', 'Certificat professionnel', 'img'], ['code', 'Code de connexion (1 à 8 chiffres)', 'password']]
    : [['last', 'Nom *'], ['first', 'Prénom'], ['kind', 'Type de client *', [['', 'Particulier'], ['Entreprise', 'Entreprise (SOC)'], ['Association', 'Association (ASS)'], ['Tour Operator', 'Tour Operator (TO)'], ['Ministère', 'Ministère (MIN)'], ['Fondation', 'Fondation (FOND)'], ['ONG', 'ONG']]], ['quality', 'Qualité client *', ['NOUVEAU CLIENT', 'HABITUÉ HÔTEL', 'HABITUÉ RESTAURANT', 'HABITUÉ HÔTEL REST.', 'HABITUÉ SPA', 'VIP'].map((q) => [q, q])], ['civ', 'Civilité *', ['', 'M.', 'Mme', 'Mtre', 'Mme / M.', 'Dr'].map((c) => [c, c || '— choisir —'])], ['attach', 'Rattaché à'], ['tel', 'Téléphone N°1 *'], ['fl', 'Nationalité *', NAT()], ['tel2', 'Téléphone N°2'], ['zone', 'Ville / quartier'], ['email', 'E-mail', 'email'], ['address', 'Adresse'], ['idType', 'Pièce d’identité', ['', 'Passeport', 'Passeport diplomatique', 'CIN', 'Carte de séjour', 'Carte de résident', 'Carte verte', 'Permis de conduire'].map((v) => [v, v || '— choisir —'])], ['cin', 'N° de la pièce'], ['sex', 'Sexe', SEX],
      ...(form?.kind ? [['nif', 'NIF'], ['stat', 'STAT'], ['rcs', 'RCS'], ['contact', 'Personne à contacter']] : []),
      ['dob', 'Date de naissance', 'date'], ['age', 'Âge', 'age'], ['notes', 'Observations client', 'area'], ['photo', 'Photo', 'img'], ['code', 'Code de connexion (1 à 8 chiffres)', 'password']]

  // anciennes fiches : on sépare le nom et le prénom
  const names = (x) => {
    if (!x || x.first != null || x.last != null) return x
    if (isT) return { ...x, first: x.name, last: '' }
    const p = String(x.name || '').trim().split(' ')
    return p.length > 1 ? { ...x, first: p.pop(), last: p.join(' ') } : { ...x, first: '', last: p[0] }
  }
  const open = (x) => {
    setErr('')
    const base = names(x) || (isU ? { role: 'stag', sex: '', code: '' } : isT ? { fl: 'MG', spec: [], ok: false, verif: 'pending' } : { fl: 'MG', quality: 'NOUVEAU CLIENT' })
    setTab2('form')
    setForm({ ...base, spec: [...(base.spec || [])], ...(!isU && !isT ? { quality: base.quality || 'NOUVEAU CLIENT', attach: base.attach || base.company || '' } : {}) })
  }
  const write = (fn) => (isU ? setUsers(fn) : setDb((p) => ({ ...p, [isT ? 'th' : 'clients']: fn(p[isT ? 'th' : 'clients']) })))
  const save = (e) => {
    e.preventDefault()
    const last = (form.last || '').trim(), first = (form.first || '').trim()
    const f = { ...form, last, first, name: isT ? first : [last, first].filter(Boolean).join(' ') }
    if (/^\+\d+\s*$/.test(f.tel || '')) f.tel = ''
    if (!f.name) return setErr(isT ? 'Le prénom est obligatoire (affiché sur le planning).' : 'Le nom ou le prénom est obligatoire.')
    if (f.code && (!/^\d{1,8}$/.test(f.code) || [...users, ...db.clients, ...db.th].some((u) => u.id !== f.id && u.code === f.code))) return setErr('Code refusé : 1 à 8 chiffres, non utilisé par un autre compte.')
    if (!isU && !isT) {
      const miss = [!f.quality && 'Qualité', !f.civ && 'Civilité', !last && 'Nom', !f.tel && 'Téléphone', !f.fl && 'Nationalité'].filter(Boolean)
      if (miss.length) return setErr('Zones obligatoires : ' + miss.join(', ') + '.')
    }
    if (!isU && !isT) f.company = f.attach || ''
    if (isU) {
      if (!/^\d{1,8}$/.test(f.code)) return setErr('Code : 1 à 8 chiffres.')
      if (users.some((u) => u.id !== f.id && u.code === f.code)) return setErr('Ce code est déjà utilisé.')
      if (f.id === me.id && f.role !== me.role) return setErr('Vous ne pouvez pas changer votre propre rôle.')
      delete f.spec
    } else if (isT) { f.spec = f.spec || [] }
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

  return (
    <main className="shop">
      <div className="row"><h2 className="grow">{isU ? 'Utilisateurs' : isT ? 'Thérapeutes' : 'Fichier clients'}</h2>
        {canAdd && <button className="btn blue" onClick={() => open()}>+ Ajouter</button>}</div>
      <div className="row gbar">
        {(isU || isT) ? tabs.map(([k, l]) => <button key={k} className={'btn' + (tab === k ? ' blue' : '')} onClick={() => setTab(k)}>{l} ({list.filter((x) => inTab(x, k)).length})</button>) : [['', list.length, 'clients au total'], ['part', list.filter((c) => !c.kind).length, 'particuliers'], ['org', list.filter((c) => c.kind).length, 'entreprises et autres']].map(([k, n, l]) => (
          <button key={l} className={'btn' + (org === k ? ' blue' : '')} aria-pressed={org === k} onClick={() => setOrg(k)}>{n} {l}</button>
        ))}
        {!isU && !isT && <div className="clf">
          
          <select className="xs line" aria-label="Nationalités" value={nat} onChange={(e) => setNat(e.target.value)}><option value="">🌐 Nationalités</option>{[...new Set(list.map((c) => c.fl).filter((k) => FLAGS[k]))].map((k) => <option key={k} value={k}>{FLAGS[k].lab}</option>)}</select>
        </div>}
        <label className="gsort"><span>Trier par</span> <select aria-label="Trier par" value={sort} onChange={(e) => setSort(e.target.value)}><option value="name">Nom A–Z</option><option value="fl">Nationalité</option><option value="zone">Ville</option>{canCA && !isU && <option value="ca">Chiffre d’affaires</option>}</select></label>
      </div>
      {ask && <div className="veil"><form className="card win" onSubmit={(e) => { e.preventDefault(); if (ask.pwd !== me.code) return setAsk({ ...ask, pwd: '', bad: true }); ask.run(); setAsk(null) }}>
        <h3>Voulez-vous {ask.on ? 'activer' : 'désactiver'} {ask.label} ?</h3>
        {ask.step === 1 ? <div className="row"><button type="button" className="btn ggreen" onClick={() => setAsk({ ...ask, step: 2 })}>Oui</button><button type="button" className="btn gred" onClick={() => setAsk(null)}>Non</button></div>
          : <><Secret inputMode="numeric" autoFocus placeholder="Votre mot de passe" value={ask.pwd} onChange={(e) => setAsk({ ...ask, pwd: e.target.value, bad: false })} />
            {ask.bad && <div className="err" role="alert">Mot de passe incorrect.</div>}
            <div className="row"><button className="btn blue">Valider</button><button type="button" className="btn" onClick={() => setAsk(null)}>Annuler</button></div></>}
      </form></div>}
      {!isU && !isT && (() => {
        const rows = shown.filter((x) => (!org || (org === 'org') === !!x.kind) && (!nat || x.fl === nat))
        return <div className="clp">
          <div className="rs-scroll"><table className="lst"><thead><tr>{[['name', 'Client'], ['attach', 'Rattaché à'], ['', 'Contact'], ['ca', 'CA cumulé'], ['v1', '1ère visite'], ['v2', 'Dernière visite'], ['', '']].map(([k, h], i) => <th key={i} style={k ? { cursor: 'pointer' } : null} onClick={k ? () => { setDir(sort === k ? -dir : 1); setSort(k) } : undefined}>{h}{k && sort === k ? (dir > 0 ? ' ▲' : ' ▼') : ''}</th>)}</tr></thead><tbody>
            {[...rows].sort((a, b) => {
              const val = (c) => (sort === 'ca' ? +c.ca || 0 : sort === 'v1' ? visits(c)[0] || '' : sort === 'v2' ? visits(c).at(-1) || '' : sort === 'attach' ? c.attach || c.company || '' : String(c.name || ''))
              const u = val(a), v = val(b)
              return dir * (typeof u === 'number' ? u - v : u.localeCompare(v, 'fr'))
            }).map((x) => {
              const v = visits(x), n = names(x)
              return (
                <tr key={x.id}>
                  <td><div className="who"><span className={'ava' + (x.kind ? ' org' : '')}>{x.kind ? '💼' : ((n.last || '').charAt(0) + (n.first || '').charAt(0)).toUpperCase()}{x.photo && <img src={x.photo} alt="" loading="lazy" onError={(e) => { e.currentTarget.style.display = 'none' }} />}{FLAGS[x.fl] && <i style={{ background: FLAGS[x.fl].bg }} />}</span>
                    <div><b>{x.civ ? x.civ + ' ' : x.sex === 'H' ? 'M. ' : x.sex === 'F' ? 'Mme ' : ''}{x.name}</b><small>{x.kind || 'Particulier'} {x.company && <strong>{x.company}</strong>} {v.length < 3 && <em>NOUVEAU CLIENT</em>}</small></div></div></td>
                  <td data-l="Rattaché à">{x.attach || x.company || '-'}</td>
                  <td data-l="Contact">{x.tel && x.tel !== '—' && <div>📞 {x.tel}</div>}{x.email && <div>✉️ {x.email}</div>}</td>
                  <td data-l="CA cumulé"><b>{canCA ? Number(x.ca || 0).toLocaleString('fr-FR') : '—'}</b> <button className="info" aria-label="Voir la fiche" onClick={() => setView(n)}>ⓘ</button></td>
                  <td data-l="1ère visite">{v[0] ? day(v[0]) : '-'}</td><td data-l="Dernière visite">{v.length ? day(v[v.length - 1]) : '-'}</td>
                  <td>{mayEdit(x) && <button className="info" aria-label="Modifier" title="Modifier" onClick={() => open(x)}>✎</button>}</td>
                </tr>
              )
            })}
          </tbody></table></div>
        </div>
      })()}
      {(isU || isT) && <div className="clp">
        <div className="rs-scroll"><table className="lst"><thead><tr>{[isU ? 'Utilisateur' : 'Thérapeute', 'Contact', isU ? 'Rôle' : 'CA cumulé', 'Statut', ''].map((h, i) => <th key={i}>{h}</th>)}</tr></thead><tbody>
          {shown.map((x) => {
            const off = isT ? !x.ok : x.off, pic = photoOf(x)
            return (
              <tr key={x.id}>
                <td><div className="who"><span className="ava">{(x.name || '?')[0]}{pic && <img src={pic} alt="" loading="lazy" onError={(e) => { e.currentTarget.style.display = 'none' }} />}{FLAGS[x.fl] && <i style={{ background: FLAGS[x.fl].bg }} />}</span>
                  <div><b>{x.name}</b><small>{isU ? ROLES[x.role].n : [x.age != null && x.age + ' ans', x.zone].filter(Boolean).join(' · ')}</small>{isT && <small>{(x.spec || []).join(', ')}</small>}</div></div></td>
                <td data-l="Contact">{x.tel && <div>📞 {x.tel}</div>}{x.email && <div>✉️ {x.email}</div>}</td>
                <td data-l={isU ? 'Rôle' : 'CA cumulé'}>{isU ? ROLES[x.role].short : <><b>{canCA ? ar(x.ca || 0) : '—'}</b>{canCA && <small>commission {Number(db.settings.commission ?? 10)} %</small>}</>}</td>
                <td data-l="Statut"><b className={'pill ' + (off ? 'due' : 'ok')}>{isT ? (x.ok ? 'Actif' : 'OUT') : x.off ? 'Désactivé' : 'Actif'}</b>
                  {isT && boss && x.verif && x.verif !== 'approved' && <div className="row"><span className="grow">{x.verif === 'pending' ? 'À vérifier' : 'Rejeté'}</span><button className="btn" onClick={() => verify(x, 'approved')}>Approuver</button><button className="btn" onClick={() => verify(x, 'rejected')}>Rejeter</button></div>}</td>
                <td><div className="row">
              <button className="btn gic" title="Voir" aria-label="Voir" onClick={() => setView(names(x))}><Icon size={18}><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></Icon></button>
              {mayEdit(x) && <button className="btn blue gic" onClick={() => open(x)} title="Modifier" aria-label="Modifier"><Icon size={18}><path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4" /></Icon></button>}
              {mayEdit(x) && <>
              {boss && (isT || (isU && x.id !== me.id)) && <button className={'btn gic' + ((isT ? x.ok : !x.off) ? ' gred' : ' ggreen')} title={(isT ? x.ok : !x.off) ? 'Désactiver' : 'Activer'} aria-label={(isT ? x.ok : !x.off) ? 'Désactiver' : 'Activer'} onClick={() => toggle(x)}><UserIcon off={isT ? x.ok : !x.off} /></button>}
              </>}
            </div></td>
              </tr>
            )
          })}
        </tbody></table>{!shown.length && <p>Aucun résultat.</p>}</div>
      </div>}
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
            {!isU && !isT && <div className="row" style={{ gridColumn: '1 / -1' }}>{[['form', '📄 Formulaire'], ['rem', '💵 Remise']].map(([k, l]) => <button type="button" key={k} className={'btn grow' + (tab2 === k ? ' blue' : '')} onClick={() => setTab2(k)}>{l}</button>)}</div>}
            {!isU && !isT && tab2 === 'rem' && <Remise db={db} value={form.rem} onChange={(rem) => setForm((p) => ({ ...p, rem }))} />}
            {!isU && !isT && tab2 === 'form' && <div className="row" style={{ gridColumn: '1 / -1' }}><small>Nationalités préférées :</small>{['MG', 'FR', 'RE', 'MU', 'BE', 'US', 'CH', 'CN', 'IN', 'IT', 'DE', 'GB', 'ZA', 'JP', 'ES'].filter((k) => FLAGS[k]).map((k) => <button type="button" key={k} className={'xs ' + (form.fl === k ? 'dark' : 'line')} onClick={() => setForm((p) => ({ ...p, fl: k }))}>{FLAGS[k].lab}</button>)}<select className="xs line" aria-label="Autres nationalités" value="" onChange={(e) => e.target.value && setForm((p) => ({ ...p, fl: e.target.value }))}><option value="">+ Autres…</option>{Object.keys(FLAGS).filter((k) => !['MG', 'FR', 'RE', 'MU', 'BE', 'US', 'CH', 'CN', 'IN', 'IT', 'DE', 'GB', 'ZA', 'JP', 'ES'].includes(k)).sort((x, y) => FLAGS[x].lab.localeCompare(FLAGS[y].lab, 'fr')).map((k) => <option key={k} value={k}>{FLAGS[k].lab}</option>)}</select></div>}
            {(!isU && !isT && tab2 === 'rem' ? [] : fields).map(([k, l, t]) => (k === 'spec' ? (
              <details className="fld" key={k} style={{ gridColumn: '1 / -1' }}>
                <summary style={{ cursor: 'pointer', padding: '9px 12px', border: '1px solid #d5dbe1', borderRadius: 8 }}>Spécialités : {(form.spec || []).join(', ') || 'cliquez pour choisir'}</summary>
                {[...[...db.mtypes].filter((m) => m.active).sort((a, b) => a.order - b.order),
                  ...(form.spec || []).filter((s) => !db.mtypes.some((m) => m.active && m.name === s)).map((s) => ({ name: s, icon: '•', off: true }))].map((m) => (
                  <label key={m.name} style={{ display: 'flex', flexDirection: 'row', gap: 8, alignItems: 'center', padding: '5px 4px', textTransform: 'none' }}>
                    <input type="checkbox" style={{ width: 16, height: 16, flex: 'none' }} checked={(form.spec || []).includes(m.name)}
                      onChange={(e) => setForm((p) => ({ ...p, spec: e.target.checked ? [...p.spec, m.name] : p.spec.filter((s) => s !== m.name) }))} />
                    {m.url ? <img src={m.url} alt="" style={{ width: 22, height: 22, borderRadius: 4, objectFit: 'cover' }} /> : <span>{m.icon || '•'}</span>} {m.name}{m.off ? ' (hors liste active)' : ''}
                  </label>
                ))}
              </details>
            ) : (
              <Wrap className={'fld' + (String(l).endsWith('*') && k !== 'kind' && !form[k] ? ' need' : '')} key={k} k={k}>{l}
                {k === 'attach' ? <OrgPick db={db} setDb={setDb} value={form.attach} onChange={(attach) => setForm((p) => ({ ...p, attach }))} />
                  : t === 'area' ? <textarea rows={3} value={form[k] ?? ''} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
                  : t === 'img'
                  ? <>{form[k] ? <img src={form[k]} alt="" style={{ width: 90, height: 60, objectFit: 'contain' }} /> : null}<input type="file" accept="image/*" onChange={(e) => upload(k, e.target.files[0])} /></>
                  : k === 'tel' ? <PhoneInput value={form.tel} fl={form.fl} onChange={(tel) => setForm((p) => ({ ...p, tel }))} />
                  : k === 'age' ? <input readOnly tabIndex={-1} className="ro" value={ageOf(form.dob) == null ? '—' : ageOf(form.dob) + ' ans'} />
                  : k === 'fl' ? <Pick value={form.fl} onChange={(fl) => setForm((p) => ({ ...p, fl }))} />
                  : Array.isArray(t)
                  ? <select value={form[k] || ''} onChange={(e) => setForm({ ...form, [k]: e.target.value })}>{t.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select>
                  : t === 'password' ? <Secret inputMode="numeric" maxLength={8} autoComplete="new-password" value={form[k] ?? ''} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
                  : <input type={t || 'text'} autoComplete="off" value={form[k] ?? ''} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />}
              </Wrap>
            )))}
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
