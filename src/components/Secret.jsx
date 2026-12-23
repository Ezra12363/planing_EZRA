import { useState } from 'react'

// champ de code avec bouton « œil » pour l'afficher ou le masquer
export default function Secret(props) {
  const [see, setSee] = useState(false)
  const label = see ? 'Masquer le code' : 'Afficher le code'
  return (
    <span className="secret">
      <input {...props} type={see ? 'text' : 'password'} />
      <button type="button" aria-label={label} aria-pressed={see} title={label} onClick={() => setSee(!see)}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" /><circle cx="12" cy="12" r="3" />
          {see && <path d="M4 4l16 16" />}
        </svg>
      </button>
    </span>
  )
}
