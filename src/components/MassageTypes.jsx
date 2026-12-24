// Admin : ajout, modification et suppression des types de massage
import { useState } from 'react'
import '../start.css'
import { ar } from '../data'
import { syncCatalog, demoArt } from '../massage'

const FIELDS = [['name', 'Nom'], ['desc', 'Description'], ['cat', 'Catégorie'], ['dmin', 'Durée min (min)', 'number'], ['dmax', 'Durée max (min)', 'number'],
  ['pmin', 'Prix min (Ar)', 'number'], ['prec', 'Prix recommandé (Ar)', 'number'], ['order', 'Ordre', 'number']]
const PICS = [['url', 'Icône', 128], ['img', 'Image', 600]]

export default function MassageTypes({ db, setDb, me, say, q = '' }) {
  const [form, setForm] = useState(null)
  const [err, setErr] = useState('')
  const [ask, setAsk] = useState(false)
  const [view, setView] = useState(null)
  const fallback = (t) => (e) => { e.currentTarget.onerror = null; e.currentTarget.src = demoArt(t, db.mtypes.indexOf(t)) }
  const upload = (k, max, file) => {
    if (!file) return
    const im = new Image(), u = URL.createObjectURL(file)
    im.onload = () => {
      const z = Math.min(1, max / Math.max(im.width, im.height)), cv = document.createElement('canvas')
      cv.width = im.width * z; cv.height = im.height * z
      cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); URL.revokeObjectURL(u)
      setForm((p) => ({ ...p, [k]: k === 'url' ? cv.toDataURL('image/png') : cv.toDataURL('image/jpeg', 0.75) }))
    }
    im.onerror = () => { URL.revokeObjectURL(u); setErr('Fichier image illisible.') }
    im.src = u
  }
  const boss = me.role === 'sup' || me.role === 'resp'
  const list = [...db.mtypes].sort((a, b) => a.order - b.order).filter((t) => (t.name + ' ' + t.cat).toLowerCase().includes(q.toLowerCase()))
  const open = (t) => { setErr(''); setAsk(false); setForm(t || { name: '', desc: '', cat: '', dmin: 30, dmax: 60, pmin: 0, prec: 0, order: db.mtypes.length + 1, icon: '💆', url: '', img: '', active: true }) }

  const save = (e) => {
    e.preventDefault()
    const f = { ...form, name: form.name.trim() }
    for (const k of ['dmin', 'dmax', 'pmin', 'prec', 'order']) f[k] = Number(f[k]) || 0
    if (!f.name) return setErr('Le nom est obligatoire.')
    if (db.mtypes.some((t) => t.id !== f.id && t.name.toLowerCase() === f.name.toLowerCase())) return setErr('Ce nom existe déjà.')
    if (f.dmin <= 0 || f.dmax < f.dmin) return setErr('Durées invalides : 0 < min ≤ max.')
    if (f.pmin < 0 || f.prec < f.pmin) return setErr('Le prix recommandé doit être au moins égal au prix min.')
    const id = f.id || 'mt' + Date.now().toString(36)
    setDb((p) => {
      const old = p.mtypes.find((t) => t.id === id)
      const mtypes = old ? p.mtypes.map((t) => (t.id === id ? f : t)) : [...p.mtypes, { ...f, id }]
      const th = old ? p.th.map((x) => ({ ...x, spec: (x.spec || []).map((s) => (s === old.name ? f.name : s)) })) : p.th
      return syncCatalog({ ...p, mtypes, th })
    })
    say('Enregistré : ' + f.name)
    setForm(null)
  }
  const del = () => {
    if (!ask) return setAsk(true)
    const old = db.mtypes.find((t) => t.id === form.id)
    // la prestation reste dans le catalogue pour l'historique
    setDb((p) => ({ ...p, mtypes: p.mtypes.filter((t) => t.id !== old.id), th: p.th.map((x) => ({ ...x, spec: (x.spec || []).filter((s) => s !== old.name) })) }))
    say('Supprimé : ' + old.name)
    setForm(null)
  }

  return (
    <main className="shop">
      <div className="row"><h2 className="grow">Types de massage</h2>{boss && <button className="btn blue" onClick={() => open()}>+ Ajouter</button>}</div>
      <div className="gcards lines">
        {list.map((t) => (
          <article className="card gcard" key={t.id}>
            <div className="row"><span className="gav">{t.url ? <img src={t.url} alt="" style={{ objectFit: 'cover', borderRadius: '50%' }} /> : t.icon}</span><div className="grow"><b>{t.name}</b><small>{t.cat}</small></div>
              <em className={'gst' + (t.active ? '' : ' gst-out')}>{t.active ? 'Actif' : 'Inactif'}</em></div>
            <small>{t.desc}</small>
            <small>{t.dmin}–{t.dmax} min, {ar(t.pmin)} minimum, {ar(t.prec)} recommandé</small>
            <div className="row"><button className="btn grow" onClick={() => setView(t)}>Voir détails</button>
              {boss && <button className="btn blue" onClick={() => open(t)}>Modifier</button>}</div>
          </article>
        ))}
        {!list.length && <p>Aucun type de massage.</p>}
      </div>
      {view && (
        <div className="veil" onClick={() => setView(null)}>
          <div className="card win" role="dialog" aria-label={view.name} onClick={(e) => e.stopPropagation()}>
            <div className="row"><h3 className="grow">{view.name}</h3><button className="btn" onClick={() => setView(null)}>Fermer</button></div>
            {view.img && <img src={view.img} alt={view.name} onError={fallback(view)} style={{ width: '100%', maxHeight: 260, objectFit: 'cover', borderRadius: 10 }} />}
            <p>{view.desc}</p>
            {[['Catégorie', view.cat], ['Durée', view.dmin + ' à ' + view.dmax + ' min'], ['Prix minimum', ar(view.pmin)], ['Prix recommandé', ar(view.prec)], ['Statut', view.active ? 'Actif' : 'Inactif'],
              ['Thérapeutes', db.th.filter((x) => (x.spec || []).includes(view.name)).map((x) => x.name).join(', ') || '—']].map(([l, v]) => (
              <div className="row" key={l}><span className="grow">{l}</span><b>{v}</b></div>
            ))}
          </div>
        </div>
      )}
      {form && (
        <div className="veil" onClick={() => setForm(null)}>
          <form className="card win gform" onClick={(e) => e.stopPropagation()} onSubmit={save}>
            <h3>{form.id ? 'Modifier' : 'Ajouter'}</h3>
            {FIELDS.map(([k, l, type]) => (
              <label className="fld" key={k}>{l}<input type={type || 'text'} min={type === 'number' ? 0 : undefined} value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} /></label>
            ))}
            {PICS.map(([k, l, max]) => (
              <div className="fld" key={k}>{l}
                {form[k] && <img src={form[k]} alt="" onError={fallback(form)} style={{ width: 90, height: 60, objectFit: 'cover', borderRadius: 8 }} />}
                <input type="file" accept="image/*" aria-label={l} onChange={(e) => upload(k, max, e.target.files[0])} />
              </div>
            ))}
            {form.name && <a className="fld" href={'https://www.google.com/search?tbm=isch&q=' + encodeURIComponent(form.name)} target="_blank" rel="noreferrer">Chercher une photo sur Google Images</a>}
            <label className="fld"><span><input type="checkbox" style={{ width: 'auto', height: 'auto' }} checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} /> Actif</span></label>
            {err && <div className="err" role="alert">{err}</div>}
            <div className="row">{form.id && <button type="button" className="btn danger" onClick={del}>{ask ? 'Confirmer la suppression' : 'Supprimer'}</button>}<span className="grow" />
              <button type="button" className="btn" onClick={() => setForm(null)}>Fermer</button><button className="btn blue">Enregistrer</button></div>
          </form>
        </div>
      )}
    </main>
  )
}
