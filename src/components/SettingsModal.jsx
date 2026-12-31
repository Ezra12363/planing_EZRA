import signDef from '../assets/signature.png'
import { useState } from 'react'
import { backdrop } from './backdrop'
import { CURRENCIES, getRates, getMeta, setRate, resetRates, setAutoRates, refreshRates, rateDateTxt, useCurrency } from '../currency'
import { INVOICE_MODES, ROLES, ACTS, FLAGS, countryOptions, docNo, resNo, dayInfo, tm } from '../data'
import { SERIES, serieNo } from '../numbering'
import { ibanClean, ibanFormat, ibanValid, ibanPlaceholder, IBAN_LEN } from '../iban'

function Fld({ label, children }) {
  return <div className="fld"><label>{label}</label>{children}</div>
}

// Champ IBAN alphanumérique : MGXX – XXXX – XXXX – XXXX – XXXX – XXXX – XXX (Madagascar) · FRXX – … (France)
function IbanFld({ label, cc, value, onChange }) {
  const clean = ibanClean(value), shown = ibanFormat(value)
  const want = IBAN_LEN[clean.slice(0, 2)] || IBAN_LEN[cc] || 0
  const ch = (e) => {
    let c = ibanClean(e.target.value)
    if (c === clean && e.target.value.length < shown.length) c = clean.slice(0, -1)    // retour arrière sur un séparateur
    onChange(c)
  }
  const st = clean.length <= 4 ? '' : (want && clean.length < want) ? clean.length + ' / ' + want + ' caractères' : (!want && clean.length < 15) ? '' : ibanValid(clean) ? '✓ IBAN valide' : '⚠ Clé de contrôle incorrecte : vérifiez la saisie'
  return (
    <Fld label={label}>
      <input value={shown} onChange={ch} placeholder={ibanPlaceholder(cc)} spellCheck="false" autoCapitalize="characters" autoComplete="off" style={{ fontVariantNumeric: 'tabular-nums', letterSpacing: '.02em' }} />
      {st ? <small className={'hint2' + (st.startsWith('⚠') ? ' bad' : st.startsWith('✓') ? ' good' : '')}>{st}</small> : null}
    </Fld>
  )
}

// logo réduit à 360 px pour tenir dans le stockage du navigateur
function readLogo(file, done) {
  if (!file) return
  const img = new Image(), url = URL.createObjectURL(file)
  img.onload = () => {
    const k = Math.min(1, 360 / Math.max(img.width, img.height))
    const c = document.createElement('canvas')
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k)
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
    done(c.toDataURL('image/png')); URL.revokeObjectURL(url)
  }
  img.src = url
}

export default function SettingsModal({ db, setDb, users, setUsers, me, onClose, onReset }) {
  useCurrency()
  const rates = getRates()
  const meta = getMeta()
  const cty = countryOptions()
  const st = db.settings
  const set = (o) => setDb((p) => ({ ...p, settings: { ...p.settings, ...o } }))
  const co = (o) => setDb((p) => ({ ...p, settings: { ...p.settings, company: { ...p.settings.company, ...o } } }))
  const c = { tk: db.counters.tk || 0, fct: db.counters.fct || 0, res: db.counters.res || 0 }
  const canSee = !!ROLES[me.role].ca           // seuls Superviseur et Responsable voient les mots de passe
  const [shown, setShown] = useState({})
  const [uerr, setUerr] = useState('')
  const [rk, setRk] = useState(0)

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
            <h3>N° des devis, des arrhes et des acomptes</h3>
            <div className="grid g4">
              {SERIES.map(([k, pre, def, lab]) => <Fld key={k} label={'Préfixe ' + lab}><input value={st[pre] ?? def} onChange={(e) => set({ [pre]: e.target.value.toUpperCase() })} /></Fld>)}
            </div>
            <div className="numbox">
              {SERIES.map(([k, , , lab]) => <div key={k}><span>Prochain N° de {lab}</span><b>{serieNo(st, k, (db.counters[k] || 0) + 1)}</b></div>)}
            </div>
            <p className="note">Six séries indépendantes et continues, à partir de 0000001 : seule l’année change.</p>
          </section>

          {ROLES[me.role].admin && (
            <section className="msec">
              <h3>Commission des thérapeutes</h3>
              <Fld label="Commission (%)">
                <input type="number" min="0" max="100" step="any" value={st.commission ?? 10} onChange={(e) => set({ commission: e.target.value === '' ? '' : Math.min(100, Math.max(0, +e.target.value)) })} />
              </Fld>
              <p className="note">Appliquée à tous les thérapeutes. Modifiable par le Superviseur (Admin) uniquement.</p>
            </section>
          )}

          <section className="msec">
            <h3>Facture</h3>
            <Fld label="Format par défaut">
              <select value={st.defMode} onChange={(e) => set({ defMode: e.target.value })}>
                {INVOICE_MODES.map((m) => <option key={m.k} value={m.k}>{m.l} — {m.t}</option>)}
              </select>
            </Fld>
            <Fld label="Format Simplifié : libellé de la ligne unique">
              <input value={st.simpLabel || ''} onChange={(e) => set({ simpLabel: e.target.value })} placeholder="Automatique : Repas midi, Repas soir…" />
            </Fld>
            <p className="note">Le ticket et la facture ont la même présentation. Format Complète : lignes par date puis par code main courante.</p>
          </section>

          <section className="msec">
            <h3>Devises : taux de change</h3>
            <label className="chk">
              <input type="checkbox" checked={!!meta.auto} onChange={(e) => { setAutoRates(e.target.checked); setRk((k) => k + 1) }} />
              Suivre automatiquement le taux du jour
            </label>
            <div className="grid g2">
              {CURRENCIES.filter((c) => c.code !== 'MGA').map((c) => (
                <Fld key={c.code + rk} label={'1 ' + c.code + ' = … MGA' + (meta.manual[c.code] ? ' · modifié à la main' : meta.auto ? ' · auto' : '')}>
                  <input type="number" inputMode="decimal" min="0" step="any" defaultValue={rates[c.code]} onChange={(e) => setRate(c.code, +e.target.value)} />
                </Fld>
              ))}
            </div>
            <p className="note">
              Taux du {rateDateTxt()}{meta.status === 'ok' ? ' (mis à jour automatiquement)' : meta.status === 'offline' ? ' · mise à jour automatique impossible (hors connexion) : derniers taux conservés' : ''}.
              Les taux se modifient toujours à la main ; une devise modifiée à la main n'est plus écrasée par le taux du jour. Les données restent enregistrées en MGA ; seule la devise choisie en haut de l'écran change l'affichage.
              Sur le ticket et la facture en devise : « Valeur Devise de {st.rateSrc || 'BFMadagascar'} du {rateDateTxt()} » et le montant en lettres.
            </p>
            <div className="grid g2">
              <Fld label="Source imprimée du taux"><input value={st.rateSrc || ''} onChange={(e) => set({ rateSrc: e.target.value })} placeholder="BFMadagascar" /></Fld>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
              <button className="btn" type="button" onClick={async () => { await refreshRates(true); setRk((k) => k + 1) }}>Actualiser maintenant</button>
              <button className="btn" type="button" onClick={() => { resetRates(); setRk((k) => k + 1) }}>Rétablir les taux par défaut</button>
            </div>
          </section>

          <section className="msec">
            <h3>Entreprise (en-tête des documents)</h3>
            <div className="grid g2">
              <Fld label="Nom"><input value={st.company.name} onChange={(e) => co({ name: e.target.value })} /></Fld>
              <Fld label="Nom de licence"><input value={st.company.licence || ''} onChange={(e) => co({ licence: e.target.value })} placeholder="Bien-Être Soamanga – Besarety" /></Fld>
              <Fld label="Activité"><input value={st.company.tag} onChange={(e) => co({ tag: e.target.value })} /></Fld>
              <Fld label="Pays d'installation du logiciel">
                <select value={st.company.country || 'MG'} onChange={(e) => co({ country: e.target.value })}>
                  <optgroup label="Pays principaux">
                    {cty.first.map((x) => <option key={x.k} value={x.k}>{x.n}</option>)}
                  </optgroup>
                  <optgroup label="Autres pays (A–Z)">
                    {cty.rest.map((x) => <option key={x.k} value={x.k}>{x.n}</option>)}
                  </optgroup>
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
              <IbanFld label="RIB N°1 (IBAN Gasy)" cc="MG" value={st.company.rib1} onChange={(v) => co({ rib1: v })} />
              <IbanFld label="RIB N°2 (IBAN Vazaha)" cc="FR" value={st.company.rib2} onChange={(v) => co({ rib2: v })} />
              <IbanFld label="RIB N°3 (IBAN…)" cc="XX" value={st.company.rib3} onChange={(v) => co({ rib3: v })} />
              <Fld label="Mention légale (capital)">
                <input value={st.company.capital || ''} onChange={(e) => co({ capital: e.target.value })} placeholder="ZEBUTECH SARLU CAPITAL de 2 000 000 Ar" />
              </Fld>
              <Fld label="Logo du ticket et de la facture">
                <input type="file" accept="image/*" onChange={(e) => { readLogo(e.target.files[0], (logo) => co({ logo })); e.target.value = '' }} />
                {st.company.logo ? <span><img src={st.company.logo} alt="" style={{ height: 60 }} /> <button type="button" className="btn" onClick={() => co({ logo: '' })}>Retirer</button></span> : null}
              </Fld>
              <Fld label="Signature et cachet (facture et devis)">
                <input type="file" accept="image/*" onChange={(e) => { readLogo(e.target.files[0], (sign) => co({ sign })); e.target.value = '' }} />
                <span>
                  {(st.company.sign ?? signDef) ? <img src={st.company.sign ?? signDef} alt="" style={{ height: 80, width: 'auto' }} /> : 'Aucune image'}{' '}
                  <button type="button" className="btn" onClick={() => co({ sign: '' })}>Retirer</button>{' '}
                  <button type="button" className="btn" onClick={() => co({ sign: undefined })}>Image par défaut</button>
                </span>
              </Fld>
              <label><input type="checkbox" style={{ width: 16, height: 16, minHeight: 0, padding: 0, verticalAlign: 'middle' }} checked={!!st.arrOn} onChange={(e) => set({ arrOn: e.target.checked })} /> Demande d’arrhes sur le ticket et la facture</label>
              <Fld label="Demande d’arrhes : pourcentages">
                <input value={st.arrPcts ?? '30, 50, 70'} onChange={(e) => set({ arrPcts: e.target.value })} />
              </Fld>
              <Fld label="Message libre (ticket, facture et devis)">
                <textarea rows={2} value={st.msg || ''} onChange={(e) => set({ msg: e.target.value })} placeholder="Joyeux NOËL, BONNE ANNÉE 2027, PÂQUES…" />
              </Fld>
            </div>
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
            {ROLES[me.role].admin ? <button className="btn danger" onClick={onReset}>Réinitialiser les données de démonstration</button> : <p className="note">Réservé au Superviseur.</p>}
            <p className="note" style={{ marginTop: 6 }}>Remet les réservations, les produits et les numéros à zéro.</p>
          </section>
        </div>
      </div>
    </div>
  )
}
