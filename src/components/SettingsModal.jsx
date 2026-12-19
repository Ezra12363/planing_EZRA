import { INVOICE_MODES, docNo } from '../data'

function Fld({ label, children }) {
  return <div className="fld"><label>{label}</label>{children}</div>
}

export default function SettingsModal({ db, setDb, onClose, onReset }) {
  const st = db.settings
  const set = (o) => setDb((p) => ({ ...p, settings: { ...p.settings, ...o } }))
  const co = (o) => setDb((p) => ({ ...p, settings: { ...p.settings, company: { ...p.settings.company, ...o } } }))
  const c = db.counters[st.year] || { tk: 0, fct: 0 }

  return (
    <div className="mback" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ width: 'min(640px,100%)' }} role="dialog" aria-label="Réglages">
        <div className="mh"><h2>Réglages</h2><button className="btn pr" onClick={onClose}>Terminer</button></div>
        <div className="mb">
          <section className="msec">
            <h3>Numérotation chronologique</h3>
            <div className="grid g4">
              <Fld label="Année"><input type="number" value={st.year} onChange={(e) => set({ year: +e.target.value || st.year })} /></Fld>
              <Fld label="Préfixe ticket"><input value={st.tkPre} onChange={(e) => set({ tkPre: e.target.value })} /></Fld>
              <Fld label="Préfixe facture"><input value={st.fctPre} onChange={(e) => set({ fctPre: e.target.value })} /></Fld>
            </div>
            <div className="numbox">
              <div><span>Prochain N° de ticket</span><b>{docNo(st.tkPre, st.year, c.tk + 1)}</b></div>
              <div><span>Prochain N° de facture</span><b>{docNo(st.fctPre, st.year, c.fct + 1)}</b></div>
            </div>
            <p className="note">Les deux numéros sont chronologiques à partir de 000001 et indépendants : le N° de ticket n’est pas égal au N° de facture. Chaque année repart de 000001.</p>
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
            <h3>Entreprise (en-tête des documents)</h3>
            <div className="grid g2">
              <Fld label="Nom"><input value={st.company.name} onChange={(e) => co({ name: e.target.value })} /></Fld>
              <Fld label="Activité"><input value={st.company.tag} onChange={(e) => co({ tag: e.target.value })} /></Fld>
              <Fld label="Téléphone"><input value={st.company.phone} onChange={(e) => co({ phone: e.target.value })} /></Fld>
              <Fld label="E-mail"><input value={st.company.email} onChange={(e) => co({ email: e.target.value })} /></Fld>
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
