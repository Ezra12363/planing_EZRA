// Fermeture d'une fenêtre en touchant le fond sombre.
// Le « touch » doit commencer ET finir sur le fond (évite les fermetures accidentelles
// quand le doigt glisse depuis la fenêtre) ; fonctionne aussi sur iOS (pas d'évènements souris sur les <div>).
export const backdrop = (close) => {
  let down = false
  return {
    onPointerDown: (e) => { down = e.target === e.currentTarget },
    onClick: (e) => { if (down && e.target === e.currentTarget) close(); down = false }
  }
}
