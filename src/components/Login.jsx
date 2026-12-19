import { useState } from 'react'
import { ROLES, SETTINGS0 } from '../data'

// Écran de connexion : code utilisateur NUMÉRIQUE de 8 chiffres maximum
export default function Login({ onLogin, users }) {
  const [code, setCode] = useState('')
  const [err, setErr] = useState('')
  const co = SETTINGS0.company
  const submit = (e) => {
    e.preventDefault()
    if (!code) return setErr('Saisissez votre code utilisateur.')
    if (!onLogin(code)) { setErr('Code inconnu. Vérifiez votre code (chiffres uniquement, 8 maximum).'); setCode('') }
  }
  return (
    <div className="login">
      <form className="lbox" onSubmit={submit}>
        <div className="llogo">ZB</div>
        <h1>{co.name}</h1>
        <p className="lsub">{co.licence}</p>
        <label htmlFor="ucode">Code utilisateur</label>
        <input
          id="ucode" type="password" inputMode="numeric" autoComplete="off" autoFocus maxLength={8} value={code}
          onChange={(e) => { setCode(e.target.value.replace(/\D/g, '').slice(0, 8)); setErr('') }}
          placeholder="8 chiffres maximum"
        />
        {err && <div className="err" role="alert">{err}</div>}
        <button className="btn pr" type="submit">Connexion</button>
        <details className="ldemo">
          <summary>Codes de démonstration</summary>
          <ul>
            {users.map((u) => <li key={u.id}><span>{ROLES[u.role].n}</span><b>{u.code}</b></li>)}
          </ul>
        </details>
      </form>
    </div>
  )
}
