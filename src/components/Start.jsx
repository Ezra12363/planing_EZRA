import { useEffect, useState } from 'react'
import { SETTINGS0, mgNow } from '../data'
import { MENU, POSTES, posteOf, getEtab } from '../postes'
import zebu from '../assets/zebutech.png'
import ICONS from '../assets/icons'
import Login from './Login'
import Waves from './Waves'
import '../start.css'

export default function Start({ users, onLogin }) {
  const [cat, setCat] = useState(null)
  const [who, setWho] = useState(null)
  const [pin, setPin] = useState('')
  const [see, setSee] = useState(false)
  const [err, setErr] = useState('')
  const [ext, setExt] = useState(false)
  const [, tick] = useState(0)
  useEffect(() => { const t = setInterval(() => tick((n) => n + 1), 30000); return () => clearInterval(t) }, [])
  const co = SETTINGS0.company, etab = getEtab()
  const close = () => { setWho(null); setPin(''); setErr(''); setSee(false) }
  const ok = () => { if (pin !== who.code || !onLogin(pin)) { setErr('Mot de passe incorrect.'); setPin('') } }
  const key = (k) => { setErr(''); setPin((p) => (k === 'C' ? '' : (p + k).slice(0, 8))) }
  if (ext) return <><button className="btn st-back" onClick={() => setExt(false)}>Retour au menu</button><Login users={users} onLogin={onLogin} /></>
  const now = new Date().toLocaleString('fr-FR', { timeZone: 'Indian/Antananarivo', dateStyle: 'full', timeStyle: 'short' })
  return (
    <div className="start">
      <Waves />
      <header className="st-head">
        <img src={zebu} alt="Zebutech" />
        <div><h1>{co.name}</h1><p>{[co.nif && 'NIF : ' + co.nif, co.stat && 'STAT : ' + co.stat, co.rcs && 'RCS : ' + co.rcs, co.tel, co.email, co.address].filter(Boolean).map((v) => <span key={v}>{v}</span>)}</p></div>
        <time dateTime={mgNow().iso}>{now}</time>
      </header>
      <nav className="st-cats">
        {MENU[etab].map((k) => <button key={k} className={cat === k ? 'on' : ''} onClick={() => setCat(k)}><i><img src={k === 'zebu' ? zebu : ICONS[k]} alt="" /></i>{POSTES[k]}</button>)}
      </nav>
      {cat && <section className="st-list">
        <h2>Utilisateurs : {POSTES[cat]}</h2>
        {users.filter((u) => !u.off && posteOf(u) === cat).map((u) => <button key={u.id} onClick={() => setWho(u)}><i className={u.sex === 'F' ? 'f' : 'h'}>{u.name[0]}</i>{u.name}{u.sex ? <small>{u.sex}</small> : null}</button>)}
        {!users.some((u) => !u.off && posteOf(u) === cat) && <p>Aucun utilisateur. Ajoutez-en dans le menu Utilisateurs.</p>}
      </section>}
      <button className="st-link" onClick={() => setExt(true)}>Accès client ou thérapeute (code)</button>
      {who && <div className="veil" onClick={close}>
        <form className="st-pad" onClick={(e) => e.stopPropagation()} onSubmit={(e) => { e.preventDefault(); ok() }}>
          <div className="st-bar"><b>Utilisateur : {who.name}</b><button type="button" onClick={close} aria-label="Fermer">×</button></div>
          <div className="st-pin"><input type={see ? 'text' : 'password'} inputMode="numeric" autoFocus aria-label="Mot de passe" value={pin} onChange={(e) => { setErr(''); setPin(e.target.value.replace(/\D/g, '').slice(0, 8)) }} /><button type="button" onClick={() => setSee(!see)}>{see ? 'Masquer' : 'Voir'}</button></div>
          {err && <div className="err" role="alert">{err}</div>}
          <div className="st-keys">{['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0'].map((k) => <button type="button" key={k} onClick={() => key(k)}>{k}</button>)}</div>
          <button className="st-ok" disabled={!pin}>Valider</button>
        </form>
      </div>}
    </div>
  )
}
