import iconClass from './iconColor'

// Icône SVG générique (trait fin, héritée de la couleur du texte)
export default function Icon({ size = 16, sw = 2, children, style }) {
  return (
    <svg className={iconClass(children)} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" style={style}>
      {children}
    </svg>
  )
}
