import { useState } from 'react'
import { backdrop } from './backdrop'
import { CURRENCIES, getRates, setRate, resetRates, useCurrency } from '../currency'
<<<<<<< HEAD
import { INVOICE_MODES, ROLES, ACTS, NATIONS, FLAGS, docNo, resNo, dayInfo, tm } from '../data'
=======
import { INVOICE_MODES, ROLES, ACTS, NATIONS, FLAGS, docNo, dayInfo, tm } from '../data'
>>>>>>> c116fd41cecd95769f066f0bba5d4fdcce717e03

function Fld({ label, children }) {
  return <div className="fld"><label>{label}</label>{children}</div>
}

export default function SettingsModal({ db, setDb, users, setUsers, me, onClose, onReset }) {
  useCurrency()
  const rates = getRates()
  const st = db.settings
  const set = (o) => setDb((p) => ({ ...p, settings: { ...p.settings, ...o } }))
  const co = (o) => setDb((p) => ({ ...p, settings: { ...p.settings, company: { ...p.settings.company, ...o } } }))
  const c = { tk: db.counters.tk || 0, fct: db.counters.fct || 0, res: db.counters.res || 0 }
  const canSee = !!ROLES[me.role].ca           // seuls Superviseur et Responsable voient les mots de passe
  const [shown, setShown] = useState({})
  const [uerr, setUerr] = useState('')
  const [rk, setRk] = useState(0)
  const upU = (id, o) => { setUerr(''); setUsers((p) => p.map((u) => (u.id === id ? { ...u, ...o } : u))) }
  const delU = (id) => {
    const rest = users.filter((u) => u.id !== id)
    if (!rest.some((u) => u.role === 'sup')) return setUerr('Il faut garder au moins un Superviseur.')
    setUsers(rest)
  }
  const addU = () => {
    const used = new Set(users.map((u) => u.code))
    let n = 100000
    while (used.has(String(n))) n += 1
    setUsers((p) => [...p, { id: 'u' + Date.now().toString(36), name: 'Nouvel utilisateur', role: 'stag', code: String(n) }])
  }

  return (
    <div className="mback" {...backdrop(() => onClose())}>
      <div className="modal" style={{ width: 'min(640px,100%)' }} role="dialog" aria-label="Réglages">
        <div className="mh"><h2>Réglages</h2><button className="btn pr" onClick={onClose}>Terminer</button></div>
        <div className="mb">
          <section className="msec">
            <h3>Numérotation chronologique</h3>
            <div className="grid g4">
              <Fld label="Année"><input type="number" value={st.year} onChange={(e) => set({ year: +e.target.value || st.year })} /></Fld>
              <Fld label="Préfixe ticket"><input value={st.tkPre} onChange={(e) => set({ tkPre: e.target.value })} /></Fld>
              <Fld label="Préfixe facture"><input value={st.fctPre} onChange={(e) => set({ fctPre: e.target.value })} /></Fld>
              <Fld label="Préfixe réservation"><input value={st.resPre || 'RESA'} onChange={(e) => set({ resPre: e.target.value })} /></Fld>
            </div>
            <div className="numbox">
              <div><span>Prochain N° de ticket</span><b>{docNo(st.tkPre, st.year, c.tk + 1)}</b></div>
              <div><span>Prochain N° de facture</span><b>{docNo(st.fctPre, st.year, c.fct + 1)}</b></div>
              <div><span>Prochain N° de réservation</span><b>{resNo(st.resPre || 'RESA', st.year, c.res + 1)}</b></div>
            </div>
            <p className="note">Les deux numéros sont chronologiques à partir de 000001 et indépendants : le N° de ticket n’est pas égal au N° de facture. La numérotation est continue : seule l’année change (ex. TK : 2026/000315 puis TK : 2027/000316), le compteur ne repart jamais à 000001.</p>
          </section>

          <section className="msec">
            <h3>Facture</h3>
            <Fld label="Format par défaut">
              <select value={st.defMode} onChange={(e) => set({ defMode: e.target.value })}>
                {INVOICE_MODES.map((m) => <option key={m.k} value={m.k}>{m.l} — {m.t}</option>)}
              </select>
            </Fld>
          </section>

          <section className="msec">
            <h3>Devises : taux de change</h3>
            <div className="grid g2">
              {CURRENCIES.filter((c) => c.code !== 'MGA').map((c) => (
                <Fld key={c.code + rk} label={'1 ' + c.code + ' = … MGA'}>
                  <input type="number" inputMode="decimal" min="0" step="any" defaultValue={rates[c.code]} onChange={(e) => setRate(c.code, +e.target.value)} />
                </Fld>
              ))}
            </div>
            <p className="note">Taux indicatifs à mettre à jour. Les données restent enregistrées en MGA ; seule la devise choisie en haut de l'écran change l'affichage.</p>
            <button className="btn" type="button" onClick={() => { resetRates(); setRk((k) => k + 1) }}>Rétablir les taux par défaut</button>
          </section>

          <section className="msec">
            <h3>Entreprise (en-tête des documents)</h3>
            <div className="grid g2">
              <Fld label="Nom"><input value={st.company.name} onChange={(e) => co({ name: e.target.value })} /></Fld>
              <Fld label="Nom de licence"><input value={st.company.licence || ''} onChange={(e) => co({ licence: e.target.value })} placeholder="Bien-Être Soamanga – Besarety" /></Fld>
              <Fld label="Activité"><input value={st.company.tag} onChange={(e) => co({ tag: e.target.value })} /></Fld>
              <Fld label="Pays d'installation du logiciel">
                <select value={st.company.country || 'MG'} onChange={(e) => co({ country: e.target.value })}>
                  {[...NATIONS].sort((x, y) => x.n.localeCompare(y.n, 'fr')).map((x) => <option key={x.k} value={x.k}>{x.n}</option>)}
                </select>
                <small className="hint2">Sa nationalité ({FLAGS[st.company.country || 'MG'].lab}) passe toujours en premier dans la liste des nationalités.</small>
              </Fld>
              <Fld label="Téléphone"><input value={st.company.phone} onChange={(e) => co({ phone: e.target.value })} /></Fld>
              <Fld label="E-mail"><input value={st.company.email} onChange={(e) => co({ email: e.target.value })} /></Fld>
            </div>
            <div className="grid g1" style={{ marginTop: 8 }}>
              <Fld label="Adresse"><input value={st.company.address || ''} onChange={(e) => co({ address: e.target.value })} placeholder="Lot ITK 86Bis – BESARETY – ANTANANARIVO 101" /></Fld>
            </div>
            <div className="grid g3" style={{ marginTop: 8 }}>
              <Fld label="NIF"><input value={st.company.nif || ''} onChange={(e) => co({ nif: e.target.value })} /></Fld>
              <Fld label="STAT"><input value={st.company.stat || ''} onChange={(e) => co({ stat: e.target.value })} /></Fld>
              <Fld label="RCS"><input value={st.company.rcs || ''} onChange={(e) => co({ rcs: e.target.value })} /></Fld>
            </div>
            <div className="grid g1" style={{ marginTop: 8 }}>
              <Fld label="RIB N°1 (IBAN Gasy)"><input value={st.company.rib1 || ''} onChange={(e) => co({ rib1: e.target.value })} /></Fld>
              <Fld label="RIB N°2 (IBAN Vazaha)"><input value={st.company.rib2 || ''} onChange={(e) => co({ rib2: e.target.value })} /></Fld>
              <Fld label="RIB N°3 (IBAN…)"><input value={st.company.rib3 || ''} onChange={(e) => co({ rib3: e.target.value })} /></Fld>
              <Fld label="Message sur facture et ticket">
                <textarea rows={2} value={st.msg || ''} onChange={(e) => set({ msg: e.target.value })} placeholder="Joyeux NOËL, BONNE ANNÉE 2027, PÂQUES…" />
              </Fld>
            </div>
          </section>

          <section className="msec">
            <h3>Utilisateurs (code numérique, 8 chiffres maximum) · Employés : {users.filter((u) => u.role === 'emp' && u.sex).length}</h3>
            <div className="ulist">
              {users.map((u) => (
                <div className="urow" key={u.id}>
                  <input value={u.name} onChange={(e) => upU(u.id, { name: e.target.value })} aria-label="Nom" />
                  <select value={u.role} onChange={(e) => upU(u.id, { role: e.target.value })} aria-label="Profil">
                    {Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v.n}</option>)}
                  </select>
                  <select value={u.sex || ''} onChange={(e) => upU(u.id, { sex: e.target.value })} aria-label="Sexe">
                    <option value="">Sexe</option><option value="H">H (Homme)</option><option value="F">F (Femme)</option>
                  </select>
                  <span className="pwd">
                    <input type={canSee && shown[u.id] ? 'text' : 'password'} value={u.code} inputMode="numeric" maxLength={8} autoComplete="off" onChange={(e) => upU(u.id, { code: e.target.value.replace(/\D/g, '').slice(0, 8) })} aria-label="Code" placeholder="Code" />
                    {canSee && <button type="button" className="ibtn sm" onClick={() => setShown((p) => ({ ...p, [u.id]: !p[u.id] }))} aria-label={shown[u.id] ? 'Cacher le code' : 'Voir le code'}>{shown[u.id] ? '🙈' : '👁'}</button>}
                  </span>
                  <button className="ibtn danger sm" onClick={() => delU(u.id)} aria-label="Supprimer l'utilisateur" disabled={u.id === me.id}>×</button>
                </div>
              ))}
            </div>
            <button className="btn" style={{ marginTop: 8 }} onClick={addU}>+ Ajouter un utilisateur</button>
            {uerr && <div className="err" style={{ marginTop: 8 }}>{uerr}</div>}
            <p className="note" style={{ marginTop: 6 }}>Superviseur et Responsable voient la colonne du chiffre d’affaires. Employé et Stagiaire ne la voient pas du tout. Les codes sont cachés : seuls le Superviseur et le Responsable peuvent les afficher.</p>
          </section>

          <section className="msec">
            <h3>Journal (qui a fait quoi)</h3>
            <div className="jlist">
              {(db.journal || []).length === 0 && <p className="note">Aucune action pour le moment.</p>}
              {(db.journal || []).slice(0, 40).map((g, i) => (
                <div key={i} className="jrow">
                  <b>{ACTS[g.act]}</b> · {g.cl} · {g.th} · {dayInfo(g.date).full} {tm(g.sm)}
                  <small>par {g.by} ({g.role}) · {g.at}{g.from ? ' · ' + g.from : ''}{g.reason ? ' · ' + g.reason : ''}</small>
                </div>
              ))}
            </div>
          </section>

          <section className="msec">
            <h3>Données</h3>
            <button className="btn danger" onClick={onReset}>Réinitialiser les données de démonstration</button>
            <p className="note" style={{ marginTop: 6 }}>Remet les réservations, les produits et les numéros à zéro.</p>
          </section>
        </div>
      </div>
    </div>
  )
}
